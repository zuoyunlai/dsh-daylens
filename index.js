/** dsh-habit Host half: local HTTP API, daily analysis scheduler, LLM report generation, collector lifecycle. */
import { createRequire } from 'node:module'
import { readdirSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  resolveDataDir, ensureDirs, readEffectiveSettings, writeEffectiveSnapshot, readSamples,
  listReportDates, readReport, writeReport, readAnalysisState, writeAnalysisState, cleanupRaw,
  atomicWrite, pathsOf, queueToastRequest, withFileLock,
} from './lib/store.js'
import { REMINDER_MESSAGES, REMINDER_MUTE_APPS_DEFAULT, shouldNotifyReportReady } from './lib/reminders.js'
import { aggregateSamples } from './lib/aggregate.js'
import { buildAiContext } from './lib/ai-context.js'
import {
  buildPrompt, collectText, pickReport, renderMarkdown, redactMarkdown,
} from './lib/analyze.js'
import { autoAnalysisTargets } from './lib/schedule.js'
import { retryDecision, maxRetriesFromConfig } from './lib/retry.js'
import { ensureDailyStats } from './lib/snapshots.js'
import { buildBaseline } from './lib/baseline.js'
import { readExperimentStore, experimentsForPrompt } from './lib/experiments.js'
import { createHabitTool } from './lib/agent-tool.js'
import { appendEgress } from './lib/egress-log.js'
import { buildPortraitNarrativePrompt } from './lib/portrait-narrative.js'
import { dayKey, addDaysKey, isValidDate } from './lib/dates.js'
import { createHabitApi, registerHabitRoutes, httpError } from './lib/api.js'
import * as collectorControl from './lib/collector-control.js'

const APP_VERSION = createRequire(import.meta.url)('./package.json').version

/** Keep the same id as cordis.patch.yml. */
export const name = 'dsh-daylens'

function loadSchema() {
  const candidates = []
  if (process.env.DSH_PROFILE_DIR) candidates.push(process.env.DSH_PROFILE_DIR)
  try {
    const profilesDir = path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'profiles')
    for (const entry of readdirSync(profilesDir, { withFileTypes: true })) {
      if (entry.isDirectory()) candidates.push(path.join(profilesDir, entry.name))
    }
  } catch { /* no profiles dir */ }
  for (const base of [null, ...candidates.map((d) => path.join(d, 'package.json'))]) {
    try {
      const req = base ? createRequire(base) : createRequire(import.meta.url)
      const loaded = req('@deepseek-ai/schemastery')
      const schema = loaded?.default ?? loaded
      if (schema) return schema
    } catch { /* try next root */ }
  }
  return null
}

const Schema = loadSchema()

