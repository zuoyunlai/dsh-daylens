/**
 * Local-only AI egress receipt log.
 * Records WHO/WHEN/HOW MUCH metadata for each model request, never prompt/output content.
 * Users can audit and clear it; it is never uploaded automatically.
 */
import { pathsOf, readJsonFile, atomicWrite, withFileLock } from './store.js'

const MAX_ENTRIES = 300
const MAX_STRING = 120

function short(value, max = MAX_STRING) {
  return String(value == null ? '' : value).replace(/[\r\n]+/g, ' ').slice(0, max)
}

function normalizeEntry(input) {
  const src = input && typeof input === 'object' ? input : {}
  const fields = Array.isArray(src.fields)
    ? [...new Set(src.fields.map((x) => short(x, 40)).filter(Boolean))].slice(0, 20)
    : []
  const entry = {
    at: Number.isFinite(Number(src.at)) ? Math.floor(Number(src.at)) : Date.now(),
    trigger: short(src.trigger || 'manual', 30),
    kind: short(src.kind || 'unknown', 40),
    provider: short(src.provider || '', 80),
    model: short(src.model || '', 120),
    fields,
    chars: Number.isFinite(Number(src.chars)) ? Math.max(0, Math.floor(Number(src.chars))) : 0,
    ok: src.ok !== false,
  }
  const attempt = Number(src.attempt)
  if (Number.isFinite(attempt) && attempt > 0) entry.attempt = Math.floor(attempt)
  if (src.error) entry.error = short(src.error, 200)
  return entry
}

export async function appendEgress(dataDir, input) {
  const entry = normalizeEntry(input)
  try {
    return await withFileLock(pathsOf(dataDir).egressFile, async () => {
      const current = await readJsonFile(pathsOf(dataDir).egressFile, { v: 1, entries: [] })
      const entries = Array.isArray(current && current.entries) ? current.entries.slice(-(MAX_ENTRIES - 1)) : []
      entries.push(entry)
      await atomicWrite(pathsOf(dataDir).egressFile, JSON.stringify({ v: 1, entries }, null, 0))
      return entry
    })
  } catch {
    return null
  }
}

/** Return newest-first entries. Never throws: a corrupt/missing log is empty. */
export async function readEgressLog(dataDir, limit = 20) {
  try {
    const current = await readJsonFile(pathsOf(dataDir).egressFile, { v: 1, entries: [] })
    const entries = Array.isArray(current && current.entries) ? current.entries : []
    const n = Math.max(1, Math.min(MAX_ENTRIES, Math.floor(Number(limit) || 20)))
    return entries.slice(-n).reverse()
  } catch {
    return []
  }
}

export async function clearEgressLog(dataDir) {
  try {
    await withFileLock(pathsOf(dataDir).egressFile, async () => {
      await atomicWrite(pathsOf(dataDir).egressFile, JSON.stringify({ v: 1, entries: [] }))
    })
  } catch { /* best effort */ }
}
