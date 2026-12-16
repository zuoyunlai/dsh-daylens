/**
 * Privacy rules (borrowed from ActivityWatch watcher-side privacy_filter):
 *   { pattern: regex string, field: 'app' | 'title', action: 'drop' | 'redact', replacement? }
 * - Invalid rules are reported by sanitizePrivacyRules() and skipped by compilePrivacyRules().
 * - 'drop' removes the whole sample; 'redact' replaces the matched field (default replacement "已隐藏")
 *   while keeping the app/time accounting.
 * - The collector applies the same rules before writing; the aggregator re-applies them on read so
 *   old raw samples are filtered by the current rules too (raw files themselves are not rewritten).
 */

import { isSafeRegexPattern, UNSAFE_REGEX_ERROR } from './regex-safety.js'

export const PRIVACY_DEFAULT_REPLACEMENT = '已隐藏'
export const DEFAULT_PRIVACY_RULES = []

export function sanitizePrivacyRules(raw) {
  if (!Array.isArray(raw)) return { ok: false, rules: [], errors: ['隐私规则必须是 JSON 数组'] }
  const rules = []
  const errors = []
  raw.forEach((item, index) => {
    const label = `第 ${index + 1} 条`
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push(`${label}：必须是对象 { pattern, field, action, replacement? }`)
      return
    }
    const pattern = typeof item.pattern === 'string' ? item.pattern.trim() : ''
    if (!pattern || pattern.length > 300) {
      errors.push(`${label}：pattern 不能为空且不超过 300 字符`)
      return
    }
    try { new RegExp(pattern, 'i') } catch (error) {
      errors.push(`${label}：正则无效（${String(error?.message || error)}）`)
      return
    }
    if (!isSafeRegexPattern(pattern)) {
      errors.push(`${label}：${UNSAFE_REGEX_ERROR}`)
      return
    }
    const field = item.field === undefined || item.field === null ? 'title' : item.field
    if (field !== 'app' && field !== 'title') {
      errors.push(`${label}：field 只能是 'app' 或 'title'`)
      return
    }
    const action = item.action === undefined || item.action === null ? 'redact' : item.action
    if (action !== 'drop' && action !== 'redact') {
      errors.push(`${label}：action 只能是 'drop' 或 'redact'`)
      return
    }
    let replacement = PRIVACY_DEFAULT_REPLACEMENT
    if (action === 'redact' && item.replacement !== undefined && item.replacement !== null) {
      if (typeof item.replacement !== 'string' || item.replacement.length > 80) {
        errors.push(`${label}：replacement 必须是不超过 80 字符的字符串`)
        return
      }
      replacement = item.replacement || PRIVACY_DEFAULT_REPLACEMENT
    }
    const rule = { pattern, field, action }
    if (action === 'redact') rule.replacement = replacement
    rules.push(rule)
  })
  if (raw.length > 100) errors.push('隐私规则最多 100 条')
  return { ok: errors.length === 0, rules: rules.slice(0, 100), errors }
}

/** Compile sanitized rules into RegExp objects; invalid entries are skipped defensively. */
export function compilePrivacyRules(rules) {
  const out = []
  if (!Array.isArray(rules)) return out
  for (const rule of rules) {
    if (!rule || typeof rule !== 'object') continue
    const pattern = typeof rule.pattern === 'string' ? rule.pattern : ''
    if (!pattern) continue
    let regex
    try { regex = new RegExp(pattern, 'i') } catch { continue }
    const field = rule.field === 'app' ? 'app' : 'title'
    const action = rule.action === 'drop' ? 'drop' : 'redact'
    const replacement = typeof rule.replacement === 'string' && rule.replacement ? rule.replacement : PRIVACY_DEFAULT_REPLACEMENT
    out.push({ regex, field, action, replacement })
  }
  return out
}

/**
 * Apply compiled rules to (app, title). Returns null when a 'drop' rule matches,
 * otherwise a new { app, title } pair (redacted as configured).
 */
export function applyCompiledPrivacyRules(compiled, app, title) {
  let a = String(app ?? '')
  let t = String(title ?? '')
  if (!Array.isArray(compiled) || compiled.length === 0) return { app: a, title: t }
  for (const rule of compiled) {
    if (!rule || !rule.regex) continue
    const value = rule.field === 'app' ? a : t
    if (!rule.regex.test(value)) continue
    if (rule.action === 'drop') return null
    if (rule.field === 'app') a = rule.replacement
    else t = rule.replacement
  }
  return { app: a, title: t }
}

/** Convenience for tests/callers with uncompiled sanitized rules. */
export function applyPrivacyRules(sample, rules) {
  return applyCompiledPrivacyRules(compilePrivacyRules(rules), sample?.app, sample?.title)
}
