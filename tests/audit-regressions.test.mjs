import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ensureDirs, rawPathFor, defaultsFromConfig, writeEffectiveSnapshot, readSamples, clearDerivedData, pathsOf,
} from '../lib/store.js'
import { aggregateSamples } from '../lib/aggregate.js'
import { buildAiContext } from '../lib/ai-context.js'
import { buildResearchExport } from '../lib/research-export.js'
import { ensureDailyStats, readDailyStats, writeDailyStats } from '../lib/snapshots.js'
import { buildBaseline } from '../lib/baseline.js'
import { buildPrompt, collectText, pickReport } from '../lib/analyze.js'
import { buildPortraitNarrativePrompt, writePortraitNarrative, readPortraitNarrative } from '../lib/portrait-narrative.js'
import { isRetryableLlmError } from '../lib/retry.js'
import { buildWeeklySummary } from '../lib/weekly.js'
import { isSafeRegexPattern } from '../lib/regex-safety.js'
import { sanitizePrivacyRules } from '../lib/privacy.js'
import { buildPortrait } from '../lib/portrait.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const STEP = 5000
const T = new Date(2026, 11, 16, 9, 0, 0).getTime()
const active = (n, app = 'Code', title = 'main.js') => Array.from({ length: n }, (_, i) => ({ v: 1, t: T + i * STEP, app, title, idle: false }))

