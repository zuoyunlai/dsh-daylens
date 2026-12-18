/** Host HTTP API for the panel (Node IncomingMessage/ServerResponse contract, loopback only). */
import {
  readSamples, listRawDates, listReportDates, readReport, readAnalysisState, writeAnalysisState,
  readEffectiveSettings, writeEffectiveSnapshot, updateOverrides, validatePatch,
  readReminderState, queueToastRequest, storageUsage, clearRawData, clearDerivedData, readOverrides, pathsOf, withFileLock,
} from './store.js'
import { REMINDER_MESSAGES } from './reminders.js'
import { aggregateSamples, redactText } from './aggregate.js'
import { buildAiContext } from './ai-context.js'
import { buildPrompt } from './analyze.js'
import { DEFAULT_CATEGORIES, sanitizeCategories } from './categories.js'
import { summarizeCategoryEffect, diffCategoryEffect } from './category-workbench.js'
import { searchSamples } from './search.js'
import { buildResearchExport } from './research-export.js'
import { dayKey, addDaysKey, isValidDate } from './dates.js'
import { statusSnapshot } from './collector-control.js'
import { ensureDailyStats, readDailyStats } from './snapshots.js'
import { readEgressLog } from './egress-log.js'
import { readReportFeedback, saveReportFeedback as saveReportFeedbackStore } from './report-feedback.js'
import { buildWeeklyReview } from './weekly-review.js'
import { buildReportsCsv, buildReportsMarkdown } from './report-export.js'
import { exportEncryptedBackup, importEncryptedBackup } from './backup.js'
import { buildHealthChecks } from './health.js'
import fs from 'node:fs/promises'
import { buildWeeklySummary } from './weekly.js'
import { buildPortrait, buildAiPortrait, normalizePortraitWindow } from './portrait.js'
import { readPortraitNarrative, writePortraitNarrative } from './portrait-narrative.js'
import { readGoals, writeGoals, addGoal, setGoalStatus, removeGoal } from './goals.js'
import { readSelfReviews, writeSelfReviews, setSelfReview, reviewForDate, reviewsInWindow, weekStartOf } from './self-reviews.js'
import { buildBaseline } from './baseline.js'
import {
  readExperimentStore, writeExperimentStore, adoptExperiment as adoptExperimentPure,
  resolveExperiment as resolveExperimentPure, experimentsView, experimentsForPrompt,
} from './experiments.js'

/** Recursively apply configured redactPatterns to free-text fields before any LLM egress. */
function redactDeep(value, patterns) {
  if (!Array.isArray(patterns) || patterns.length === 0) return value
  if (typeof value === 'string') return redactText(value, patterns)
  if (Array.isArray(value)) return value.map((item) => redactDeep(item, patterns))
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) out[k] = redactDeep(v, patterns)
    return out
  }
  return value
}

export function httpError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

function sendJson(res, status, body) {
  const text = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'content-length': Buffer.byteLength(text),
  })
  res.end(text)
}

function isLoopbackAddress(address) {
  const value = String(address || '').toLowerCase().replace(/^::ffff:/, '')
  if (value === '::1' || value === 'localhost') return true
  if (!/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(value)) return false
  return value.split('.').every((part) => Number(part) <= 255)
}

function isLoopbackHost(host) {
  const value = String(host || '').trim().toLowerCase()
  if (!value) return false
  const name = value.startsWith('[') ? value.slice(1, value.indexOf(']')) : value.replace(/:\d+$/, '')
  return isLoopbackAddress(name)
}

function isLoopbackOrigin(origin) {
  try {
    const u = new URL(String(origin))
    return isLoopbackHost(u.host)
  } catch {
    return false
  }
}

/** Loopback + Host + Origin guard; writes additionally require a JSON content type. */
export function guardHabitRequest(req) {
  const method = String(req?.method || 'GET').toUpperCase()
  if (!['GET', 'HEAD', 'POST'].includes(method)) return { ok: false, status: 405, error: 'method not allowed' }
  const peer = req?.socket?.remoteAddress
  if (typeof peer !== 'string' || peer.length === 0 || !isLoopbackAddress(peer)) return { ok: false, status: 403, error: 'unauthorized' }
  const host = req?.headers?.host
  if (typeof host !== 'string' || host.length === 0 || !isLoopbackHost(host)) return { ok: false, status: 403, error: 'unauthorized' }
  const origin = req?.headers?.origin
  if (typeof origin === 'string' && origin.length > 0 && !isLoopbackOrigin(origin)) return { ok: false, status: 403, error: 'unauthorized' }
  if (method === 'POST') {
    const ct = String(req?.headers?.['content-type'] || '').toLowerCase()
    if (!ct.startsWith('application/json')) return { ok: false, status: 415, error: 'content-type must be application/json' }
  }
  return { ok: true }
}

