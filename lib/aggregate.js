/** Pure aggregation, exclusion and redaction over foreground-window samples. */
import { formatLocalTime } from './dates.js'
import { compileCategories, classifyWindow } from './categories.js'
import { compilePrivacyRules, applyCompiledPrivacyRules } from './privacy.js'
import { buildAliasMap } from './aliases.js'
import { compileProjectRules, classifyProject } from './projects.js'

export function normalizeAppKey(app) {
  return String(app ?? '').trim().toLowerCase().replace(/\.exe$/i, '')
}

function includesCI(haystack, needle) {
  return String(haystack ?? '').toLowerCase().includes(String(needle ?? '').toLowerCase())
}

/** Exclusion lists: app names match normalized (case-insens, optional .exe); keywords match title substring. */
export function isExcluded(sample, settings = {}) {
  const appKey = normalizeAppKey(sample.app)
  const apps = Array.isArray(settings.excludeApps) ? settings.excludeApps : []
  for (const a of apps) {
    if (normalizeAppKey(a) === appKey && appKey.length > 0) return true
  }
  const kws = Array.isArray(settings.excludeTitleKeywords) ? settings.excludeTitleKeywords : []
  for (const k of kws) {
    const kw = String(k ?? '').trim()
    if (kw && includesCI(sample.title, kw)) return true
  }
  return false
}

/**
 * Redact a text before it leaves the machine.
 * - URLs: drop query and fragment
 * - emails -> [email]
 * - long token-like runs (>=16 chars containing a digit) -> [token]
 * - extra user patterns (regex strings, invalid ones ignored)
 */
