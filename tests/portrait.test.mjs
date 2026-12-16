import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildPortrait, buildAiPortrait, PORTRAIT_WINDOWS } from '../lib/portrait.js'
import { buildDailySnapshot, readDailyStats, writeDailyStats, ensureDailyStats } from '../lib/snapshots.js'
import { aggregateSamples } from '../lib/aggregate.js'
import { buildAiContext } from '../lib/ai-context.js'
import { defaultsFromConfig, ensureDirs, rawPathFor, writeEffectiveSnapshot } from '../lib/store.js'
import { createHabitApi } from '../lib/api.js'
import { dayKey, addDaysKey } from '../lib/dates.js'

const H = 3600000
const M = 60000
const END = '2026-12-16'
const hourOnly = (pairs) => { const a = Array(24).fill(0); for (const [h, ms] of pairs) a[h] = ms; return a }
const mkSnap = (date, o = {}) => ({
  v: 1, date, updatedAt: 1,
  activeMs: o.activeMs ?? 0, idleMs: o.idleMs ?? 0, trackedMs: o.trackedMs ?? 0, switches: o.switches ?? 0,
  averageBlockMs: o.averageBlockMs ?? 0, medianBlockMs: o.medianBlockMs ?? 0, longestFocusMs: o.longestFocusMs ?? 0,
  blockCount: 0, segmentCount: 0, firstActiveAt: null, lastActiveAt: null,
  hourlyActiveMs: o.hourly ?? Array(24).fill(0), hourlySwitches: Array(24).fill(0),
  apps: o.apps ?? [], categories: o.categories ?? [], ai: o.ai ?? null,
})

