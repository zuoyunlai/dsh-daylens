/**
 * Build the AI context with ActivityWatch-style privacy filtering and transparency:
 * - Full aggregation (coverage: tracked / active).
 * - Samples belonging to private categories (or Uncategorized when aiExcludeUncategorized)
 *   are removed BEFORE aggregation so they do not leak through apps/segments/hourly stats either.
 * - The payload builder adds coverage / privacy / truncation notes.
 */
import { aggregateSamples, buildAiPayload } from './aggregate.js'
import { compileCategories, classifyWindow } from './categories.js'

export function buildAiContext({ samples, date, settings = {}, fullAgg = null, baseline = null, experiments = null }) {
  const intervalMs = Math.max(1000, Number(settings.sampleIntervalMs) || 5000)
  const list = Array.isArray(samples) ? samples : []
  const full = fullAgg && Number.isFinite(Number(fullAgg.activeMs))
    ? fullAgg
    : aggregateSamples(list, { date, settings, sampleIntervalMs: intervalMs })
  const compiled = compileCategories(settings.categories)
  const excludeUncategorized = settings.aiExcludeUncategorized === true
  let filtered = false
  const kept = []
  if (compiled.length > 0) {
    for (const sample of list) {
      if (!sample || typeof sample !== 'object' || sample.idle === true) { kept.push(sample); continue }
      const t = Number(sample.t)
      if (!Number.isFinite(t)) { kept.push(sample); continue }
      const cat = classifyWindow(compiled, String(sample.app ?? ''), String(sample.title ?? ''))
      if (cat.private === true || (excludeUncategorized && cat.uncategorized === true)) {
        filtered = true
        continue
      }
      kept.push(sample)
    }
  }
  const ai = filtered ? aggregateSamples(kept, { date, settings, sampleIntervalMs: intervalMs }) : full
  const withheldMs = Math.max(0, Number(full.activeMs) - Number(ai.activeMs))
  const payload = buildAiPayload(date, ai, settings, { full, withheldMs, baseline, experiments })
  return { payload, full, ai, keptSamples: filtered ? kept : list }
}
