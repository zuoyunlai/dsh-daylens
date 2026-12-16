/**
 * App display aliases: merge multiple process entry points (e.g. claude / Claude CLI) into one
 * display name for aggregation, categories, weekly trends and AI-visible app stats.
 * Applied after exclusions and privacy rules (so those still see the original process name);
 * raw samples are never rewritten.
 */
export function normalizeAliasKey(value) {
  let k = String(value ?? '').trim().toLowerCase()
  if (k.endsWith('.exe')) k = k.slice(0, -4)
  return k.trim()
}

export function normalizeAppAliases(raw) {
  if (!Array.isArray(raw)) return []
  const out = []
  const seen = new Set()
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const from = typeof item.from === 'string' ? item.from.trim() : ''
    const to = typeof item.to === 'string' ? item.to.trim() : ''
    if (!from || !to || from.length > 80 || to.length > 80) continue
    const key = normalizeAliasKey(from)
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push({ from, to })
    if (out.length >= 100) break
  }
  return out
}

export function validateAppAliases(raw) {
  if (!Array.isArray(raw)) return { ok: false, error: '应用别名必须是数组' }
  if (raw.length > 100) return { ok: false, error: '应用别名最多 100 条' }
  const errors = []
  const rules = []
  const seen = new Set()
  raw.forEach((item, index) => {
    const label = `第 ${index + 1} 条`
    if (!item || typeof item !== 'object' || Array.isArray(item)) { errors.push(`${label}：必须是 { from, to }`); return }
    const from = typeof item.from === 'string' ? item.from.trim() : ''
    const to = typeof item.to === 'string' ? item.to.trim() : ''
    if (!from || from.length > 80) { errors.push(`${label}：from 不能为空且不超过 80 字符`); return }
    if (!to || to.length > 80) { errors.push(`${label}：to 不能为空且不超过 80 字符`); return }
    const key = normalizeAliasKey(from)
    if (!key) { errors.push(`${label}：from 无效`); return }
    if (seen.has(key)) { errors.push(`${label}：from「${from}」重复`); return }
    seen.add(key)
    rules.push({ from, to })
  })
  if (errors.length > 0) return { ok: false, error: errors.slice(0, 3).join('；') }
  return { ok: true, rules }
}

export function buildAliasMap(rules) {
  const map = new Map()
  for (const rule of normalizeAppAliases(rules)) map.set(normalizeAliasKey(rule.from), rule.to)
  return map
}
