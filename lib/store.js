/** Local persistence: effective settings, overrides, samples, reports, analysis state. */
import { promises as fs } from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { isValidDate, dayKey } from './dates.js'
import { DEFAULT_CATEGORIES, sanitizeCategories } from './categories.js'
import { sanitizePrivacyRules } from './privacy.js'
import { normalizeAppAliases, validateAppAliases } from './aliases.js'
import { sanitizeProjectRules } from './projects.js'
import { isSafeRegexPattern } from './regex-safety.js'
import {
  REMINDER_KEYS, reminderDefaultsFromConfig, normalizeReminderPatch, buildReminderSnapshot,
} from './reminders.js'

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export const DEFAULT_EXCLUDE_APPS = [
  'KeePass', 'KeePassXC', '1Password', 'Bitwarden', 'LastPass', 'Dashlane', 'Keeper',
]
export const DEFAULT_EXCLUDE_TITLE_KEYWORDS = ['InPrivate', '无痕', 'Incognito']

/** Keys a user may change from the panel. */
export const PATCHABLE_KEYS = [
  'enabled', 'autoStart', 'sampleIntervalMs', 'idleThresholdSec', 'analysisTime',
  'autoAnalyze', 'aiEnabled', 'onboardingDone', 'excludeApps', 'excludeTitleKeywords', 'rawKeepDays', 'redactLocalReports',
  'categories', 'projectRules', 'aiTitleMode', 'aiExcludeUncategorized', 'privacyRules', 'pauseUntil', 'appAliases', 'agentToolsEnabled',
  ...REMINDER_KEYS,
]

export function expandHome(input) {
  if (typeof input !== 'string' || input === '') return ''
  if (input === '~') return os.homedir()
  if (input.startsWith('~/') || input.startsWith('~\\')) return path.join(os.homedir(), input.slice(2))
  return input
}

export function resolveDataDir(configDataDir) {
  if (typeof configDataDir === 'string' && configDataDir.trim()) return path.resolve(expandHome(configDataDir.trim()))
  if (process.env.DSH_HABIT_DIR) return path.resolve(expandHome(process.env.DSH_HABIT_DIR))
  const dshHome = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return path.join(dshHome, 'dsh-habit')
}

function clampInt(value, min, max, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}

export function normalizeStringList(value, fallback) {
  if (value === undefined || value === null) return [...fallback]
  if (!Array.isArray(value)) return [...fallback]
  const out = []
  for (const item of value) {
    const s = String(item ?? '').trim()
    if (s && !out.includes(s)) out.push(s)
  }
  return out
}

function validTimeOr(value, fallback) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? '').trim())
  if (!m) return fallback
  const h = Number(m[1]); const min = Number(m[2])
  if (h > 23 || min > 59) return fallback
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}

