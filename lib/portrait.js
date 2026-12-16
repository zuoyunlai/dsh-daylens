/**
 * Long-term behavioural portrait v1 (local, deterministic, AI-off friendly).
 *
 * Two views share the same aggregation shape:
 * - buildPortrait(): local full aggregation from daily snapshots (apps/categories/hourly/focus).
 * - buildAiPortrait(): AI-safe view built ONLY from each snapshot's `ai` aggregate (privacy-filtered
 *   at snapshot time: no titles, no private-category sample time); days whose old snapshot lacks
 *   AI-safe detail contribute only numeric totals and are counted in coverage fields.
 *
 * No personality/mental-health labels, no productivity score. Observations are neutral, checkable
 * summaries of the numbers in the same object.
 */
import { addDaysKey, dayKey, isValidDate } from './dates.js'
import { formatDuration } from './aggregate.js'

export const PORTRAIT_WINDOWS = {
  week: { key: 'week', days: 7, label: '近 7 天' },
  month: { key: 'month', days: 28, label: '近 4 周' },
}

const HOUR_MS = 3600000
const NIGHT_HOURS = new Set([22, 23, 0, 1, 2, 3, 4, 5])
const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10
const roundMs = (ms) => Math.max(0, Math.round((Number(ms) || 0) / 1000) * 1000)
const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000
const hourRange = (h) => String(h).padStart(2, '0') + ':00–' + (h === 23 ? '24:00' : String(h + 1).padStart(2, '0') + ':00')

function median(values) {
  const list = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b)
  if (list.length === 0) return 0
  const mid = Math.floor(list.length / 2)
  return list.length % 2 ? list[mid] : Math.round((list[mid - 1] + list[mid]) / 2)
}

function weekdayOf(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, m - 1, d).getDay()
}

export function normalizePortraitWindow(window) {
  const key = window === undefined || window === null || window === '' ? 'week' : String(window)
  return Object.prototype.hasOwnProperty.call(PORTRAIT_WINDOWS, key) ? PORTRAIT_WINDOWS[key] : null
}

function localDay(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null
  return {
    activeMs: Number(snapshot.activeMs) || 0,
    idleMs: Number(snapshot.idleMs) || 0,
    trackedMs: Number(snapshot.trackedMs) || 0,
    switches: Number(snapshot.switches) || 0,
    averageBlockMs: Number(snapshot.averageBlockMs) || 0,
    medianBlockMs: Number(snapshot.medianBlockMs) || 0,
    longestFocusMs: Number(snapshot.longestFocusMs) || 0,
    hourlyActiveMs: Array.isArray(snapshot.hourlyActiveMs) ? snapshot.hourlyActiveMs.map((n) => Number(n) || 0) : null,
    hourlySwitches: Array.isArray(snapshot.hourlySwitches) ? snapshot.hourlySwitches.map((n) => Number(n) || 0) : null,
    apps: Array.isArray(snapshot.apps) ? snapshot.apps.map((a) => ({ app: a.app, activeMs: Number(a.activeMs) || 0, titleCount: Number(a.titleCount) || 0 })) : null,
    categories: Array.isArray(snapshot.categories) ? snapshot.categories.map((c) => ({ name: c.name, activeMs: Number(c.activeMs) || 0, private: c.private === true, uncategorized: c.uncategorized === true })) : null,
    projects: Array.isArray(snapshot.projects) ? snapshot.projects.map((p) => ({ name: p.name, activeMs: Number(p.activeMs) || 0, unassigned: p.unassigned === true })) : null,
    detail: true,
  }
}