test('buildPortrait(week): totals, focus, rhythm, night usage, categories/apps and experiment feedback', () => {
  // 2026-12-16 is Wednesday; 12-15 Tuesday, 12-14 Monday.
  const days = {
    '2026-12-15': mkSnap('2026-12-15', {
      activeMs: 2 * H, switches: 12, averageBlockMs: 30 * M, medianBlockMs: 20 * M, longestFocusMs: 40 * M,
      hourly: hourOnly([[9, 1 * H], [10, 30 * M], [22, 30 * M]]),
      apps: [{ app: 'Code', activeMs: 90 * M, titleCount: 3 }, { app: 'WeChat', activeMs: 30 * M, titleCount: 1 }],
      categories: [{ name: '工作 > 开发', activeMs: 90 * M, private: false, uncategorized: false }, { name: '沟通', activeMs: 30 * M, private: false, uncategorized: false }],
    }),
    '2026-12-16': mkSnap('2026-12-16', {
      activeMs: 1 * H, switches: 6, averageBlockMs: 10 * M, medianBlockMs: 10 * M, longestFocusMs: 25 * M,
      hourly: hourOnly([[9, 30 * M], [14, 20 * M], [23, 10 * M]]),
      apps: [{ app: 'Code', activeMs: 30 * M, titleCount: 2 }, { app: 'WeChat', activeMs: 30 * M, titleCount: 1 }],
      categories: [{ name: '工作 > 开发', activeMs: 30 * M, private: false, uncategorized: false }, { name: '私有 > 网银', activeMs: 30 * M, private: true, uncategorized: false }],
    }),
    // outside the week window (7 days ending 12-16 start at 12-10); inside month window
    '2026-12-01': mkSnap('2026-12-01', { activeMs: 3 * H, switches: 9, hourly: hourOnly([[9, 3 * H]]), apps: [{ app: 'OldApp', activeMs: 3 * H, titleCount: 1 }], categories: [{ name: '浏览', activeMs: 3 * H, private: false, uncategorized: false }] }),
  }
  const experimentsStore = { v: 1, items: [
    { id: 'e1', text: '先写 25 分钟', sourceDate: '2026-12-15', targetDate: '2026-12-16', status: 'tried', createdAt: 1, resolvedAt: new Date(2026, 11, 16, 20, 0, 0).getTime() },
    { id: 'e2', text: '早睡', sourceDate: '2026-12-14', targetDate: '2026-12-15', status: 'skipped', createdAt: 2, resolvedAt: new Date(2026, 11, 15, 20, 0, 0).getTime() },
    { id: 'e3', text: '还没反馈', sourceDate: '2026-12-16', targetDate: '2026-12-17', status: 'planned', createdAt: 3 },
    { id: 'e4', text: '窗口外', sourceDate: '2026-11-01', targetDate: '2026-11-02', status: 'tried', createdAt: 4, resolvedAt: new Date(2026, 10, 2, 20, 0, 0).getTime() },
  ] }
  const p = buildPortrait({ days, experimentsStore, endDate: END, window: 'week', now: 123 })
  assert.equal(p.ok, true)
  assert.equal(p.window, 'week')
  assert.equal(p.windowDays, 7)
  assert.equal(p.startDate, '2026-12-10')
  assert.equal(p.endDate, END)
  assert.deepEqual(PORTRAIT_WINDOWS.week.days, 7)
  assert.deepEqual(p.coverage, { windowDays: 7, daysWithData: 2, hourlyDays: 2, appsDays: 2, categoriesDays: 2, projectsDays: 0, partial: true })
  assert.equal(p.totals.activeMs, 3 * H)
  assert.equal(p.totals.avgActiveMs, 1.5 * H)
  assert.equal(p.totals.switches, 18)
  assert.equal(p.totals.avgSwitches, 9)
  // focus: median of daily medians [20m, 10m] = 15m; avg of averages = 20m; longest 40m; 18 switches / 3h = 6/h
  assert.equal(p.focus.medianDailyFocusMs, 15 * M)
  assert.equal(p.focus.averageFocusMs, 20 * M)
  assert.equal(p.focus.longestFocusMs, 40 * M)
  assert.equal(p.focus.switchesPerHour, 6)
  // rhythm: hour 9 = 1.5h, hour 10 = 30m; night = 22:30m + 23:10m = 40m (>=30m on 12-15 only)
  assert.equal(p.rhythm.hourlyActiveMs[9], 1.5 * H)
  assert.equal(p.rhythm.peakHours[0].hour, 9)
  assert.equal(p.rhythm.peakHours[0].label, '09:00–10:00')
  assert.equal(p.rhythm.firstActiveHour, 9)
  assert.equal(p.rhythm.lastActiveHour, 23)
  assert.equal(p.rhythm.nightActiveMs, 40 * M)
  // Here total active and hourly-covered active are both 3h; the denominator fix is covered by
  // a mixed numeric-only snapshot case in portrait tests/implementation review.
  assert.equal(Math.round(p.rhythm.nightShare * 1000) / 1000, 0.222)
  assert.equal(p.rhythm.lateNightDays, 1)
  assert.equal(p.rhythm.weekdayActiveMs, 3 * H)
  assert.equal(p.rhythm.weekendActiveMs, 0)
  // local-only weekday × hour matrix (Monday-first): Tuesday 09:00 = 1h, Wednesday 09:00 = 30m
  assert.equal(p.rhythm.hourByWeekday.length, 7)
  assert.equal(p.rhythm.hourByWeekday[1][9], 1 * H)
  assert.equal(p.rhythm.hourByWeekday[2][9], 30 * M)
  // apps: Code 2h, WeChat 1h; OldApp is outside the 7-day window
  assert.deepEqual(p.apps.map((a) => [a.app, a.activeMs]), [['Code', 2 * H], ['WeChat', 1 * H]])
  assert.equal(p.apps[0].share, 0.667)
  // categories include private locally, sorted by time
  assert.equal(p.categories[0].name, '工作 > 开发')
  assert.equal(p.categories[0].activeMs, 2 * H)
  assert.equal(p.categories.some((c) => c.name === '私有 > 网银' && c.private === true), true)
  // experiment feedback resolved within window only
  assert.equal(p.experiments.tried, 1)
  assert.equal(p.experiments.skipped, 1)
  assert.deepEqual(p.experiments.items.map((i) => i.id), ['e2', 'e1'])
  assert.ok(p.observations.some((s) => s.includes('2/7 天有记录')))
  assert.ok(p.observations.some((s) => s.includes('09:00–10:00')))
  assert.ok(p.observations.some((s) => s.includes('夜间（22:00–06:00）')))
  assert.ok(p.observations.some((s) => s.includes('专注块')))
  assert.ok(p.observations.some((s) => s.includes('Code 67%')))
  assert.ok(p.observations.some((s) => s.includes('试了 1 次、没试 1 次')))

  // English observations (opt-in via lang='en'); default stays Chinese for existing callers/tests.
  const pEn = buildPortrait({ days, experimentsStore, endDate: END, window: 'week', now: 123, lang: 'en' })
  assert.ok(pEn.observations.some((s) => s.includes('records on 2/7 days')))
  assert.ok(pEn.observations.some((s) => s.includes('Focus blocks:')))
  assert.ok(pEn.observations.some((s) => s.includes('check-ins in this range')))
  assert.ok(pEn.observations.every((s) => !/[\u4e00-\u9fff]/.test(s)))
  assert.ok(p.observations.some((s) => s.includes('2/7 天有记录')))

  // month window includes 2026-12-01 (28 days ending 2026-12-16 start at 2026-11-19)
  const m = buildPortrait({ days, experimentsStore, endDate: END, window: 'month', now: 123 })
  assert.equal(m.windowDays, 28)
  assert.equal(m.coverage.daysWithData, 3)
  assert.equal(m.totals.activeMs, 6 * H)
  assert.ok(m.apps.some((a) => a.app === 'OldApp'))
  // partial/empty: a window with no data returns explicit empty observations
  const empty = buildPortrait({ days: {}, experimentsStore, endDate: END, window: 'week' })
  assert.equal(empty.coverage.daysWithData, 0)
  assert.equal(empty.totals.activeMs, 0)
  assert.ok(empty.observations[0].includes('没有可用的每日快照数据'))
})

