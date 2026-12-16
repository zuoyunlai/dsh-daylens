import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildPortraitNarrativePrompt, readPortraitNarrative, writePortraitNarrative, readPortraitNarratives, narrativeKey } from '../lib/portrait-narrative.js'
import { buildAiPortrait } from '../lib/portrait.js'
import { ensureDirs, rawPathFor, writeEffectiveSnapshot } from '../lib/store.js'
import { createHabitApi } from '../lib/api.js'
import { dayKey, addDaysKey } from '../lib/dates.js'

const capture = async (dir) => {
  await ensureDirs(dir)
  const today = dayKey()
  const base = new Date(); base.setHours(9, 0, 0, 0)
  const ts = base.getTime()
  const rows = []
  for (let i = 0; i < 6; i += 1) rows.push({ v: 1, t: ts + i * 5000, app: 'Code', title: 'a.js - Visual Studio Code', idle: false })
  for (let i = 0; i < 4; i += 1) rows.push({ v: 1, t: ts + (6 + i) * 5000, app: 'BankApp', title: '招商银行 - 网银', idle: false })
  await fs.writeFile(rawPathFor(dir, today), rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
  const config = { autoAnalyze: false, useDefaultCategories: false, categories: [{ name: '私有 > 网银', regex: '招商银行|网银', private: true }] }
  await writeEffectiveSnapshot(dir, config)
  return { today, config }
}

test('portrait narrative storage is keyed by window and end date', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-narrative-store-'))
  try {
    await ensureDirs(dir)
    const a = await writePortraitNarrative(dir, { window: 'week', endDate: '2026-12-16', text: '第一段', provider: 'p', model: 'm', coverage: { daysWithData: 3, windowDays: 7 }, now: 100 })
    await writePortraitNarrative(dir, { window: 'month', endDate: '2026-12-16', text: '第二段', provider: 'p', model: 'm2', now: 200 })
    assert.equal(a.generatedAt, 100)
    assert.equal(narrativeKey('week', '2026-12-16'), 'week:2026-12-16')
    const week = await readPortraitNarrative(dir, 'week', '2026-12-16')
    assert.equal(week.text, '第一段')
    assert.equal(week.model, 'm')
    assert.equal((await readPortraitNarrative(dir, 'month', '2026-12-16')).text, '第二段')
    assert.equal(await readPortraitNarrative(dir, 'week', '2026-12-17'), null)
    const store = await readPortraitNarratives(dir)
    assert.equal(Object.keys(store.items).length, 2)
    // overwriting the same key replaces it rather than duplicating
    await writePortraitNarrative(dir, { window: 'week', endDate: '2026-12-16', text: '更新', now: 300 })
    const again = await readPortraitNarratives(dir)
    assert.equal(Object.keys(again.items).length, 2)
    assert.equal(again.items['week:2026-12-16'].text, '更新')
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('narrative prompt carries explicit non-diagnosis, uncertainty and coverage constraints', () => {
  const portrait = {
    window: 'week', windowLabel: '近 7 天', startDate: '2026-12-10', endDate: '2026-12-16',
    coverage: { windowDays: 7, daysWithData: 2, hourlyDays: 2, appsDays: 2, categoriesDays: 2, partial: true },
    totals: { activeMs: 7200000, avgActiveMs: 3600000, switches: 18, avgSwitches: 9, trackedMs: 0, idleMs: 0 },
    focus: { medianDailyFocusMs: 900000, averageFocusMs: 1200000, longestFocusMs: 2400000, switchesPerHour: 2.5 },
    rhythm: { hourlyActiveMs: Array(24).fill(0), hourlyDays: 2, peakHours: [{ hour: 9, label: '09:00–10:00', activeMs: 1000, share: 1 }], firstActiveHour: 9, lastActiveHour: 18, nightActiveMs: 0, nightShare: 0, lateNightDays: 0, weekdayActiveMs: 0, weekendActiveMs: 0, weekdayDays: 2, weekendDays: 0 },
    apps: [{ app: 'Code', activeMs: 1000, share: 1 }], categories: [{ name: '工作 > 开发', activeMs: 1000, share: 1, private: false, uncategorized: false }],
    experiments: { tried: 1, skipped: 0, items: [{ id: 'e1', date: '2026-12-16', result: 'tried', text: '先写 25 分钟' }] },
    observations: ['近 7 天共有 2/7 天有记录。'],
  }
  const prompt = buildPortraitNarrativePrompt(portrait)
  assert.ok(prompt.includes('行为数据镜像'))
  assert.ok(prompt.includes('250–400 字'))
  assert.ok(prompt.includes('不要诊断或贴标签'))
  assert.ok(prompt.includes('拖延症、ADHD'))
  assert.ok(prompt.includes('不等同于工作效率或产出'))
  assert.ok(prompt.includes('覆盖只有 2/7 天有记录'))
  assert.ok(prompt.includes('不要猜测被隐藏的内容'))
  assert.ok(prompt.includes('"app": "Code"'))
  assert.ok(prompt.includes('先写 25 分钟'))
  assert.ok(prompt.includes('近 7 天共有 2/7 天有记录'))
})

test('generatePortraitNarrative sends only AI-safe portrait, caches locally, and validates input', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-narrative-api-'))
  try {
    const { today, config } = await capture(dir)
    let received = null
    const runtime = { running: new Map(), resolveTarget: () => null, collectorSync: null, routeReport: { ok: true } }
    const api = createHabitApi({
      dataDir: dir, getConfig: () => config, runAnalysis: async () => null, reconcile: async () => ({ ok: true }), runtime,
      runPortraitNarrative: async (args) => { received = args; return { text: '观察：最近有记录的日子集中在上午。\n推测：上午可能更容易进入状态（需你验证）。', provider: 'mock-provider', model: 'mock-model' } },
    })
    const generated = await api.generatePortraitNarrative({ end: today, window: 'week' })
    assert.equal(generated.ok, true)
    assert.equal(generated.narrative.window, 'week')
    assert.equal(generated.narrative.endDate, today)
    assert.equal(generated.narrative.model, 'mock-model')
    assert.ok(generated.narrative.text.includes('观察'))
    assert.equal(received.window, 'week')
    assert.equal(received.endDate, today)
    const sent = JSON.stringify(received.portrait)
    // AI-safe: private sample excluded (only 6 Code samples = 30s), no private app/title/category names
    assert.equal(received.portrait.totals.activeMs, 30000)
    assert.equal(received.portrait.coverage.daysWithData, 1)
    assert.deepEqual(received.portrait.apps.map((a) => a.app), ['Code'])
    assert.ok(!sent.includes('BankApp'))
    assert.ok(!sent.includes('招商银行'))
    assert.ok(!sent.includes('私有 > 网银'))
    assert.ok(!sent.includes('a.js'))
    assert.ok(!sent.includes('title'))
    // prompt built from this received portrait has the safety wording
    const prompt = buildPortraitNarrativePrompt(received.portrait)
    assert.ok(prompt.includes('不要诊断或贴标签'))
    assert.ok(prompt.includes('不含窗口标题'))

    // cached narrative is returned with the local portrait
    const local = await api.portrait({ end: today, window: 'week' })
    assert.ok(local.apps.some((a) => a.app === 'BankApp'))
    assert.equal(local.narrative.text, generated.narrative.text)
    assert.equal(local.narrative.generatedAt, generated.narrative.generatedAt)
    assert.equal((await api.portrait({ end: today, window: 'month' })).narrative, null)

    await assert.rejects(() => api.generatePortraitNarrative({ end: today, window: 'year' }), (e) => e.status === 400)
    await assert.rejects(() => api.generatePortraitNarrative({ end: '2026-99-99', window: 'week' }), (e) => e.status === 400)
    await assert.rejects(() => api.generatePortraitNarrative({ end: addDaysKey(today, -60), window: 'week' }), (e) => e.status === 400)

    const apiNoService = createHabitApi({ dataDir: dir, getConfig: () => config, runAnalysis: async () => null, reconcile: async () => ({ ok: true }), runtime })
    await assert.rejects(() => apiNoService.generatePortraitNarrative({ end: today, window: 'week' }), (e) => e.status === 503)

    const apiFailing = createHabitApi({ dataDir: dir, getConfig: () => config, runAnalysis: async () => null, reconcile: async () => ({ ok: true }), runtime, runPortraitNarrative: async () => { throw new Error('model down') } })
    await assert.rejects(() => apiFailing.generatePortraitNarrative({ end: today, window: 'week' }), (e) => e.status === 502 && /model down/.test(e.message))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