function aiDay(snapshot) {
  const ai = snapshot && snapshot.ai
  if (!ai || typeof ai !== 'object') return null
  const hasHourly = Array.isArray(ai.hourlyActiveMinutes)
  const hasApps = Array.isArray(ai.apps)
  const hasCategories = Array.isArray(ai.categories)
  const hasProjects = Array.isArray(ai.projects)
  const hasDetail = hasHourly || hasApps || hasCategories || hasProjects
  return {
    activeMs: Math.round((Number(ai.activeMinutes) || 0) * 60000),
    idleMs: Math.round((Number(ai.idleMinutes) || 0) * 60000),
    trackedMs: Math.round((Number(ai.trackedMinutes) || 0) * 60000),
    switches: Number(ai.appSwitchCount) || 0,
    averageBlockMs: Math.round((Number(ai.averageFocusBlockMinutes) || 0) * 60000),
    medianBlockMs: Math.round((Number(ai.medianFocusBlockMinutes) || 0) * 60000),
    longestFocusMs: Math.round((Number(ai.longestFocusBlockMinutes) || 0) * 60000),
    hourlyActiveMs: hasHourly ? ai.hourlyActiveMinutes.slice(0, 24).map((m) => Math.round((Number(m) || 0) * 60000)) : null,
    hourlySwitches: Array.isArray(ai.hourlySwitches) ? ai.hourlySwitches.slice(0, 24).map((n) => Number(n) || 0) : null,
    apps: hasApps ? ai.apps.map((a) => ({ app: a.app, activeMs: Math.round((Number(a.minutes) || 0) * 60000), titleCount: Number(a.titleCount) || 0 })) : null,
    categories: hasCategories ? ai.categories.map((c) => ({ name: c.name, activeMs: Math.round((Number(c.minutes) || 0) * 60000), private: false, uncategorized: false })) : null,
    projects: hasProjects ? ai.projects.map((p) => ({ name: p.name, activeMs: Math.round((Number(p.minutes) || 0) * 60000), unassigned: p.unassigned === true })) : null,
    detail: hasDetail,
  }
}