/** Defaults come from the cordis config row; values are coerced to safe ranges. */
export function defaultsFromConfig(config = {}) {
  const c = config && typeof config === 'object' ? config : {}
  // The config form materializes omitted arrays as [], so an empty array cannot mean "explicitly none".
  // Built-in privacy exclusions stay on by default and config lists are added to them; set
  // useDefaultExclusions:false to start from an empty list instead. Panel overrides replace the list.
  const useDefaultExclusions = c.useDefaultExclusions !== false
  const cfgApps = normalizeStringList(c.excludeApps, [])
  const cfgKws = normalizeStringList(c.excludeTitleKeywords, [])
  const excludeApps = [...new Set(useDefaultExclusions ? [...DEFAULT_EXCLUDE_APPS, ...cfgApps] : cfgApps)]
  const excludeTitleKeywords = [...new Set(useDefaultExclusions ? [...DEFAULT_EXCLUDE_TITLE_KEYWORDS, ...cfgKws] : cfgKws)]
  // Same pattern as exclusions: Schema materializes omitted arrays as []; built-in category presets stay on
  // unless useDefaultCategories is false. Panel overrides replace the whole list.
  const useDefaultCategories = c.useDefaultCategories !== false
  const cfgCategories = sanitizeCategories(Array.isArray(c.categories) ? c.categories : []).rules
  let mergedCategories = cfgCategories
  if (useDefaultCategories) {
    const seen = new Set()
    mergedCategories = [...DEFAULT_CATEGORIES, ...cfgCategories].filter((rule) => {
      const key = rule.name + '\u0000' + rule.regex
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }
  const categories = sanitizeCategories(mergedCategories).rules
  return {
    enabled: c.enabled !== false,
    autoStart: c.autoStart !== false,
    sampleIntervalMs: clampInt(c.sampleIntervalMs, 1000, 60000, 5000),
    idleThresholdSec: clampInt(c.idleThresholdSec, 30, 7200, 300),
    analysisTime: validTimeOr(c.analysisTime, '22:00'),
    // Safe-by-default for fresh installs: no automatic LLM egress until the user opts in.
    // Existing users' explicit overrides keep their chosen value.
    autoAnalyze: c.autoAnalyze === true,
    aiEnabled: c.aiEnabled !== false,
    onboardingDone: c.onboardingDone === true,
    excludeApps,
    excludeTitleKeywords,
    rawKeepDays: clampInt(c.rawKeepDays, 0, 365, 14),
    redactLocalReports: c.redactLocalReports !== false,
    redactPatterns: normalizeStringList(c.redactPatterns, []).filter((p) => p.length <= 300 && isSafeRegexPattern(p)).slice(0, 50),
    llmTimeoutSec: clampInt(c.llmTimeoutSec, 15, 600, 150),
    llmMaxRetries: clampInt(c.llmMaxRetries, 0, 5, 2),
    useDefaultCategories,
    categories,
    aiTitleMode: c.aiTitleMode === 'none' ? 'none' : 'redacted',
    aiExcludeUncategorized: c.aiExcludeUncategorized === true,
    privacyRules: sanitizePrivacyRules(Array.isArray(c.privacyRules) ? c.privacyRules : []).rules,
    pauseUntil: Number.isFinite(Number(c.pauseUntil)) && Number(c.pauseUntil) > 0 ? Math.floor(Number(c.pauseUntil)) : 0,
    appAliases: normalizeAppAliases(c.appAliases),
    projectRules: sanitizeProjectRules(Array.isArray(c.projectRules) ? c.projectRules : []).rules,
    agentToolsEnabled: c.agentToolsEnabled === true,
    ...reminderDefaultsFromConfig(c),
  }
}

/** Validate one panel patch. Returns { ok, value } or { ok:false, error }. Never throws. */
export function validatePatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return { ok: false, error: '设置必须是 JSON 对象' }
  const out = {}
  for (const key of Object.keys(patch)) {
    if (!PATCHABLE_KEYS.includes(key)) return { ok: false, error: `未知设置项：${key}` }
    const v = patch[key]
    if (REMINDER_KEYS.includes(key)) {
      const check = normalizeReminderPatch(key, v)
      if (!check.ok) return { ok: false, error: check.error }
      out[key] = check.value
      continue
    }
    if (key === 'pauseUntil') {
      const n = Number(v)
      if (!Number.isFinite(n) || n < 0) return { ok: false, error: 'pauseUntil 必须是非负毫秒时间戳' }
      out.pauseUntil = n === 0 ? 0 : Math.floor(n)
      continue
    }
    if (key === 'appAliases') {
      const check = validateAppAliases(v)
      if (!check.ok) return { ok: false, error: '应用别名无效：' + check.error }
      out.appAliases = check.rules
      continue
    }
    if (key === 'projectRules') {
      const check = sanitizeProjectRules(v)
      if (!check.ok) return { ok: false, error: '项目规则无效：' + check.errors.slice(0, 3).join('；') }
      out.projectRules = check.rules
      continue
    }
    switch (key) {
      case 'enabled':
      case 'autoStart':
      case 'autoAnalyze':
      case 'aiEnabled':
      case 'onboardingDone':
      case 'redactLocalReports':
      case 'agentToolsEnabled':
        if (typeof v !== 'boolean') return { ok: false, error: `${key} 必须是布尔值` }
        out[key] = v
        break
      case 'sampleIntervalMs':
        if (!Number.isFinite(Number(v)) || Number(v) < 1000 || Number(v) > 60000) return { ok: false, error: '采样间隔需在 1000–60000 毫秒之间' }
        out[key] = Math.round(Number(v))
        break
      case 'idleThresholdSec':
        if (!Number.isFinite(Number(v)) || Number(v) < 30 || Number(v) > 7200) return { ok: false, error: '空闲阈值需在 30–7200 秒之间' }
        out[key] = Math.round(Number(v))
        break
      case 'rawKeepDays':
        if (!Number.isFinite(Number(v)) || Number(v) < 0 || Number(v) > 365) return { ok: false, error: '原始数据保留天数需在 0–365 之间' }
        out[key] = Math.round(Number(v))
        break
      case 'analysisTime': {
        const t = validTimeOr(v, null)
        if (!t) return { ok: false, error: '分析时间格式应为 HH:MM' }
        out[key] = t
        break
      }
      case 'excludeApps':
      case 'excludeTitleKeywords': {
        if (!Array.isArray(v)) return { ok: false, error: `${key} 必须是字符串数组` }
        const list = []
        for (const item of v) {
          if (typeof item !== 'string') return { ok: false, error: `${key} 只能包含字符串` }
          const s = item.trim()
          if (s && !list.includes(s)) list.push(s)
          if (list.length > 200) return { ok: false, error: `${key} 最多 200 项` }
        }
        out[key] = list
        break
      }
      case 'categories': {
        const check = sanitizeCategories(v)
        if (!check.ok) return { ok: false, error: '分类规则无效：' + check.errors.slice(0, 3).join('；') }
        out.categories = check.rules
        break
      }
      case 'aiTitleMode': {
        if (v !== 'redacted' && v !== 'none') return { ok: false, error: "aiTitleMode 只能是 'redacted' 或 'none'" }
        out[key] = v
        break
      }
      case 'aiExcludeUncategorized': {
        if (typeof v !== 'boolean') return { ok: false, error: 'aiExcludeUncategorized 必须是布尔值' }
        out[key] = v
        break
      }
      case 'privacyRules': {
        const check = sanitizePrivacyRules(v)
        if (!check.ok) return { ok: false, error: '隐私规则无效：' + check.errors.slice(0, 3).join('；') }
        out.privacyRules = check.rules
        break
      }
      default:
        return { ok: false, error: `未知设置项：${key}` }
    }
  }
  return { ok: true, value: out }
}

export function pathsOf(dataDir) {
  return {
    dataDir,
    rawDir: path.join(dataDir, 'raw'),
    reportsDir: path.join(dataDir, 'reports'),
    stateDir: path.join(dataDir, 'state'),
    settingsFile: path.join(dataDir, 'settings.json'),
    overridesFile: path.join(dataDir, 'overrides.json'),
    analysisStateFile: path.join(dataDir, 'state', 'analysis.json'),
    hostStateFile: path.join(dataDir, 'state', 'host.json'),
    reminderStateFile: path.join(dataDir, 'state', 'reminders.json'),
    toastRequestFile: path.join(dataDir, 'state', 'toast-request.json'),
    egressFile: path.join(dataDir, 'state', 'egress.json'),
    reportFeedbackFile: path.join(dataDir, 'state', 'report-feedback.json'),
    dailyStatsFile: path.join(dataDir, 'state', 'daily-stats.json'),
    experimentsFile: path.join(dataDir, 'state', 'experiments.json'),
    portraitNarrativesFile: path.join(dataDir, 'state', 'portrait-narratives.json'),
    goalsFile: path.join(dataDir, 'state', 'goals.json'),
    selfReviewsFile: path.join(dataDir, 'state', 'self-reviews.json'),
  }
}

export async function ensureDirs(dataDir) {
  const p = pathsOf(dataDir)
  await Promise.all([
    fs.mkdir(p.rawDir, { recursive: true }),
    fs.mkdir(p.reportsDir, { recursive: true }),
    fs.mkdir(p.stateDir, { recursive: true }),
  ])
}

async function quarantineCorruptFile(file) {
  try {
    const backup = `${file}.corrupt-${Date.now()}`
    await fs.rename(file, backup)
    try { console.warn('[dsh-habit] corrupt JSON preserved at', backup) } catch { /* ignore */ }
    return backup
  } catch {
    return null
  }
}

export async function readJsonFile(file, fallback) {
  let text
  try {
    // Tolerate a UTF-8 BOM (files edited/saved by Windows PowerShell 5.1 Set-Content -Encoding UTF8).
    text = await fs.readFile(file, 'utf8')
  } catch (error) {
    if (error && error.code !== 'ENOENT') {
      try { console.warn('[dsh-habit] state read failed; keeping file untouched:', file, error.code || error.message) } catch { /* ignore */ }
    }
    return fallback
  }
  try {
    const data = JSON.parse(text.replace(/^\uFEFF/, ''))
    return data ?? fallback
  } catch {
    // Never silently overwrite a corrupt state file on the next write: keep the bad bytes aside first.
    await quarantineCorruptFile(file)
    return fallback
  }
}

export async function atomicWrite(file, text) {
  await fs.mkdir(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`
  try {
    const handle = await fs.open(tmp, 'w')
    try {
      await handle.writeFile(text, 'utf8')
      try { await handle.sync() } catch { /* fsync is best-effort on some filesystems */ }
    } finally {
      await handle.close()
    }
    await fs.rename(tmp, file)
  } catch (error) {
    try { await fs.unlink(tmp) } catch { /* ignore */ }
    throw error
  }
}

async function writeJson(file, value) {
  await atomicWrite(file, JSON.stringify(value, null, 2) + '\n')
}

// Per-file async mutex: serialize read-modify-write operations without blocking unrelated files.
const fileLocks = new Map()
export function withFileLock(key, fn) {
  const prev = fileLocks.get(key) || Promise.resolve()
  const run = prev.catch(() => {}).then(fn)
  fileLocks.set(key, run.catch(() => {}))
  return run
}

export async function readOverrides(dataDir) {
  const raw = await readJsonFile(pathsOf(dataDir).overridesFile, {})
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const out = {}
  for (const key of PATCHABLE_KEYS) {
    if (Object.prototype.hasOwnProperty.call(raw, key)) {
      const check = validatePatch({ [key]: raw[key] })
      if (check.ok) out[key] = check.value[key]
    }
  }
  return out
}

/** Effective = config defaults overlaid by panel overrides. */
export async function readEffectiveSettings(dataDir, config = {}) {
  const base = defaultsFromConfig(config)
  const overrides = await readOverrides(dataDir)
  return { settings: { ...base, ...overrides }, overrides }
}

/** Write the derived full settings file the collector reads. */
export async function writeEffectiveSnapshot(dataDir, config = {}) {
  const { settings, overrides } = await readEffectiveSettings(dataDir, config)
  const snapshot = {
    enabled: settings.enabled,
    autoStart: settings.autoStart,
    sampleIntervalMs: settings.sampleIntervalMs,
    idleThresholdSec: settings.idleThresholdSec,
    excludeApps: settings.excludeApps,
    excludeTitleKeywords: settings.excludeTitleKeywords,
    privacyRules: settings.privacyRules,
    reminders: buildReminderSnapshot(settings),
    pauseUntil: settings.pauseUntil || 0,
    analysisTime: settings.analysisTime,
    autoAnalyze: settings.autoAnalyze,
    rawKeepDays: settings.rawKeepDays,
    updatedAt: Date.now(),
  }
  await ensureDirs(dataDir)
  await writeJson(pathsOf(dataDir).settingsFile, snapshot)
  return { settings, overrides }
}

export async function updateOverrides(dataDir, patch) {
  const check = validatePatch(patch)
  if (!check.ok) return check
  return withFileLock(pathsOf(dataDir).overridesFile, async () => {
    const overrides = { ...(await readOverrides(dataDir)), ...check.value }
    await ensureDirs(dataDir)
    await writeJson(pathsOf(dataDir).overridesFile, overrides)
    return { ok: true, overrides }
  })
}

export function rawPathFor(dataDir, date) {
  return path.join(pathsOf(dataDir).rawDir, `${date}.jsonl`)
}

function validSample(item) {
  return item && typeof item === 'object'
    && Number.isFinite(Number(item.t))
    && typeof item.app === 'string'
    && typeof item.title === 'string'
    && typeof item.idle === 'boolean'
}

/** Read samples of one local day. Invalid lines are skipped, never fatal. */
export async function readSamples(dataDir, date) {
  if (!isValidDate(date)) return []
  let text
  try {
    text = await fs.readFile(rawPathFor(dataDir, date), 'utf8')
  } catch {
    return []
  }
  const out = []
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const s = line.trim()
    if (!s) continue
    try {
      const item = JSON.parse(s)
      if (!validSample(item)) continue
      const t = Number(item.t)
      const row = { v: 1, t, app: item.app, title: item.title, idle: item.idle }
      // Preserve idleSince (AFK backdating boundary) written by the collector. Ignore invalid/future values.
      const idleSince = Number(item.idleSince)
      if (item.idleSince !== undefined && item.idleSince !== null && Number.isFinite(idleSince) && idleSince > 0 && idleSince <= t) row.idleSince = idleSince
      out.push(row)
    } catch {
      /* skip broken line */
    }
  }
  out.sort((a, b) => a.t - b.t)
  return out
}

export async function listRawDates(dataDir) {
  try {
    const names = await fs.readdir(pathsOf(dataDir).rawDir)
    return names.map((n) => /^(\d{4}-\d{2}-\d{2})\.jsonl$/.exec(n)?.[1]).filter(Boolean)
  } catch {
    return []
  }
}

export async function listReportDates(dataDir) {
  try {
    const names = await fs.readdir(pathsOf(dataDir).reportsDir)
    return names.map((n) => /^(\d{4}-\d{2}-\d{2})\.json$/.exec(n)?.[1]).filter(Boolean)
  } catch {
    return []
  }
}

export async function readReport(dataDir, date) {
  if (!isValidDate(date)) return null
  const p = pathsOf(dataDir)
  const jsonFile = path.join(p.reportsDir, `${date}.json`)
  const mdFile = path.join(p.reportsDir, `${date}.md`)
  let report
  try {
    report = JSON.parse(await fs.readFile(jsonFile, 'utf8'))
  } catch {
    return null
  }
  if (!report || typeof report !== 'object') return null
  let markdown = ''
  try { markdown = await fs.readFile(mdFile, 'utf8') } catch { /* md optional */ }
  return { report, markdown, meta: report.meta || null }
}

export async function writeReport(dataDir, date, { report, markdown, meta }) {
  const p = pathsOf(dataDir)
  await fs.mkdir(p.reportsDir, { recursive: true })
  const payload = { ...report, meta }
  const mdFile = path.join(p.reportsDir, `${date}.md`)
  const jsonFile = path.join(p.reportsDir, `${date}.json`)
  const suffix = `${process.pid}.${Math.random().toString(36).slice(2)}.tmp`
  const mdTmp = `${mdFile}.${suffix}`
  const jsonTmp = `${jsonFile}.${suffix}`
  try {
    // Write both files first, then publish JSON last so readers never see a half-written pair.
    await fs.writeFile(mdTmp, markdown, 'utf8')
    await fs.writeFile(jsonTmp, JSON.stringify(payload, null, 2) + '\n', 'utf8')
    await fs.rename(mdTmp, mdFile)
    await fs.rename(jsonTmp, jsonFile)
  } catch (error) {
    try { await fs.unlink(mdTmp) } catch { /* ignore */ }
    try { await fs.unlink(jsonTmp) } catch { /* ignore */ }
    throw error
  }
}

export async function readAnalysisState(dataDir) {
  const raw = await readJsonFile(pathsOf(dataDir).analysisStateFile, {})
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
}

export async function writeAnalysisState(dataDir, map) {
  await ensureDirs(dataDir)
  await writeJson(pathsOf(dataDir).analysisStateFile, map)
}

/** Last reminder attempt recorded by the collector (best effort). */
export async function readReminderState(dataDir) {
  const raw = await readJsonFile(pathsOf(dataDir).reminderStateFile, {})
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
}

/**
 * Ask the running collector to display a Windows notification on its next sample tick.
 * Used by the panel's "test reminder" button and by the daily-report-complete notification.
 */
export async function queueToastRequest(dataDir, { title, text, kind = 'test' } = {}) {
  await ensureDirs(dataDir)
  const payload = {
    v: 1,
    at: Date.now(),
    title: String(title || ''),
    text: String(text || ''),
    kind: String(kind || 'test'),
  }
  await atomicWrite(pathsOf(dataDir).toastRequestFile, JSON.stringify(payload) + '\n')
  return payload
}

/** Delete raw files strictly older than keepDays days (0 = keep forever). */
/** Raw/report storage usage for the panel's data manager (does not include node_modules etc.). */
export async function storageUsage(dataDir) {
  const p = pathsOf(dataDir)
  const sum = async (dir, pattern) => {
    let files = 0
    let bytes = 0
    try {
      for (const name of await fs.readdir(dir)) {
        if (!pattern.test(name)) continue
        try {
          const st = await fs.stat(path.join(dir, name))
          if (st.isFile()) { files += 1; bytes += st.size }
        } catch { /* skip */ }
      }
    } catch { /* missing dir = empty */ }
    return { files, bytes }
  }
  const [raw, reports] = await Promise.all([sum(p.rawDir, /^\d{4}-\d{2}-\d{2}\.jsonl$/), sum(p.reportsDir, /^(\d{4}-\d{2}-\d{2}\.json|\d{4}-\d{2}-\d{2}\.md)$/)])
  return { rawFiles: raw.files, rawBytes: raw.bytes, reportFiles: reports.files, reportBytes: reports.bytes, totalBytes: raw.bytes + reports.bytes }
}

/**
 * Delete raw JSONL only. scope 'today' removes today's raw file; 'all' removes every raw day.
 * Reports, daily snapshots, settings and reminder/experiment state are never touched.
 */
export async function clearRawData(dataDir, scope = 'today', now = Date.now()) {
  if (scope !== 'today' && scope !== 'all') throw new Error("scope 只能是 'today' 或 'all'")
  const p = pathsOf(dataDir)
  const today = dayKey(now)
  let names = []
  try { names = await fs.readdir(p.rawDir) } catch { return [] }
  const removed = []
  for (const name of names) {
    const m = /^(\d{4}-\d{2}-\d{2})\.jsonl$/.exec(name)
    if (!m) continue
    if (scope === 'today' && m[1] !== today) continue
    try {
      await fs.unlink(path.join(p.rawDir, name))
      removed.push(name)
    } catch { /* skip a file that vanished meanwhile */ }
  }
  return removed
}

/**
 * Delete derived data that is not raw JSONL: daily reports, snapshots, AI narratives,
 * calibration (goals/self-reviews), experiments, and analysis state. Raw records, settings,
 * overrides and collector state are never touched. Scope: all | reports | snapshots | narratives
 * | calibration | experiments.
 */
export async function clearDerivedData(dataDir, scope = 'all') {
  const allowed = ['all', 'reports', 'snapshots', 'narratives', 'calibration', 'experiments']
  if (!allowed.includes(scope)) throw new Error("scope 只能是 'all' | 'reports' | 'snapshots' | 'narratives' | 'calibration' | 'experiments'")
  const p = pathsOf(dataDir)
  const removed = []
  const removeOne = async (file, label) => {
    try { await fs.unlink(file); removed.push(label) } catch (error) { if (error && error.code !== 'ENOENT') throw error }
  }
  if (scope === 'all' || scope === 'reports') {
    let names = []
    try { names = await fs.readdir(p.reportsDir) } catch { names = [] }
    for (const name of names) {
      if (/^\d{4}-\d{2}-\d{2}\.(json|md)$/.test(name)) await removeOne(path.join(p.reportsDir, name), 'report:' + name)
    }
  }
  if (scope === 'all' || scope === 'snapshots') await removeOne(p.dailyStatsFile, 'daily-stats')
  if (scope === 'all') await removeOne(p.egressFile, 'egress-log')
  if (scope === 'all' || scope === 'reports') await removeOne(p.reportFeedbackFile, 'report-feedback')
  if (scope === 'all' || scope === 'narratives') await removeOne(p.portraitNarrativesFile, 'portrait-narratives')
  if (scope === 'all' || scope === 'calibration') {
    await removeOne(p.goalsFile, 'goals')
    await removeOne(p.selfReviewsFile, 'self-reviews')
  }
  if (scope === 'all' || scope === 'experiments') await removeOne(p.experimentsFile, 'experiments')
  if (scope === 'all') await removeOne(p.analysisStateFile, 'analysis-state')
  return removed
}

export async function cleanupRaw(dataDir, keepDays, now = Date.now()) {
  if (!Number.isFinite(Number(keepDays)) || Number(keepDays) <= 0) return []
  const today = dayKey(now)
  const [y, m, d] = today.split('-').map(Number)
  // keepDays counts calendar days including today: 1 = only today, 14 = today + 13 previous days
  const keep = Math.max(1, Math.round(Number(keepDays)))
  const cutoff = dayKey(new Date(y, m - 1, d - (keep - 1)).getTime())
  const dates = await listRawDates(dataDir)
  const removed = []
  for (const date of dates) {
    if (date < cutoff) {
      try {
        await fs.unlink(rawPathFor(dataDir, date))
        removed.push(date)
      } catch { /* ignore */ }
    }
  }
  return removed
}