export function redactText(text, extraPatterns = []) {
  let s = String(text ?? '')
  if (!s) return ''
  // URLs with query/fragment: keep scheme://host/path only
  s = s.replace(/https?:\/\/[^\s<>"']+/gi, (url) => {
    try {
      const u = new URL(url)
      return `${u.protocol}//${u.host}${u.pathname}`
    } catch {
      return url.replace(/[?#].*$/, '')
    }
  })
  s = s.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]')
  s = s.replace(/\b(?=[A-Za-z0-9_-]{16,}\b)(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{16,}\b/g, '[token]')
  // Windows user-profile paths can reveal the local account name even without a title token.
  s = s.replace(/\b[A-Za-z]:\\Users\\[^\\\s]+/gi, '[path]')
  if (Array.isArray(extraPatterns)) {
    for (const pattern of extraPatterns) {
      if (typeof pattern !== 'string' || !pattern) continue
      try {
        const re = new RegExp(pattern, 'gi')
        s = s.replace(re, '[redacted]')
      } catch {
        /* invalid user pattern ignored */
      }
    }
  }
  return s
}

export function redactTitle(title, extraPatterns = []) {
  const s = redactText(title, extraPatterns)
  return s.replace(/\s+/g, ' ').trim()
}

/**
 * Normalize volatile window-title decorations before aggregation/display (raw samples stay untouched).
 * Borrowed from ActivityWatch aw_transform/simplify.py: leading "●"/"*" unsaved markers, leading
 * "(3)" unread counters and FPS counters otherwise fragment segments whenever they tick.
 */
export function normalizeTitle(title) {
  let s = String(title ?? '').replace(/\s+/g, ' ').trim()
  if (s.length > 1000) s = s.slice(0, 1000)
  if (!s) return ''
  s = s.replace(/^(?:[●*]\s*)+/, '')
  s = s.replace(/^(?:\(\d+\)\s*)+/, '')
  s = s.replace(/\bFPS:\s*\d+(?:\.\d+)?/g, 'FPS: ...')
  return s.trim()
}

function roundMs(ms) {
  return Math.max(0, Math.round(ms / 1000) * 1000)
}

function formatPeriod(startMs, endMs) {
  return `${formatLocalTime(startMs)}–${formatLocalTime(endMs)}`
}

/** Valid, non-excluded samples plus the excluded count. Also reused by local activity search. */
export function prepareItems(samples, settings) {
  let excludedSampleCount = 0
  const items = []
  const rawList = Array.isArray(samples) ? samples : []
  const compiledPrivacy = compilePrivacyRules(settings.privacyRules)
  const aliasMap = buildAliasMap(settings.appAliases)
  for (const sample of rawList) {
    if (!sample || typeof sample !== 'object') continue
    const t = Number(sample.t)
    if (!Number.isFinite(t)) continue
    if (typeof sample.app !== 'string' || typeof sample.title !== 'string') continue
    // Legacy drop lists run on the original values first; privacy rules then drop or redact.
    if (isExcluded(sample, settings)) {
      excludedSampleCount += 1
      continue
    }
    let app = sample.app
    let title = sample.title
    if (compiledPrivacy.length > 0) {
      const transformed = applyCompiledPrivacyRules(compiledPrivacy, app, title)
      if (transformed === null) {
        excludedSampleCount += 1
        continue
      }
      app = transformed.app
      title = transformed.title
    }
    // Display aliases are applied after exclusion/privacy rules (which see the original process name).
    if (aliasMap.size > 0) {
      const alias = aliasMap.get(normalizeAppKey(app))
      if (alias) app = alias
    }
    items.push({
      t,
      app,
      title,
      idle: sample.idle === true,
      idleSince: Number.isFinite(Number(sample.idleSince)) && sample.idleSince !== null && sample.idleSince !== undefined
        ? Number(sample.idleSince)
        : null,
    })
  }
  return { items, excludedSampleCount }
}

/**
 * Effective active milliseconds per item.
 * Each non-idle sample counts one sample interval of active time. An idle sample may carry
 * `idleSince`: the effective start of the away period (last input for idle-triggered AFK,
 * lock detection for lock-triggered AFK). Active samples between idleSince and the detection
 * sample are reclassified as idle so the idle-threshold tail is not counted as active.
 * Samples without idleSince keep the legacy behaviour (no retroactive trimming).
 */
export function computeEffectiveActiveMs(items, intervalMs, enabled) {
  const eff = new Array(items.length).fill(0)
  for (let i = 0; i < items.length; i += 1) {
    if (!items[i].idle) eff[i] = intervalMs
  }
  if (!enabled) return eff
  for (let i = 0; i < items.length; i += 1) {
    const idleSample = items[i]
    if (!idleSample.idle) continue
    const prev = i > 0 ? items[i - 1] : null
    if (prev && prev.idle) continue // only the first idle sample of a run carries the boundary
    if (idleSample.idleSince === null) continue
    const boundary = Math.min(idleSample.idleSince, idleSample.t)
    for (let j = i - 1; j >= 0; j -= 1) {
      const p = items[j]
      if (p.idle) break
      const nextT = j + 1 < items.length ? items[j + 1].t : idleSample.t
      if (nextT - p.t > intervalMs * 1.5) break // gap: do not reach across unrecorded time
      const start = p.t
      const end = p.t + intervalMs
      const effEnd = Math.min(end, Math.max(start, boundary))
      eff[j] = Math.max(0, effEnd - start)
      if (start <= boundary) break
    }
  }
  return eff
}

/**
 * Aggregate one day's samples. Each non-idle sample counts one sample interval of active time
 * (minus any idle tail backdated via idleSince); idle samples count idle time.
 * Gaps (sleep / collector stopped / excluded intervals) are never estimated as usage.
 */
/** Split a time span at local hour boundaries so samples crossing :00 and DST changes are attributed correctly. */
function addHourlySpan(hourly, startMs, durationMs, field) {
  let remaining = Math.max(0, Number(durationMs) || 0)
  let cursor = Number(startMs) || 0
  let guard = 0
  while (remaining > 0.5 && guard < 72) {
    guard += 1
    const d = new Date(cursor)
    const next = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1, 0, 0, 0).getTime()
    let chunk = next > cursor ? Math.min(remaining, next - cursor) : remaining
    if (!(chunk > 0)) chunk = remaining
    const h = d.getHours()
    if (hourly[h]) hourly[h][field] += chunk
    cursor += chunk
    remaining -= chunk
  }
}

export function aggregateSamples(samples, options = {}) {
  const { date = '', settings = {} } = options
  const intervalMs = Math.max(1000, Number(options.sampleIntervalMs ?? settings.sampleIntervalMs ?? 5000) || 5000)
  // `prepared: true` lets callers (AI privacy filter / research export) reuse already
  // exclusion+privacy+alias-transformed items without double-applying aliases or rules.
  const { items, excludedSampleCount } = options.prepared === true
    ? { items: Array.isArray(samples) ? samples : [], excludedSampleCount: Number(options.preparedExcludedSampleCount) || 0 }
    : prepareItems(samples, settings)
  const effMs = computeEffectiveActiveMs(items, intervalMs, options.backdateIdle !== false)
  const compiledCategories = compileCategories(settings.categories)
  const categoryStats = new Map()
  const classifyCache = new Map()
  const uncategorizedAppStats = new Map()
  const compiledProjects = compileProjectRules(settings.projectRules)
  const projectStats = new Map()
  const projectCache = new Map()

  let activeMs = 0
  let idleMs = 0
  let sampleCount = 0
  let idleSampleCount = 0
  let switches = 0
  const appStats = new Map()
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, activeMs: 0, idleMs: 0, switches: 0 }))
  const segments = []
  const blocks = []
  let currentSegment = null
  let currentBlock = null
  let prevActive = null
  let firstActiveAt = null
  let lastActiveAt = null

  for (let i = 0; i < items.length; i += 1) {
    const sample = items[i]
    const t = sample.t
    const hour = new Date(t).getHours()
    if (sample.idle === true) {
      idleMs += intervalMs
      idleSampleCount += 1
      addHourlySpan(hourly, t, intervalMs, 'idleMs')
      currentSegment = null
      currentBlock = null
      prevActive = null
      continue
    }
    const eff = effMs[i]
    if (eff <= 0) {
      // Active sample fully reclassified as idle by idleSince backdating.
      idleMs += intervalMs
      idleSampleCount += 1
      addHourlySpan(hourly, t, intervalMs, 'idleMs')
      currentSegment = null
      currentBlock = null
      prevActive = null
      continue
    }
    const partialIdleMs = intervalMs - eff
    if (partialIdleMs > 0) {
      idleMs += partialIdleMs
      addHourlySpan(hourly, t + eff, partialIdleMs, 'idleMs')
    }
    sampleCount += 1
    activeMs += eff
    if (firstActiveAt === null) firstActiveAt = t
    lastActiveAt = t
    addHourlySpan(hourly, t, eff, 'activeMs')

    const appKey = normalizeAppKey(sample.app)
    const appName = String(sample.app || '').trim() || '(unknown)'
    const title = normalizeTitle(sample.title)
    let stat = appStats.get(appKey)
    if (!stat) {
      stat = { app: appName, activeMs: 0, samples: 0, titles: new Set() }
      appStats.set(appKey, stat)
    }
    stat.activeMs += eff
    stat.samples += 1
    if (title) stat.titles.add(title)

    // Local deterministic category (hierarchical regex rules; Uncategorized when no rule matches).
    const cacheKey = appName + '\u0000' + title
    let cat = classifyCache.get(cacheKey)
    if (!cat) {
      cat = classifyWindow(compiledCategories, appName, title)
      classifyCache.set(cacheKey, cat)
    }
    let cstat = categoryStats.get(cat.name)
    if (!cstat) {
      cstat = { name: cat.name, path: cat.path, private: cat.private, uncategorized: cat.uncategorized, activeMs: 0 }
      categoryStats.set(cat.name, cstat)
    }
    cstat.activeMs += eff

    // Detailed breakdown for the local "uncategorized Top apps" classification workbench.
    if (cat.uncategorized) {
      let ust = uncategorizedAppStats.get(appKey)
      if (!ust) {
        ust = { app: appName, activeMs: 0, titles: new Map() }
        uncategorizedAppStats.set(appKey, ust)
      }
      ust.activeMs += eff
      ust.titles.set(title, (ust.titles.get(title) || 0) + eff)
    }

    // Explicit project dimension: rules over app/title; no match → 未归属项目.
    let prj = projectCache.get(cacheKey)
    if (!prj) {
      prj = classifyProject(compiledProjects, appName, title)
      projectCache.set(cacheKey, prj)
    }
    let pstat = projectStats.get(prj.name)
    if (!pstat) {
      pstat = { name: prj.name, unassigned: prj.unassigned, activeMs: 0 }
      projectStats.set(prj.name, pstat)
    }
    pstat.activeMs += eff

    const contiguous = prevActive !== null && (t - prevActive.t) <= intervalMs * 1.5
    if (contiguous && prevActive.appKey !== appKey) {
      switches += 1
      if (hourly[hour]) hourly[hour].switches += 1
    }

    // Merge consecutive samples with the same app + title into a segment.
    if (currentSegment && currentSegment.appKey === appKey && currentSegment.title === title && (t - currentSegment.lastT) <= intervalMs * 1.5) {
      currentSegment.end = t + eff
      currentSegment.activeMs += eff
      currentSegment.lastT = t
    } else {
      currentSegment = { appKey, app: appName, title, project: prj.name, start: t, end: t + eff, activeMs: eff, lastT: t }
      segments.push(currentSegment)
    }

    // Focus blocks: contiguous active time within the same app (title may change).
    if (currentBlock && currentBlock.appKey === appKey && (t - currentBlock.lastT) <= intervalMs * 1.5) {
      currentBlock.end = t + eff
      currentBlock.activeMs += eff
      currentBlock.lastT = t
    } else {
      currentBlock = { appKey, app: appName, start: t, end: t + eff, activeMs: eff, lastT: t }
      blocks.push(currentBlock)
    }
    prevActive = { t, appKey }
  }

  const apps = [...appStats.values()]
    .map((a) => ({ app: a.app, activeMs: roundMs(a.activeMs), share: activeMs > 0 ? a.activeMs / activeMs : 0, titleCount: a.titles.size }))
    .sort((a, b) => b.activeMs - a.activeMs)
  const categories = [...categoryStats.values()]
    .map((c) => ({ ...c, activeMs: roundMs(c.activeMs), share: activeMs > 0 ? c.activeMs / activeMs : 0 }))
    .sort((a, b) => b.activeMs - a.activeMs)
  const uncategorizedApps = [...uncategorizedAppStats.values()]
    .map((u) => ({
      app: u.app,
      activeMs: roundMs(u.activeMs),
      share: activeMs > 0 ? Math.round((u.activeMs / activeMs) * 1000) / 1000 : 0,
      titleCount: u.titles.size,
      topTitles: [...u.titles.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, 3)
        .map(([title, ms]) => ({ title, activeMs: roundMs(ms) })),
    }))
    .sort((a, b) => b.activeMs - a.activeMs)
    .slice(0, 20)
  const projects = [...projectStats.values()]
    .map((p) => ({ name: p.name, activeMs: roundMs(p.activeMs), share: activeMs > 0 ? Math.round((p.activeMs / activeMs) * 1000) / 1000 : 0, unassigned: p.unassigned === true }))
    .sort((a, b) => b.activeMs - a.activeMs || String(a.name).localeCompare(String(b.name)))

  const publicHourly = hourly.map((h) => ({ hour: h.hour, activeMs: roundMs(h.activeMs), idleMs: roundMs(h.idleMs), switches: h.switches }))

  const sortedBlocks = [...blocks].sort((a, b) => b.activeMs - a.activeMs || a.start - b.start)
  const focusBlocks = sortedBlocks
    .slice(0, 5)
    .map((b) => ({ start: b.start, end: b.end, app: b.app, activeMs: roundMs(b.activeMs), period: formatPeriod(b.start, b.end) }))

  const sortedSegments = [...segments].sort((a, b) => b.activeMs - a.activeMs || a.start - b.start)
  const topSegments = sortedSegments.slice(0, 12).map((s) => ({
    start: s.start, end: s.end, app: s.app, title: s.title, project: s.project, activeMs: roundMs(s.activeMs), period: formatPeriod(s.start, s.end),
  }))
  const timeline = [...segments]
    .sort((a, b) => a.start - b.start)
    .slice(0, 400)
    .map((s) => ({ start: s.start, end: s.end, app: s.app, title: s.title, project: s.project, activeMs: roundMs(s.activeMs), period: formatPeriod(s.start, s.end) }))

  const busiestHour = publicHourly.reduce((best, h) => (h.activeMs > (best?.activeMs ?? 0) ? h : best), null)
  const mostSwitchedHour = publicHourly.reduce((best, h) => (h.switches > (best?.switches ?? 0) ? h : best), null)
  const blockCount = blocks.length
  const blockDurations = blocks.map((b) => b.activeMs).sort((a, b) => a - b)
  let medianBlockMs = 0
  if (blockDurations.length > 0) {
    const mid = Math.floor(blockDurations.length / 2)
    medianBlockMs = blockDurations.length % 2 === 1 ? blockDurations[mid] : (blockDurations[mid - 1] + blockDurations[mid]) / 2
  }

  return {
    date,
    activeMs: roundMs(activeMs),
    idleMs: roundMs(idleMs),
    trackedMs: roundMs(activeMs + idleMs),
    sampleCount,
    idleSampleCount,
    excludedSampleCount,
    switches,
    apps,
    categories,
    projects,
    uncategorizedApps,
    hourly: publicHourly,
    focusBlocks,
    topSegments,
    timeline,
    blockCount,
    averageBlockMs: blockCount > 0 ? roundMs(activeMs / blockCount) : 0,
    medianBlockMs: roundMs(medianBlockMs),
    segmentCount: segments.length,
    segmentTotalMs: roundMs(segments.reduce((sum, s) => sum + s.activeMs, 0)),
    busiestHour: busiestHour && busiestHour.activeMs > 0 ? busiestHour : null,
    mostSwitchedHour: mostSwitchedHour && mostSwitchedHour.switches > 0 ? mostSwitchedHour : null,
    firstActiveAt,
    lastActiveAt,
    isEmpty: activeMs === 0,
  }
}