function aggregatePortrait({ days, experimentsStore, endDate, window, source, now, lang = 'zh' }) {
  const win = normalizePortraitWindow(window)
  if (!isValidDate(endDate)) throw new Error('日期格式应为 YYYY-MM-DD')
  if (!win) throw new Error("window 只能是 'week' 或 'month'")
  const dateKeys = []
  for (let i = win.days - 1; i >= 0; i -= 1) dateKeys.push(addDaysKey(endDate, -i))
  const entries = []
  for (const date of dateKeys) {
    const snap = days && days[date]
    const data = source === 'ai' ? aiDay(snap) : localDay(snap)
    // Local snapshots only exist for days with activity; for AI a snapshot with ai=null is treated as no data.
    if (!data) continue
    if (!(data.activeMs > 0) && !(data.switches > 0)) continue
    entries.push({ date, data })
  }
  const daysWithData = entries.length
  const totals = {
    activeMs: roundMs(entries.reduce((s, e) => s + (Number(e.data.activeMs) || 0), 0)),
    idleMs: roundMs(entries.reduce((s, e) => s + (Number(e.data.idleMs) || 0), 0)),
    trackedMs: roundMs(entries.reduce((s, e) => s + (Number(e.data.trackedMs) || 0), 0)),
    switches: entries.reduce((s, e) => s + (Number(e.data.switches) || 0), 0),
  }
  const avgActiveMs = daysWithData > 0 ? totals.activeMs / daysWithData : 0
  const avgSwitches = daysWithData > 0 ? totals.switches / daysWithData : 0

  // Rhythm: local hours; hourly detail only from days that actually carry hourly arrays.
  const hourlyActiveMs = Array.from({ length: 24 }, () => 0)
  let hourlyDays = 0
  let appsDays = 0
  let categoriesDays = 0
  let projectsDays = 0
  for (const { data } of entries) {
    if (Array.isArray(data.hourlyActiveMs)) {
      hourlyDays += 1
      for (let h = 0; h < 24; h += 1) hourlyActiveMs[h] += Number(data.hourlyActiveMs[h]) || 0
    }
    if (Array.isArray(data.apps) && data.apps.length > 0) appsDays += 1
    if (Array.isArray(data.categories) && data.categories.length > 0) categoriesDays += 1
    if (Array.isArray(data.projects) && data.projects.length > 0) projectsDays += 1
  }
  const hourlyTotal = hourlyActiveMs.reduce((s, n) => s + n, 0)
  const peakHours = hourlyActiveMs.map((activeMs, hour) => ({ hour, label: hourRange(hour), activeMs: roundMs(activeMs) }))
    .filter((p) => p.activeMs > 0)
    .sort((a, b) => b.activeMs - a.activeMs || a.hour - b.hour)
    .slice(0, 3)
    .map((p) => ({ ...p, share: hourlyTotal > 0 ? round3(p.activeMs / hourlyTotal) : 0 }))
  const activeHours = hourlyActiveMs.map((v, h) => (v > 0 ? h : null)).filter((h) => h !== null)
  const nightActiveMs = roundMs([...NIGHT_HOURS].reduce((s, h) => s + (hourlyActiveMs[h] || 0), 0))
  // Match numerator coverage: only days that actually carry hourly detail contribute to the denominator.
  const hourlyTotalMs = hourlyActiveMs.reduce((s, n) => s + (Number(n) || 0), 0)
  const nightShare = hourlyTotalMs > 0 ? round3(nightActiveMs / hourlyTotalMs) : 0
  let lateNightDays = 0
  let weekdayActiveMs = 0
  let weekendActiveMs = 0
  let weekdayDays = 0
  let weekendDays = 0
  const hourByWeekday = Array.from({ length: 7 }, () => Array(24).fill(0))
  for (const { date, data } of entries) {
    if (Array.isArray(data.hourlyActiveMs)) {
      const nightMs = [...NIGHT_HOURS].reduce((s, h) => s + (Number(data.hourlyActiveMs[h]) || 0), 0)
      if (nightMs >= 30 * 60000) lateNightDays += 1
      const wdRow = (weekdayOf(date) + 6) % 7 // Monday-first rows for the local heatmap
      for (let h = 0; h < 24; h += 1) hourByWeekday[wdRow][h] += Number(data.hourlyActiveMs[h]) || 0
    }
    const day = weekdayOf(date)
    if (day === 0 || day === 6) { weekendActiveMs += Number(data.activeMs) || 0; weekendDays += 1 } else { weekdayActiveMs += Number(data.activeMs) || 0; weekdayDays += 1 }
  }

  // Focus metrics across days that have data.
  const medianDailyFocusMs = roundMs(median(entries.map((e) => Number(e.data.medianBlockMs) || 0)))
  const averageFocusMs = roundMs(daysWithData > 0 ? entries.reduce((s, e) => s + (Number(e.data.averageBlockMs) || 0), 0) / daysWithData : 0)
  const longestFocusMs = roundMs(Math.max(0, ...entries.map((e) => Number(e.data.longestFocusMs) || 0)))
  const switchesPerHour = totals.activeMs > 0 ? round1(totals.switches / (totals.activeMs / HOUR_MS)) : 0

  // Apps / categories aggregation.
  const appMap = new Map()
  for (const { data } of entries) {
    if (!Array.isArray(data.apps)) continue
    for (const a of data.apps) {
      if (!a || typeof a.app !== 'string' || !a.app) continue
      appMap.set(a.app, (appMap.get(a.app) || 0) + (Number(a.activeMs) || 0))
    }
  }
  const appTotal = [...appMap.values()].reduce((s, n) => s + n, 0)
  const apps = [...appMap.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, 8).map(([app, activeMs]) => ({
    app, activeMs: roundMs(activeMs), share: appTotal > 0 ? round3(activeMs / appTotal) : 0,
  }))
  const catMap = new Map()
  for (const { data } of entries) {
    if (!Array.isArray(data.categories)) continue
    for (const c of data.categories) {
      if (!c || typeof c.name !== 'string' || !c.name) continue
      const prev = catMap.get(c.name) || { name: c.name, activeMs: 0, private: false, uncategorized: false }
      prev.activeMs += Number(c.activeMs) || 0
      prev.private = prev.private || c.private === true
      prev.uncategorized = prev.uncategorized || c.uncategorized === true
      catMap.set(c.name, prev)
    }
  }
  const catTotal = [...catMap.values()].reduce((s, c) => s + c.activeMs, 0)
  const categories = [...catMap.values()].sort((a, b) => b.activeMs - a.activeMs || String(a.name).localeCompare(String(b.name))).slice(0, 8).map((c) => ({
    name: c.name, activeMs: roundMs(c.activeMs), share: catTotal > 0 ? round3(c.activeMs / catTotal) : 0, private: c.private, uncategorized: c.uncategorized,
  }))

  // Projects aggregation (explicit projectRules; unmatched → 未归属项目).
  const projectMap = new Map()
  for (const { data } of entries) {
    if (!Array.isArray(data.projects)) continue
    for (const p of data.projects) {
      if (!p || typeof p.name !== 'string' || !p.name) continue
      const prev = projectMap.get(p.name) || { name: p.name, activeMs: 0, unassigned: p.unassigned === true }
      prev.activeMs += Number(p.activeMs) || 0
      prev.unassigned = prev.unassigned || p.unassigned === true
      projectMap.set(p.name, prev)
    }
  }
  const projectTotal = [...projectMap.values()].reduce((s, p) => s + p.activeMs, 0)
  const projects = [...projectMap.values()].sort((a, b) => b.activeMs - a.activeMs || String(a.name).localeCompare(String(b.name))).slice(0, 8).map((p) => ({
    name: p.name, activeMs: roundMs(p.activeMs), share: projectTotal > 0 ? round3(p.activeMs / projectTotal) : 0, unassigned: p.unassigned,
  }))

  // Experiment feedback resolved inside the window.
  const startDate = dateKeys[0]
  const items = []
  for (const it of Array.isArray(experimentsStore && experimentsStore.items) ? experimentsStore.items : []) {
    if (!it || (it.status !== 'tried' && it.status !== 'skipped')) continue
    const d = it.resolvedAt ? dayKey(it.resolvedAt) : it.targetDate
    if (typeof d === 'string' && d >= startDate && d <= endDate) items.push({ id: it.id, text: it.text, date: d, result: it.status })
  }
  items.sort((a, b) => String(a.date).localeCompare(String(b.date)))
  const experiments = { tried: items.filter((i) => i.result === 'tried').length, skipped: items.filter((i) => i.result === 'skipped').length, items: items.slice(0, 10) }
  const coveredDayWord = '天'
  const observations = buildObservations({ windowLabel: win.label, windowDays: win.days, daysWithData, totals, avgActiveMs, avgSwitches, focus: { medianDailyFocusMs, averageFocusMs, longestFocusMs, switchesPerHour }, rhythm: { peakHours, hourlyDays, activeHours, nightActiveMs, nightShare, lateNightDays, weekdayActiveMs, weekendActiveMs, weekdayDays, weekendDays }, apps, appsDays, categories, categoriesDays, projects, projectsDays, experiments, coveredDayWord }, lang)

  return {
    ok: true,
    window: win.key,
    windowLabel: win.label,
    windowDays: win.days,
    startDate,
    endDate,
    generatedAt: now,
    coverage: { windowDays: win.days, daysWithData, hourlyDays, appsDays, categoriesDays, projectsDays, partial: daysWithData < win.days },
    totals: { activeMs: totals.activeMs, avgActiveMs: roundMs(avgActiveMs), switches: totals.switches, avgSwitches: round1(avgSwitches), trackedMs: totals.trackedMs, idleMs: totals.idleMs },
    focus: { medianDailyFocusMs, averageFocusMs, longestFocusMs, switchesPerHour },
    rhythm: {
      hourlyActiveMs: hourlyActiveMs.map((n) => roundMs(n)), hourlyDays, peakHours,
      firstActiveHour: activeHours.length ? activeHours[0] : null, lastActiveHour: activeHours.length ? activeHours[activeHours.length - 1] : null,
      nightActiveMs, nightShare, lateNightDays, weekdayActiveMs: roundMs(weekdayActiveMs), weekendActiveMs: roundMs(weekendActiveMs), weekdayDays, weekendDays,
      // Local-only detail (not included in AI-safe portrait): weekday × hour active ms matrix, Monday-first.
      ...(source === 'local' ? { hourByWeekday: hourByWeekday.map((row) => row.map(roundMs)) } : {}),
    },
    apps, categories, projects, experiments, observations,
  }
}

