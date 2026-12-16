import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { sanitizeProjectRules, compileProjectRules, classifyProject, UNASSIGNED_PROJECT } from '../lib/projects.js'
import { aggregateSamples, buildAiPayload, prepareItems } from '../lib/aggregate.js'
import { buildAiContext } from '../lib/ai-context.js'
import { buildDailySnapshot, ensureDailyStats, writeDailyStats } from '../lib/snapshots.js'
import { buildWeeklySummary } from '../lib/weekly.js'
import { buildPortrait, buildAiPortrait } from '../lib/portrait.js'
import { searchSamples } from '../lib/search.js'
import { defaultsFromConfig, validatePatch, ensureDirs, rawPathFor, writeEffectiveSnapshot } from '../lib/store.js'
import { createHabitApi } from '../lib/api.js'
import { dayKey } from '../lib/dates.js'

const T0 = new Date(2026, 11, 16, 9, 0, 0).getTime()
const STEP = 5000
const mk = (i, app, title) => ({ v: 1, t: T0 + i * STEP, app, title, idle: false })

test('project rules validation and classification precedence', () => {
  assert.equal(UNASSIGNED_PROJECT, '未归属项目')
  const ok = sanitizeProjectRules([
    { name: ' 项目 Alpha ', regex: 'alpha' },
    { name: '项目 Beta', regex: 'beta', priority: 5 },
    { name: '另一个 Alpha 规则', regex: 'alpha\\.dev' },
  ])
  assert.equal(ok.ok, true)
  assert.equal(ok.rules[0].name, '项目 Alpha')
  assert.equal(ok.rules[1].priority, 5)
  assert.equal(sanitizeProjectRules('x').ok, false)
  assert.equal(sanitizeProjectRules([{ name: '', regex: 'x' }]).ok, false)
  assert.equal(sanitizeProjectRules([{ name: '未归属项目', regex: 'x' }]).ok, false)
  assert.equal(sanitizeProjectRules([{ name: 'x', regex: '[' }]).ok, false)
  assert.equal(sanitizeProjectRules([{ name: 'x', regex: 'a', priority: 'high' }]).ok, false)
  const compiled = compileProjectRules(ok.rules)
  assert.equal(classifyProject(compiled, 'Code', 'alpha-project/main.js').name, '项目 Alpha')
  assert.equal(classifyProject(compiled, 'Code', 'beta.js - alpha notes').name, '项目 Beta') // explicit priority wins
  assert.equal(classifyProject(compiled, 'chrome', 'unrelated').name, UNASSIGNED_PROJECT)
  const tie = compileProjectRules([{ name: 'A', regex: 'x' }, { name: 'B', regex: 'x' }])
  assert.equal(classifyProject(tie, 'App', 'x').name, 'B') // later rule wins ties (like categories)
  const def = defaultsFromConfig({ projectRules: [{ name: 'P', regex: 'foo' }, { name: '', regex: 'bad' }] })
  assert.deepEqual(def.projectRules, [{ name: 'P', regex: 'foo' }]) // defaults tolerate invalid entries via sanitize
  assert.equal(validatePatch({ projectRules: [{ name: 'P', regex: 'foo' }] }).ok, true)
  assert.equal(validatePatch({ projectRules: [{ name: 'P', regex: '[' }] }).ok, false)
})

