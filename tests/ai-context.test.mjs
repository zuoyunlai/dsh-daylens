import test from 'node:test'
import assert from 'node:assert/strict'
import { buildAiContext } from '../lib/ai-context.js'
import { buildAiPayload } from '../lib/aggregate.js'
import { DEFAULT_CATEGORIES, sanitizeCategories } from '../lib/categories.js'

const T0 = new Date(2026, 11, 16, 9, 0, 0).getTime()
const STEP = 5000
const MIN = (ms) => Math.round((Number(ms) || 0) / 6000) / 10

function makeSamples() {
  const samples = []
  const push = (n, app, title) => { for (let i = 0; i < n; i += 1) samples.push({ v: 1, t: T0 + samples.length * STEP, app, title, idle: false }) }
  push(4, 'Code', 'a.js - Visual Studio Code') // 20s 工作 > 开发
  push(2, 'WeChat', '微信') // 10s 沟通
  push(2, 'chrome', '招商银行 - 网银') // 10s 私有 > 网银 (private)
  push(1, 'Mystery', '未知窗口') // 5s 未分类
  return samples
}

const baseSettings = () => ({
  sampleIntervalMs: STEP,
  categories: sanitizeCategories([...DEFAULT_CATEGORIES, { name: '私有 > 网银', regex: '银行|网银', private: true }]).rules,
  aiTitleMode: 'redacted',
  aiExcludeUncategorized: false,
})

test('private categories are removed from the AI context entirely (apps, categories, segments, hourly)', () => {
  const samples = makeSamples()
  const settings = baseSettings()
  const { payload, full, ai } = buildAiContext({ samples, date: '2026-12-16', settings })
  assert.equal(full.activeMs, 45000)
  assert.equal(ai.activeMs, 35000)
  const text = JSON.stringify(payload)
  assert.ok(!text.includes('招商银行'))
  assert.ok(!text.includes('私有 > 网银'))
  assert.ok(!payload.apps.some((a) => a.app === 'chrome'))
  assert.ok(!payload.categories.some((c) => c.name.includes('网银')))
  assert.ok(!payload.topActivitySegments.some((s) => s.app === 'chrome'))
  // hourly active minutes also exclude the private samples (aggregated after filtering)
  assert.equal(payload.hourlyActiveMinutes.reduce((a, b) => a + b, 0), MIN(35000))
  assert.equal(payload.activeMinutes, MIN(35000))
  assert.equal(payload.privacy.titleMode, 'redacted')
  assert.equal(payload.privacy.withheldMinutes, MIN(10000))
  assert.equal(payload.privacy.withheldShare, Math.round((10000 / 45000) * 100) / 100)
  assert.equal(payload.coverage.trackedMinutes, MIN(45000))
  assert.equal(payload.coverage.activeMinutes, MIN(45000))
  assert.equal(payload.coverage.exportedMinutes, MIN(35000))
  assert.equal(payload.coverage.activeShare, 1)
  assert.equal(payload.coverage.exportedShare, Math.round((35000 / 45000) * 100) / 100)
})

test('aiExcludeUncategorized additionally removes Uncategorized samples and reports withheld time', () => {
  const settings = { ...baseSettings(), aiExcludeUncategorized: true }
  const { payload, ai } = buildAiContext({ samples: makeSamples(), date: '2026-12-16', settings })
  assert.equal(ai.activeMs, 30000)
  assert.ok(!payload.apps.some((a) => a.app === 'Mystery'))
  assert.ok(!payload.categories.some((c) => c.name === '未分类'))
  assert.equal(payload.activeMinutes, MIN(30000))
  assert.equal(payload.privacy.withheldMinutes, MIN(15000))
  assert.equal(payload.privacy.excludedUncategorized, true)
})

test('without any filtering the AI context equals the full aggregation', () => {
  const settings = { sampleIntervalMs: STEP, categories: [], aiTitleMode: 'redacted', aiExcludeUncategorized: false }
  const { payload, full, ai } = buildAiContext({ samples: makeSamples(), date: '2026-12-16', settings })
  assert.equal(ai, full)
  assert.equal(payload.privacy.withheldMinutes, 0)
  assert.equal(payload.activeMinutes, MIN(45000))
  assert.equal(payload.categories.length, 1)
  assert.equal(payload.categories[0].name, '未分类')
})

