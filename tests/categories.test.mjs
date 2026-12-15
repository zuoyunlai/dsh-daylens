import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_CATEGORIES, sanitizeCategories, compileCategories, classifyWindow, UNCATEGORIZED_NAME, splitCategoryName,
} from '../lib/categories.js'
import { defaultsFromConfig, validatePatch } from '../lib/store.js'
import { aggregateSamples } from '../lib/aggregate.js'

const T0 = new Date(2026, 11, 16, 9, 0, 0).getTime()
const STEP = 5000

test('sanitizeCategories normalizes names and rejects malformed rules', () => {
  const ok = sanitizeCategories([
    { name: ' 工作 >  开发 ', regex: 'Code', priority: 25 },
    { name: '沟通', regex: '微信', private: true },
  ])
  assert.equal(ok.ok, true)
  assert.deepEqual(ok.rules, [
    { name: '工作 > 开发', regex: 'Code', priority: 25 },
    { name: '沟通', regex: '微信', private: true },
  ])

  assert.equal(sanitizeCategories('nope').ok, false)
  const bad = sanitizeCategories([
    { name: '', regex: 'x' },
    { name: 'A', regex: '[' },
    { name: 'A', regex: '' },
    { name: 'A > B > C > D > E', regex: 'x' },
    { name: 'A', regex: 'x', priority: 'high' },
    { name: 'A', regex: 'x', private: 'yes' },
  ])
  assert.equal(bad.ok, false)
  assert.equal(bad.rules.length, 1) // {name:'A', regex:'x', private:'yes'} is accepted without private flag
  assert.equal(bad.errors.length, 5)
  assert.deepEqual(splitCategoryName(' a > b >  c '), ['a', 'b', 'c'])
})

test('classification: depth rank, explicit priority, later-rule tie-break, per-field matching', () => {
  const compiled = compileCategories([
    { name: '工作', regex: 'GitHub' }, // rank 10
    { name: '工作 > 开发', regex: 'GitHub' }, // rank 20
    { name: '高优', regex: 'Special', priority: 99 },
    { name: '低优', regex: 'Special', priority: 1 },
    { name: '先写', regex: 'tie' },
    { name: '后写', regex: 'tie' },
    { name: '锚点', regex: '^Code$' },
    { name: '标题锚点', regex: '^Docs$' },
  ])
  assert.equal(classifyWindow(compiled, 'Code', 'GitHub - repo').name, '工作 > 开发')
  assert.equal(classifyWindow(compiled, 'Code', 'Special').name, '高优')
  assert.equal(classifyWindow(compiled, 'OtherApp', 'a tie b').name, '后写')
  assert.equal(classifyWindow(compiled, 'Code', 'anything').name, '锚点')
  assert.equal(classifyWindow(compiled, 'msedge', 'Docs').name, '标题锚点')
  const uncategorized = classifyWindow(compiled, 'mystery', 'nothing matches')
  assert.equal(uncategorized.uncategorized, true)
  assert.equal(uncategorized.name, UNCATEGORIZED_NAME)
  assert.deepEqual(uncategorized.path, ['Uncategorized'])
})

test('invalid regex rules are skipped at compile time without crashing', () => {
  const compiled = compileCategories([{ name: '坏', regex: '[' }, { name: '好', regex: 'ok' }])
  assert.equal(compiled.length, 1)
  assert.equal(classifyWindow([], 'x', 'ok').uncategorized, true)
  assert.equal(classifyWindow(compiled, 'x', 'ok').name, '好')
  const agg = aggregateSamples([{ v: 1, t: T0, app: 'x', title: 'ok', idle: false }], { sampleIntervalMs: STEP, settings: { categories: [{ name: '坏', regex: '[' }, { name: '好', regex: 'ok' }] } })
  assert.equal(agg.categories.length, 1)
  assert.equal(agg.categories[0].name, '好')
  assert.equal(agg.categories[0].activeMs, 5000)
})