test('aggregation attributes time to projects; AI context and artifacts exclude private samples', () => {
  const settings = defaultsFromConfig({
    useDefaultCategories: false,
    categories: [
      { name: '工作 > 开发', regex: 'Code' },
      { name: '私有 > 网银', regex: 'BankApp|招商银行|网银', private: true },
    ],
    aiTitleMode: 'redacted',
    projectRules: [
      { name: '项目 Alpha', regex: 'Alpha' },
      { name: '项目 Beta', regex: 'beta', priority: 5 },
    ],
  })
  const samples = [
    mk(0, 'Code', 'Alpha main.js - Visual Studio Code'),
    mk(1, 'Code', 'Alpha main.js - Visual Studio Code'),
    mk(2, 'Code', 'beta.js - alpha notes'),
    mk(3, 'Code', 'notes.md - Visual Studio Code'),
    mk(4, 'BankApp', '招商银行 - 网银 alpha'),
  ]
  const agg = aggregateSamples(samples, { date: '2026-12-16', settings, sampleIntervalMs: STEP })
  assert.equal(agg.activeMs, 25000)
  const byName = Object.fromEntries(agg.projects.map((p) => [p.name, p]))
  assert.equal(byName['项目 Alpha'].activeMs, 15000) // samples 0,1 plus the private BankApp sample whose title contains "alpha" (local view)
  assert.equal(byName['项目 Alpha'].unassigned, false)
  assert.equal(byName['项目 Beta'].activeMs, 5000) // priority beta wins over alpha on sample 2
  assert.equal(byName[UNASSIGNED_PROJECT].activeMs, 5000)
  assert.equal(byName['未归属项目'].unassigned, true)
  assert.equal(agg.projects.reduce((s, p) => s + p.activeMs, 0), 25000)
  assert.equal(agg.projects.reduce((s, p) => s + p.share, 0), 1)
  assert.ok(agg.topSegments.every((s) => typeof s.project === 'string'))
  assert.equal(agg.topSegments.find((s) => s.title.includes('beta.js')).project, '项目 Beta')
  // AI context: private bank sample excluded from all aggregations/projects
  const aiCtx = buildAiContext({ samples, date: '2026-12-16', settings, fullAgg: agg })
  assert.equal(aiCtx.payload.activeMinutes, 0.3) // 3 Code samples * 5s = 15s → 0.3 min at 0.1-minute precision
  assert.ok(aiCtx.payload.projects.length > 0)
  assert.ok(aiCtx.payload.projects.every((p) => p.name !== '私有 > 网银'))
  assert.equal(aiCtx.payload.projects.find((p) => p.name === '项目 Alpha').minutes, 0.2)
  assert.equal(aiCtx.payload.projects.find((p) => p.name === '项目 Beta').minutes, 0.1)
  assert.equal(aiCtx.payload.projects.find((p) => p.name === UNASSIGNED_PROJECT).minutes, 0.1)
  // a project rule explicitly matching the private app must NOT show in AI projects
  const settings2 = defaultsFromConfig({ ...settings, projectRules: [...settings.projectRules, { name: '私有项目', regex: 'BankApp' }] })
  const agg2 = aggregateSamples(samples, { date: '2026-12-16', settings: settings2, sampleIntervalMs: STEP })
  assert.ok(agg2.projects.some((p) => p.name === '私有项目'))
  const ai2 = buildAiContext({ samples, date: '2026-12-16', settings: settings2, fullAgg: agg2 })
  assert.ok(!JSON.stringify(ai2.payload).includes('私有项目'))
  assert.ok(ai2.payload.projects.some((p) => p.name === '项目 Alpha'))
  assert.equal(ai2.payload.projects.find((p) => p.name === '项目 Beta').minutes, 0.1)
  // snapshot stores local projects and AI-safe projects
  const snap = buildDailySnapshot({ date: '2026-12-16', agg: agg2, aiPayload: ai2.payload, updatedAt: 1 })
  assert.ok(Array.isArray(snap.projects) && snap.projects.some((p) => p.name === '私有项目'))
  assert.ok(Array.isArray(snap.ai.projects) && snap.ai.projects.some((p) => p.name === '项目 Alpha'))
  assert.ok(!snap.ai.projects.some((p) => p.name === '私有项目'))
  // portrait local vs AI-safe
  const localP = buildPortrait({ days: { '2026-12-16': snap }, endDate: '2026-12-16', window: 'week' })
  assert.equal(localP.coverage.projectsDays, 1)
  assert.ok(localP.projects.some((p) => p.name === '私有项目'))
  assert.ok(localP.observations.some((s) => s.includes('项目归属')))
  const aiP = buildAiPortrait({ days: { '2026-12-16': snap }, endDate: '2026-12-16', window: 'week' })
  assert.ok(!JSON.stringify(aiP).includes('私有项目'))
  assert.ok(aiP.projects.some((p) => p.name === '项目 Alpha'))
  // weekly topProjects
  const weekly = buildWeeklySummary({ '2026-12-16': snap }, '2026-12-16')
  assert.ok(Array.isArray(weekly.topProjects) && weekly.topProjects.some((p) => p.name === '项目 Alpha'))
  // search carries project field
  const sres = searchSamples(samples, settings, 'beta.js')
  assert.equal(sres.matches[0].project, '项目 Beta')
  // prepareItems itself unchanged raw shape
  assert.equal(prepareItems(samples, settings).items[0].app, 'Code')
})

