/**
 * Explicit project dimension: { name, regex, priority? } rules matched against app name or
 * normalized window title (case-insensitive), after exclusions/privacy/aliases. Samples matching
 * no rule belong to "未归属项目". Project assignment is local metadata only — raw is never rewritten.
 */
import { isSafeRegexPattern, UNSAFE_REGEX_ERROR } from './regex-safety.js'

export const UNASSIGNED_PROJECT = '未归属项目'

function cleanProjectName(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

/** Validate & normalize project rules. Returns { ok, rules, errors }. */
export function sanitizeProjectRules(raw) {
  if (!Array.isArray(raw)) return { ok: false, rules: [], errors: ['项目规则必须是 JSON 数组'] }
  const rules = []
  const errors = []
  raw.forEach((item, index) => {
    const label = `第 ${index + 1} 条`
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push(`${label}：必须是对象 { name, regex, priority? }`)
      return
    }
    const name = cleanProjectName(item.name)
    if (!name || name.length > 80) {
      errors.push(`${label}：name 不能为空且不超过 80 字符`)
      return
    }
    if (name === UNASSIGNED_PROJECT) {
      errors.push(`${label}：name 不能使用保留名「${UNASSIGNED_PROJECT}」`)
      return
    }
    const regex = typeof item.regex === 'string' ? item.regex.trim() : ''
    if (!regex || regex.length > 500) {
      errors.push(`${label}：regex 不能为空且不超过 500 字符`)
      return
    }
    try { new RegExp(regex, 'i') } catch (error) {
      errors.push(`${label}：正则无效（${String(error?.message || error)}）`)
      return
    }
    if (!isSafeRegexPattern(regex)) {
      errors.push(`${label}：${UNSAFE_REGEX_ERROR}`)
      return
    }
    const rule = { name, regex }
    if (item.priority !== undefined && item.priority !== null && item.priority !== '') {
      const priority = Number(item.priority)
      if (!Number.isFinite(priority)) {
        errors.push(`${label}：priority 必须是数字`)
        return
      }
      rule.priority = Math.round(priority)
    }
    rules.push(rule)
  })
  if (raw.length > 50) errors.push('项目规则最多 50 条')
  return { ok: errors.length === 0, rules: rules.slice(0, 50), errors }
}

/** Compile sanitized project rules; invalid entries are skipped defensively. */
export function compileProjectRules(rules) {
  const out = []
  if (!Array.isArray(rules)) return out
  for (let i = 0; i < rules.length; i += 1) {
    const r = rules[i]
    if (!r || typeof r !== 'object') continue
    const name = cleanProjectName(r.name)
    const source = typeof r.regex === 'string' ? r.regex : ''
    if (!name || !source) continue
    let regex
    try { regex = new RegExp(source, 'i') } catch { continue }
    const priority = r.priority !== undefined && r.priority !== null && Number.isFinite(Number(r.priority)) ? Number(r.priority) : null
    out.push({ name, regex, priority, order: i })
  }
  return out
}

/**
 * Classify one window into a project. Rank = explicit priority else 0; a later rule wins ties
 * (same tie contract as categories). Returns { name, unassigned, priority }.
 */
export function classifyProject(compiled, app, title) {
  const appStr = String(app ?? '')
  const titleStr = String(title ?? '')
  let best = null
  let bestRank = -Infinity
  if (Array.isArray(compiled)) {
    for (const rule of compiled) {
      if (!rule || !rule.regex) continue
      if (!rule.regex.test(appStr) && !rule.regex.test(titleStr)) continue
      const rank = rule.priority !== null && rule.priority !== undefined ? rule.priority : 0
      if (best === null || rank >= bestRank) {
        best = rule
        bestRank = rank
      }
    }
  }
  if (best === null) return { name: UNASSIGNED_PROJECT, unassigned: true, priority: null }
  return { name: best.name, unassigned: false, priority: bestRank }
}