test('buildAiPortrait excludes private categories/apps and handles old snapshots without AI detail', () => {
  const settings = defaultsFromConfig({
    useDefaultCategories: false,
    categories: [{ name: '私有 > 网银', regex: '招商银行|网银', private: true }],
    aiTitleMode: 'redacted',
  })
  const base = new Date(2026, 11, 16, 9, 0, 0).getTime()
  const samples = []
  for (let i = 0; i < 6; i += 1) samples.push({ v: 1, t: base + i * 5000, app: 'Code', title: 'a.js - Visual Studio Code', idle: false })
  for (let i = 0; i < 4; i += 1) samples.push({ v: 1, t: base + (6 + i) * 5000, app: 'BankApp', title: '招商银行 - 网银', idle: false })
  const agg = aggregateSamples(samples, { date: END, settings, sampleIntervalMs: 5000 })
  const aiPayload = buildAiContext({ samples, date: END, settings, fullAgg: agg }).payload
  const localSnap = buildDailySnapshot({ date: END, agg, aiPayload, updatedAt: 1 })
  assert.equal(localSnap.categories.some((c) => c.name === '私有 > 网银' && c.private === true), true)
  assert.equal(localSnap.apps.some((a) => a.app === 'BankApp'), true)
  assert.equal(localSnap.ai.activeMinutes, 0.5)
  assert.ok(Array.isArray(localSnap.ai.hourlyActiveMinutes) && localSnap.ai.hourlyActiveMinutes[9] === 0.5)
  assert.ok(localSnap.ai.apps.some((a) => a.app === 'Code'))
  assert.ok(!localSnap.ai.apps.some((a) => a.app === 'BankApp'))
  assert.ok(!JSON.stringify(localSnap.ai).includes('招商银行'))
  assert.ok(!JSON.stringify(localSnap.ai).includes('私有 > 网银'))

  const days = { [END]: localSnap }
  const local = buildPortrait({ days, endDate: END, window: 'week' })
  assert.equal(local.totals.activeMs, 50000)
  assert.ok(local.apps.some((a) => a.app === 'BankApp'))
  assert.ok(local.categories.some((c) => c.name === '私有 > 网银'))

  const ai = buildAiPortrait({ days, endDate: END, window: 'week' })
  assert.equal(ai.totals.activeMs, 30000) // 6 Code samples * 5s only
  assert.equal(ai.coverage.daysWithData, 1)
  assert.equal(ai.coverage.hourlyDays, 1)
  assert.equal(ai.coverage.appsDays, 1)
  assert.equal(ai.rhythm.hourByWeekday, undefined) // local-only detail is not in the AI-safe portrait
  assert.deepEqual(ai.apps.map((a) => a.app), ['Code'])
  assert.ok(!ai.categories.some((c) => c.name === '私有 > 网银'))
  const aiJson = JSON.stringify(ai)
  assert.ok(!aiJson.includes('BankApp'))
  assert.ok(!aiJson.includes('私有 > 网银'))
  assert.ok(!aiJson.includes('招商银行'))
  assert.ok(!aiJson.includes('a.js'))

  // old snapshot with only numeric ai: contributes numbers, no detail, no crash; apps/categories observations omitted
  const oldSnap = mkSnap(END, { activeMs: 2 * H, switches: 5, ai: { activeMinutes: 120, appSwitchCount: 5, averageFocusBlockMinutes: 20, medianFocusBlockMinutes: 15, longestFocusBlockMinutes: 30 } })
  const aiOld = buildAiPortrait({ days: { [END]: oldSnap }, endDate: END, window: 'week' })
  assert.equal(aiOld.coverage.daysWithData, 1)
  assert.equal(aiOld.coverage.hourlyDays, 0)
  assert.equal(aiOld.coverage.appsDays, 0)
  assert.equal(aiOld.totals.activeMs, 2 * H)
  assert.equal(aiOld.apps.length, 0)
  assert.ok(aiOld.observations.some((s) => s.includes('专注块')))
  assert.ok(!aiOld.observations.some((s) => s.includes('最常在前台的应用')))
  // no ai at all: excluded
  const noAi = buildAiPortrait({ days: { [END]: mkSnap(END, { activeMs: 2 * H }) }, endDate: END, window: 'week' })
  assert.equal(noAi.coverage.daysWithData, 0)
})

