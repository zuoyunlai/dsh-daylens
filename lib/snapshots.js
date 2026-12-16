/**
 * Daily aggregate snapshots (local, long-lived): one compact record per day stored in
 * state/daily-stats.json. Raw JSONL is still the source of truth while it exists; once
 * rawKeepDays cleans it, the snapshot keeps trends/history usable without storing titles.
 */
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { pathsOf, readJsonFile, atomicWrite, readSamples, listRawDates } from './store.js'
import { aggregateSamples } from './aggregate.js'
import { buildAiContext } from './ai-context.js'
import { isValidDate, dayKey } from './dates.js'

export const DAILY_STATS_VERSION = 1
const roundMs = (ms) => Math.max(0, Math.round((Number(ms) || 0) / 1000) * 1000)

export async function readDailyStats(dataDir) {
  const raw = await readJsonFile(pathsOf(dataDir).dailyStatsFile, null)
  const days = raw && typeof raw === 'object' && !Array.isArray(raw) && raw.days && typeof raw.days === 'object' && !Array.isArray(raw.days)
    ? raw.days : {}
  return { v: DAILY_STATS_VERSION, days }
}

export async function writeDailyStats(dataDir, days) {
  await atomicWrite(pathsOf(dataDir).dailyStatsFile, JSON.stringify({ v: DAILY_STATS_VERSION, days }, null, 2) + '\n')
}

export function buildDailySnapshot({ date, agg, aiPayload = null, updatedAt = Date.now() }) {
  const longestFocusMs = agg.focusBlocks && agg.focusBlocks[0] ? agg.focusBlocks[0].activeMs : 0
  return {
    v: 1,
    date,
    updatedAt,
    activeMs: roundMs(agg.activeMs),
    idleMs: roundMs(agg.idleMs),
    trackedMs: roundMs(agg.trackedMs),
    switches: Number(agg.switches) || 0,
    averageBlockMs: roundMs(agg.averageBlockMs),
    medianBlockMs: roundMs(agg.medianBlockMs),
    longestFocusMs: roundMs(longestFocusMs),
    blockCount: Number(agg.blockCount) || 0,
    segmentCount: Number(agg.segmentCount) || 0,
    firstActiveAt: agg.firstActiveAt ?? null,
    lastActiveAt: agg.lastActiveAt ?? null,
    hourlyActiveMs: (agg.hourly || []).map((h) => roundMs(h.activeMs)),
    hourlySwitches: (agg.hourly || []).map((h) => Number(h.switches) || 0),
    apps: (agg.apps || []).slice(0, 10).map((a) => ({ app: a.app, activeMs: roundMs(a.activeMs), titleCount: Number(a.titleCount) || 0 })),
    categories: (agg.categories || []).slice(0, 12).map((c) => ({
      name: c.name, path: c.path, private: c.private === true, uncategorized: c.uncategorized === true, activeMs: roundMs(c.activeMs),
    })),
    projects: (agg.projects || []).slice(0, 12).map((p) => ({
      name: p.name, activeMs: roundMs(p.activeMs), share: Number(p.share) || 0, unassigned: p.unassigned === true,
    })),
    // AI-visible aggregate (same口径 as buildAiContext): numeric totals + AI-safe hourly/apps/categories,
    // never titles or private-category time. Used for baseline fallback and the optional AI portrait narrative.
    ai: aiPayload ? {
      activeMinutes: aiPayload.activeMinutes,
      appSwitchCount: aiPayload.appSwitchCount,
      averageFocusBlockMinutes: aiPayload.averageFocusBlockMinutes,
      medianFocusBlockMinutes: aiPayload.medianFocusBlockMinutes,
      longestFocusBlockMinutes: aiPayload.longestFocusBlocks && aiPayload.longestFocusBlocks[0] ? aiPayload.longestFocusBlocks[0].minutes : 0,
      hourlyActiveMinutes: Array.isArray(aiPayload.hourlyActiveMinutes) ? aiPayload.hourlyActiveMinutes.slice(0, 24).map((n) => Number(n) || 0) : null,
      hourlySwitches: Array.isArray(aiPayload.hourlySwitches) ? aiPayload.hourlySwitches.slice(0, 24).map((n) => Number(n) || 0) : null,
      apps: Array.isArray(aiPayload.apps) ? aiPayload.apps.slice(0, 10).map((a) => ({ app: a.app, minutes: Number(a.minutes) || 0, sharePct: Number(a.sharePct) || 0, titleCount: Number(a.titleCount) || 0 })) : null,
      categories: Array.isArray(aiPayload.categories) ? aiPayload.categories.slice(0, 8).map((c) => ({ name: c.name, minutes: Number(c.minutes) || 0, sharePct: Number(c.sharePct) || 0 })) : null,
      projects: Array.isArray(aiPayload.projects) ? aiPayload.projects.slice(0, 8).map((p) => ({ name: p.name, minutes: Number(p.minutes) || 0, sharePct: Number(p.sharePct) || 0, unassigned: p.unassigned === true })) : null,
    } : null,
  }
}

/**
 * Backfill missing snapshots from raw, refresh today's snapshot, and refresh a historical day
 * only when its raw file changed after the snapshot was taken. Snapshots survive raw cleanup.
 */
export async function ensureDailyStats(dataDir, settings, { today = dayKey(), now = Date.now() } = {}) {
  const store = await readDailyStats(dataDir)
  const rawDates = await listRawDates(dataDir)
  const rawDir = pathsOf(dataDir).rawDir
  let changed = false
  for (const date of rawDates) {
    if (!isValidDate(date)) continue
    let mtimeMs = 0
    try { mtimeMs = (await fs.stat(path.join(rawDir, `${date}.jsonl`))).mtimeMs } catch { continue }
    const existing = store.days[date]
    const isToday = date === today
    // Older snapshots lack AI-safe detail; refresh them once when raw is still available.
    const hasAiDetail = Boolean(existing && existing.ai && Array.isArray(existing.ai.hourlyActiveMinutes) && Array.isArray(existing.ai.apps) && Array.isArray(existing.ai.categories) && Array.isArray(existing.ai.projects))
    if (existing && !isToday && hasAiDetail && Number(existing.updatedAt) >= mtimeMs) continue
    const samples = await readSamples(dataDir, date)
    if (samples.length === 0) continue
    const agg = aggregateSamples(samples, { date, settings, sampleIntervalMs: settings.sampleIntervalMs })
    if (!existing && !(agg.activeMs > 0)) continue
    let aiPayload = null
    try { aiPayload = buildAiContext({ samples, date, settings, fullAgg: agg }).payload } catch { aiPayload = null }
    store.days[date] = buildDailySnapshot({ date, agg, aiPayload, updatedAt: now })
    changed = true
  }
  if (changed) await writeDailyStats(dataDir, store.days)
  return store
}
