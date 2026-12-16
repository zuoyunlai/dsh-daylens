/**
 * Local activity search: searches app names + normalized window titles of a day AFTER the
 * same exclusions/privacy transformations used by the panel (prepareItems). Dropped samples
 * cannot be found; redacted text only matches its replacement. Never calls AI or writes files.
 */
import { prepareItems, normalizeTitle } from './aggregate.js'

export function searchSamples(samples, settings = {}, query, { limit = 30 } = {}) {
  const q = String(query ?? '').trim().toLowerCase()
  if (!q) return { query: '', matches: [], totalMatches: 0, totalActiveMs: 0 }
  const interval = Math.max(1000, Number(settings.sampleIntervalMs) || 5000)
  const { items } = prepareItems(samples, settings)
  const matched = []
  for (const it of items) {
    if (it.idle) continue
    const app = String(it.app || '').trim()
    const title = normalizeTitle(it.title)
    if (!(app + '\n' + title).toLowerCase().includes(q)) continue
    matched.push({ t: Number(it.t), app, title })
  }
  const segments = []
  let cur = null
  for (const m of matched) {
    if (cur && cur.app === m.app && cur.title === m.title && (m.t - cur.lastT) <= interval * 1.5) {
      cur.end = m.t + interval
      cur.activeMs += interval
      cur.lastT = m.t
    } else {
      cur = { app: m.app, title: m.title, start: m.t, end: m.t + interval, activeMs: interval, lastT: m.t }
      segments.push(cur)
    }
  }
  const totalActiveMs = segments.reduce((sum, s) => sum + s.activeMs, 0)
  const selected = [...segments].sort((a, b) => b.activeMs - a.activeMs || a.start - b.start).slice(0, limit).map((s) => ({
    start: s.start, end: s.end, app: s.app, title: s.title, activeMs: s.activeMs,
  }))
  selected.sort((a, b) => a.start - b.start)
  return { query: q, matches: selected, totalMatches: segments.length, totalActiveMs }
}
