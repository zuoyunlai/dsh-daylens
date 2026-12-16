/**
 * Local research data package (JSON, never uploaded automatically).
 *
 * Privacy boundary matches the AI-visible aggregation:
 * - samples in private categories are excluded;
 * - when aiExcludeUncategorized is enabled, uncategorized samples are excluded too;
 * - exclude lists / privacy rules / app aliases are applied before sampling output.
 *
 * anonymize=true (default): app/project/category names become stable opaque IDs (App-01,
 * Project-01, Category-01), titles are omitted, raw timestamps become offset seconds from local
 * midnight, daily snapshots use only the AI-safe `ai` aggregate. Free text (daily reports,
 * experiments, goals, self-reviews) is never included.
 * anonymize=false: local names and processed (post-privacy) titles are kept in raw samples and
 * snapshots include local data — the user is explicitly choosing to export identifiable data.
 */
import { readSamples, listRawDates, storageUsage } from './store.js'
import { readDailyStats } from './snapshots.js'
import { compileCategories, classifyWindow } from './categories.js'
import { prepareItems } from './aggregate.js'
import { compileProjectRules, classifyProject } from './projects.js'

function dayStartMs(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, m - 1, d, 0, 0, 0, 0).getTime()
}

function makePseudoator() {
  const maps = { app: new Map(), category: new Map(), project: new Map() }
  const prefix = { app: 'App', category: 'Category', project: 'Project' }
  return (kind, name) => {
    const key = String(name ?? '')
    const map = maps[kind]
    if (!map.has(key)) map.set(key, prefix[kind] + '-' + String(map.size + 1).padStart(2, '0'))
    return map.get(key)
  }
}

/** Mirror buildAiContext's pre-aggregation filter (private categories / optional uncategorized). */
function filterVisibleSamples(samples, settings) {
  const compiled = compileCategories(settings.categories)
  const excludeUncategorized = settings.aiExcludeUncategorized === true
  const kept = []
  let excluded = 0
  for (const sample of Array.isArray(samples) ? samples : []) {
    if (!sample || typeof sample !== 'object' || sample.idle === true) { kept.push(sample); continue }
    const t = Number(sample.t)
    if (!Number.isFinite(t)) { kept.push(sample); continue }
    if (compiled.length > 0) {
      const cat = classifyWindow(compiled, String(sample.app ?? ''), String(sample.title ?? ''))
      if (cat.private === true || (excludeUncategorized && cat.uncategorized === true)) { excluded += 1; continue }
    }
    kept.push(sample)
  }
  return { kept, excluded }
}

function anonymizedDay(date, ai) {
  if (!ai || typeof ai !== 'object') return null
  return {
    date,
    activeMinutes: Number(ai.activeMinutes) || 0,
    appSwitchCount: Number(ai.appSwitchCount) || 0,
    averageFocusBlockMinutes: Number(ai.averageFocusBlockMinutes) || 0,
    medianFocusBlockMinutes: Number(ai.medianFocusBlockMinutes) || 0,
    longestFocusBlockMinutes: Number(ai.longestFocusBlockMinutes) || 0,
    hourlyActiveMinutes: Array.isArray(ai.hourlyActiveMinutes) ? ai.hourlyActiveMinutes.map((n) => Number(n) || 0) : null,
    hourlySwitches: Array.isArray(ai.hourlySwitches) ? ai.hourlySwitches.map((n) => Number(n) || 0) : null,
    apps: Array.isArray(ai.apps) ? ai.apps.map((a) => ({ app: a.app, minutes: Number(a.minutes) || 0, sharePct: Number(a.sharePct) || 0, titleCount: Number(a.titleCount) || 0 })) : null,
    categories: Array.isArray(ai.categories) ? ai.categories.map((c) => ({ name: c.name, minutes: Number(c.minutes) || 0, sharePct: Number(c.sharePct) || 0 })) : null,
    projects: Array.isArray(ai.projects) ? ai.projects.map((p) => ({ name: p.name, minutes: Number(p.minutes) || 0, sharePct: Number(p.sharePct) || 0, unassigned: p.unassigned === true })) : null,
  }
}

