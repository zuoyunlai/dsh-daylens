/** Deterministic local weekly trends (no AI): last 7 days ending at anchorDate vs the 7 before. */
import { addDaysKey } from './dates.js'

const roundMs = (ms) => Math.max(0, Math.round((Number(ms) || 0) / 1000) * 1000)

function pctDelta(current, previous) {
  if (!(previous > 0)) return null
  return Math.round(((current - previous) / previous) * 1000) / 10
}

function summarize(days) {
  let totalActiveMs = 0
  let totalSwitches = 0
  let longestFocusMs = 0
  let daysWithData = 0
  for (const d of days) {
    if (!d) continue
    daysWithData += 1
    totalActiveMs += Number(d.activeMs) || 0
    totalSwitches += Number(d.switches) || 0
    longestFocusMs = Math.max(longestFocusMs, Number(d.longestFocusMs) || 0)
  }
  return {
    totalActiveMs: roundMs(totalActiveMs),
    totalSwitches,
    longestFocusMs: roundMs(longestFocusMs),
    daysWithData,
    averageActiveMs: daysWithData > 0 ? roundMs(totalActiveMs / daysWithData) : 0,
    averageSwitches: daysWithData > 0 ? Math.round((totalSwitches / daysWithData) * 10) / 10 : 0,
  }
}

export function buildWeeklySummary(snapshotDays, anchorDate) {
  const days = snapshotDays && typeof snapshotDays === 'object' ? snapshotDays : {}
  const currentKeys = []
  for (let i = 6; i >= 0; i -= 1) currentKeys.push(addDaysKey(anchorDate, -i))
  const previousKeys = []
  for (let i = 13; i >= 7; i -= 1) previousKeys.push(addDaysKey(anchorDate, -i))

  const current = summarize(currentKeys.map((d) => days[d] || null))
  const previous = summarize(previousKeys.map((d) => days[d] || null))

  const trendDays = currentKeys.map((date) => {
    const s = days[date]
    return {
      date,
      hasData: Boolean(s),
      activeMs: s ? roundMs(s.activeMs) : 0,
      switches: s ? Number(s.switches) || 0 : 0,
      longestFocusMs: s ? roundMs(s.longestFocusMs) : 0,
    }
  })

  // Aggregate the two weeks' apps/categories from the current 7-day snapshots (local only).
  const appTotals = new Map()
  const categoryTotals = new Map()
  const projectTotals = new Map()
  for (const date of currentKeys) {
    const s = days[date]
    if (!s) continue
    let appSum = 0; let categorySum = 0; let projectSum = 0
    for (const a of Array.isArray(s.apps) ? s.apps : []) {
      const key = String(a.app || '')
      if (!key) continue
      const ms = Number(a.activeMs) || 0
      appSum += ms
      const cur = appTotals.get(key) || { app: key, activeMs: 0 }
      cur.activeMs += ms
      appTotals.set(key, cur)
    }
    for (const c of Array.isArray(s.categories) ? s.categories : []) {
      const key = String(c.name || '')
      if (!key) continue
      const ms = Number(c.activeMs) || 0
      categorySum += ms
      const cur = categoryTotals.get(key) || { name: key, activeMs: 0, private: c.private === true, uncategorized: c.uncategorized === true }
      cur.activeMs += ms
      categoryTotals.set(key, cur)
    }
    for (const p of Array.isArray(s.projects) ? s.projects : []) {
      const key = String(p.name || '')
      if (!key) continue
      const ms = Number(p.activeMs) || 0
      projectSum += ms
      const cur = projectTotals.get(key) || { name: key, activeMs: 0, unassigned: p.unassigned === true }
      cur.activeMs += ms
      projectTotals.set(key, cur)
    }
    // Snapshots trim per-day lists (top10/top12); keep the tail as an explicit Other bucket so
    // shares still sum to the real active total instead of silently undercounting long tail apps.
    const dayTotal = Number(s.activeMs) || 0
    if (dayTotal > 0) {
      const appRest = Math.max(0, dayTotal - appSum)
      if (appRest > 0) { const cur = appTotals.get('其他') || { app: '其他', activeMs: 0 }; cur.activeMs += appRest; appTotals.set('其他', cur) }
      const catRest = Math.max(0, dayTotal - categorySum)
      if (catRest > 0) { const cur = categoryTotals.get('其他') || { name: '其他', activeMs: 0, private: false, uncategorized: false }; cur.activeMs += catRest; categoryTotals.set('其他', cur) }
      const projRest = Math.max(0, dayTotal - projectSum)
      if (projRest > 0) { const cur = projectTotals.get('其他') || { name: '其他', activeMs: 0, unassigned: false }; cur.activeMs += projRest; projectTotals.set('其他', cur) }
    }
  }
  const totalForShare = current.totalActiveMs
  const topApps = [...appTotals.values()]
    .map((a) => ({ app: a.app, activeMs: roundMs(a.activeMs), share: totalForShare > 0 ? Math.round((a.activeMs / totalForShare) * 100) / 100 : 0 }))
    .sort((a, b) => b.activeMs - a.activeMs).slice(0, 5)
  const topCategories = [...categoryTotals.values()]
    .map((c) => ({ ...c, activeMs: roundMs(c.activeMs), share: totalForShare > 0 ? Math.round((c.activeMs / totalForShare) * 100) / 100 : 0 }))
    .sort((a, b) => b.activeMs - a.activeMs).slice(0, 5)
  const topProjects = [...projectTotals.values()]
    .map((p) => ({ ...p, activeMs: roundMs(p.activeMs), share: totalForShare > 0 ? Math.round((p.activeMs / totalForShare) * 100) / 100 : 0 }))
    .sort((a, b) => b.activeMs - a.activeMs || String(a.name).localeCompare(String(b.name))).slice(0, 5)

  let busiestDay = null
  for (const d of trendDays) {
    if (!d.hasData || d.activeMs <= 0) continue
    if (!busiestDay || d.activeMs > busiestDay.activeMs) busiestDay = { date: d.date, activeMs: d.activeMs, switches: d.switches }
  }

  return {
    anchorDate,
    startDate: currentKeys[0],
    endDate: currentKeys[6],
    previousStartDate: previousKeys[0],
    previousEndDate: previousKeys[6],
    days: trendDays,
    current,
    previous,
    delta: {
      activeMs: current.totalActiveMs - previous.totalActiveMs,
      activePct: pctDelta(current.totalActiveMs, previous.totalActiveMs),
      switches: current.totalSwitches - previous.totalSwitches,
      switchesPct: pctDelta(current.totalSwitches, previous.totalSwitches),
    },
    topApps,
    topCategories,
    topProjects,
    busiestDay,
  }
}