test("aiTitleMode 'none' never carries any window title text (or title key)", () => {
  const settings = { ...baseSettings(), aiTitleMode: 'none', aiExcludeUncategorized: false }
  const { payload } = buildAiContext({ samples: makeSamples(), date: '2026-12-16', settings })
  assert.equal(payload.privacy.titleMode, 'none')
  assert.equal(payload.topActivitySegments.length > 0, true)
  for (const segment of payload.topActivitySegments) {
    assert.equal('title' in segment, false)
  }
  const text = JSON.stringify(payload)
  assert.ok(!text.includes('a.js - Visual Studio Code'))
  assert.ok(!text.includes('未知窗口'))
  assert.ok(!text.includes('"title"'))
  // distinct title counts still give the model a hint about fragmentation without leaking titles
  const code = payload.apps.find((a) => a.app === 'Code')
  assert.equal(code.titleCount, 1)
})

test('redacted title mode keeps titles but strips URL query / emails / tokens', () => {
  const samples = [
    { v: 1, t: T0, app: 'chrome', title: 'Inbox alice@example.com https://mail.example.com/inbox?sid=abc123#frag', idle: false },
  ]
  const settings = { sampleIntervalMs: STEP, categories: [], aiTitleMode: 'redacted', aiExcludeUncategorized: false, redactPatterns: [] }
  const { payload } = buildAiContext({ samples, date: '2026-12-16', settings })
  const title = payload.topActivitySegments[0].title
  assert.ok(title.includes('[email]'))
  assert.ok(!title.includes('sid=abc123'))
  assert.ok(!title.includes('#frag'))
})

test('truncation notes account for entries dropped by top-N and coverage is computed from the full day', () => {
  const apps = Array.from({ length: 12 }, (_, i) => ({ app: 'app' + i, activeMs: (12 - i) * 1000, share: 0.05, titleCount: i }))
  const categories = Array.from({ length: 10 }, (_, i) => ({ name: 'cat' + i, path: ['cat' + i], activeMs: 1000, share: 0.1, private: false }))
  const topSegments = Array.from({ length: 12 }, (_, i) => ({ period: '09:00–09:01', app: 'app0', title: 't', activeMs: 1000 }))
  const agg = {
    activeMs: 30000, idleMs: 30000, trackedMs: 60000, switches: 3, averageBlockMs: 5000, medianBlockMs: 4000,
    focusBlocks: [], apps, categories, topSegments, segmentCount: 15, segmentTotalMs: 30000,
    hourly: Array.from({ length: 24 }, () => ({ activeMs: 1250, switches: 0 })),
  }
  const full = { trackedMs: 90000, activeMs: 60000 }
  const payload = buildAiPayload('2026-12-16', agg, { aiTitleMode: 'none' }, { full, withheldMs: 30000 })
  assert.equal(payload.apps.length, 10)
  assert.equal(payload.categories.length, 8)
  assert.equal(payload.truncation.apps.shown, 10)
  assert.equal(payload.truncation.apps.total, 12)
  assert.equal(payload.truncation.apps.otherMinutes, MIN(1000 + 2000))
  assert.equal(payload.truncation.categories.shown, 8)
  assert.equal(payload.truncation.categories.total, 10)
  assert.equal(payload.truncation.categories.otherMinutes, MIN(2000))
  assert.equal(payload.truncation.segments.shown, 12)
  assert.equal(payload.truncation.segments.total, 15)
  assert.equal(payload.truncation.segments.otherMinutes, MIN(18000))
  assert.equal(payload.coverage.trackedMinutes, MIN(90000))
  assert.equal(payload.coverage.activeMinutes, MIN(60000))
  assert.equal(payload.coverage.exportedMinutes, MIN(30000))
  assert.equal(payload.coverage.activeShare, Math.round((60000 / 90000) * 100) / 100)
  assert.equal(payload.privacy.withheldMinutes, MIN(30000))
  assert.equal(payload.privacy.withheldShare, 0.5)
  assert.equal(payload.medianFocusBlockMinutes, MIN(4000))
  assert.equal(payload.apps[0].titleCount, 0)
  assert.equal(payload.apps[1].titleCount, 1)
})