export const Config = Schema
  ? Schema.object({
      enabled: Schema.boolean().default(true).description('是否采集。false = 停止采集器并移除开机自启。'),
      autoStart: Schema.boolean().default(true).description('采集器是否随 Windows 登录开机自启（当前用户级，不请求管理员权限）。'),
      sampleIntervalMs: Schema.number().min(1000).max(60000).default(5000).description('窗口采样间隔（毫秒）。'),
      idleThresholdSec: Schema.number().min(30).max(7200).default(300).description('超过多少秒没有键鼠输入就记为“空闲/离开”。'),
      analysisTime: Schema.string().default('22:00').description('每日自动生成 AI 日报的本地时间（HH:MM）。DSH 当时没开则下次启动补跑前一天。'),
      autoAnalyze: Schema.boolean().default(true).description('到点自动生成日报。关掉后仍可在面板手动“立即分析”。'),
      useDefaultExclusions: Schema.boolean().default(true).description('是否启用内置隐私排除项（常见密码管理器、InPrivate / 无痕 / Incognito 窗口）。设为 false 时只用 excludeApps / excludeTitleKeywords 里显式配置的列表。面板保存的排除名单会整体覆盖默认值。'),
      excludeApps: Schema.array(Schema.string()).default([]).description('在默认排除之外额外排除的应用（进程名，忽略大小写与 .exe 后缀）。命中的样本不会被写入。'),
      excludeTitleKeywords: Schema.array(Schema.string()).default([]).description('在默认排除之外额外排除的窗口标题关键词（子串，忽略大小写）。'),
      privacyRules: Schema.array(Schema.object({ pattern: Schema.string(), field: Schema.string(), action: Schema.string(), replacement: Schema.string() })).default([]).description("正则隐私规则：{ pattern, field:'app'|'title', action:'drop'|'redact', replacement? }。drop 整条不写；redact 把字段替换为默认 '已隐藏' 或自定义文本并保留时长统计。采集器写入前应用，聚合读时也按当前规则重新过滤旧原始数据。"),
      nightReminderEnabled: Schema.boolean().default(false).description('夜间收工提醒：到设定时间后仍在活跃时发一次 Windows 通知（每晚最多一次）。默认关闭。'),
      nightReminderTime: Schema.string().default('23:00').description('夜间收工提醒开始时间（本地 HH:MM）。'),
      nightReminderEnd: Schema.string().default('04:00').description('夜间收工提醒窗口结束时间（次日 HH:MM）；窗口外不补发。'),
      workBreakReminderEnabled: Schema.boolean().default(false).description('连续使用提醒：连续活跃达到 workBreakMinutes 时发一次 Windows 通知，默认关闭。'),
      workBreakMinutes: Schema.number().min(20).max(180).default(50).description('连续使用提醒的间隔分钟数（20–180，默认 50）。'),
      reminderQuietHoursEnabled: Schema.boolean().default(false).description('提醒静音时段：该时段内不弹夜间/连续使用提醒。'),
      reminderQuietStart: Schema.string().default('00:30').description('提醒静音时段开始（本地 HH:MM）。'),
      reminderQuietEnd: Schema.string().default('07:00').description('提醒静音时段结束（本地 HH:MM）。'),
      reminderMuteApps: Schema.array(Schema.string()).default([...REMINDER_MUTE_APPS_DEFAULT]).description('提醒静音应用：这些应用在前台时不弹提醒（会议/演示用；进程名，忽略大小写与 .exe）。'),
      reminderMutedUntil: Schema.number().default(0).description('临时静音截止时间（毫秒时间戳）；0 = 未静音。面板的“静音 1 小时”会写这个值。'),
      reportNotifyEnabled: Schema.boolean().default(false).description('每天自动生成的日报完成后，发一条 Windows 通知（手动分析不通知）。'),
      pauseUntil: Schema.number().default(0).description('临时暂停采集的截止毫秒时间戳；0=未暂停。暂停期间采集器继续心跳但不写 raw、不发自提醒，到点自动恢复（不停止采集器、不移除自启）。'),
      appAliases: Schema.array(Schema.object({ from: Schema.string(), to: Schema.string() })).default([]).description('应用别名：把多个进程入口合并为一个显示名（{from,to}；from 忽略大小写与 .exe）。在排除/隐私规则之后应用，影响聚合、分类、周报与 AI 可见应用统计，不改 raw。'),
      agentToolsEnabled: Schema.boolean().default(false).description('是否允许 DSH 助手通过只读工具 habit_read 读取时镜数据（day 与 AI 日报同源、已应用隐私过滤；week 仅数值）。默认关闭；面板「AI 与隐私」也可切换。'),
      rawKeepDays: Schema.number().min(0).max(365).default(14).description('原始采样保留天数；0 = 永久保留。日报不会自动删除。'),
      redactLocalReports: Schema.boolean().default(true).description('渲染后的 Markdown 日报也做一次脱敏（URL 参数、邮箱、长 Token）。'),
      redactPatterns: Schema.array(Schema.string()).default([]).description('额外的脱敏正则（全局、忽略大小写），只影响发送给模型和日报的文本，不改写原始采样。'),
      useDefaultCategories: Schema.boolean().default(true).description('是否启用内置分类预设（工作/开发、工作/文档、沟通、浏览、娱乐）。false 时只用 categories 里配置的规则；面板保存的分类会整体覆盖。'),
      categories: Schema.array(Schema.object({ name: Schema.string(), regex: Schema.string(), priority: Schema.number(), private: Schema.boolean() })).default([]).description('在默认分类之外追加的规则。每条 { name: "工作 > 开发", regex: "...", priority?: number, private?: boolean }；private 分类的活动不会进入 AI 上下文。'),
      projectRules: Schema.array(Schema.object({ name: Schema.string(), regex: Schema.string(), priority: Schema.number() })).default([]).description('项目规则：{name, regex, priority?}，正则忽略大小写匹配应用名或归一化后的窗口标题；同一应用/标题匹配多条时按 priority（未给=0，后写优先）选项目；未命中进入「未归属项目」。项目归属在排除/隐私/别名之后计算，只影响聚合/快照/画像/搜索，不改写 raw。'),
      aiTitleMode: Schema.string().default('redacted').description("AI 上下文的标题档位：'redacted' = 聚合统计 + 脱敏标题（默认）；'none' = 仅统计、不发送任何标题。"),
      aiExcludeUncategorized: Schema.boolean().default(false).description('是否把未命中任何分类的活动也排除出 AI 上下文（本地面板与原始数据仍保留）。'),
      llmProvider: Schema.string().default('').description('可选：指定 LLM provider；与 llmModel 同时填写才生效，否则跟随当前默认模型。'),
      llmModel: Schema.string().default('').description('可选：指定 LLM model；与 llmProvider 同时填写才生效。'),
      llmTimeoutSec: Schema.number().min(15).max(600).default(150).description('单次日报生成每次尝试的超时（秒）。'),
      llmMaxRetries: Schema.number().min(0).max(5).default(2).description('LLM 瞬态失败（超时 / 429 / 5xx / 网络错误）的额外重试次数；4xx 与模型输出不合法不重试。'),
      dataDir: Schema.string().default('').description('数据目录；留空 = ~/.dsh/dsh-habit（或 $DSH_HABIT_DIR）。'),
    })
  : undefined

