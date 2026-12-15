import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHabitApi } from '../lib/api.js'
import { ensureDirs, rawPathFor, readOverrides, writeReport } from '../lib/store.js'
import { dayKey } from '../lib/dates.js'

const T0 = new Date(2026, 11, 16, 9, 0, 0).getTime()
const STEP = 5000

async function setup() {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-api-'))
  await ensureDirs(dataDir)
  const today = dayKey()
  const samples = [
    ...Array.from({ length: 4 }, (_, i) => ({ v: 1, t: T0 + i * STEP, app: 'Code', title: 'a.js - Visual Studio Code', idle: false })),
    ...Array.from({ length: 2 }, (_, i) => ({ v: 1, t: T0 + (4 + i) * STEP, app: 'WeChat', title: '微信', idle: false })),
  ]
  await fs.writeFile(rawPathFor(dataDir, today), samples.map((s) => JSON.stringify(s)).join('\n') + '\n', 'utf8')
  const config = { analysisTime: '23:59', autoAnalyze: false, excludeApps: [], excludeTitleKeywords: [] }
  const runtime = { running: new Map(), resolveTarget: () => ({ provider: 'test', model: 'mock' }), collectorSync: { ok: true, enabled: true, alive: true, starting: false }, routeReport: { ok: true, reason: 'registered' } }
  const api = createHabitApi({ dataDir, getConfig: () => config, runAnalysis: async () => null, reconcile: async () => ({ ok: true }), runtime })
  return { dataDir, today, api }
}

test('overview exposes defaultCategories and effective category/AI settings', async () => {
  const { dataDir, today, api } = await setup()
  try {
    const ov = await api.overview(today)
    assert.equal(ov.ok, true)
    assert.ok(Array.isArray(ov.defaultCategories) && ov.defaultCategories.length >= 5)
    assert.ok(Array.isArray(ov.settings.categories) && ov.settings.categories.length >= 5)
    assert.equal(ov.settings.aiTitleMode, 'redacted')
    assert.equal(ov.settings.aiExcludeUncategorized, false)
    assert.ok(ov.aggregation.categories.some((c) => c.name === '工作 > 开发'))
    assert.ok(ov.aggregation.categories.some((c) => c.name === '沟通'))
    assert.equal(ov.aggregation.apps.find((a) => a.app === 'Code').titleCount, 1)
  } finally {
    await fs.rm(dataDir, { recursive: true, force: true })
  }
})

test('preview returns the exact payload + prompt built from effective privacy settings (no LLM call)', async () => {
  const { dataDir, today, api } = await setup()
  try {
    const p1 = await api.preview(today)
    assert.equal(p1.ok, true)
    assert.equal(p1.date, today)
    assert.equal(p1.payload.privacy.titleMode, 'redacted')
    assert.ok(p1.prompt.includes('"coverage"'))
    assert.ok(p1.prompt.includes('"truncation"'))
    assert.equal(p1.chars, p1.prompt.length)
    assert.ok(p1.payload.topActivitySegments.some((s) => s.title === 'a.js - Visual Studio Code'))

    // strict title mode + private category through the real settings write path
    const res = await api.updateSettings({
      aiTitleMode: 'none',
      categories: [
        { name: '工作 > 开发', regex: 'Code' },
        { name: '私有 > 聊天', regex: 'WeChat', private: true },
      ],
      privacyRules: [{ pattern: '微信', field: 'title', action: 'redact', replacement: '[聊天]' }],
    })
    assert.equal(res.settings.aiTitleMode, 'none')
    const p2 = await api.preview(today)
    assert.equal(p2.payload.privacy.titleMode, 'none')
    assert.equal(p2.payload.privacy.withheldMinutes > 0, true) // private chat samples withheld
    assert.ok(!JSON.stringify(p2.payload).includes('Visual Studio Code'))
    assert.ok(!JSON.stringify(p2.payload).includes('WeChat'))
    assert.ok(!JSON.stringify(p2.payload).includes('私有 > 聊天'))
    assert.ok(p2.prompt.includes('titleMode'))
    const overrides = await readOverrides(dataDir)
    assert.equal(overrides.aiTitleMode, 'none')
    assert.equal(overrides.privacyRules[0].action, 'redact')
  } finally {
    await fs.rm(dataDir, { recursive: true, force: true })
  }
})

test('updateSettings rejects malformed category/privacy rules with a 400', async () => {
  const { dataDir, api } = await setup()
  try {
    await assert.rejects(() => api.updateSettings({ categories: [{ name: 'A', regex: '[' }] }), (error) => error.status === 400 && /分类规则无效/.test(error.message))
    await assert.rejects(() => api.updateSettings({ privacyRules: [{ pattern: 'x', field: 'title', action: 'mask' }] }), (error) => error.status === 400 && /隐私规则无效/.test(error.message))
    await assert.rejects(() => api.updateSettings({ aiTitleMode: 'all' }), (error) => error.status === 400)
  } finally {
    await fs.rm(dataDir, { recursive: true, force: true })
  }
})