function redactStrings(value, patterns) {
  if (!Array.isArray(patterns) || patterns.length === 0) return value
  if (typeof value === 'string') return redactText(value, patterns)
  if (Array.isArray(value)) return value.map((v) => redactStrings(v, patterns))
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) out[k] = redactStrings(v, patterns)
    return out
  }
  return value
}

/** Build the structure sent to the language model from an already privacy-filtered aggregation. */
export function buildAiPayload(date, agg, settings = {}, extras = {}) {
  const minutes = (ms) => Math.round((Number(ms) || 0) / 6000) / 10
  const patterns = Array.isArray(settings.redactPatterns) ? settings.redactPatterns : []
  const titleMode = settings.aiTitleMode === 'none' ? 'none' : 'redacted'
  const full = extras.full || agg
  const withheldMs = Math.max(0, Number(extras.withheldMs) || 0)
  const allApps = Array.isArray(agg.apps) ? agg.apps : []
  const topApps = allApps.slice(0, 10)
  const otherAppMs = allApps.slice(10).reduce((sum, a) => sum + (Number(a.activeMs) || 0), 0)
  const allCategories = (Array.isArray(agg.categories) ? agg.categories : []).filter((c) => !c.private)
  const topCategories = allCategories.slice(0, 8)
  const otherCategoryMs = allCategories.slice(8).reduce((sum, c) => sum + (Number(c.activeMs) || 0), 0)
  const topSegs = Array.isArray(agg.topSegments) ? agg.topSegments.slice(0, 12) : []
  const otherSegmentMs = Math.max(0, (Number(agg.segmentTotalMs) || 0) - topSegs.reduce((sum, s) => sum + (Number(s.activeMs) || 0), 0))
  const fullTrackedMs = Number(full.trackedMs) || 0
  const fullActiveMs = Number(full.activeMs) || 0
  return {
    date,
    unit: 'minutes',
    activeMinutes: minutes(agg.activeMs),
    idleMinutes: minutes(agg.idleMs),
    coverage: {
      trackedMinutes: minutes(fullTrackedMs),
      activeMinutes: minutes(fullActiveMs),
      exportedMinutes: minutes(agg.activeMs),
      activeShare: fullTrackedMs > 0 ? Math.round((fullActiveMs / fullTrackedMs) * 100) / 100 : null,
      exportedShare: fullActiveMs > 0 ? Math.round((Number(agg.activeMs) / fullActiveMs) * 100) / 100 : 0,
    },
    privacy: {
      titleMode,
      withheldMinutes: minutes(withheldMs),
      withheldShare: fullActiveMs > 0 ? Math.round((withheldMs / fullActiveMs) * 100) / 100 : 0,
      excludedUncategorized: settings.aiExcludeUncategorized === true,
    },
    appSwitchCount: agg.switches,
    averageFocusBlockMinutes: minutes(agg.averageBlockMs),
    medianFocusBlockMinutes: minutes(agg.medianBlockMs ?? agg.averageBlockMs ?? 0),
    longestFocusBlocks: (agg.focusBlocks || []).map((b) => ({
      period: b.period, app: redactText(b.app, patterns), minutes: minutes(b.activeMs),
    })),
    apps: topApps.map((a) => ({
      app: redactText(a.app, patterns), minutes: minutes(a.activeMs), sharePct: Math.round((a.share || 0) * 100), titleCount: Number(a.titleCount) || 0,
    })),
    categories: topCategories.map((c) => ({
      name: redactText(c.name, patterns), minutes: minutes(c.activeMs), sharePct: Math.round((c.share || 0) * 100),
    })),
    hourlyActiveMinutes: (agg.hourly || []).map((h) => minutes(h.activeMs)),
    hourlySwitches: (agg.hourly || []).map((h) => h.switches),
    topActivitySegments: topSegs.map((s) => {
      const segment = { period: s.period, app: redactText(s.app, patterns), minutes: minutes(s.activeMs) }
      if (titleMode !== 'none') segment.title = redactTitle(s.title, patterns)
      return segment
    }),
    projects: (Array.isArray(agg.projects) ? agg.projects : []).slice(0, 8).map((p) => ({
      name: redactText(p.name, patterns), minutes: minutes(p.activeMs), sharePct: Math.round((p.share || 0) * 100), unassigned: p.unassigned === true,
    })),
    truncation: {
      apps: { shown: topApps.length, total: allApps.length, otherMinutes: minutes(otherAppMs) },
      categories: { shown: topCategories.length, total: allCategories.length, otherMinutes: minutes(otherCategoryMs) },
      segments: { shown: topSegs.length, total: Number(agg.segmentCount) || topSegs.length, otherMinutes: minutes(otherSegmentMs) },
    },
    // Optional context supplied by the host (numeric-only baseline; adopted experiment feedback).
    baseline: extras.baseline || null,
    experiments: redactStrings(Array.isArray(extras.experiments) ? extras.experiments : [], patterns),
  }
}

/** Human-friendly duration for panel/report: "1 小时 23 分" / "12 分钟" / "40 秒". */
export function formatDuration(ms) {
  const totalSec = Math.max(0, Math.round((Number(ms) || 0) / 1000))
  if (totalSec < 60) return `${totalSec} 秒`
  const totalMin = Math.round(totalSec / 60)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (h === 0) return `${m} 分钟`
  return m === 0 ? `${h} 小时` : `${h} 小时 ${m} 分`
}
