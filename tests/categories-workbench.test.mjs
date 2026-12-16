import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { aggregateSamples } from '../lib/aggregate.js'
import { suggestRuleForApp, escapeRegExp, summarizeCategoryEffect, diffCategoryEffect } from '../lib/category-workbench.js'
import { ensureDirs, rawPathFor, defaultsFromConfig, writeEffectiveSnapshot, readOverrides, pathsOf } from '../lib/store.js'
import { createHabitApi } from '../lib/api.js'
import { dayKey } from '../lib/dates.js'

const T0 = new Date(2026, 11, 16, 9, 0, 0).getTime()
const STEP = 5000
const mk = (i, app, title) => ({ v: 1, t: T0 + i * STEP, app, title, idle: false })

test('aggregate exposes uncategorizedApps with top titles for the workbench', () => {
  const settings = defaultsFromConfig({})
  const samples = [
    mk(0, 'Mystery', 'alpha note'),
    mk(1, 'Mystery', 'alpha note'),
    mk(2, 'Mystery', 'beta note'),
    mk(3, 'Code', 'a.js - Visual Studio Code'),
    mk(4, 'chrome', '招商银行 - 网银'),
  ]
  const agg = aggregateSamples(samples, { date: '2026-12-16', settings, sampleIntervalMs: STEP })
  const uncat = agg.uncategorizedApps
  assert.ok(Array.isArray(uncat))
  const mystery = uncat.find((u) => u.app === 'Mystery')
  assert.ok(mystery)
  assert.equal(mystery.activeMs, 15000)
  assert.equal(mystery.titleCount, 2)
  assert.equal(mystery.topTitles[0].title, 'alpha note')
  assert.equal(mystery.topTitles[0].activeMs, 10000)
  // classified apps are not in the uncategorized breakdown
  assert.ok(!uncat.some((u) => u.app === 'Code'))
  assert.ok(!uncat.some((u) => u.app === 'chrome'))
  // the old public fields still exist
  assert.equal(agg.categories.some((c) => c.uncategorized), true)
  assert.equal(agg.apps.length, 3)
})

test('workbench helpers: safe regex suggestion, category effect summary and diff', () => {
  assert.equal(escapeRegExp('a.b[c] (x)'), 'a\\.b\\[c\\] \\(x\\)')
  assert.deepEqual(suggestRuleForApp('DeepSeek Harness'), { regex: '^DeepSeek Harness$' })
  assert.deepEqual(suggestRuleForApp('  '), { regex: '' })
  const before = summarizeCategoryEffect({ activeMs: 100, categories: [
    { name: '未分类', activeMs: 100, share: 1, uncategorized: true },
    { name: '工作 > 开发', activeMs: 0, share: 0 },
  ] })
  const after = summarizeCategoryEffect({ activeMs: 100, categories: [
    { name: '未分类', activeMs: 40, share: 0.4, uncategorized: true },
    { name: '工作 > 开发', activeMs: 60, share: 0.6 },
  ] })
  const diff = diffCategoryEffect(before, after)
  assert.equal(diff.uncategorizedBeforeMs, 100)
  assert.equal(diff.uncategorizedAfterMs, 40)
  assert.equal(diff.uncategorizedDeltaMs, -60)
  assert.deepEqual(diff.changes.find((c) => c.name === '工作 > 开发'), { name: '工作 > 开发', beforeMs: 0, afterMs: 60, deltaMs: 60 })
})

test('previewCategoryRules dry-runs rule candidates without writing settings or overrides', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-workbench-'))
  try {
    await ensureDirs(dir)
    const today = dayKey()
    const base = new Date(); base.setHours(9, 0, 0, 0)
    const rows = []
    for (let i = 0; i < 3; i += 1) rows.push({ v: 1, t: base.getTime() + i * STEP, app: 'Mystery', title: 'alpha note', idle: false })
    for (let i = 0; i < 2; i += 1) rows.push({ v: 1, t: base.getTime() + (3 + i) * STEP, app: 'Code', title: 'a.js - Visual Studio Code', idle: false })
    await fs.writeFile(rawPathFor(dir, today), rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
    const config = { useDefaultCategories: false, categories: [], autoAnalyze: false }
    await writeEffectiveSnapshot(dir, config)
    const runtime = { running: new Map(), resolveTarget: () => null, collectorSync: null, routeReport: { ok: true } }
    const api = createHabitApi({ dataDir: dir, getConfig: () => config, runAnalysis: async () => null, reconcile: async () => ({ ok: true }), runtime })
    const beforeOverview = await api.overview(today)
    assert.equal(beforeOverview.settings.categories.length, 0)
    assert.equal(beforeOverview.aggregation.uncategorizedApps.length, 2)

    const res = await api.previewCategoryRules({ date: today, categories: [{ name: '工作 > 开发', regex: '^Code$' }] })
    assert.equal(res.ok, true)
    assert.equal(res.before.uncategorizedMs, 25000)
    assert.equal(res.after.uncategorizedMs, 15000)
    assert.equal(res.diff.uncategorizedDeltaMs, -10000)
    assert.equal(res.after.categories.find((c) => c.name === '工作 > 开发').activeMs, 10000)
    assert.equal(res.after.categories.length, 2)
    assert.equal(res.uncategorizedApps.length, 2)

    // dry run must not persist anything
    const overrides = await readOverrides(dir)
    assert.deepEqual(overrides, {})
    const afterOverview = await api.overview(today)
    assert.equal(afterOverview.settings.categories.length, 0)
    assert.equal(afterOverview.aggregation.uncategorizedMs, undefined) // aggregation shape unchanged
    assert.equal(afterOverview.aggregation.categories.find((c) => c.uncategorized).activeMs, 25000)

    await assert.rejects(() => api.previewCategoryRules({ date: today, categories: [{ name: '坏', regex: '[' }] }), (e) => e.status === 400 && /分类规则无效/.test(e.message))
    await assert.rejects(() => api.previewCategoryRules({ date: today, categories: 'nope' }), (e) => e.status === 400)
    assert.ok(!(await fs.stat(pathsOf(dir).overridesFile).catch(() => null)) || Object.keys(await readOverrides(dir)).length === 0)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
