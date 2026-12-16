/**
 * Local activity search: searches app names + normalized window titles of a day AFTER the
 * same exclusions/privacy transformations used by the panel (prepareItems). Dropped samples
 * cannot be found; redacted text only matches its replacement. Never calls AI or writes files.
 */
import { prepareItems, normalizeTitle, computeEffectiveActiveMs } from './aggregate.js'
import { compileProjectRules, classifyProject } from './projects.js'

export function searchSamples(samples, settings = {}, query, { limit = 30 } = {}) {
  const q = String(query ?? '').trim().toLowerCase()
  if (!q) return { query: '', matches: [], totalMatches: 0, totalActiveMs: 0 }
  const interval = Math.max(1000, Number(settings.sampleIntervalMs) || 5000)
  const { items } = prepareItems(samples, settings)
  const compiledProjects = compileProjectRules(settings.projectRules)
  const projectCache = new Map()
  const matched = []
  const effMs = computeEffectiveActiveMs(items, interval, true)
  for (let idx = 0; idx < items.length; idx += 1) {
    const it = items[idx]
    if (it.idle) continue
    const eff = Number(effMs[idx]) || 0
    if (eff <= 0) continue // fully reclassified as idle by idleSince backdating
    const app = String(it.app || '').trim()
    const title = normalizeTitle(it.title)
    if (!(app + '\n' + title).toLowerCase().includes(q)) continue
    const pk = app + '\u0000' + title
    let project = projectCache.get(pk)
    if (!project) { project = classifyProject(compiledProjects, app, title).name; projectCache.set(pk, project) }
    matched.push({ t: Number(it.t), app, title, project, eff })
  }
  const segments = []
  let cur = null
  for (const m of matched) {
    if (cur && cur.app === m.app && cur.title === m.title && (m.t - cur.lastT) <= interval * 1.5) {
      cur.end = Math.max(cur.end, m.t + m.eff)
      cur.activeMs += m.eff
      cur.lastT = m.t
    } else {
      cur = { app: m.app, title: m.title, project: m.project, start: m.t, end: m.t + m.eff, activeMs: m.eff, lastT: m.t }
      segments.push(cur)
    }
  }
  const totalActiveMs = segments.reduce((sum, s) => sum + s.activeMs, 0)
  const selected = [...segments].sort((a, b) => b.activeMs - a.activeMs || a.start - b.start).slice(0, limit).map((s) => ({
    start: s.start, end: s.end, app: s.app, title: s.title, project: s.project, activeMs: s.activeMs,
  }))
  selected.sort((a, b) => a.start - b.start)
  return { query: q, matches: selected, totalMatches: segments.length, totalActiveMs }
}