function userMessage(text) {
  return { role: 'user', content: [{ type: 'text', text }] }
}

const MAX_AUTO_ATTEMPTS = 3
const MAX_MODEL_OUTPUT_CHARS = 256000

async function withTimeoutAndAbort(factory, ms) {
  const ac = new AbortController()
  let timer = null
  let cancel = null
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      try { ac.abort(new Error('timeout')) } catch { /* ignore */ }
      try { if (typeof cancel === 'function') cancel() } catch { /* ignore */ }
      reject(new Error(`模型调用超时（${Math.round(ms / 1000)} 秒）`))
    }, ms)
  })
  const work = Promise.resolve().then(() => factory(ac.signal, (fn) => { cancel = typeof fn === 'function' ? fn : null }))
  try {
    return await Promise.race([work, timeout])
  } finally {
    clearTimeout(timer)
    if (ac.signal.aborted) {
      try { if (typeof cancel === 'function') cancel() } catch { /* ignore */ }
    }
  }
}

/** Create the host stream, expose its iterator for cancellation and collect bounded text. */
function collectModelText(llm, request, timeoutMs) {
  return withTimeoutAndAbort((signal, setCancel) => {
    const stream = llm.stream({ ...request, signal })
    const iterable = stream && typeof stream[Symbol.asyncIterator] === 'function' ? stream[Symbol.asyncIterator]() : stream
    if (iterable && typeof iterable.return === 'function') setCancel(() => iterable.return())
    return collectText(iterable, { maxChars: MAX_MODEL_OUTPUT_CHARS })
  }, timeoutMs)
}