test('portrait API: ensureDailyStats + weekly/month windows + validation, and legacy snapshot ai detail refresh', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-portrait-'))
  try {
    await ensureDirs(dir)
    const today = '2026-12-16'
    const yesterday = '2026-12-15'
    const mkRows = (dateStr, app, title, count) => {
      const [y, m, d] = dateStr.split('-').map(Number)
      const base = new Date(y, m - 1, d, 9, 0, 0).getTime()
      return Array.from({ length: count }, (_, i) => ({ v: 1, t: base + i * 5000, app, title, idle: false }))
    }
    await fs.writeFile(rawPathFor(dir, today), [...mkRows(today, 'Code', 'a.js - Visual Studio Code', 6), ...mkRows(today, 'BankApp', '招商银行 - 网银', 4)].map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
    await fs.writeFile(rawPathFor(dir, yesterday), mkRows(yesterday, 'Code', 'a.js - Visual Studio Code', 4).map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
    // Simulate a legacy historical snapshot with numeric-only ai while raw still exists -> ensureDailyStats refreshes detail once.
    await writeDailyStats(dir, { [yesterday]: mkSnap(yesterday, { activeMs: 20000, switches: 1, updatedAt: 9999999999999, ai: { activeMinutes: 0.3, appSwitchCount: 1, averageFocusBlockMinutes: 0, medianFocusBlockMinutes: 0, longestFocusBlockMinutes: 0 } }) })
    const config = { autoAnalyze: false, useDefaultCategories: false, categories: [{ name: '私有 > 网银', regex: '招商银行|网银', private: true }] }
    await writeEffectiveSnapshot(dir, config)
    const runtime = { running: new Map(), resolveTarget: () => null, collectorSync: null, routeReport: { ok: true } }
    const api = createHabitApi({ dataDir: dir, getConfig: () => config, runAnalysis: async () => null, reconcile: async () => ({ ok: true }), runtime })

    const stats = await readDailyStats(dir)
    assert.equal(stats.days[yesterday].ai.hourlyActiveMinutes, undefined)
    const res = await api.portrait({ end: today, window: 'week' })
    assert.equal(res.ok, true)
    assert.equal(res.window, 'week')
    assert.equal(res.startDate, '2026-12-10')
    assert.equal(res.coverage.daysWithData, 2)
    assert.equal(res.totals.activeMs, 70000) // yesterday 4*5s + today 10*5s
    assert.equal(res.coverage.appsDays, 2)
    assert.ok(res.apps.some((a) => a.app === 'BankApp'))
    assert.ok(res.categories.some((c) => c.name === '私有 > 网银'))
    // GET /portrait is read-only (persist:false); the background tick's ensureDailyStats persists
    // the refreshed legacy snapshot. Verify the same recompute path writes AI-safe detail.
    const refreshedStore = await ensureDailyStats(dir, defaultsFromConfig(config), { today, now: Date.now() })
    assert.ok(Array.isArray(refreshedStore.days[yesterday].ai.hourlyActiveMinutes), 'legacy snapshot refreshed with AI-safe detail from raw')
    assert.ok(refreshedStore.days[yesterday].ai.apps.some((a) => a.app === 'Code'))
    assert.ok(!refreshedStore.days[yesterday].ai.apps.some((a) => a.app === 'BankApp'))
    const refreshedFile = await readDailyStats(dir)
    assert.ok(refreshedFile.days[yesterday].ai && refreshedFile.days[yesterday].ai.apps.some((a) => a.app === 'Code'))

    const month = await api.portrait({ end: today, window: 'month' })
    assert.equal(month.windowDays, 28)
    assert.equal(month.startDate, '2026-11-19')
    await assert.rejects(() => api.portrait({ end: today, window: 'year' }), (e) => e.status === 400)
    await assert.rejects(() => api.portrait({ end: '2026-99-99', window: 'week' }), (e) => e.status === 400)
    const defaultWin = await api.portrait({})
    assert.equal(defaultWin.ok, true)
    assert.ok(['week', 'month'].includes(defaultWin.window))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
