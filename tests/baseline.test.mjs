import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { ensureDirs, rawPathFor, defaultsFromConfig } from '../lib/store.js'
import { buildBaseline } from '../lib/baseline.js'
import { buildAiContext } from '../lib/ai-context.js'
import { buildPrompt } from '../lib/analyze.js'
import { writeDailyStats } from '../lib/snapshots.js'

const STEP = 5000
function daySamples(dateStr, startHour, list) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const start = new Date(y, m - 1, d, startHour, 0, 0).getTime()
  const out = []
  for (let i = 0; i < list.length; i += 1) {
    out.push({ v: 1, t: start + i * STEP, app: list[i][0], title: list[i][1], idle: false })
  }
  return out
}
async function writeRows(dir, date, rows) {
  await fs.writeFile(rawPathFor(dir, date), rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
}

test('baseline uses AI-visible daily aggregation: private samples are excluded and only numbers are carried', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-base-'))
  try {
    await ensureDirs(dir)
    const settings = defaultsFromConfig({
      categories: [{ name: '私有 > 网银', regex: '招商银行|网银', private: true }],
    })
    // 12-15: 6 Code samples (30s) + 4 private bank samples (20s) => AI-visible active = 0.5 min.
    const rows15 = [
      ...daySamples('2026-12-15', 9, Array.from({ length: 6 }, () => ['Code', 'a.js - Visual Studio Code'])),
      ...daySamples('2026-12-15', 10, Array.from({ length: 4 }, () => ['chrome', '招商银行 - 网银'])),
    ]
    await writeRows(dir, '2026-12-15', rows15)
    // 12-14: 4 Code (20s) => 0.3 min.
    await writeRows(dir, '2026-12-14', daySamples('2026-12-14', 9, Array.from({ length: 4 }, () => ['Code', 'a.js - Visual Studio Code'])))
    // 12-13: raw cleaned; snapshot fallback carries AI-visible 2 minutes.
    await writeDailyStats(dir, {
      '2026-12-13': { date: '2026-12-13', activeMs: 999999, ai: { activeMinutes: 2, appSwitchCount: 3, averageFocusBlockMinutes: 1, medianFocusBlockMinutes: 1, longestFocusBlockMinutes: 2 } },
    })
    const baseline = await buildBaseline({ dataDir: dir, date: '2026-12-16', settings })
    assert.equal(baseline.windowDays, 7)
    assert.equal(baseline.windowStart, '2026-12-09')
    assert.equal(baseline.windowEnd, '2026-12-15')
    assert.equal(baseline.daysWithData, 3)
    // yesterday excludes the 20s private-bank slice (0.5 not 0.8)
    assert.equal(baseline.yesterday.activeMinutes, 0.5)
    assert.equal(baseline.yesterday.appSwitchCount, 0)
    // 7-day average across the days that have data: (0.5 + 0.3 + 2)/3 = 0.9333 -> 0.9
    assert.equal(baseline.avg7d.activeMinutes, 0.9)
    assert.equal(baseline.avg7d.longestFocusBlockMinutes, Math.round(((0.5 + 0.3 + 2) / 3) * 10) / 10)
    // snapshot fallback shows up as 12-13 = 2 minutes, with no raw file present
    assert.deepEqual(baseline.dailyActiveMinutes.find((d) => d.date === '2026-12-13'), { date: '2026-12-13', activeMinutes: 2 })
    const text = JSON.stringify(baseline)
    assert.ok(!text.includes('招商银行'))
    assert.ok(!text.includes('Code'))
    assert.ok(!text.includes('Visual Studio Code'))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('baseline is carried into the AI context and prompt, and prompt explains how to use it', () => {
  const samples = daySamples('2026-12-16', 9, Array.from({ length: 6 }, () => ['Code', 'a.js - Visual Studio Code']))
  const settings = defaultsFromConfig({})
  const baseline = {
    windowDays: 7, windowStart: '2026-12-09', windowEnd: '2026-12-15', daysWithData: 2,
    yesterday: { activeMinutes: 10, appSwitchCount: 4, averageFocusBlockMinutes: 2, medianFocusBlockMinutes: 1.5, longestFocusBlockMinutes: 5 },
    avg7d: { activeMinutes: 12.5, appSwitchCount: 5, averageFocusBlockMinutes: 2.4, medianFocusBlockMinutes: 1.8, longestFocusBlockMinutes: 6 },
    dailyActiveMinutes: [{ date: '2026-12-14', activeMinutes: 15 }, { date: '2026-12-15', activeMinutes: 10 }],
  }
  const { payload } = buildAiContext({ samples, date: '2026-12-16', settings, baseline })
  assert.deepEqual(payload.baseline, baseline)
  assert.deepEqual(payload.experiments, [])
  assert.equal(payload.baseline.yesterday.activeMinutes, 10)
  const prompt = buildPrompt(payload)
  assert.ok(prompt.includes('baseline'))
  assert.ok(prompt.includes('avg7d'))
  assert.ok(prompt.includes('experiments'))
  assert.ok(prompt.includes('不要硬做对比'))
  const { payload: noBaseline } = buildAiContext({ samples, date: '2026-12-16', settings })
  assert.equal(noBaseline.baseline, null)
  assert.deepEqual(noBaseline.experiments, [])
})

test('baseline without any history is null yesterday/avg7d and daysWithData 0', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-base-empty-'))
  try {
    await ensureDirs(dir)
    const settings = defaultsFromConfig({})
    const baseline = await buildBaseline({ dataDir: dir, date: '2026-12-16', settings })
    assert.equal(baseline.daysWithData, 0)
    assert.equal(baseline.yesterday, null)
    assert.equal(baseline.avg7d, null)
    assert.deepEqual(baseline.dailyActiveMinutes, [])
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