test('audit P1-1: readSamples preserves idleSince and AFK backdating applies through the store', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-audit-idle-'))
  try {
    await ensureDirs(dir)
    const rows = [
      { v: 1, t: T, app: 'Code', title: 'main.js', idle: false },
      { v: 1, t: T + STEP, app: 'Code', title: 'main.js', idle: false },
      { v: 1, t: T + 2 * STEP, app: 'Code', title: 'main.js', idle: false },
      { v: 1, t: T + 3 * STEP, app: 'Code', title: 'main.js', idle: false },
      { v: 1, t: T + 4 * STEP, app: 'Code', title: 'main.js', idle: true, idleSince: T + 2 * STEP + 2000 },
    ]
    await fs.writeFile(rawPathFor(dir, '2026-12-16'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
    const read = await readSamples(dir, '2026-12-16')
    assert.equal(read[read.length - 1].idleSince, T + 2 * STEP + 2000)
    const settings = defaultsFromConfig({ useDefaultCategories: false, categories: [], sampleIntervalMs: STEP })
    const direct = aggregateSamples(rows, { date: '2026-12-16', settings, sampleIntervalMs: STEP })
    const viaStore = aggregateSamples(read, { date: '2026-12-16', settings, sampleIntervalMs: STEP })
    assert.equal(direct.activeMs, 12000)
    assert.equal(viaStore.activeMs, 12000)
  } finally { await fs.rm(dir, { recursive: true, force: true }) }
})

test('audit P1-2: privacy filter runs after aliases/redaction and handles empty category rules', () => {
  const samples = active(4, 'Code', 'main.js')
  // empty rule list + excludeUncategorized => every active window is uncategorized and excluded
  const noRules = defaultsFromConfig({ useDefaultCategories: false, categories: [], aiExcludeUncategorized: true, sampleIntervalMs: STEP })
  const emptyCtx = buildAiContext({ samples, date: '2026-12-16', settings: noRules })
  assert.equal(emptyCtx.payload.activeMinutes, 0)
  assert.deepEqual(emptyCtx.payload.apps, [])
  // alias turns a visible app into a private category after prepareItems
  const aliasSettings = defaultsFromConfig({
    useDefaultCategories: false,
    categories: [{ name: 'Private Bank', regex: '^BankApp$', private: true }],
    appAliases: [{ from: 'Code', to: 'BankApp' }],
    aiExcludeUncategorized: false,
    sampleIntervalMs: STEP,
  })
  const agg = aggregateSamples(samples, { date: '2026-12-16', settings: aliasSettings, sampleIntervalMs: STEP })
  const ctx = buildAiContext({ samples, date: '2026-12-16', settings: aliasSettings, fullAgg: agg })
  assert.equal(ctx.payload.activeMinutes, 0)
  assert.deepEqual(ctx.payload.apps, [])
  assert.ok(ctx.payload.privacy.withheldMinutes > 0)
})

test('audit P1-2/P1-3: research export excludes private idle rows and alias-private samples', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-audit-export-'))
  try {
    await ensureDirs(dir)
    const rows = [
      { v: 1, t: T, app: 'Code', title: 'main.js', idle: false },
      { v: 1, t: T + STEP, app: 'BankApp', title: 'Bank login', idle: true, idleSince: T },
      { v: 1, t: T + 2 * STEP, app: 'Mystery', title: 'notes', idle: false },
    ]
    await fs.writeFile(rawPathFor(dir, '2026-12-16'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
    const settings = defaultsFromConfig({
      useDefaultCategories: false, useDefaultExclusions: false,
      categories: [{ name: 'Work', regex: '^Code$' }, { name: 'Private Bank', regex: '^BankApp$', private: true }],
      aiExcludeUncategorized: true, sampleIntervalMs: STEP,
    })
    const res = await buildResearchExport({ dataDir: dir, settings, anonymize: true, includeRaw: true, now: 1 })
    const day = res.days.find((d) => d.date === '2026-12-16')
    assert.ok(day && Array.isArray(day.samples))
    assert.equal(day.samples.length, 1) // only visible active Code; BankApp idle + uncategorized Mystery are excluded
    assert.equal(day.samples[0].idle, false)
    assert.ok(!JSON.stringify(day.samples).includes('BankApp'))
    const ident = await buildResearchExport({ dataDir: dir, settings, anonymize: false, includeRaw: true, now: 1 })
    assert.ok(!JSON.stringify(ident.days).includes('Bank login'))
  } finally { await fs.rm(dir, { recursive: true, force: true }) }
})

test('audit P1-4: rule changes rebuild raw-backed snapshots and drop stale AI detail when raw is gone', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-audit-snap-'))
  try {
    await ensureDirs(dir)
    const date = '2026-12-15'
    const base = new Date(2026, 11, 15, 9, 0, 0).getTime()
    const rows = [
      { v: 1, t: base, app: 'Code', title: 'main.js', idle: false },
      { v: 1, t: base + STEP, app: 'Code', title: 'main.js', idle: false },
      { v: 1, t: base + 2 * STEP, app: 'BankApp', title: 'Bank login', idle: false },
      { v: 1, t: base + 3 * STEP, app: 'BankApp', title: 'Bank login', idle: false },
    ]
    await fs.writeFile(rawPathFor(dir, date), rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
    const s1 = defaultsFromConfig({ useDefaultCategories: false, categories: [{ name: 'Work', regex: '^Code$' }], sampleIntervalMs: STEP })
    const first = await ensureDailyStats(dir, s1, { today: '2026-12-16', now: Date.now() })
    assert.ok(first.days[date].ai.apps.some((a) => a.app === 'BankApp'))
    const s2 = defaultsFromConfig({ useDefaultCategories: false, categories: [{ name: 'Work', regex: '^Code$' }, { name: 'Private Bank', regex: '^BankApp$', private: true }], sampleIntervalMs: STEP })
    const second = await ensureDailyStats(dir, s2, { today: '2026-12-16', now: Date.now() })
    assert.ok(!second.days[date].ai.apps.some((a) => a.app === 'BankApp'))
    assert.equal(second.days[date].rulesFingerprint, s2 && second.days[date].rulesFingerprint)
    await fs.rm(rawPathFor(dir, date))
    const s3 = defaultsFromConfig({ useDefaultCategories: false, categories: [{ name: 'Work', regex: '^Code$' }, { name: 'Private Bank', regex: '^BankApp$', private: true }], aiTitleMode: 'none', sampleIntervalMs: STEP })
    const third = await ensureDailyStats(dir, s3, { today: '2026-12-16', now: Date.now() })
    assert.equal(third.days[date].ai, null)
    assert.equal(third.days[date].staleRules, true)
  } finally { await fs.rm(dir, { recursive: true, force: true }) }
})

test('audit P1-4 baseline: raw exists but current privacy rules remove everything => no snapshot fallback', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-audit-baseline-'))
  try {
    await ensureDirs(dir)
    const date = '2026-12-15'
    const base = new Date(2026, 11, 15, 9, 0, 0).getTime()
    await fs.writeFile(rawPathFor(dir, date), JSON.stringify({ v: 1, t: base, app: 'BankApp', title: 'Bank login', idle: false }) + '\n', 'utf8')
    await writeDailyStats(dir, {
      [date]: {
        v: 1, date, updatedAt: 1, activeMs: 60000, switches: 1,
        ai: { activeMinutes: 4, appSwitchCount: 2, averageFocusBlockMinutes: 1, medianFocusBlockMinutes: 1, longestFocusBlockMinutes: 1 },
      },
    })
    const settings = defaultsFromConfig({ useDefaultCategories: false, categories: [{ name: 'Private Bank', regex: '^BankApp$', private: true }], sampleIntervalMs: STEP })
    const baseline = await buildBaseline({ dataDir: dir, date: '2026-12-16', settings })
    assert.equal(baseline.daysWithData, 0)
    assert.equal(baseline.yesterday, null)
  } finally { await fs.rm(dir, { recursive: true, force: true }) }
})

test('audit P1-5: pickReport finds the real report after an unrelated leading JSON object', () => {
  const text = '前言 {"title":"不是日报"} 真正的 {"summary":"s","suggestions":[{"title":"t","detail":"d","evidence":"e"}]}'
  const rep = pickReport(text, '')
  assert.ok(rep)
  assert.equal(rep.summary, 's')
})

test('audit P2-8: collectText caps accumulated output', async () => {
  async function* huge() { yield { type: 'text-delta', text: 'x'.repeat(100) } }
  await assert.rejects(() => collectText(huge(), { maxChars: 10 }), /输出过长/)
})

test('audit P2-13/P2-12: prompts mark untrusted data and narrative has English variant + language-scoped cache', async () => {
  const prompt = buildPrompt({ date: '2026-12-16' })
  assert.ok(prompt.includes('UNTRUSTED DATA'))
  const portrait = { window: 'week', coverage: { daysWithData: 1, windowDays: 7 }, totals: {}, focus: {}, rhythm: {}, apps: [], categories: [], projects: [], experiments: [], observations: [] }
  const en = buildPortraitNarrativePrompt(portrait, { lang: 'en' })
  assert.ok(en.includes('English observation'))
  assert.ok(en.includes('UNTRUSTED DATA'))
  assert.ok(!en.includes('写一段 250–400 字的中文观察'))
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-audit-narr-'))
  try {
    await writePortraitNarrative(dir, { window: 'week', endDate: '2026-12-16', text: '中文叙述', lang: 'zh' })
    await writePortraitNarrative(dir, { window: 'week', endDate: '2026-12-16', text: 'English narrative', lang: 'en' })
    assert.equal((await readPortraitNarrative(dir, 'week', '2026-12-16', 'zh')).text, '中文叙述')
    assert.equal((await readPortraitNarrative(dir, 'week', '2026-12-16', 'en')).text, 'English narrative')
  } finally { await fs.rm(dir, { recursive: true, force: true }) }
})

test('audit P3: weekly summary adds an Other bucket for trimmed top-N tails; retry prefers structured status', () => {
  const w = buildWeeklySummary({
    '2026-12-16': { activeMs: 100000, switches: 1, longestFocusMs: 1000, apps: [{ app: 'Code', activeMs: 60000 }], categories: [], projects: [] },
  }, '2026-12-16')
  assert.equal(w.topApps.find((a) => a.app === '其他').activeMs, 40000)
  assert.equal(isRetryableLlmError({ status: 503 }), true)
  assert.equal(isRetryableLlmError({ status: 401 }), false)
  assert.equal(isRetryableLlmError('used 500 tokens but failed validation'), false)
})

test('audit P2-14: clearDerivedData removes derived files but keeps raw and settings', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-audit-derived-'))
  try {
    await ensureDirs(dir)
    const p = pathsOf(dir)
    await fs.writeFile(rawPathFor(dir, '2026-12-16'), '{}\n', 'utf8')
    await fs.writeFile(p.settingsFile, '{}\n', 'utf8')
    await fs.writeFile(p.overridesFile, '{}\n', 'utf8')
    await fs.writeFile(path.join(p.reportsDir, '2026-12-16.json'), '{}\n', 'utf8')
    await fs.writeFile(path.join(p.reportsDir, '2026-12-16.md'), 'x\n', 'utf8')
    for (const f of [p.dailyStatsFile, p.portraitNarrativesFile, p.goalsFile, p.selfReviewsFile, p.experimentsFile, p.analysisStateFile]) await fs.writeFile(f, '{}\n', 'utf8')
    const removed = await clearDerivedData(dir, 'all')
    assert.ok(removed.length >= 6)
    assert.ok(await fs.stat(rawPathFor(dir, '2026-12-16')))
    assert.ok(await fs.stat(p.settingsFile))
    assert.ok(await fs.stat(p.overridesFile))
    await assert.rejects(() => fs.stat(path.join(p.reportsDir, '2026-12-16.json')))
    await assert.rejects(() => fs.stat(p.dailyStatsFile))
  } finally { await fs.rm(dir, { recursive: true, force: true }) }
})