function buildObservations(p, lang = 'zh') {
  const { windowLabel, windowDays, daysWithData, totals, avgActiveMs, focus, rhythm, apps, appsDays, categories, categoriesDays, projects, projectsDays, experiments } = p
  if (lang === 'en') return buildObservationsEn(p)
  if (daysWithData === 0) return ['所选区间内没有可用的每日快照数据；多记录几天后再来看画像。']
  const out = []
  out.push(`${windowLabel}共有 ${daysWithData}/${windowDays} 天有记录；日均活跃 ${formatDuration(avgActiveMs)}（按有记录的天数计），日均切换 ${round1(totals.switches / daysWithData)} 次。`)
  if (rhythm.hourlyDays > 0 && rhythm.peakHours.length > 0) {
    out.push(`最常见的活跃时段：${rhythm.peakHours.map((h) => h.label).join('、')}（按时段累计活跃时长排序）。`)
  }
  if (rhythm.hourlyDays > 0) {
    out.push(`夜间（22:00–06:00）活跃 ${formatDuration(rhythm.nightActiveMs)}，占小时明细活跃的 ${Math.round(rhythm.nightShare * 100)}%；有 ${rhythm.lateNightDays} 天在夜间的活跃达到 30 分钟以上。`)
  }
  if (rhythm.weekdayDays > 0 && rhythm.weekendDays > 0) {
    out.push(`有记录的 ${rhythm.weekdayDays} 个工作日累计活跃 ${formatDuration(rhythm.weekdayActiveMs)}，${rhythm.weekendDays} 个周末日累计 ${formatDuration(rhythm.weekendActiveMs)}。`)
  }
  out.push(`专注块：按日的专注块中位数 ${formatDuration(focus.medianDailyFocusMs)}，单日最长连续 ${formatDuration(focus.longestFocusMs)}；平均每小时切换 ${focus.switchesPerHour} 次。`)
  if (categoriesDays > 0 && categories.length > 0) out.push(`时间占比最高的分类：${categories.slice(0, 4).map((c) => c.name + ' ' + Math.round(c.share * 100) + '%').join('、')}。`)
  if (appsDays > 0 && apps.length > 0) out.push(`最常在前台的应用：${apps.slice(0, 4).map((a) => a.app + ' ' + Math.round(a.share * 100) + '%').join('、')}。`)
  if (projectsDays > 0 && projects.length > 0) out.push(`项目归属：${projects.slice(0, 4).map((p) => p.name + ' ' + Math.round(p.share * 100) + '%').join('、')}${projects.some((p) => p.unassigned) && projects[0].unassigned ? '（可在设置「项目规则」里把未归属时间归到具体项目）' : '（按“项目规则”匹配应用名或标题；未命中为“未归属项目”）'}。`)
  if (experiments.tried + experiments.skipped > 0) out.push(`小实验：本区间已反馈 ${experiments.tried + experiments.skipped} 次（试了 ${experiments.tried} 次、没试 ${experiments.skipped} 次）。`)
  return out
}