test('default category presets classify common windows and can be overridden', () => {
  const defaults = sanitizeCategories(DEFAULT_CATEGORIES)
  assert.equal(defaults.ok, true)
  assert.equal(defaults.rules.length, DEFAULT_CATEGORIES.length)
  const compiled = compileCategories(defaults.rules)
  assert.equal(classifyWindow(compiled, 'Code', 'a.js - Visual Studio Code').name, '工作 > 开发')
  assert.equal(classifyWindow(compiled, 'msedge', '文档 - Google Docs - Microsoft Edge').name, '工作 > 文档')
  assert.equal(classifyWindow(compiled, 'msedge', 'YouTube - Google Chrome').name, '娱乐')
  assert.equal(classifyWindow(compiled, 'WeChat', '微信').name, '沟通')
  assert.equal(classifyWindow(compiled, 'MysteryApp', 'nothing').uncategorized, true)

  const cfg = defaultsFromConfig({})
  assert.equal(cfg.useDefaultCategories, true)
  assert.equal(cfg.categories.length, DEFAULT_CATEGORIES.length)
  assert.equal(cfg.aiTitleMode, 'redacted')
  assert.equal(cfg.aiExcludeUncategorized, false)

  const extra = defaultsFromConfig({ categories: [{ name: '自定义', regex: 'MysteryApp' }] })
  assert.equal(extra.categories.length, DEFAULT_CATEGORIES.length + 1)
  assert.ok(extra.categories.some((c) => c.name === '自定义'))
  const customOnly = defaultsFromConfig({ useDefaultCategories: false, categories: [{ name: '只有我', regex: 'x' }] })
  assert.deepEqual(customOnly.categories, [{ name: '只有我', regex: 'x' }])
})

test('validatePatch handles category/AI-context settings strictly', () => {
  const ok = validatePatch({ categories: [{ name: '工作 > 开发', regex: 'Code', priority: 25 }], aiTitleMode: 'none', aiExcludeUncategorized: true })
  assert.equal(ok.ok, true)
  assert.deepEqual(ok.value.categories, [{ name: '工作 > 开发', regex: 'Code', priority: 25 }])
  assert.equal(ok.value.aiTitleMode, 'none')
  assert.equal(ok.value.aiExcludeUncategorized, true)
  assert.equal(validatePatch({ categories: [{ name: 'A', regex: '[' }] }).ok, false)
  assert.equal(validatePatch({ categories: 'x' }).ok, false)
  assert.equal(validatePatch({ aiTitleMode: 'all' }).ok, false)
  assert.equal(validatePatch({ aiExcludeUncategorized: 'yes' }).ok, false)
})

test('aggregateSamples accumulates category totals alongside apps (private flag carried)', () => {
  const rules = [
    { name: '工作 > 开发', regex: 'Code' },
    { name: '沟通', regex: 'WeChat' },
    { name: '私有 > 网银', regex: '银行', private: true },
  ]
  const samples = []
  const push = (n, app, title) => { for (let i = 0; i < n; i += 1) samples.push({ v: 1, t: T0 + samples.length * STEP, app, title, idle: false }) }
  push(3, 'Code', 'a.js')
  push(2, 'WeChat', '微信')
  push(1, 'chrome', '招商银行')
  push(1, 'Mystery', '未知')
  const agg = aggregateSamples(samples, { sampleIntervalMs: STEP, settings: { categories: rules } })
  const byName = Object.fromEntries(agg.categories.map((c) => [c.name, c]))
  assert.equal(agg.categories.length, 4)
  assert.equal(byName['工作 > 开发'].activeMs, 15000)
  assert.equal(byName['工作 > 开发'].private, false)
  assert.equal(byName['沟通'].activeMs, 10000)
  assert.equal(byName['私有 > 网银'].activeMs, 5000)
  assert.equal(byName['私有 > 网银'].private, true)
  assert.equal(byName[UNCATEGORIZED_NAME].activeMs, 5000)
  assert.equal(byName[UNCATEGORIZED_NAME].uncategorized, true)
  const total = agg.categories.reduce((sum, c) => sum + c.activeMs, 0)
  assert.equal(total, agg.activeMs)
  // titleCount per app comes from distinct raw titles (before any AI title-mode decisions)
  assert.equal(agg.apps.find((a) => a.app === 'Code').titleCount, 1)
})
