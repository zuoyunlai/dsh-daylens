/**
 * Personal goals (local, user-authored). Used by the portrait's self-calibration layer,
 * and included in AI portrait narrative prompts as explicitly user-provided context.
 */
import { pathsOf, readJsonFile, atomicWrite } from './store.js'

export const GOALS_VERSION = 1
export const MAX_GOALS = 10
export const MAX_GOAL_TEXT = 200
let idCounter = 0

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

export function normalizeGoalStore(raw) {
  const items = []
  const seen = new Set()
  const list = raw && typeof raw === 'object' && Array.isArray(raw.items) ? raw.items : []
  for (const it of list) {
    if (!it || typeof it !== 'object') continue
    const text = cleanText(it.text)
    if (!text || text.length > MAX_GOAL_TEXT) continue
    const id = typeof it.id === 'string' && it.id ? it.id : 'goal-legacy-' + (items.length + 1)
    if (seen.has(id)) continue
    seen.add(id)
    items.push({
      id, text,
      status: it.status === 'done' ? 'done' : 'active',
      createdAt: Number(it.createdAt) || 0,
      doneAt: it.status === 'done' ? (Number(it.doneAt) || Number(it.createdAt) || 0) : null,
    })
    if (items.length >= MAX_GOALS) break
  }
  return { v: GOALS_VERSION, items }
}

export function addGoal(store, { text, now = Date.now() } = {}) {
  const s = normalizeGoalStore(store)
  const clean = cleanText(text)
  if (!clean) return { ok: false, error: '目标内容不能为空', store: s }
  if (clean.length > MAX_GOAL_TEXT) return { ok: false, error: `目标内容最多 ${MAX_GOAL_TEXT} 字`, store: s }
  if (s.items.length >= MAX_GOALS) return { ok: false, error: `目标最多 ${MAX_GOALS} 条，请先删除或完成旧目标`, store: s }
  idCounter += 1
  const item = { id: 'goal-' + Number(now).toString(36) + '-' + idCounter.toString(36) + Math.random().toString(36).slice(2, 6), text: clean, status: 'active', createdAt: Number(now) || Date.now(), doneAt: null }
  s.items.unshift(item)
  return { ok: true, store: s, item }
}

export function setGoalStatus(store, { id, status, now = Date.now() } = {}) {
  const s = normalizeGoalStore(store)
  if (status !== 'active' && status !== 'done') return { ok: false, error: "status 只能是 'active' 或 'done'", store: s }
  const item = s.items.find((x) => x.id === id)
  if (!item) return { ok: false, error: '目标不存在', store: s }
  item.status = status
  item.doneAt = status === 'done' ? (Number(now) || Date.now()) : null
  return { ok: true, store: s, item }
}

export function removeGoal(store, { id } = {}) {
  const s = normalizeGoalStore(store)
  const idx = s.items.findIndex((x) => x.id === id)
  if (idx < 0) return { ok: false, error: '目标不存在', store: s }
  const [removed] = s.items.splice(idx, 1)
  return { ok: true, store: s, removed }
}

export async function readGoals(dataDir) {
  const raw = await readJsonFile(pathsOf(dataDir).goalsFile, null)
  return normalizeGoalStore(raw)
}

export async function writeGoals(dataDir, store) {
  const s = normalizeGoalStore(store)
  await atomicWrite(pathsOf(dataDir).goalsFile, JSON.stringify(s, null, 2) + '\n')
  return s
}