export async function buildResearchExport({ dataDir, settings = {}, anonymize = true, includeRaw = true, now = Date.now() } = {}) {
  const stats = await readDailyStats(dataDir)
  const rawDates = includeRaw ? await listRawDates(dataDir) : []
  const pseudo = makePseudoator()
  const allDates = new Set([...Object.keys(stats.days || {}), ...rawDates])
  const dates = [...allDates].sort()

  // Daily aggregates always come from the AI-safe snapshot `ai` (private-category time excluded).
  // When anonymized, app/project/category names become opaque IDs; otherwise real names are kept.
  const aiDays = new Map()
  for (const date of dates) {
    const snap = stats.days[date]
    if (!snap || !snap.ai) continue
    const day = anonymizedDay(date, snap.ai)
    if (anonymize) {
      day.apps = Array.isArray(day.apps) ? day.apps.map((a) => ({ ...a, app: pseudo('app', a.app) })) : day.apps
      day.categories = Array.isArray(day.categories) ? day.categories.map((c) => ({ ...c, name: pseudo('category', c.name) })) : day.categories
      day.projects = Array.isArray(day.projects) ? day.projects.map((p) => ({ ...p, name: pseudo('project', p.name) })) : day.projects
    }
    aiDays.set(date, day)
  }

  const compiledProjects = compileProjectRules(settings.projectRules)
  const rawByDate = new Map()
  let rawSamples = 0
  let excludedSamples = 0
  if (includeRaw) {
    for (const date of rawDates) {
      const all = await readSamples(dataDir, date)
      const { kept, excluded } = filterVisibleSamples(all, settings)
      excludedSamples += excluded
      if (kept.length === 0) continue
      const { items } = prepareItems(kept, settings)
      const base = dayStartMs(date)
      const rows = []
      for (const it of items) {
        if (!it || typeof it !== 'object') continue
        const app = String(it.app || '').trim() || '(unknown)'
        const title = String(it.title ?? '').replace(/\s+/g, ' ').trim()
        const project = classifyProject(compiledProjects, app, title).name
        const row = {
          offsetSec: Math.round((Number(it.t) - base) / 1000),
          app: anonymize ? pseudo('app', app) : app,
          project: anonymize ? pseudo('project', project) : project,
          idle: it.idle === true,
        }
        if (!anonymize) row.title = title
        rows.push(row)
      }
      rawByDate.set(date, rows)
      rawSamples += rows.length
    }
  }

  const days = dates.map((date) => {
    const entry = { date }
    const aiDay = aiDays.get(date)
    if (aiDay) entry.snapshot = aiDay
    if (includeRaw && rawByDate.has(date)) entry.samples = rawByDate.get(date)
    return entry
  }).filter((e) => e.snapshot || e.samples)

  const usage = await storageUsage(dataDir)
  const notes = anonymize
    ? [
        'Anonymized export: app, project and category names are replaced by opaque IDs (App-01, Project-01, Category-01) that are stable only within this file; no mapping is included.',
        'Window titles are omitted; raw timestamps are offset seconds from local midnight.',
        'Only AI-visible boundaries are included: samples in private categories are excluded; uncategorized samples are excluded when aiExcludeUncategorized is enabled; exclude lists, privacy rules and app aliases are applied.',
        'Daily snapshots come from the AI-safe `ai` aggregate (no titles, no private-category time). Free text (daily reports, experiments, goals, self-reviews) is not included.',
      ]
    : [
        'Identifiable export requested (anonymize=false): app names, project/category names and processed window titles (after privacy rules) are kept locally; handle with care.',
        'Private-category samples and (when enabled) uncategorized samples are still excluded; exclude lists, privacy rules and app aliases are applied.',
        'Daily snapshots still use only the AI-safe `ai` aggregate (private-category time excluded); raw samples use the privacy-filtered names/titles above. Free text (daily reports, experiments, goals, self-reviews) is not included.',
      ]
  return {
    ok: true,
    kind: 'research',
    app: 'dsh-habit',
    exportedAt: now,
    anonymized: anonymize === true,
    rawIncluded: includeRaw === true,
    summary: {
      daysWithSnapshot: days.filter((d) => d.snapshot).length,
      rawDays: rawByDate.size,
      rawSamples,
      excludedSamples,
      rawBytes: usage.rawBytes,
    },
    notes,
    days,
  }
}