function readBody(req, limit = 262144) {
  return new Promise((resolve, reject) => {
    let size = 0
    let settled = false
    const chunks = []
    const finish = (fn, value) => { if (settled) return; settled = true; fn(value) }
    req.on('data', (chunk) => {
      if (settled) return
      size += chunk.length
      if (size > limit) {
        // Drain instead of destroying the socket immediately so the handler can still send a
        // proper JSON 413 response (previously clients saw only a connection reset).
        try { req.pause(); req.resume() } catch { /* ignore */ }
        finish(reject, httpError(413, 'request body too large'))
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (settled) return
      const text = Buffer.concat(chunks).toString('utf8').trim()
      if (!text) return finish(resolve, {})
      try {
        const value = JSON.parse(text)
        if (!value || typeof value !== 'object' || Array.isArray(value)) return finish(reject, httpError(400, 'body must be a JSON object'))
        finish(resolve, value)
      } catch {
        finish(reject, httpError(400, 'invalid JSON body'))
      }
    })
    req.on('error', (error) => finish(reject, error))
  })
}

export function createHabitApi({ dataDir, getConfig, runAnalysis, reconcile, runtime = {}, runPortraitNarrative }) {
  async function overview(dateParam) {
    const config = getConfig?.() || {}
    const { settings } = await readEffectiveSettings(dataDir, config)
    const now = Date.now()
    const today = dayKey(now)
    const date = isValidDate(dateParam) ? dateParam : today
    const [samples, rawDates, reportDates, reportData, analysisMap, collector, reminderState, experimentStore, storage, egress, reportFeedback] = await Promise.all([
      readSamples(dataDir, date),
      listRawDates(dataDir),
      listReportDates(dataDir),
      readReport(dataDir, date),
      readAnalysisState(dataDir),
      statusSnapshot(dataDir, settings),
      readReminderState(dataDir),
      readExperimentStore(dataDir),
      storageUsage(dataDir),
      readEgressLog(dataDir, 20),
      readReportFeedback(dataDir, date),
    ])
    const aggregation = aggregateSamples(samples, { date, settings, sampleIntervalMs: settings.sampleIntervalMs })
    let statsStore = { days: {} }
    try { statsStore = await ensureDailyStats(dataDir, settings, { today, now, persist: false }) } catch { /* snapshots are best-effort */ }
    const weekly = buildWeeklySummary(statsStore.days, date)
    const weeklyReview = buildWeeklyReview({ snapshotDays: statsStore.days, experimentStore, endDate: date, lang: 'zh' })
    const running = Boolean(runtime.running && runtime.running.has(date))
    let analysis = analysisMap[date] || null
    if (analysis && analysis.status === 'running' && !running) {
      const interrupted = { ...analysis, status: 'error', error: '上次分析被中断，请重新分析', at: Date.now() }
      analysis = interrupted
      try {
        await withFileLock(pathsOf(dataDir).analysisStateFile, async () => {
          const current = await readAnalysisState(dataDir)
          if (current[date] && current[date].status === 'running' && !(runtime.running && runtime.running.has(date))) {
            current[date] = { ...current[date], status: 'error', error: '上次分析被中断，请重新分析', at: Date.now() }
            await writeAnalysisState(dataDir, current)
          }
        })
      } catch { /* stale running repair is best-effort */ }
    }
    const dates = [...new Set([today, ...rawDates, ...reportDates])].filter(isValidDate).sort().reverse().slice(0, 90)
    let modelTarget = null
    try { modelTarget = runtime.resolveTarget ? runtime.resolveTarget() : null } catch { modelTarget = null }
    const diagnostics = {
      initError: runtime.initError || '',
      tickError: runtime.tickError || '',
      syncError: runtime.syncError || '',
      routeOk: Boolean(runtime.routeReport?.ok),
      routeReason: runtime.routeReport?.reason || '',
      modelTarget: modelTarget ? `${modelTarget.provider}/${modelTarget.model}` : null,
    }
    const health = buildHealthChecks({
      settings, collector: { ...collector, sync: runtime.collectorSync || null },
      storage: { ...storage, snapshotDays: Object.keys(statsStore.days).length },
      diagnostics, egress, now,
    })
    return {
      ok: true,
      now,
      today,
      date,
      dataDir,
      settings,
      aggregation,
      weekly,
      weeklyReview,
      storage: { ...storage, snapshotDays: Object.keys(statsStore.days).length },
      report: reportData,
      experiments: experimentsView(experimentStore, { today }),
      analysis: { ...(analysis || {}), running },
      dates,
      defaultCategories: DEFAULT_CATEGORIES,
      collector: {
        ...collector,
        sync: runtime.collectorSync || null,
      },
      reminderState,
      egress,
      reportFeedback,
      health,
      diagnostics,
    }
  }

  async function updateSettings(patch) {
    const check = validatePatch(patch)
    if (!check.ok) throw httpError(400, check.error)
    return withFileLock(pathsOf(dataDir).settingsFile, async () => {
      const res = await updateOverrides(dataDir, check.value)
      if (!res.ok) throw httpError(400, res.error || 'invalid settings')
      const config = getConfig?.() || {}
      const { settings } = await writeEffectiveSnapshot(dataDir, config)
      if (typeof reconcile === 'function') await reconcile()
      const collector = await statusSnapshot(dataDir, settings)
      return { ok: true, settings, collector: { ...collector, sync: runtime.collectorSync || null } }
    })
  }

  async function analyze({ date, force, lang } = {}) {
    const d = isValidDate(date) ? date : dayKey()
    const report = await runAnalysis(d, { trigger: 'manual', force: force !== false, lang: lang === 'en' ? 'en' : 'zh' })
    return { ok: true, date: d, report }
  }

  /** Exactly what would be handed to the model for this date (same builder as runAnalysis). */
  async function preview(dateParam) {
    const config = getConfig?.() || {}
    const { settings } = await readEffectiveSettings(dataDir, config)
    const date = isValidDate(dateParam) ? dateParam : dayKey()
    const samples = await readSamples(dataDir, date)
    let baseline = null
    try { baseline = await buildBaseline({ dataDir, date, settings }) } catch { baseline = null }
    const experimentStore = await readExperimentStore(dataDir)
    const experiments = experimentsForPrompt(experimentStore, { today: date })
    const { payload } = buildAiContext({ samples, date, settings, baseline, experiments })
    const prompt = buildPrompt(payload)
    return { ok: true, date, payload, prompt, chars: prompt.length }
  }

  /** Queue a test notification; the running collector shows it via Windows on its next sample tick. */
  async function testReminder() {
    const config = getConfig?.() || {}
    const { settings } = await readEffectiveSettings(dataDir, config)
    if (settings.enabled === false) throw httpError(409, '采集已暂停，无法发送测试提醒')
    if (Number(settings.pauseUntil || 0) > Date.now()) throw httpError(409, '采集临时暂停中，无法发送测试提醒')
    const collector = await statusSnapshot(dataDir, settings)
    if (!collector.supported) throw httpError(400, '提醒只支持 Windows 桌面端')
    if (!collector.alive) throw httpError(503, '采集器未运行，无法发送测试提醒')
    const queued = await queueToastRequest(dataDir, {
      title: REMINDER_MESSAGES.testTitle,
      text: REMINDER_MESSAGES.testText,
      kind: 'test',
    })
    return { ok: true, queued: true, queuedAt: queued.at }
  }

  async function adoptExperiment({ text, sourceDate, date } = {}) {
    const source = isValidDate(sourceDate) ? sourceDate : (isValidDate(date) ? date : dayKey())
    return withFileLock(pathsOf(dataDir).experimentsFile, async () => {
      const store = await readExperimentStore(dataDir)
      const res = adoptExperimentPure(store, { text, sourceDate: source })
      if (!res.ok) throw httpError(400, res.error)
      if (!res.duplicate) await writeExperimentStore(dataDir, res.store)
      return { ok: true, item: res.item, duplicate: res.duplicate, experiments: experimentsView(res.store, { today: dayKey() }) }
    })
  }

  async function resolveExperiment({ id, result } = {}) {
    return withFileLock(pathsOf(dataDir).experimentsFile, async () => {
      const store = await readExperimentStore(dataDir)
      const res = resolveExperimentPure(store, { id: String(id || ''), result, today: dayKey() })
      if (!res.ok) throw httpError(400, res.error)
      await writeExperimentStore(dataDir, res.store)
      return { ok: true, item: res.item, experiments: experimentsView(res.store, { today: dayKey() }) }
    })
  }

  /** Dry-run a candidate rule list against one day's samples; never writes settings. */
  async function previewCategoryRules({ date, categories } = {}) {
    const config = getConfig?.() || {}
    const { settings } = await readEffectiveSettings(dataDir, config)
    const d = isValidDate(date) ? date : dayKey()
    const check = sanitizeCategories(categories)
    if (!check.ok) throw httpError(400, '分类规则无效：' + check.errors.slice(0, 3).join('；'))
    const samples = await readSamples(dataDir, d)
    const interval = settings.sampleIntervalMs
    const beforeAgg = aggregateSamples(samples, { date: d, settings, sampleIntervalMs: interval })
    const afterAgg = aggregateSamples(samples, { date: d, settings: { ...settings, categories: check.rules }, sampleIntervalMs: interval })
    const before = summarizeCategoryEffect(beforeAgg)
    const after = summarizeCategoryEffect(afterAgg)
    return {
      ok: true,
      date: d,
      ruleCount: check.rules.length,
      before,
      after,
      diff: diffCategoryEffect(before, after),
      uncategorizedApps: beforeAgg.uncategorizedApps || [],
    }
  }

  /** Delete raw JSONL only (today or all); reports/snapshots/settings/state stay intact. */
  async function clearRaw({ scope } = {}) {
    const s = scope === 'all' ? 'all' : (scope === 'today' || scope === undefined ? 'today' : null)
    if (!s) throw httpError(400, "scope 只能是 'today' 或 'all'")
    const removed = await clearRawData(dataDir, s)
    return { ok: true, scope: s, removed, count: removed.length }
  }

  /** Delete derived data (reports/snapshots/narratives/calibration/experiments); raw/settings stay. */
  async function clearDerived({ scope } = {}) {
    const s = scope === undefined || scope === null || scope === '' ? 'all' : String(scope)
    try {
      const removed = await clearDerivedData(dataDir, s)
      return { ok: true, scope: s, removed, count: removed.length }
    } catch (error) {
      if (/scope 只能是/.test(String(error?.message || ''))) throw httpError(400, error.message)
      throw error
    }
  }

  /**
   * One-click thorough local reset: stop collection, disable AI, remove raw + derived data,
   * reset settings to safe local-only defaults, and report what was removed.
   */
  async function clearAllData() {
    const config = getConfig?.() || {}
    const p = pathsOf(dataDir)
    const ignoreMissing = async (fn) => { try { return await fn() } catch (error) { if (!error || error.code !== 'ENOENT') throw error; return null } }
    const safeReset = { enabled: false, autoStart: false, autoAnalyze: false, aiEnabled: false, agentToolsEnabled: false, onboardingDone: false }
    await withFileLock(p.settingsFile, async () => {
      await ignoreMissing(() => fs.unlink(p.overridesFile))
      const res = await updateOverrides(dataDir, safeReset)
      if (!res.ok) throw httpError(500, res.error || '无法重置设置')
      await writeEffectiveSnapshot(dataDir, config)
      if (typeof reconcile === 'function') await reconcile()
    })
    const removed = []
    for (const label of await clearRawData(dataDir, 'all')) removed.push('raw:' + label)
    for (const label of await clearDerivedData(dataDir, 'all')) removed.push(label)
    for (const file of [p.reminderStateFile, p.toastRequestFile]) await ignoreMissing(() => fs.unlink(file))
    await writeEffectiveSnapshot(dataDir, config)
    return { ok: true, removed, count: removed.length, reset: safeReset, note: '已关闭采集与 AI 并清除原始/派生数据；设置已重置为本地安全默认，刷新后重新进入首启。' }
  }

  /**
   * Local export as JSON: settings / all daily reports / research package.
   * Research options: anonymize (default true), raw (default true). Booleans or '0'/'1'/'false'/'true'.
   */
  async function exportData(kind, opts = {}) {
    const k = kind || 'settings'
    if (!['settings', 'reports', 'research', 'reports-csv', 'reports-md'].includes(k)) throw httpError(400, "kind 只能是 'settings'、'reports'、'research'、'reports-csv' 或 'reports-md'")
    const config = getConfig?.() || {}
    const flag = (value, dflt) => {
      if (value === undefined || value === null || value === '') return dflt
      if (value === false || value === '0' || value === 'false') return false
      if (value === true || value === '1' || value === 'true') return true
      return dflt
    }
    if (k === 'research') {
      const { settings } = await readEffectiveSettings(dataDir, config)
      return buildResearchExport({ dataDir, settings, anonymize: flag(opts.anonymize, true), includeRaw: flag(opts.raw, true), now: Date.now() })
    }
    if (k === 'settings') {
      const { settings } = await readEffectiveSettings(dataDir, config)
      const overrides = await readOverrides(dataDir)
      return {
        ok: true,
        kind: 'settings',
        app: 'dsh-habit',
        exportedAt: Date.now(),
        overrides,
        effectiveSettings: settings,
      }
    }
    const dates = (await listReportDates(dataDir)).filter(isValidDate).sort()
    const reports = []
    for (const date of dates) {
      const data = await readReport(dataDir, date)
      if (data) reports.push({ date, report: data.report, markdown: data.markdown, meta: data.meta })
    }
    if (k === 'reports-csv') {
      const content = buildReportsCsv(reports)
      return { ok: true, kind: 'reports-csv', app: 'dsh-habit', exportedAt: Date.now(), count: reports.length, filename: 'dsh-daylens-reports.csv', contentType: 'text/csv; charset=utf-8', content }
    }
    if (k === 'reports-md') {
      const content = buildReportsMarkdown(reports, { now: Date.now() })
      return { ok: true, kind: 'reports-md', app: 'dsh-habit', exportedAt: Date.now(), count: reports.length, filename: 'dsh-daylens-reports.md', contentType: 'text/markdown; charset=utf-8', content }
    }
    return { ok: true, kind: 'reports', app: 'dsh-habit', exportedAt: Date.now(), count: reports.length, reports }
  }

  /** Search a day's privacy-filtered app/title text (local only). */
  async function search({ date, q, days } = {}) {
    const config = getConfig?.() || {}
    const { settings } = await readEffectiveSettings(dataDir, config)
    const d = isValidDate(date) ? date : dayKey()
    const query = String(q ?? '').trim()
    if (query.length > 80) throw httpError(400, '搜索词最多 80 个字符')
    const rawDays = Math.floor(Number(days))
    const span = Number.isFinite(rawDays) ? Math.max(1, Math.min(30, rawDays)) : 1
    if (!query) return { ok: true, date: d, days: span, query: '', matches: [], totalMatches: 0, totalActiveMs: 0 }
    if (span === 1) {
      const samples = await readSamples(dataDir, d)
      const res = searchSamples(samples, settings, query, { limit: 30 })
      return { ok: true, date: d, days: 1, startDate: d, endDate: d, ...res, matches: res.matches.map((m) => ({ ...m, date: d })) }
    }
    const dates = Array.from({ length: span }, (_, i) => addDaysKey(d, -i))
    const all = []
    let totalMatches = 0
    let totalActiveMs = 0
    for (const day of dates) {
      const samples = await readSamples(dataDir, day)
      const res = searchSamples(samples, settings, query, { limit: 60 })
      totalMatches += res.totalMatches
      totalActiveMs += res.totalActiveMs
      for (const m of res.matches) all.push({ ...m, date: day })
    }
    all.sort((a, b) => b.start - a.start)
    return { ok: true, date: d, days: span, startDate: dates[dates.length - 1], endDate: dates[0], query, matches: all.slice(0, 60), totalMatches, totalActiveMs }
  }

  /** Local deterministic behavioural portrait (week = 7 days, month = 28 days ending at `end`). */
  async function portrait({ end, window, lang } = {}) {
    const config = getConfig?.() || {}
    const { settings } = await readEffectiveSettings(dataDir, config)
    const win = normalizePortraitWindow(window)
    if (!win) throw httpError(400, "window 只能是 'week' 或 'month'")
    const endDate = end === undefined || end === null || end === '' ? dayKey() : String(end)
    if (!isValidDate(endDate)) throw httpError(400, '日期格式应为 YYYY-MM-DD')
    let stats
    try { stats = await ensureDailyStats(dataDir, settings, { today: dayKey(), now: Date.now(), persist: false }) } catch { stats = await readDailyStats(dataDir) }
    const experimentStore = await readExperimentStore(dataDir)
    const language = lang === 'en' ? 'en' : 'zh'
    const p = buildPortrait({ days: stats.days, experimentsStore: experimentStore, endDate, window: win.key, lang: language })
    const narrative = await readPortraitNarrative(dataDir, win.key, endDate, language)
    const goalStore = await readGoals(dataDir)
    const reviewStore = await readSelfReviews(dataDir)
    return {
      ...p, generatedAt: Date.now(), narrative,
      goals: goalStore.items,
      selfReview: reviewForDate(reviewStore, endDate),
      selfReviews: reviewsInWindow(reviewStore, p.startDate, p.endDate),
    }
  }

  async function goals_() {
    const store = await readGoals(dataDir)
    return { ok: true, goals: store.items }
  }

  async function addGoalApi({ text } = {}) {
    return withFileLock(pathsOf(dataDir).goalsFile, async () => {
      const res = addGoal(await readGoals(dataDir), { text })
      if (!res.ok) throw httpError(400, res.error)
      const saved = await writeGoals(dataDir, res.store)
      return { ok: true, goal: res.item, goals: saved.items }
    })
  }

  async function setGoalStatusApi({ id, status } = {}) {
    return withFileLock(pathsOf(dataDir).goalsFile, async () => {
      const res = setGoalStatus(await readGoals(dataDir), { id, status })
      if (!res.ok) throw httpError(400, res.error)
      const saved = await writeGoals(dataDir, res.store)
      return { ok: true, goal: res.item, goals: saved.items }
    })
  }

  async function removeGoalApi({ id } = {}) {
    return withFileLock(pathsOf(dataDir).goalsFile, async () => {
      const res = removeGoal(await readGoals(dataDir), { id })
      if (!res.ok) throw httpError(400, res.error)
      const saved = await writeGoals(dataDir, res.store)
      return { ok: true, goals: saved.items }
    })
  }

  async function getSelfReview({ date } = {}) {
    const d = isValidDate(date) ? date : dayKey()
    const store = await readSelfReviews(dataDir)
    return { ok: true, weekStart: weekStartOf(d), review: reviewForDate(store, d) }
  }

  async function saveSelfReview({ date, energy, satisfaction, note } = {}) {
    const d = isValidDate(date) ? date : dayKey()
    return withFileLock(pathsOf(dataDir).selfReviewsFile, async () => {
      const res = setSelfReview(await readSelfReviews(dataDir), { date: d, energy, satisfaction, note })
      if (!res.ok) throw httpError(400, res.error)
      await writeSelfReviews(dataDir, res.store)
      return { ok: true, weekStart: res.weekStart, review: res.review }
    })
  }

  /**
   * Manually generate an optional AI narrative. The host callback receives ONLY the AI-safe
   * portrait (buildAiPortrait: no titles/private-category time) and the result is cached locally.
   */
  async function generatePortraitNarrative({ end, window, lang } = {}) {
    const config = getConfig?.() || {}
    const { settings } = await readEffectiveSettings(dataDir, config)
    const win = normalizePortraitWindow(window)
    if (!win) throw httpError(400, "window 只能是 'week' 或 'month'")
    const endDate = end === undefined || end === null || end === '' ? dayKey() : String(end)
    if (!isValidDate(endDate)) throw httpError(400, '日期格式应为 YYYY-MM-DD')
    try { await ensureDailyStats(dataDir, settings, { today: dayKey(), now: Date.now() }) } catch { /* snapshots are best-effort */ }
    const stats = await readDailyStats(dataDir)
    const experimentStore = await readExperimentStore(dataDir)
    const aiPortrait = buildAiPortrait({ days: stats.days, experimentsStore: experimentStore, endDate, window: win.key })
    if (!(aiPortrait.coverage.daysWithData > 0)) throw httpError(400, '所选区间没有可用的每日快照数据，无法生成画像叙述')
    if (typeof runPortraitNarrative !== 'function') throw httpError(503, '宿主未提供画像叙述服务，无法生成')
    const goalStore = await readGoals(dataDir)
    const reviewStore = await readSelfReviews(dataDir)
    const language = lang === 'en' ? 'en' : 'zh'
    const reflection = redactDeep({
      goals: goalStore.items.filter((g) => g.status === 'active').map((g) => ({ text: g.text })),
      completedGoalCount: goalStore.items.filter((g) => g.status === 'done').length,
      selfReview: reviewForDate(reviewStore, endDate),
      selfReviews: reviewsInWindow(reviewStore, aiPortrait.startDate, aiPortrait.endDate),
    }, settings.redactPatterns)
    let res
    try {
      res = await runPortraitNarrative({ portrait: redactDeep(aiPortrait, settings.redactPatterns), window: win.key, endDate, reflection, lang: language })
    } catch (error) {
      if (error && error.status) throw error
      throw httpError(502, '生成画像叙述失败：' + String((error && error.message) || error).slice(0, 300))
    }
    const text = String((res && res.text) || '').trim()
    if (!text) throw httpError(502, '模型未返回有效的画像叙述')
    const narrative = await writePortraitNarrative(dataDir, {
      window: win.key, endDate, text, lang: language,
      provider: res.provider || '', model: res.model || '', coverage: aiPortrait.coverage,
    })
    return { ok: true, narrative }
  }

  async function reportFeedback({ date } = {}) {
    const d = isValidDate(date) ? date : dayKey()
    return { ok: true, date: d, feedback: await readReportFeedback(dataDir, d) }
  }

  async function saveReportFeedback({ date, rating, reasons } = {}) {
    const d = isValidDate(date) ? date : dayKey()
    const res = await saveReportFeedbackStore(dataDir, { date: d, rating, reasons })
    if (!res.ok) throw httpError(400, res.error)
    return res
  }

  async function backupExport({ passphrase } = {}) {
    const res = await exportEncryptedBackup(dataDir, passphrase)
    if (!res.ok) throw httpError(400, res.error)
    return res
  }

  async function backupImport({ passphrase, backup } = {}) {
    const res = await importEncryptedBackup(dataDir, backup, passphrase)
    if (!res.ok) throw httpError(400, res.error)
    return res
  }

  /** User-triggered only: asks npm registry whether a newer version exists. No background checks. */
  async function checkUpdate() {
    const current = String(runtime.appVersion || '')
    try {
      const res = await fetch('https://registry.npmjs.org/dsh-daylens/latest', { signal: AbortSignal.timeout(8000), headers: { accept: 'application/json' } })
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const body = await res.json()
      const latest = String(body.version || '')
      const nums = (v) => String(v).split('.').map((x) => parseInt(x, 10) || 0)
      const a = nums(latest); const b = nums(current)
      let newer = false
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        if ((a[i] || 0) !== (b[i] || 0)) { newer = (a[i] || 0) > (b[i] || 0); break }
      }
      return { ok: true, current, latest, updateAvailable: Boolean(latest && newer) }
    } catch (error) {
      throw httpError(502, '检查更新失败：' + String((error && error.message) || error).slice(0, 160))
    }
  }

  return {
    overview, updateSettings, analyze, preview, testReminder, adoptExperiment, resolveExperiment,
    previewCategoryRules, clearRaw, clearDerived, clearAllData, exportData, search, portrait, generatePortraitNarrative,
    goals: goals_, addGoal: addGoalApi, setGoalStatus: setGoalStatusApi, removeGoal: removeGoalApi,
    getSelfReview, saveSelfReview,
    reportFeedback, saveReportFeedback,
    backupExport, backupImport,
    checkUpdate,
  }
}

