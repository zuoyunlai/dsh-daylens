import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { ensureDirs, rawPathFor, pathsOf, defaultsFromConfig } from '../lib/store.js'
import { ensureDailyStats, buildDailySnapshot, readDailyStats, DAILY_STATS_VERSION } from '../lib/snapshots.js'
import { buildWeeklySummary } from '../lib/weekly.js'
import { aggregateSamples } from '../lib/aggregate.js'

const T0 = new Date(2026, 11, 16, 9, 0, 0).getTime()
const STEP = 5000
const mk = (t, app, title) => ({ v: 1, t, app, title, idle: false })

async function writeDay(dir, date, count, app = 'Code', title = 'a.js - Visual Studio Code', start = T0) {
  const rows = []
  for (let i = 0; i < count; i += 1) rows.push(JSON.stringify(mk(start + i * STEP, app, title)))
  await fs.writeFile(rawPathFor(dir, date), rows.join('\n') + '\n', 'utf8')
}

test('daily snapshots persist aggregate stats and survive raw cleanup', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-snap-'))
  try {
    await ensureDirs(dir)
    const settings = defaultsFromConfig({})
    const d14 = '2026-12-14'
    const d15 = '2026-12-15'
    const d16 = '2026-12-16'
    await writeDay(dir, d14, 6, 'Code', 'a.js - Visual Studio Code', new Date(2026, 11, 14, 9, 0, 0).getTime())
    await writeDay(dir, d15, 4, 'WeChat', '微信', new Date(2026, 11, 15, 9, 0, 0).getTime())
    await writeDay(dir, d16, 2, 'Code', 'a.js - Visual Studio Code', new Date(2026, 11, 16, 9, 0, 0).getTime())
    const now = Date.now()
    const first = await ensureDailyStats(dir, settings, { today: d16, now })
    assert.equal(first.days[d14].activeMs, 30000)
    assert.equal(first.days[d14].switches, 0)
    assert.equal(first.days[d14].apps[0].app, 'Code')
    assert.equal(first.days[d14].ai.activeMinutes, 0.5)
    assert.equal(first.days[d15].activeMs, 20000)
    assert.equal(first.days[d16].activeMs, 10000)
    const persisted = JSON.parse(await fs.readFile(pathsOf(dir).dailyStatsFile, 'utf8'))
    assert.equal(persisted.v, DAILY_STATS_VERSION)
    assert.deepEqual(Object.keys(persisted.days).sort(), [d14, d15, d16])
    // No titles leak into the stored ai fallback block.
    assert.ok(!JSON.stringify(first.days[d14].ai).includes('Visual Studio Code'))

    // Raw older days expire; snapshots remain readable.
    await fs.rm(rawPathFor(dir, d14))
    await fs.rm(rawPathFor(dir, d15))
    const afterCleanup = await readDailyStats(dir)
    assert.equal(afterCleanup.days[d14].activeMs, 30000)
    const ensured = await ensureDailyStats(dir, settings, { today: d16, now: now + 10 })
    assert.equal(ensured.days[d14].activeMs, 30000)
    assert.equal(ensured.days[d15].activeMs, 20000)

    // Today's snapshot updates as new samples arrive.
    await new Promise((r) => setTimeout(r, 25))
    await fs.appendFile(rawPathFor(dir, d16), JSON.stringify(mk(new Date(2026, 11, 16, 9, 0, 10).getTime(), 'Code', 'a.js - Visual Studio Code')) + '\n', 'utf8')
    const second = await ensureDailyStats(dir, settings, { today: d16, now: Date.now() })
    assert.equal(second.days[d16].activeMs, 15000)

    // A historical day whose raw file is rewritten after its snapshot is refreshed.
    await new Promise((r) => setTimeout(r, 25))
    await writeDay(dir, d15, 5, 'WeChat', '微信', new Date(2026, 11, 15, 9, 0, 0).getTime())
    const third = await ensureDailyStats(dir, settings, { today: d16, now: Date.now() })
    assert.equal(third.days[d15].activeMs, 25000)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('buildDailySnapshot trims fields and keeps hourly/app/category data', () => {
  const samples = [
    { v: 1, t: T0, app: 'Code', title: 'a.js - Visual Studio Code', idle: false },
    { v: 1, t: T0 + STEP, app: 'Code', title: 'a.js - Visual Studio Code', idle: false },
    { v: 1, t: T0 + 2 * STEP, app: 'chrome', title: 'unmatched page', idle: false },
  ]
  const settings = defaultsFromConfig({})
  const agg = aggregateSamples(samples, { date: '2026-12-16', settings, sampleIntervalMs: STEP })
  const snap = buildDailySnapshot({ date: '2026-12-16', agg, aiPayload: { activeMinutes: 0.3, appSwitchCount: 1, averageFocusBlockMinutes: 0.2, medianFocusBlockMinutes: 0.2, longestFocusBlocks: [{ minutes: 0.2 }] }, updatedAt: 123 })
  assert.equal(snap.activeMs, 15000)
  assert.equal(snap.ai.activeMinutes, 0.3)
  assert.equal(snap.hourlyActiveMs.length, 24)
  assert.equal(snap.hourlyActiveMs[9], 15000)
  assert.equal(snap.apps[0].app, 'Code')
  assert.equal(snap.categories.length >= 2, true)
  assert.equal(typeof snap.updatedAt, 'number')
})

test('weekly summary compares the last 7 days with the previous 7 days (missing days count as gaps)', () => {
  const anchor = '2026-12-16'
  const day = (date, activeMs, switches, longestFocusMs, apps = [], categories = []) => ({ date, activeMs, switches, longestFocusMs, apps, categories })
  const days = {
    '2026-12-03': day('2026-12-03', 10000, 1, 10000), // previous week
    '2026-12-09': day('2026-12-09', 60000, 2, 30000, [{ app: 'Code', activeMs: 60000 }], [{ name: '开发', activeMs: 60000, private: false }]),
    '2026-12-14': day('2026-12-14', 120000, 4, 40000, [{ app: 'Code', activeMs: 90000 }, { app: 'WeChat', activeMs: 30000 }], [{ name: '开发', activeMs: 90000 }, { name: '沟通', activeMs: 30000 }]),
    '2026-12-16': day('2026-12-16', 60000, 2, 20000, [{ app: 'Code', activeMs: 40000 }, { app: 'Browser', activeMs: 20000 }], [{ name: '开发', activeMs: 40000 }, { name: '浏览', activeMs: 20000, private: false }]),
  }
  const w = buildWeeklySummary(days, anchor)
  assert.equal(w.startDate, '2026-12-10')
  assert.equal(w.endDate, anchor)
  assert.equal(w.previousStartDate, '2026-12-03')
  assert.equal(w.previousEndDate, '2026-12-09')
  assert.equal(w.days.length, 7)
  assert.equal(w.days[0].date, '2026-12-10')
  assert.equal(w.days[6].date, '2026-12-16')
  assert.equal(w.days[0].hasData, false)
  assert.equal(w.current.totalActiveMs, 180000)
  assert.equal(w.current.totalSwitches, 6)
  assert.equal(w.current.daysWithData, 2)
  assert.equal(w.current.averageActiveMs, 90000)
  assert.equal(w.previous.totalActiveMs, 70000) // 60s + 10s in previous window (12-09 and 12-03)
  assert.equal(w.delta.activeMs, 110000)
  assert.equal(w.delta.activePct, Math.round((110000 / 70000) * 1000) / 10)
  assert.deepEqual(w.busiestDay, { date: '2026-12-14', activeMs: 120000, switches: 4 })
  assert.equal(w.topApps[0].app, 'Code')
  assert.equal(w.topApps[0].activeMs, 130000)
  assert.equal(w.topCategories.find((c) => c.name === '开发').activeMs, 130000)
  const empty = buildWeeklySummary({}, anchor)
  assert.equal(empty.current.daysWithData, 0)
  assert.equal(empty.delta.activePct, null)
  assert.equal(empty.busiestDay, null)
})