const EN_LABELS = {
  '未分类': 'Uncategorized',
  '未归属项目': 'Unassigned project',
  '已隐藏': 'Hidden',
  '工作 > 开发': 'Work > Development',
  '工作 > 文档': 'Work > Documentation',
  '私有 > 网银': 'Private > Banking',
  '沟通': 'Communication',
  '浏览': 'Browsing',
  '娱乐': 'Entertainment',
}
function labelForLang(name, lang) {
  return lang === 'en' && EN_LABELS[name] ? EN_LABELS[name] : name
}
function formatDurationEn(ms) {
  const sec = Math.max(0, Math.round((Number(ms) || 0) / 1000))
  if (sec < 60) return sec + ' s'
  const min = Math.floor(sec / 60)
  if (min < 60) { const rest = sec % 60; return rest ? min + ' min ' + rest + ' s' : min + ' min' }
  const h = Math.floor(min / 60); const m = min % 60
  return m ? h + ' h ' + m + ' min' : h + ' h'
}
function buildObservationsEn(p) {
  const { windowLabel, windowDays, daysWithData, totals, avgActiveMs, focus, rhythm, apps, appsDays, categories, categoriesDays, projects, projectsDays, experiments } = p
  if (daysWithData === 0) return ['No usable daily snapshot data in the selected range; come back after recording for a few more days.']
  const out = []
  const range = windowLabel === '近 4 周' ? 'Last 4 weeks' : 'Last 7 days'
  out.push(`${range}: records on ${daysWithData}/${windowDays} days; daily average active ${formatDurationEn(avgActiveMs)} (over days with records), daily average switches ${round1(totals.switches / daysWithData)}.`)
  if (rhythm.hourlyDays > 0 && rhythm.peakHours.length > 0) {
    out.push(`Most common active periods: ${rhythm.peakHours.map((h) => h.label).join(', ')} (sorted by cumulative active time).`)
  }
  if (rhythm.hourlyDays > 0) {
    out.push(`Night (22:00–06:00) active ${formatDurationEn(rhythm.nightActiveMs)}, ${Math.round(rhythm.nightShare * 100)}% of hourly-detail active time; ${rhythm.lateNightDays} days had 30+ minutes of night activity.`)
  }
  if (rhythm.weekdayDays > 0 && rhythm.weekendDays > 0) {
    out.push(`Recorded weekdays (${rhythm.weekdayDays}) totaled ${formatDurationEn(rhythm.weekdayActiveMs)}; weekends (${rhythm.weekendDays} days) totaled ${formatDurationEn(rhythm.weekendActiveMs)}.`)
  }
  out.push(`Focus blocks: median daily focus block ${formatDurationEn(focus.medianDailyFocusMs)}, longest single block ${formatDurationEn(focus.longestFocusMs)}; ${focus.switchesPerHour} switches per hour on average.`)
  if (categoriesDays > 0 && categories.length > 0) out.push(`Top categories by time: ${categories.slice(0, 4).map((c) => labelForLang(c.name, 'en') + ' ' + Math.round(c.share * 100) + '%').join(', ')}.`)
  if (appsDays > 0 && apps.length > 0) out.push(`Most frequent foreground apps: ${apps.slice(0, 4).map((a) => a.app + ' ' + Math.round(a.share * 100) + '%').join(', ')}.`)
  if (projectsDays > 0 && projects.length > 0) out.push(`Project assignment: ${projects.slice(0, 4).map((p) => labelForLang(p.name, 'en') + ' ' + Math.round(p.share * 100) + '%').join(', ')}${projects.some((p) => p.unassigned) && projects[0].unassigned ? ' (add mappings for unassigned time in Settings → Project rules)' : ' (matched by Project rules on app name or title; unmatched → “Unassigned project”)'}.`)
  if (experiments.tried + experiments.skipped > 0) out.push(`Experiments: ${experiments.tried + experiments.skipped} check-ins in this range (tried ${experiments.tried}, skipped ${experiments.skipped}).`)
  return out
}

/** Full local portrait from daily snapshots (this is what the local panel shows). */
export function buildPortrait({ days, experimentsStore = { v: 1, items: [] }, endDate, window = 'week', now = Date.now(), lang = 'zh' }) {
  return aggregatePortrait({ days, experimentsStore, endDate, window, source: 'local', now, lang })
}

/**
 * AI-safe portrait: built only from snapshots' `ai` aggregate (no titles, no private-category
 * time). Old snapshots that lack AI-safe detail still contribute numeric totals only.
 */
export function buildAiPortrait({ days, experimentsStore = { v: 1, items: [] }, endDate, window = 'week', now = Date.now(), lang = 'zh' }) {
  return aggregatePortrait({ days, experimentsStore, endDate, window, source: 'ai', now, lang })
}
