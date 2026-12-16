/**
 * Weekly self-review (subjective): energy 1–5, satisfaction 1–5 (both optional), and an
 * optional one-sentence note (≤500 chars). Keyed by the Monday of the local week.
 * This is user self-report, kept separate from objective activity statistics.
 */
import { addDaysKey, dayKey, isValidDate } from './dates.js'
import { pathsOf, readJsonFile, atomicWrite } from './store.js'

export const SELF_REVIEWS_VERSION = 1
export const MAX_REVIEW_NOTE = 500

/** Monday (YYYY-MM-DD) of the local week containing dateKey. */
export function weekStartOf(dateKey) {
  if (!isValidDate(dateKey)) throw new Error('日期格式应为 YYYY-MM-DD')
  const [y, m, d] = dateKey.split('-').map(Number)
  const day = new Date(y, m - 1, d).getDay() // 0 = Sunday
  const diff = day === 0 ? -6 : 1 - day
  return addDaysKey(dateKey, diff)
}

function parseRating(value, label) {
  if (value === null || value === undefined || value === '') return { ok: true, value: null }
  const n = Number(value)
  if (!Number.isInteger(n) || n < 1 || n > 5) return { ok: false, error: `${label}必须是 1–5 的整数（或留空）` }
  return { ok: true, value: n }
}

export function normalizeSelfReviewStore(raw) {
  const items = {}
  const src = raw && typeof raw === 'object' && raw.items && typeof raw.items === 'object' && !Array.isArray(raw.items) ? raw.items : {}
  for (const [key, it] of Object.entries(src)) {
    if (!isValidDate(key) || !it || typeof it !== 'object') continue
    const energy = parseRating(it.energy, '精力')
    const satisfaction = parseRating(it.satisfaction, '满意度')
    const note = String(it.note ?? '').replace(/\r\n/g, '\n').trim().slice(0, MAX_REVIEW_NOTE)
    // Preserve a legacy/partially invalid entry instead of silently dropping the whole week:
    // an invalid rating becomes null, while the other rating and note are kept.
    const e = energy.ok ? energy.value : null
    const sat = satisfaction.ok ? satisfaction.value : null
    if (e === null && sat === null && !note) continue
    items[key] = { weekStart: key, energy: e, satisfaction: sat, note, updatedAt: Number(it.updatedAt) || 0 }
  }
  return { v: SELF_REVIEWS_VERSION, items }
}

export function setSelfReview(store, { date, energy = null, satisfaction = null, note = '', now = Date.now() } = {}) {
  const s = normalizeSelfReviewStore(store)
  if (!isValidDate(date)) return { ok: false, error: '日期格式应为 YYYY-MM-DD', store: s }
  const weekStart = weekStartOf(date)
  const e = parseRating(energy, '精力')
  if (!e.ok) return { ok: false, error: e.error, store: s }
  const sat = parseRating(satisfaction, '满意度')
  if (!sat.ok) return { ok: false, error: sat.error, store: s }
  const cleanNote = String(note ?? '').replace(/\r\n/g, '\n').trim()
  if (cleanNote.length > MAX_REVIEW_NOTE) return { ok: false, error: `复盘最多 ${MAX_REVIEW_NOTE} 字`, store: s }
  if (e.value === null && sat.value === null && !cleanNote) {
    delete s.items[weekStart]
    return { ok: true, store: s, weekStart, review: null }
  }
  const review = { weekStart, energy: e.value, satisfaction: sat.value, note: cleanNote, updatedAt: Number(now) || Date.now() }
  s.items[weekStart] = review
  return { ok: true, store: s, weekStart, review }
}

export function reviewForDate(store, date) {
  if (!isValidDate(date)) return null
  const s = normalizeSelfReviewStore(store)
  return s.items[weekStartOf(date)] || null
}

/** Reviews whose Monday-based week overlaps [startDate, endDate]. */
export function reviewsInWindow(store, startDate, endDate) {
  const s = normalizeSelfReviewStore(store)
  if (!isValidDate(startDate) || !isValidDate(endDate)) return []
  return Object.values(s.items)
    .filter((r) => r.weekStart <= endDate && addDaysKey(r.weekStart, 6) >= startDate)
    .sort((a, b) => String(a.weekStart).localeCompare(String(b.weekStart)))
}

export async function readSelfReviews(dataDir) {
  const raw = await readJsonFile(pathsOf(dataDir).selfReviewsFile, null)
  return normalizeSelfReviewStore(raw)
}

export async function writeSelfReviews(dataDir, store) {
  const s = normalizeSelfReviewStore(store)
  await atomicWrite(pathsOf(dataDir).selfReviewsFile, JSON.stringify(s, null, 2) + '\n')
  return s
}

export { dayKey }