export function apply(ctx, config = {}) {
  const dataDir = resolveDataDir(config.dataDir)
  const runtime = {
    running: new Map(),
    lastStartAt: 0,
    lastCleanupAt: 0,
    collectorSync: null,
    routeReport: { ok: false, reason: 'not-run', attempts: [], disposers: 0 },
    initError: '',
    tickError: '',
    syncError: '',
  }

  async function persistHostState() {
    try {
      const payload = {
        at: Date.now(),
        version: 1,
        dataDir,
        routeReport: runtime.routeReport,
        collectorSync: runtime.collectorSync,
        initError: runtime.initError,
        tickError: runtime.tickError,
        syncError: runtime.syncError,
        modelTarget: resolveTarget(),
      }
      await atomicWrite(pathsOf(dataDir).hostStateFile, JSON.stringify(payload, null, 2) + '\n')
    } catch { /* diagnostics are best effort */ }
  }

  const ready = (async () => {
    await ensureDirs(dataDir)
    await writeEffectiveSnapshot(dataDir, config)
  })().catch((error) => {
    runtime.initError = String(error?.message || error).slice(0, 300)
    void persistHostState()
  })

  function optionalService(key) {
    try { return ctx.get(key) || null } catch { return null }
  }

  function resolveTarget() {
    if (typeof config.llmProvider === 'string' && config.llmProvider.trim() && typeof config.llmModel === 'string' && config.llmModel.trim()) {
      return { provider: config.llmProvider.trim(), model: config.llmModel.trim() }
    }
    const service = optionalService('agentDefaultModel')
    const selection = service && typeof service.currentSelection === 'function' ? service.currentSelection() : null
    if (selection && selection.provider && selection.model) return { provider: selection.provider, model: selection.model }
    return null
  }
  runtime.resolveTarget = resolveTarget

  async function updateAnalysisState(mutator) {
    const file = pathsOf(dataDir).analysisStateFile
    return withFileLock(file, async () => {
      const map = await readAnalysisState(dataDir)
      mutator(map)
      await writeAnalysisState(dataDir, map)
      return map
    })
  }

  async function runAnalysis(date, { trigger = 'manual', force = false, lang } = {}) {
    await ready
    if (!isValidDate(date)) throw httpError(400, '日期格式应为 YYYY-MM-DD')
    if (runtime.running.has(date)) throw httpError(409, '这一天的分析正在进行中，请稍候')

    const task = (async () => {
      try {
        const { settings } = await readEffectiveSettings(dataDir, config)
        if (settings.aiEnabled === false) throw httpError(403, 'AI 功能已关闭：请先在时镜设置中启用 AI（或使用仅本地记录模式）')
        const existing = await readReport(dataDir, date)
        if (existing && !force && trigger === 'auto') return existing
        const samples = await readSamples(dataDir, date)
        const agg = aggregateSamples(samples, { date, settings, sampleIntervalMs: settings.sampleIntervalMs })
        if (agg.activeMs < 60000) throw httpError(400, '这一天的活跃记录不足 1 分钟，暂时没有可分析的数据')
        const llm = optionalService('llm')
        if (!llm || typeof llm.stream !== 'function') throw httpError(503, '宿主 llm 服务不可用，无法生成日报')
        const target = resolveTarget()
        if (!target) throw httpError(503, '没有可用模型（解析不到当前模型选择）')

        await updateAnalysisState((map) => {
          const prev = map[date] || {}
          const attempts = Number(prev.autoAttempts) || 0
          map[date] = {
            status: 'running', at: Date.now(), trigger,
            autoAttempted: Boolean(prev.autoAttempted),
            autoAttempts: trigger === 'auto' ? attempts + 1 : attempts,
            ...(trigger === 'auto' ? { lastAutoAttemptAt: Date.now() } : (prev.lastAutoAttemptAt ? { lastAutoAttemptAt: prev.lastAutoAttemptAt } : {})),
          }
        })

        try {
          let baseline = null
          try { baseline = await buildBaseline({ dataDir, date, settings }) } catch { baseline = null }
          const experimentStore = await readExperimentStore(dataDir)
          const experiments = experimentsForPrompt(experimentStore, { today: date })
          const { payload } = buildAiContext({ samples, date, settings, fullAgg: agg, baseline, experiments })
          const prompt = buildPrompt(payload, { lang: lang === 'en' ? 'en' : 'zh' })
          let reasoningEffort
          try {
            const info = await llm.resolveModelInfo?.(target.provider, target.model)
            const efforts = info?.reasoning?.efforts || []
            if (efforts.length > 0) reasoningEffort = efforts[0].id
          } catch { /* model info optional */ }

          const timeoutMs = Math.max(15, Number(settings.llmTimeoutSec) || 150) * 1000
          const maxRetries = maxRetriesFromConfig(settings.llmMaxRetries)
          let raw = null
          let lastError = null
          const egressFields = ['stats', 'baseline', 'experiments', ...(settings.aiTitleMode === 'none' ? [] : ['titles'])]
          for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
            const startedAt = Date.now()
            try {
              raw = await collectModelText(llm, {
                provider: target.provider,
                model: target.model,
                messages: [userMessage(prompt)],
                temperature: 0,
                maxTokens: 8000,
                ...(reasoningEffort ? { reasoningEffort } : {}),
              }, timeoutMs)
              await appendEgress(dataDir, {
                at: startedAt, trigger, kind: 'daily_report', attempt: attempt + 1,
                provider: target.provider, model: target.model, fields: egressFields,
                chars: prompt.length, ok: true,
              })
              lastError = null
              break
            } catch (error) {
              lastError = error
              await appendEgress(dataDir, {
                at: startedAt, trigger, kind: 'daily_report', attempt: attempt + 1,
                provider: target.provider, model: target.model, fields: egressFields,
                chars: prompt.length, ok: false, error: String(error?.message || error).slice(0, 120),
              })
              const decision = retryDecision(error, attempt, maxRetries)
              if (!decision.retry) throw error
              await new Promise((resolve) => setTimeout(resolve, decision.delayMs))
            }
          }
          if (!raw) throw lastError || new Error('LLM 未返回结果')

          const report = pickReport(raw.text, raw.reasoning)
          if (!report) {
            throw new Error(`模型输出不是有效的日报 JSON${raw.finish === 'max-tokens' ? '（输出被截断）' : ''}`)
          }
          const meta = {
            date,
            generatedAt: Date.now(),
            provider: target.provider,
            model: target.model,
            trigger,
            activeMs: agg.activeMs,
            idleMs: agg.idleMs,
            switches: agg.switches,
          }
          let markdown = renderMarkdown(date, report, meta, payload, { lang: lang === 'en' ? 'en' : 'zh' })
          if (settings.redactLocalReports) markdown = redactMarkdown(markdown, settings)
          await writeReport(dataDir, date, { report, markdown, meta })
          await updateAnalysisState((map) => {
            const prev = map[date] || {}
            map[date] = {
              status: 'ok', at: Date.now(), trigger,
              autoAttempted: Boolean(prev.autoAttempted) || trigger === 'auto',
              autoAttempts: Number(prev.autoAttempts) || 0,
              provider: target.provider, model: target.model,
            }
          })
          // Let the always-on collector show the "daily report ready" notification on its next tick.
          if (shouldNotifyReportReady({ trigger, settings, now: Date.now() })) {
            try {
              await queueToastRequest(dataDir, {
                title: REMINDER_MESSAGES.reportTitle,
                text: REMINDER_MESSAGES.reportText,
                kind: 'report',
              })
            } catch { /* notification queue failure must never hide a successful report */ }
          }
          return await readReport(dataDir, date)
        } catch (error) {
          const message = String(error?.message || error).slice(0, 500)
          try {
            await updateAnalysisState((map) => {
              const prev = map[date] || {}
              map[date] = {
                status: 'error', at: Date.now(), error: message, trigger,
                autoAttempted: Boolean(prev.autoAttempted),
                autoAttempts: Number(prev.autoAttempts) || 0,
              }
            })
          } catch { /* state write failure must not hide the original error */ }
          throw error
        }
      } finally {
        runtime.running.delete(date)
      }
    })()

    runtime.running.set(date, task)
    return task
  }

  let portraitNarrativeRunning = false
  /** Manual-only optional AI narrative; receives the AI-safe portrait built by the API. */
  async function runPortraitNarrative({ portrait, reflection = null, lang = 'zh' }) {
    await ready
    if (portraitNarrativeRunning) throw httpError(409, '画像叙述正在生成中，请稍候')
    portraitNarrativeRunning = true
    try {
      const { settings } = await readEffectiveSettings(dataDir, config)
      if (settings.aiEnabled === false) throw httpError(403, 'AI 功能已关闭：请先在时镜设置中启用 AI（或使用仅本地记录模式）')
      const llm = optionalService('llm')
      if (!llm || typeof llm.stream !== 'function') throw httpError(503, '宿主 llm 服务不可用，无法生成画像叙述')
      const target = resolveTarget()
      if (!target) throw httpError(503, '没有可用模型（解析不到当前模型选择）')
      const prompt = buildPortraitNarrativePrompt(portrait, { reflection, lang: lang === 'en' ? 'en' : 'zh' })
      let reasoningEffort
      try {
        const info = await llm.resolveModelInfo?.(target.provider, target.model)
        const efforts = info?.reasoning?.efforts || []
        if (efforts.length > 0) reasoningEffort = efforts[0].id
      } catch { /* model info optional */ }
      const timeoutMs = Math.max(15, Number(settings.llmTimeoutSec) || 150) * 1000
      const maxRetries = maxRetriesFromConfig(settings.llmMaxRetries)
      let raw = null
      let lastError = null
      const egressFields = ['ai_portrait', ...(reflection ? ['user_input'] : [])]
      for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
        const startedAt = Date.now()
        try {
          raw = await collectModelText(llm, {
            provider: target.provider,
            model: target.model,
            messages: [userMessage(prompt)],
            temperature: 0.2,
            maxTokens: 2500,
            ...(reasoningEffort ? { reasoningEffort } : {}),
          }, timeoutMs)
          await appendEgress(dataDir, {
            at: startedAt, trigger: 'manual', kind: 'portrait_narrative', attempt: attempt + 1,
            provider: target.provider, model: target.model, fields: egressFields,
            chars: prompt.length, ok: true,
          })
          lastError = null
          break
        } catch (error) {
          lastError = error
          await appendEgress(dataDir, {
            at: startedAt, trigger: 'manual', kind: 'portrait_narrative', attempt: attempt + 1,
            provider: target.provider, model: target.model, fields: egressFields,
            chars: prompt.length, ok: false, error: String(error?.message || error).slice(0, 120),
          })
          const decision = retryDecision(error, attempt, maxRetries)
          if (!decision.retry) throw error
          await new Promise((resolve) => setTimeout(resolve, decision.delayMs))
        }
      }
      if (!raw) throw lastError || new Error('LLM 未返回结果')
      const text = String(raw.text || '').trim()
      if (!text) throw new Error('模型未返回画像叙述')
      return { text: text.slice(0, 6000), provider: target.provider, model: target.model }
    } finally {
      portraitNarrativeRunning = false
    }
  }

  let reconcileChain = Promise.resolve()
  function reconcileCollector() {
    reconcileChain = reconcileChain.then(async () => {
      await ready
      if (runtime.initError) throw new Error(runtime.initError)
      const { settings } = await readEffectiveSettings(dataDir, config)
      const res = await collectorControl.syncCollector({ dataDir, settings, runtime, now: Date.now() })
      runtime.collectorSync = { ...res, at: Date.now() }
      runtime.syncError = res.ok === false ? (res.error || '采集器不可用') : ''
      void persistHostState()
      return res
    }).catch((error) => {
      runtime.syncError = String(error?.message || error).slice(0, 300)
      runtime.collectorSync = { ok: false, error: runtime.syncError, at: Date.now() }
      void persistHostState()
      return { ok: false, error: runtime.syncError }
    })
    return reconcileChain
  }

  let ticking = false
  async function tick() {
    if (ticking) return
    ticking = true
    try {
      await ready
      if (runtime.initError) return
      const { settings } = await readEffectiveSettings(dataDir, config)
      // Keep daily snapshots alive before raw cleanup removes old raw files.
      // Never delete raw if snapshot generation failed (would lose history permanently).
      let statsOk = false
      let stats = { days: {} }
      try { stats = await ensureDailyStats(dataDir, settings, { today: dayKey(), now: Date.now() }); statsOk = true } catch { statsOk = false }
      if (statsOk && Date.now() - runtime.lastCleanupAt > 3600e3) {
        runtime.lastCleanupAt = Date.now()
        await cleanupRaw(dataDir, settings.rawKeepDays).catch(() => {})
      }
      await reconcileCollector()

      const now = new Date()
      const today = dayKey(now.getTime())
      const yesterday = addDaysKey(today, -1)
      const stateMap = await readAnalysisState(dataDir)
      const reportDates = new Set(await listReportDates(dataDir))

      // Use the just-refreshed snapshots instead of re-reading/aggregating raw twice more per tick.
      const activeToday = (Number(stats.days[today]?.activeMs) || 0) >= 60000
      const activeYesterday = today !== yesterday && (Number(stats.days[yesterday]?.activeMs) || 0) >= 60000

      const targets = autoAnalysisTargets({
        today,
        yesterday,
        nowMinutes: now.getHours() * 60 + now.getMinutes(),
        analysisTime: settings.analysisTime,
        // First-run safety: no automatic LLM egress until the user completes the consent step.
        autoAnalyze: settings.autoAnalyze && settings.onboardingDone === true,
        isDone: (d) => reportDates.has(d),
        autoAttempted: (d) => {
          const st = stateMap[d]
          return Boolean(st?.autoAttempted) || Number(st?.autoAttempts || 0) >= MAX_AUTO_ATTEMPTS
        },
        hasActiveData: (d) => (d === today ? activeToday : d === yesterday ? activeYesterday : false),
      })
      for (const target of targets) {
        if (runtime.running.has(target.date)) continue
        try { await runAnalysis(target.date, { trigger: 'auto', force: false }) } catch { /* recorded in analysis state */ }
      }
      runtime.tickError = ''
    } catch (error) {
      runtime.tickError = String(error?.message || error).slice(0, 300)
    } finally {
      ticking = false
      void persistHostState()
    }
  }

  runtime.appVersion = APP_VERSION
  const api = createHabitApi({ dataDir, getConfig: () => config, runAnalysis, reconcile: reconcileCollector, runtime, runPortraitNarrative })

  // Optional read-only assistant tool. Registered when the tools service is available; execute()
  // refuses to return data unless the user enabled agentToolsEnabled in the panel/settings.
  if (typeof ctx.effect === 'function' && typeof ctx.inject === 'function') {
    try {
      ctx.effect(() => ctx.inject(['tools'], (injected) => {
        const tools = injected.get('tools')
        if (!tools || typeof tools.register !== 'function') return
        try {
          const dispose = tools.register(createHabitTool({ dataDir, getConfig: () => config }))
          return () => { try { if (typeof dispose === 'function') dispose() } catch { /* ignore */ } }
        } catch (error) {
          try { console.warn('[dsh-habit] tool registration failed:', (error && error.message) || error) } catch { /* ignore */ }
          return
        }
      }))
    } catch { /* tools is an optional service */ }
  }

  function startRoutes(webServer) {
    if (runtime.routeReport.ok) return () => {}
    runtime.routeReport = { ok: false, reason: 'not-run', attempts: [], disposers: 0 }
    const res = registerHabitRoutes(webServer, api, runtime.routeReport)
    if (!res.ok) runtime.routeReport.ok = false
    void persistHostState()
    return () => {
      for (const dispose of res.disposers) {
        try { if (typeof dispose === 'function') dispose() } catch { /* ignore */ }
      }
      runtime.routeReport.ok = false
      runtime.routeReport.reason = 'disposed'
    }
  }

  if (typeof ctx.inject === 'function') {
    ctx.effect(() => ctx.inject(['webServer'], (injected) => startRoutes(injected.get('webServer'))))
  } else {
    const webServer = optionalService('webServer')
    if (webServer) ctx.effect(() => startRoutes(webServer))
    else {
      runtime.routeReport.reason = 'webServer-unavailable'
      runtime.routeReport.ok = false
    }
  }

  ctx.effect(() => {
    const kick = setTimeout(() => { void tick() }, 1500)
    const interval = setInterval(() => { void tick() }, 30000)
    return () => {
      clearTimeout(kick)
      clearInterval(interval)
    }
  })
}
