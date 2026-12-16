/**
 * Build the AI context with ActivityWatch-style privacy filtering and transparency:
 * - Full aggregation (coverage: tracked / active).
 * - Samples belonging to private categories (or Uncategorized when aiExcludeUncategorized)
 *   are removed AFTER the same exclusion/privacy-redaction/alias transforms used by the
 *   aggregator, so aliases and redactions cannot bypass private classifications. Idle samples
 *   are classified too (otherwise their app/title would leak through research export).
 * - The payload builder adds coverage / privacy / truncation notes.
 */
import { aggregateSamples, buildAiPayload, prepareItems } from './aggregate.js'
import { compileCategories, classifyWindow } from './categories.js'

/**
 * Shared visibility pipeline for AI payloads, research export and baselines.
 * Returns prepared (post exclusion/privacy/alias) items filtered by the current category privacy.
 * Handles an empty rule list correctly: every active window is then uncategorized.
 */
export function prepareVisibleItems(samples, settings = {}) {
  const list = Array.isArray(samples) ? samples : []
  const prep = prepareItems(list, settings)
  const compiled = compileCategories(settings.categories)
  const excludeUncategorized = settings.aiExcludeUncategorized === true
  const kept = []
  let privacyExcluded = 0
  for (const item of prep.items) {
    const cat = classifyWindow(compiled, String(item.app ?? ''), String(item.title ?? ''))
    if (cat.private === true || (excludeUncategorized && cat.uncategorized === true)) {
      privacyExcluded += 1
      continue
    }
    kept.push(item)
  }
  return { items: kept, excludedSampleCount: prep.excludedSampleCount, privacyExcluded }
}

export function buildAiContext({ samples, date, settings = {}, fullAgg = null, baseline = null, experiments = null }) {
  const intervalMs = Math.max(1000, Number(settings.sampleIntervalMs) || 5000)
  const list = Array.isArray(samples) ? samples : []
  const full = fullAgg && Number.isFinite(Number(fullAgg.activeMs))
    ? fullAgg
    : aggregateSamples(list, { date, settings, sampleIntervalMs: intervalMs })
  const prepared = prepareVisibleItems(list, settings)
  const filtered = prepared.privacyExcluded > 0
  const ai = filtered
    ? aggregateSamples(prepared.items, {
        date,
        settings,
        sampleIntervalMs: intervalMs,
        prepared: true,
        preparedExcludedSampleCount: prepared.excludedSampleCount + prepared.privacyExcluded,
      })
    : full
  const withheldMs = Math.max(0, Number(full.activeMs) - Number(ai.activeMs))
  const payload = buildAiPayload(date, ai, settings, { full, withheldMs, baseline, experiments })
  return { payload, full, ai, keptSamples: filtered ? prepared.items : list }
}
