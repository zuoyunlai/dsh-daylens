/**
 * Local, deterministic category rules (borrowed from ActivityWatch classify semantics).
 * - Category names are hierarchical paths joined by " > " (1–4 levels).
 * - A rule is { name, regex, priority?, private? }; regex is tested case-insensitively
 *   against the app name and the window title separately.
 * - Effective rank = explicit priority, else depth × 10; ties go to the later rule.
 * - No matching rule → Uncategorized.
 * - Rules with an invalid regex are reported by sanitizeCategories() and never crash compilation.
 */

import { isSafeRegexPattern, UNSAFE_REGEX_ERROR } from './regex-safety.js'

export const UNCATEGORIZED_NAME = '未分类'

export const DEFAULT_CATEGORIES = [
  {
    name: '工作 > 开发',
    regex: 'Visual Studio Code|VS Code|VSCode|Cursor|PyCharm|IntelliJ|WebStorm|GoLand|CLion|Sublime Text|Neovim|Vim|Windows Terminal|WindowsTerminal|PowerShell|pwsh|GitHub|Git Bash|Docker|Postman|HBuilder|Android Studio|Xcode',
  },
  {
    name: '工作 > 文档',
    regex: 'Microsoft Word|Word|Excel|PowerPoint|WPS|LibreOffice|Acrobat|PDF|Notion|Obsidian|Typora|语雀|飞书文档|Google Docs|Google Sheets|石墨文档',
  },
  { name: '沟通', regex: '微信|WeChat|企业微信|WeCom|QQ|钉钉|DingTalk|飞书|Feishu|Lark|Slack|Telegram|Discord|Microsoft Teams|腾讯会议|Zoom' },
  { name: '浏览', regex: 'Microsoft Edge|Google Chrome|Mozilla Firefox|Firefox|Safari|msedge|chrome|Arc|Brave' },
  { name: '娱乐', regex: 'YouTube|哔哩哔哩|bilibili|抖音|TikTok|网易云音乐|QQ音乐|Spotify|Steam|Netflix|爱奇艺|腾讯视频|Minecraft|原神' },
]

export function splitCategoryName(name) {
  return String(name ?? '')
    .split('>')
    .map((s) => s.trim())
    .filter(Boolean)
}

/** Validate & normalize a category rule list. Returns { ok, rules, errors }. */
export function sanitizeCategories(raw) {
  if (!Array.isArray(raw)) return { ok: false, rules: [], errors: ['分类规则必须是 JSON 数组'] }
  const rules = []
  const errors = []
  raw.forEach((item, index) => {
    const label = `第 ${index + 1} 条`
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push(`${label}：必须是对象 { name, regex, priority?, private? }`)
      return
    }
    const path = splitCategoryName(item.name)
    if (path.length === 0 || path.length > 4) {
      errors.push(`${label}：name 必须是 1–4 层、用 ">" 分隔的分类路径`)
      return
    }
    const name = path.join(' > ')
    if (name.length > 120) {
      errors.push(`${label}：分类名过长（最多 120 字）`)
      return
    }
    const regex = typeof item.regex === 'string' ? item.regex.trim() : ''
    if (!regex || regex.length > 500) {
      errors.push(`${label}：regex 不能为空且不超过 500 字符`)
      return
    }
    try {
      // Same flags we compile with later; catches invalid user-supplied patterns and JS-only errors early.
      new RegExp(regex, 'i')
    } catch (error) {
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
    if (item.private === true) rule.private = true
    rules.push(rule)
  })
  if (raw.length > 100) errors.push('分类规则最多 100 条')
  return { ok: errors.length === 0, rules: rules.slice(0, 100), errors }
}

/** Compile sanitized rules into regex objects; invalid entries are skipped defensively. */
export function compileCategories(rules) {
  const out = []
  if (!Array.isArray(rules)) return out
  for (let i = 0; i < rules.length; i += 1) {
    const r = rules[i]
    if (!r || typeof r !== 'object') continue
    const path = splitCategoryName(r.name)
    if (path.length === 0) continue
    const regexSource = typeof r.regex === 'string' ? r.regex : ''
    if (!regexSource) continue
    let regex
    try { regex = new RegExp(regexSource, 'i') } catch { continue }
    const priority = Number.isFinite(Number(r.priority)) && r.priority !== null && r.priority !== undefined ? Number(r.priority) : null
    out.push({ name: path.join(' > '), path, regex, priority, private: r.private === true, order: i })
  }
  return out
}

/**
 * Classify one window (app + title) against compiled rules.
 * @param {ReturnType<typeof compileCategories>} compiled
 * @returns {{ name: string, path: string[], private: boolean, uncategorized: boolean, priority: number|null }}
 */
export function classifyWindow(compiled, app, title) {
  const appStr = String(app ?? '')
  const titleStr = String(title ?? '')
  let best = null
  let bestRank = -Infinity
  if (Array.isArray(compiled)) {
    for (const rule of compiled) {
      if (!rule || !rule.regex) continue
      if (!rule.regex.test(appStr) && !rule.regex.test(titleStr)) continue
      const rank = rule.priority !== null && rule.priority !== undefined ? rule.priority : rule.path.length * 10
      // >= : a later rule wins ties (same contract as ActivityWatch _pick_category).
      if (best === null || rank >= bestRank) {
        best = rule
        bestRank = rank
      }
    }
  }
  if (best === null) {
    return { name: UNCATEGORIZED_NAME, path: ['Uncategorized'], private: false, uncategorized: true, priority: null }
  }
  return { name: best.name, path: best.path, private: best.private === true, uncategorized: false, priority: bestRank }
}
