/**
 * Baseline for the daily AI report: yesterday + 7-day averages computed from the SAME AI-visible
 * aggregation used for the report (private categories / excluded-uncategorized / title mode all
 * apply). Only numeric totals are carried in the payload; no titles or app names from past days.
 * When a past day's raw file has already been cleaned, snapshots' AI-visible totals are used.
 */
import { readSamples } from './store.js'
import { aggregateSamples } from './aggregate.js'
import { buildAiContext } from './ai-context.js'
import { readDailyStats } from './snapshots.js'
import { addDaysKey } from './dates.js'

function round1(n) {
  return Math.round((Number(n) || 0) * 10) / 10
}

function numericFromPayload(payload) {
  return {
    activeMinutes: Number(payload.activeMinutes) || 0,
    appSwitchCount: Number(payload.appSwitchCount) || 0,
    averageFocusBlockMinutes: Number(payload.averageFocusBlockMinutes) || 0,
    medianFocusBlockMinutes: Number(payload.medianFocusBlockMinutes) || 0,
    longestFocusBlockMinutes: payload.longestFocusBlocks && payload.longestFocusBlocks[0] ? Number(payload.longestFocusBlocks[0].minutes) || 0 : 0,
  }
}

function fromSnapshotAi(ai) {
  if (!ai || typeof ai !== 'object') return null
  return {
    activeMinutes: Number(ai.activeMinutes) || 0,
    appSwitchCount: Number(ai.appSwitchCount) || 0,
    averageFocusBlockMinutes: Number(ai.averageFocusBlockMinutes) || 0,
    medianFocusBlockMinutes: Number(ai.medianFocusBlockMinutes) || 0,
    longestFocusBlockMinutes: Number(ai.longestFocusBlockMinutes) || 0,
  }
}

/**
 * Previous 7 calendar days before `date` (dates date-7 … date-1), excluding `date` itself.
 * Days with raw data use a fresh AI-filtered aggregation; otherwise the stored snapshot's ai totals.
 */
export async function buildBaseline({ dataDir, date, settings }) {
  let snapshots = { days: {} }
  try { snapshots = await readDailyStats(dataDir) } catch { /* snapshots are optional */ }
  const points = []
  for (let i = 7; i >= 1; i -= 1) {
    const day = addDaysKey(date, -i)
    let stats = null
    let source = 'none'
    const samples = await readSamples(dataDir, day)
    const hadRaw = samples.length > 0
    if (hadRaw) {
      try {
        const agg = aggregateSamples(samples, { date: day, settings, sampleIntervalMs: settings.sampleIntervalMs })
        if (agg.activeMs > 0) {
          const { payload } = buildAiContext({ samples, date: day, settings, fullAgg: agg })
          const next = numericFromPayload(payload)
          if (next.activeMinutes > 0 || next.appSwitchCount > 0) { stats = next; source = 'raw' }
        }
      } catch { stats = null }
    }
    // Only use snapshot fallback when raw is actually absent (cleaned). If raw exists but the
    // current privacy rules exclude everything, never resurrect an older snapshot's data.
    if (!stats && !hadRaw) {
      const fallback = snapshots.days && snapshots.days[day] ? fromSnapshotAi(snapshots.days[day].ai) : null
      if (fallback && (fallback.activeMinutes > 0 || fallback.appSwitchCount > 0)) { stats = fallback; source = 'snapshot' }
    }
    if (stats) points.push({ date: day, source, ...stats })
  }
  const yesterdayDate = addDaysKey(date, -1)
  const yesterdayPoint = points.find((p) => p.date === yesterdayDate) || null
  const strip = (p) => p ? {
    activeMinutes: p.activeMinutes,
    appSwitchCount: p.appSwitchCount,
    averageFocusBlockMinutes: p.averageFocusBlockMinutes,
    medianFocusBlockMinutes: p.medianFocusBlockMinutes,
    longestFocusBlockMinutes: p.longestFocusBlockMinutes,
  } : null
  const count = points.length
  const avg = count > 0 ? {
    activeMinutes: round1(points.reduce((s, p) => s + p.activeMinutes, 0) / count),
    appSwitchCount: round1(points.reduce((s, p) => s + p.appSwitchCount, 0) / count),
    averageFocusBlockMinutes: round1(points.reduce((s, p) => s + p.averageFocusBlockMinutes, 0) / count),
    medianFocusBlockMinutes: round1(points.reduce((s, p) => s + p.medianFocusBlockMinutes, 0) / count),
    longestFocusBlockMinutes: round1(points.reduce((s, p) => s + p.longestFocusBlockMinutes, 0) / count),
  } : null
  return {
    windowDays: 7,
    windowStart: addDaysKey(date, -7),
    windowEnd: yesterdayDate,
    daysWithData: count,
    yesterday: strip(yesterdayPoint),
    avg7d: avg,
    dailyActiveMinutes: points.map((p) => ({ date: p.date, activeMinutes: p.activeMinutes })),
  }
}