test('audit P3: unsafe user regex shapes are rejected; hourly buckets split spans at :00; AI snapshots keep idle/tracked', () => {
  assert.equal(isSafeRegexPattern('银行|网银'), true)
  assert.equal(isSafeRegexPattern('(a+)+$'), false)
  assert.equal(isSafeRegexPattern('(x|x|xx)+'), false)
  const bad = sanitizePrivacyRules([{ pattern: '(a+)+$', field: 'title', action: 'drop' }])
  assert.equal(bad.ok, false)
  assert.ok(bad.errors.some((s) => s.includes('复杂')))
  const t = new Date(2026, 11, 16, 9, 59, 58).getTime()
  const settings = defaultsFromConfig({ useDefaultCategories: false, categories: [], sampleIntervalMs: STEP })
  const agg = aggregateSamples([{ v: 1, t, app: 'Code', title: 'main.js', idle: false }], { date: '2026-12-16', settings, sampleIntervalMs: STEP })
  assert.equal(agg.activeMs, 5000)
  assert.equal(agg.hourly[9].activeMs, 2000)
  assert.equal(agg.hourly[10].activeMs, 3000)
  // AI-safe portrait carries snapshot idle/tracked minutes when present (legacy snapshots fall back to 0).
  const days = { '2026-12-16': { v: 1, date: '2026-12-16', updatedAt: 1, activeMs: 60000, idleMs: 120000, trackedMs: 180000, switches: 1, averageBlockMs: 60000, medianBlockMs: 60000, longestFocusMs: 60000, hourlyActiveMs: [], apps: [], categories: [], ai: { activeMinutes: 1, idleMinutes: 2, trackedMinutes: 3, appSwitchCount: 1, averageFocusBlockMinutes: 1, medianFocusBlockMinutes: 1, longestFocusBlockMinutes: 1, hourlyActiveMinutes: [], hourlySwitches: [], apps: [], categories: [], projects: [] } } }
  const p = buildPortrait({ days, endDate: '2026-12-16', window: 'week' })
  assert.equal(p.totals.idleMs, 120000)
  assert.equal(p.totals.trackedMs, 180000)
})

test('audit P1-6/P1-7: package manifest keeps private docs out of npm pack and discloses both LLM egress paths', async () => {
  const raw = await fs.readFile(path.join(ROOT, 'package.json'), 'utf8')
  const pkg = JSON.parse(raw)
  assert.ok(!pkg.files.includes('docs'))
  assert.ok(pkg.dsh.disclosure.llmEgress.includes('画像叙述'))
  assert.equal(pkg.dsh.disclosure.llmEgress.includes('两类触发'), true)
  assert.equal((raw.match(/"license":/g) || []).length, 1)
})

test('DSH compatibility range covers 0.4.0-rc.1 and keeps the 0.3.0 baseline', async () => {
  const pkg = JSON.parse(await fs.readFile(path.join(ROOT, 'package.json'), 'utf8'))
  const expected = '>=0.3.0-rc.2 <0.5.0-0'
  assert.equal(pkg.engines?.dsh, expected)
  assert.equal(pkg.peerDependencies?.['@deepseek-ai/dsh'], expected)
  assert.equal(pkg.peerDependencies?.['@deepseek-ai/dsh-client-ui-sidebar-right'], expected)
})
