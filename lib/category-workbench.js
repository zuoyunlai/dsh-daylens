/**
 * Helpers for the local classification workbench: suggest a safe regex for an uncategorized
 * app name and summarize before/after aggregation for a dry-run preview (no persistence).
 */
export function escapeRegExp(value) {
  return String(value ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function suggestRuleForApp(app) {
  const clean = String(app ?? '').trim()
  if (!clean) return { regex: '' }
  return { regex: '^' + escapeRegExp(clean) + '$' }
}

export function summarizeCategoryEffect(agg) {
  const categories = (Array.isArray(agg.categories) ? agg.categories : []).map((c) => ({
    name: c.name,
    activeMs: Number(c.activeMs) || 0,
    share: Number(c.share) || 0,
    private: c.private === true,
    uncategorized: c.uncategorized === true,
  }))
  const uncat = categories.find((c) => c.uncategorized)
  return {
    activeMs: Number(agg.activeMs) || 0,
    uncategorizedMs: uncat ? uncat.activeMs : 0,
    uncategorizedShare: uncat ? uncat.share : 0,
    categories,
  }
}

export function diffCategoryEffect(before, after) {
  const a = new Map((before.categories || []).map((c) => [c.name, c]))
  const b = new Map((after.categories || []).map((c) => [c.name, c]))
  const names = new Set([...a.keys(), ...b.keys()])
  const changes = []
  for (const name of names) {
    const oldMs = a.get(name)?.activeMs || 0
    const newMs = b.get(name)?.activeMs || 0
    if (oldMs !== newMs) changes.push({ name, beforeMs: oldMs, afterMs: newMs, deltaMs: newMs - oldMs })
  }
  changes.sort((x, y) => Math.abs(y.deltaMs) - Math.abs(x.deltaMs))
  return {
    uncategorizedBeforeMs: before.uncategorizedMs || 0,
    uncategorizedAfterMs: after.uncategorizedMs || 0,
    uncategorizedDeltaMs: (after.uncategorizedMs || 0) - (before.uncategorizedMs || 0),
    changes,
  }
}
