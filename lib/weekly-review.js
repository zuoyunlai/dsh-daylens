/**
 * Deterministic, local-only weekly review (no AI call).
 * Summarizes the 7 days ending at anchorDate, compares with the prior 7 days,
 * and folds in the user's small-experiment outcomes for the same window.
 */
import { buildWeeklySummary } from './weekly.js'
import { normalizeExperimentStore } from './experiments.js'

function fmtDuration(ms) {
  const min = Math.round(Math.max(0, Number(ms) || 0) / 60000)
  if (min < 60) return `${min} 分钟`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h} 小时 ${m} 分钟` : `${h} 小时`
}

export function buildWeeklyReview({ snapshotDays, experimentStore, endDate, lang = 'zh' }) {
  const weekly = buildWeeklySummary(snapshotDays, endDate)
  const store = normalizeExperimentStore(experimentStore)
  const inWindow = store.items.filter((it) => {
    const day = it.resolvedAt ? new Date(it.resolvedAt) : null
    // local date key of resolution (or targetDate for planned items)
    const key = day && !Number.isNaN(day.getTime())
      ? `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
      : String(it.targetDate || '')
    return key >= weekly.startDate && key <= weekly.endDate
  })
  const counts = { tried: 0, skipped: 0, later: 0, planned: 0 }
  for (const it of inWindow) {
    if (it.status === 'tried') counts.tried += 1
    else if (it.status === 'skipped') counts.skipped += 1
    else if (it.status === 'later') counts.later += 1
    else counts.planned += 1
  }
  const resolved = inWindow
    .filter((it) => it.status === 'tried' || it.status === 'skipped')
    .sort((a, b) => (b.resolvedAt || 0) - (a.resolvedAt || 0))
    .slice(0, 5)
    .map((it) => ({ text: it.text, result: it.status, targetDate: it.targetDate, resolvedAt: it.resolvedAt || null }))
  const deltaText = weekly.delta.activePct === null
    ? '上周没有可比的活跃记录'
    : `活跃时长较前一周 ${weekly.delta.activePct >= 0 ? '增加' : '减少'} ${Math.abs(weekly.delta.activePct)}%`
  const topApp = weekly.topApps && weekly.topApps[0] ? weekly.topApps[0].app : null
  const text = `本周（${weekly.startDate} 至 ${weekly.endDate}）记录 ${weekly.current.daysWithData} 天，累计活跃约 ${fmtDuration(weekly.current.totalActiveMs)}；${deltaText}。${topApp ? `最常在前台的应用是 ${topApp}。` : ''} 小实验：试了 ${counts.tried} 个，跳过 ${counts.skipped} 个，待反馈 ${counts.planned} 个。`
  return {
    ok: true,
    kind: 'deterministic_local',
    lang: lang === 'en' ? 'en' : 'zh',
    startDate: weekly.startDate,
    endDate: weekly.endDate,
    daysWithData: weekly.current.daysWithData,
    current: weekly.current,
    previous: weekly.previous,
    delta: weekly.delta,
    topApps: weekly.topApps.slice(0, 3),
    topCategories: weekly.topCategories.slice(0, 3),
    busiestDay: weekly.busiestDay,
    experiments: { counts, resolved },
    text,
  }
}
