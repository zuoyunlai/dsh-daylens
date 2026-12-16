/**
 * "Tomorrow's experiment" loop: adopt the AI report's small experiment for the next day,
 * ask for a one-tap result (tried / skipped / later) on the following day, and feed recent
 * resolved experiments back into the next AI context. Stored locally in state/experiments.json.
 */
import { addDaysKey, dayKey, isValidDate } from './dates.js'
import { pathsOf, readJsonFile, atomicWrite } from './store.js'

export const EXPERIMENT_STORE_VERSION = 1
export const EXPERIMENT_RESULTS = ['tried', 'skipped', 'later']

export function cleanExperimentText(value) {
  const s = String(value ?? '').replace(/\s+/g, ' ').trim()
  if (!s) return ''
  return s.slice(0, 300)
}

export function normalizeExperimentStore(raw) {
  const out = { v: EXPERIMENT_STORE_VERSION, items: [] }
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.items)) return out
  const seen = new Set()
  for (const it of raw.items) {
    if (!it || typeof it !== 'object') continue
    const text = cleanExperimentText(it.text)
    const sourceDate = typeof it.sourceDate === 'string' && isValidDate(it.sourceDate) ? it.sourceDate : ''
    if (!text || !sourceDate) continue
    let id = typeof it.id === 'string' && it.id ? it.id : 'exp-' + sourceDate
    if (seen.has(id)) continue
    seen.add(id)
    const targetDate = typeof it.targetDate === 'string' && isValidDate(it.targetDate) ? it.targetDate : addDaysKey(sourceDate, 1)
    let status = 'planned'
    if (it.status === 'tried' || it.status === 'skipped') status = it.status
    const createdAt = Number.isFinite(Number(it.createdAt)) ? Number(it.createdAt) : 0
    const resolvedAt = status === 'planned' ? null : (Number.isFinite(Number(it.resolvedAt)) ? Number(it.resolvedAt) : null)
    out.items.push({ id, text, sourceDate, targetDate, status, createdAt, resolvedAt })
  }
  out.items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  return out
}

export async function readExperimentStore(dataDir) {
  const raw = await readJsonFile(pathsOf(dataDir).experimentsFile, null)
  return normalizeExperimentStore(raw)
}

export async function writeExperimentStore(dataDir, store) {
  await atomicWrite(pathsOf(dataDir).experimentsFile, JSON.stringify(normalizeExperimentStore(store), null, 2) + '\n')
}

/** Adopt the report's experiment; at most one experiment per source report date (idempotent). */
export function adoptExperiment(store, { text, sourceDate, now = Date.now() } = {}) {
  const clean = cleanExperimentText(text)
  if (!clean) return { ok: false, error: '小实验内容不能为空' }
  if (typeof sourceDate !== 'string' || !isValidDate(sourceDate)) return { ok: false, error: 'sourceDate 格式应为 YYYY-MM-DD' }
  const s = normalizeExperimentStore(store)
  const existing = s.items.find((it) => it.sourceDate === sourceDate)
  if (existing) return { ok: true, store: s, item: existing, duplicate: true }
  const item = {
    id: 'exp-' + sourceDate,
    text: clean,
    sourceDate,
    targetDate: addDaysKey(sourceDate, 1),
    status: 'planned',
    createdAt: now,
    resolvedAt: null,
  }
  s.items.push(item)
  s.items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  return { ok: true, store: s, item, duplicate: false }
}

/** Resolve a due experiment: tried / skipped closes it; later reschedules it for tomorrow. */
export function resolveExperiment(store, { id, result, today = dayKey(), now = Date.now() } = {}) {
  if (result !== 'tried' && result !== 'skipped' && result !== 'later') {
    return { ok: false, error: "result 只能是 'tried' | 'skipped' | 'later'" }
  }
  const s = normalizeExperimentStore(store)
  const item = s.items.find((it) => it.id === id)
  if (!item) return { ok: false, error: '找不到这个小实验' }
  if (result === 'later') {
    item.targetDate = addDaysKey(today, 1)
    item.status = 'planned'
    item.resolvedAt = null
    return { ok: true, store: s, item }
  }
  item.status = result
  item.resolvedAt = now
  return { ok: true, store: s, item }
}

/** View for the panel: due experiments (targetDate <= today, still planned) + recent list. */
export function experimentsView(store, { today = dayKey(), limit = 20 } = {}) {
  const s = normalizeExperimentStore(store)
  const due = s.items
    .filter((it) => it.status === 'planned' && it.targetDate <= today)
    .sort((a, b) => a.targetDate.localeCompare(b.targetDate) || (a.createdAt || 0) - (b.createdAt || 0))
  const recent = [...s.items].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, Math.max(0, limit))
  return { due, recent }
}

/** Recently resolved experiments (last 14 days relative to `today`) for the next AI context. */
export function experimentsForPrompt(store, { today = dayKey(), limit = 5, now = Date.now() } = {}) {
  const s = normalizeExperimentStore(store)
  const cutoff = addDaysKey(today, -14)
  return s.items
    .filter((it) => (it.status === 'tried' || it.status === 'skipped') && it.resolvedAt)
    .filter((it) => {
      const d = dayKey(it.resolvedAt)
      return d >= cutoff && d <= today
    })
    .sort((a, b) => (b.resolvedAt || 0) - (a.resolvedAt || 0))
    .slice(0, Math.max(0, limit))
    .map((it) => ({ date: it.targetDate, result: it.status, text: it.text }))
}
