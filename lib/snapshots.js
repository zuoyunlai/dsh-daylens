/**
 * Daily aggregate snapshots (local, long-lived): one compact record per day stored in
 * state/daily-stats.json. Raw JSONL is still the source of truth while it exists; once
 * rawKeepDays cleans it, the snapshot keeps trends/history usable without storing titles.
 *
 * Snapshots carry a rulesFingerprint for every privacy/classification-relevant setting.
 * When settings change, days with raw are rebuilt; days whose raw is gone have their AI
 * detail invalidated (numeric-only fallback is safe, stale app/category names are not).
 */
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { pathsOf, readJsonFile, atomicWrite, readSamples, listRawDates, withFileLock } from './store.js'
import { aggregateSamples } from './aggregate.js'
import { buildAiContext } from './ai-context.js'
import { isValidDate, dayKey } from './dates.js'

export const DAILY_STATS_VERSION = 1
const MAX_DAILY_STATS_DAYS = 800
const roundMs = (ms) => Math.max(0, Math.round((Number(ms) || 0) / 1000) * 1000)

export function settingsFingerprint(settings = {}) {
  const s = settings && typeof settings === 'object' ? settings : {}
  const relevant = {
    sampleIntervalMs: Number(s.sampleIntervalMs) || 5000,
    excludeApps: Array.isArray(s.excludeApps) ? s.excludeApps : [],
    excludeTitleKeywords: Array.isArray(s.excludeTitleKeywords) ? s.excludeTitleKeywords : [],
    privacyRules: Array.isArray(s.privacyRules) ? s.privacyRules : [],
    categories: Array.isArray(s.categories) ? s.categories : [],
    projectRules: Array.isArray(s.projectRules) ? s.projectRules : [],
    appAliases: Array.isArray(s.appAliases) ? s.appAliases : [],
    redactPatterns: Array.isArray(s.redactPatterns) ? s.redactPatterns : [],
    aiTitleMode: s.aiTitleMode === 'none' ? 'none' : 'redacted',
    aiExcludeUncategorized: s.aiExcludeUncategorized === true,
  }
  return createHash('sha256').update(JSON.stringify(relevant)).digest('hex').slice(0, 20)
}

export async function readDailyStats(dataDir) {
  const raw = await readJsonFile(pathsOf(dataDir).dailyStatsFile, null)
  const days = raw && typeof raw === 'object' && !Array.isArray(raw) && raw.days && typeof raw.days === 'object' && !Array.isArray(raw.days)
    ? raw.days : {}
  return { v: DAILY_STATS_VERSION, days }
}

export async function writeDailyStats(dataDir, days) {
  await atomicWrite(pathsOf(dataDir).dailyStatsFile, JSON.stringify({ v: DAILY_STATS_VERSION, days }, null, 2) + '\n')
}

export function buildDailySnapshot({ date, agg, aiPayload = null, updatedAt = Date.now(), rulesFingerprint = null, rawMtimeMs = null, rawSize = null }) {
  const longestFocusMs = agg.focusBlocks && agg.focusBlocks[0] ? agg.focusBlocks[0].activeMs : 0
  return {
    v: 1,
    date,
    updatedAt,
    rulesFingerprint,
    rawMtimeMs,
    rawSize,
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
      idleMinutes: Number(aiPayload.idleMinutes) || 0,
      trackedMinutes: Number(aiPayload.coverage?.trackedMinutes) || 0,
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
 * Backfill missing snapshots from raw, refresh today's snapshot only when raw changed, and
 * rebuild historical days when their raw file or any privacy/classification setting changed.
 * Snapshots survive raw cleanup; a rule change without raw invalidates only the AI detail.
 */
export async function ensureDailyStats(dataDir, settings, { today = dayKey(), now = Date.now(), persist = true } = {}) {
  const file = pathsOf(dataDir).dailyStatsFile
  return withFileLock(file, async () => {
    const store = await readDailyStats(dataDir)
    const rawDates = (await listRawDates(dataDir)).filter(isValidDate)
    const rawDir = pathsOf(dataDir).rawDir
    const fp = settingsFingerprint(settings)
    const rawInfo = new Map()
    for (const date of rawDates) {
      try {
        const st = await fs.stat(path.join(rawDir, `${date}.jsonl`))
        rawInfo.set(date, { mtimeMs: st.mtimeMs, size: st.size })
      } catch { /* vanished while listing */ }
    }
    let changed = false
    for (const [date, info] of rawInfo) {
      const existing = store.days[date]
      const hasAiDetail = Boolean(existing && existing.ai && Array.isArray(existing.ai.hourlyActiveMinutes) && Array.isArray(existing.ai.apps) && Array.isArray(existing.ai.categories) && Array.isArray(existing.ai.projects))
      const sameRules = Boolean(existing && existing.rulesFingerprint === fp)
      const sameRaw = Boolean(existing && Number(existing.rawMtimeMs) === info.mtimeMs && Number(existing.rawSize) === info.size)
      if (existing && hasAiDetail && sameRules && sameRaw) {
        // Raw bytes unchanged (mtime+size) and the rule fingerprint matches: no aggregation needed.
        continue
      }
      const samples = await readSamples(dataDir, date)
      if (samples.length === 0) {
        if (existing && !sameRules) {
          store.days[date] = { ...existing, ai: null, rulesFingerprint: fp, staleRules: true, updatedAt: now, rawMtimeMs: info.mtimeMs, rawSize: info.size }
          changed = true
        }
        continue
      }
      try {
        const agg = aggregateSamples(samples, { date, settings, sampleIntervalMs: settings.sampleIntervalMs })
        if (!existing && !(agg.activeMs > 0)) continue
        let aiPayload = null
        try { aiPayload = buildAiContext({ samples, date, settings, fullAgg: agg }).payload } catch { aiPayload = null }
        store.days[date] = buildDailySnapshot({ date, agg, aiPayload, updatedAt: now, rulesFingerprint: fp, rawMtimeMs: info.mtimeMs, rawSize: info.size })
        changed = true
      } catch { /* best-effort: keep previous snapshot on unexpected failure */ }
    }
    // Days without raw cannot be rebuilt. If their rules fingerprint is missing or differs,
    // drop the potentially stale AI detail immediately (numeric-only remains usable/safe).
    for (const [date, existing] of Object.entries(store.days)) {
      if (rawInfo.has(date) || !existing || typeof existing !== 'object') continue
      if (existing.rulesFingerprint === fp) continue
      store.days[date] = { ...existing, ai: null, rulesFingerprint: fp, staleRules: true, updatedAt: now }
      changed = true
    }
    // Bound the snapshot file; portrait only needs ~4 weeks, weekly 14 days.
    const dates = Object.keys(store.days).sort()
    if (dates.length > MAX_DAILY_STATS_DAYS) {
      for (const d of dates.slice(0, dates.length - MAX_DAILY_STATS_DAYS)) { delete store.days[d]; changed = true }
    }
    // GET/read paths pass persist:false so reading the panel never has filesystem side effects;
    // the background tick persists the refreshed snapshot.
    if (changed && persist) await writeDailyStats(dataDir, store.days)
    return store
  })
}