test('legacy snapshot without project data refreshes from raw; API saves projectRules', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-projects-'))
  try {
    await ensureDirs(dir)
    const today = dayKey()
    const base = new Date(); base.setHours(9, 0, 0, 0)
    const rows = Array.from({ length: 4 }, (_, i) => ({ v: 1, t: base.getTime() + i * 5000, app: 'Code', title: 'Alpha main.js - Visual Studio Code', idle: false }))
    await fs.writeFile(rawPathFor(dir, today), rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
    const config = { autoAnalyze: false, useDefaultCategories: false, categories: [{ name: '工作 > 开发', regex: 'Code' }], projectRules: [{ name: '项目 Alpha', regex: 'Alpha' }] }
    await writeEffectiveSnapshot(dir, config)
    // legacy snapshot: has ai detail but no projects fields at all; raw is available so ensureDailyStats must upgrade it
    const legacy = { v: 1, date: today, updatedAt: 9999999999999, activeMs: 20000, idleMs: 0, trackedMs: 20000, switches: 1, averageBlockMs: 20000, medianBlockMs: 20000, longestFocusMs: 20000, blockCount: 1, segmentCount: 1, firstActiveAt: null, lastActiveAt: null, hourlyActiveMs: Array(24).fill(0), hourlySwitches: Array(24).fill(0), apps: [{ app: 'Code', activeMs: 20000, titleCount: 1 }], categories: [{ name: '工作 > 开发', activeMs: 20000, private: false, uncategorized: false }], ai: { activeMinutes: 0.3, appSwitchCount: 1, averageFocusBlockMinutes: 0.3, medianFocusBlockMinutes: 0.3, longestFocusBlockMinutes: 0.3, hourlyActiveMinutes: Array(24).fill(0), hourlySwitches: Array(24).fill(0), apps: [{ app: 'Code', minutes: 0.3, sharePct: 100, titleCount: 1 }], categories: [{ name: '工作 > 开发', minutes: 0.3, sharePct: 100 }] } }
    await writeDailyStats(dir, { [today]: legacy })
    const settings = defaultsFromConfig(config)
    const stats = await ensureDailyStats(dir, settings, { today: '2000-01-01', now: 1 }) // force treating today's raw as historical relative to fake today
    assert.ok(Array.isArray(stats.days[today].projects) && stats.days[today].projects.some((p) => p.name === '项目 Alpha'))
    assert.ok(Array.isArray(stats.days[today].ai.projects) && stats.days[today].ai.projects.some((p) => p.name === '项目 Alpha'))

    const runtime = { running: new Map(), resolveTarget: () => null, collectorSync: null, routeReport: { ok: true } }
    const api = createHabitApi({ dataDir: dir, getConfig: () => config, runAnalysis: async () => null, reconcile: async () => ({ ok: true }), runtime })
    const upd = await api.updateSettings({ projectRules: [{ name: '项目 Beta', regex: 'beta\\.js' }] })
    assert.deepEqual(upd.settings.projectRules, [{ name: '项目 Beta', regex: 'beta\\.js' }])
    await assert.rejects(() => api.updateSettings({ projectRules: [{ name: 'X', regex: '[' }] }), (e) => e.status === 400)
    const p = await api.portrait({ end: today, window: 'week' })
    assert.ok(Array.isArray(p.projects))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