export function registerHabitRoutes(webServer, api, report = {}) {
  report.attempts = []
  report.disposers = 0
  if (!webServer || typeof webServer.register !== 'function') {
    report.ok = false
    report.reason = 'webServer-unavailable'
    return { ok: false, report, disposers: [] }
  }
  const disposers = []

  async function handler(req, res) {
    const verdict = guardHabitRequest(req)
    if (!verdict.ok) return sendJson(res, verdict.status, { ok: false, error: verdict.error })
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1')
      const tail = url.pathname.slice('/dsh-habit/api'.length).replace(/^\/+/, '')
      const method = String(req.method || 'GET').toUpperCase()
      if (tail === 'overview' && (method === 'GET' || method === 'HEAD')) {
        return sendJson(res, 200, await api.overview(url.searchParams.get('date') || undefined))
      }
      if (tail === 'preview' && (method === 'GET' || method === 'HEAD')) {
        return sendJson(res, 200, await api.preview(url.searchParams.get('date') || undefined))
      }
      if (tail === 'settings' && method === 'POST') {
        const body = await readBody(req)
        return sendJson(res, 200, await api.updateSettings(body))
      }
      if (tail === 'analyze' && method === 'POST') {
        const body = await readBody(req)
        return sendJson(res, 200, await api.analyze({ date: body.date, force: body.force }))
      }
      if (tail === 'reminders/test' && method === 'POST') {
        await readBody(req)
        return sendJson(res, 200, await api.testReminder())
      }
      if (tail === 'experiments/adopt' && method === 'POST') {
        const body = await readBody(req)
        return sendJson(res, 200, await api.adoptExperiment(body))
      }
      if (tail === 'experiments/resolve' && method === 'POST') {
        const body = await readBody(req)
        return sendJson(res, 200, await api.resolveExperiment(body))
      }
      if (tail === 'categories/preview' && method === 'POST') {
        const body = await readBody(req)
        return sendJson(res, 200, await api.previewCategoryRules(body))
      }
      if (tail === 'data/clear-raw' && method === 'POST') {
        const body = await readBody(req)
        return sendJson(res, 200, await api.clearRaw(body))
      }
      if (tail === 'data/clear-derived' && method === 'POST') {
        const body = await readBody(req)
        return sendJson(res, 200, await api.clearDerived(body))
      }
      if (tail === 'data/clear-all' && method === 'POST') {
        return sendJson(res, 200, await api.clearAllData())
      }
      if (tail === 'data/export' && (method === 'GET' || method === 'HEAD')) {
        return sendJson(res, 200, await api.exportData(url.searchParams.get('kind') || 'settings', {
          anonymize: url.searchParams.get('anonymize') ?? undefined,
          raw: url.searchParams.get('raw') ?? undefined,
        }))
      }
      if (tail === 'search' && (method === 'GET' || method === 'HEAD')) {
        return sendJson(res, 200, await api.search({ date: url.searchParams.get('date') || undefined, q: url.searchParams.get('q') || '', days: url.searchParams.get('days') || undefined }))
      }
      if (tail === 'portrait' && (method === 'GET' || method === 'HEAD')) {
        return sendJson(res, 200, await api.portrait({ end: url.searchParams.get('end') || undefined, window: url.searchParams.get('window') || undefined, lang: url.searchParams.get('lang') || undefined }))
      }
      if (tail === 'portrait/narrative' && method === 'POST') {
        const body = await readBody(req)
        return sendJson(res, 200, await api.generatePortraitNarrative(body))
      }
      if (tail === 'goals' && (method === 'GET' || method === 'HEAD')) {
        return sendJson(res, 200, await api.goals())
      }
      if (tail === 'goals/add' && method === 'POST') {
        return sendJson(res, 200, await api.addGoal(await readBody(req)))
      }
      if (tail === 'goals/status' && method === 'POST') {
        return sendJson(res, 200, await api.setGoalStatus(await readBody(req)))
      }
      if (tail === 'goals/remove' && method === 'POST') {
        return sendJson(res, 200, await api.removeGoal(await readBody(req)))
      }
      if (tail === 'self-review' && (method === 'GET' || method === 'HEAD')) {
        return sendJson(res, 200, await api.getSelfReview({ date: url.searchParams.get('date') || undefined }))
      }
      if (tail === 'self-review' && method === 'POST') {
        return sendJson(res, 200, await api.saveSelfReview(await readBody(req)))
      }
      if (tail === 'report-feedback' && (method === 'GET' || method === 'HEAD')) {
        return sendJson(res, 200, await api.reportFeedback({ date: url.searchParams.get('date') || undefined }))
      }
      if (tail === 'report-feedback' && method === 'POST') {
        return sendJson(res, 200, await api.saveReportFeedback(await readBody(req)))
      }
      if (tail === 'data/backup-export' && method === 'POST') {
        return sendJson(res, 200, await api.backupExport(await readBody(req)))
      }
      if (tail === 'data/backup-import' && method === 'POST') {
        return sendJson(res, 200, await api.backupImport(await readBody(req)))
      }
      if (tail === 'version-check' && (method === 'GET' || method === 'HEAD')) {
        return sendJson(res, 200, await api.checkUpdate())
      }
      return sendJson(res, 404, { ok: false, error: 'unknown dsh-habit endpoint' })
    } catch (error) {
      if (res.headersSent) return
      const status = Number(error?.status) || 500
      return sendJson(res, status, { ok: false, error: String(error?.message || error).slice(0, 500) })
    }
  }

  try {
    disposers.push(webServer.register({ kind: 'prefix', path: '/dsh-habit/api', handler }))
    report.attempts.push({ kind: 'prefix', path: '/dsh-habit/api', ok: true })
    report.ok = true
    report.reason = 'registered'
  } catch (error) {
    report.attempts.push({ kind: 'prefix', path: '/dsh-habit/api', ok: false, error: String(error?.message || error) })
    report.ok = false
    report.reason = 'register-failed'
  }
  report.disposers = disposers.length
  return { ok: report.ok, report, disposers }
}
