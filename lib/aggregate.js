/** Pure aggregation, exclusion and redaction over foreground-window samples. */
import { formatLocalTime } from './dates.js'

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
 * Redact a window title before it leaves the machine (AI payload / markdown report).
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

function roundMs(ms) {
  return Math.max(0, Math.round(ms / 1000) * 1000)
}

function formatPeriod(startMs, endMs) {
  return `${formatLocalTime(startMs)}–${formatLocalTime(endMs)}`
}

/**
 * Aggregate one day's samples. Each non-idle sample counts one sample interval of active time;
 * idle samples count idle time. Gaps (sleep / collector stopped) are never estimated as usage.
 */
export function aggregateSamples(samples, options = {}) {
  const { date = '', settings = {} } = options
  const intervalMs = Math.max(1000, Number(options.sampleIntervalMs ?? settings.sampleIntervalMs ?? 5000) || 5000)
  const list = Array.isArray(samples) ? samples : []
  let activeMs = 0
  let idleMs = 0
  let sampleCount = 0
  let idleSampleCount = 0
  let excludedSampleCount = 0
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

  for (const sample of list) {
    if (!sample || typeof sample !== 'object') continue
    const t = Number(sample.t)
    if (!Number.isFinite(t)) continue
    if (typeof sample.app !== 'string' || typeof sample.title !== 'string') continue
    if (isExcluded(sample, settings)) {
      excludedSampleCount += 1
      currentSegment = null
      currentBlock = null
      prevActive = null
      continue
    }
    const hour = new Date(t).getHours()
    if (sample.idle === true) {
      idleMs += intervalMs
      idleSampleCount += 1
      if (hourly[hour]) hourly[hour].idleMs += intervalMs
      currentSegment = null
      currentBlock = null
      prevActive = null
      continue
    }
    sampleCount += 1
    activeMs += intervalMs
    if (firstActiveAt === null) firstActiveAt = t
    lastActiveAt = t
    if (hourly[hour]) hourly[hour].activeMs += intervalMs

    const appKey = normalizeAppKey(sample.app)
    const appName = String(sample.app || '').trim() || '(unknown)'
    const title = String(sample.title ?? '')
    let stat = appStats.get(appKey)
    if (!stat) {
      stat = { app: appName, activeMs: 0, samples: 0 }
      appStats.set(appKey, stat)
    }
    stat.activeMs += intervalMs
    stat.samples += 1

    const contiguous = prevActive !== null && (t - prevActive.t) <= intervalMs * 1.5
    if (contiguous && prevActive.appKey !== appKey) {
      switches += 1
      if (hourly[hour]) hourly[hour].switches += 1
    }

    // Merge consecutive samples with the same app + title into a segment.
    if (currentSegment && currentSegment.appKey === appKey && currentSegment.title === title && (t - currentSegment.lastT) <= intervalMs * 1.5) {
      currentSegment.end = t + intervalMs
      currentSegment.activeMs += intervalMs
      currentSegment.lastT = t
    } else {
      currentSegment = { appKey, app: appName, title, start: t, end: t + intervalMs, activeMs: intervalMs, lastT: t }
      segments.push(currentSegment)
    }

    // Focus blocks: contiguous active time within the same app (title may change).
    if (currentBlock && currentBlock.appKey === appKey && (t - currentBlock.lastT) <= intervalMs * 1.5) {
      currentBlock.end = t + intervalMs
      currentBlock.activeMs += intervalMs
      currentBlock.lastT = t
    } else {
      currentBlock = { appKey, app: appName, start: t, end: t + intervalMs, activeMs: intervalMs, lastT: t }
      blocks.push(currentBlock)
    }
    prevActive = { t, appKey }
  }

  const apps = [...appStats.values()]
    .map((a) => ({ app: a.app, activeMs: roundMs(a.activeMs), share: activeMs > 0 ? a.activeMs / activeMs : 0 }))
    .sort((a, b) => b.activeMs - a.activeMs)

  const publicHourly = hourly.map((h) => ({ hour: h.hour, activeMs: roundMs(h.activeMs), idleMs: roundMs(h.idleMs), switches: h.switches }))

  const focusBlocks = [...blocks]
    .sort((a, b) => b.activeMs - a.activeMs || a.start - b.start)
    .slice(0, 5)
    .map((b) => ({ start: b.start, end: b.end, app: b.app, activeMs: roundMs(b.activeMs), period: formatPeriod(b.start, b.end) }))

  const sortedSegments = [...segments].sort((a, b) => b.activeMs - a.activeMs || a.start - b.start)
  const topSegments = sortedSegments.slice(0, 12).map((s) => ({
    start: s.start, end: s.end, app: s.app, title: s.title, activeMs: roundMs(s.activeMs), period: formatPeriod(s.start, s.end),
  }))
  const timeline = [...segments]
    .sort((a, b) => a.start - b.start)
    .slice(0, 400)
    .map((s) => ({ start: s.start, end: s.end, app: s.app, title: s.title, activeMs: roundMs(s.activeMs), period: formatPeriod(s.start, s.end) }))

  const busiestHour = publicHourly.reduce((best, h) => (h.activeMs > (best?.activeMs ?? 0) ? h : best), null)
  const mostSwitchedHour = publicHourly.reduce((best, h) => (h.switches > (best?.switches ?? 0) ? h : best), null)
  const blockCount = blocks.length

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
    hourly: publicHourly,
    focusBlocks,
    topSegments,
    timeline,
    blockCount,
    averageBlockMs: blockCount > 0 ? roundMs(activeMs / blockCount) : 0,
    busiestHour: busiestHour && busiestHour.activeMs > 0 ? busiestHour : null,
    mostSwitchedHour: mostSwitchedHour && mostSwitchedHour.switches > 0 ? mostSwitchedHour : null,
    firstActiveAt,
    lastActiveAt,
    isEmpty: activeMs === 0,
  }
}

/** The only structure sent to the language model: aggregates + redacted titles. */
export function buildAiPayload(date, agg, settings = {}) {
  const minutes = (ms) => Math.round((Number(ms) || 0) / 6000) / 10
  const patterns = Array.isArray(settings.redactPatterns) ? settings.redactPatterns : []
  return {
    date,
    unit: 'minutes',
    activeMinutes: minutes(agg.activeMs),
    idleMinutes: minutes(agg.idleMs),
    appSwitchCount: agg.switches,
    averageFocusBlockMinutes: minutes(agg.averageBlockMs),
    longestFocusBlocks: (agg.focusBlocks || []).map((b) => ({
      period: b.period, app: b.app, minutes: minutes(b.activeMs),
    })),
    apps: (agg.apps || []).slice(0, 10).map((a) => ({
      app: a.app, minutes: minutes(a.activeMs), sharePct: Math.round((a.share || 0) * 100),
    })),
    hourlyActiveMinutes: (agg.hourly || []).map((h) => minutes(h.activeMs)),
    hourlySwitches: (agg.hourly || []).map((h) => h.switches),
    topActivitySegments: (agg.topSegments || []).slice(0, 12).map((s) => ({
      period: s.period, app: s.app, minutes: minutes(s.activeMs), title: redactTitle(s.title, patterns),
    })),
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
