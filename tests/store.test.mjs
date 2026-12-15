import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  defaultsFromConfig, validatePatch, resolveDataDir, readEffectiveSettings, updateOverrides,
  writeEffectiveSnapshot, readSamples, rawPathFor, writeReport, readReport, cleanupRaw,
  listRawDates, listReportDates, readAnalysisState, writeAnalysisState, ensureDirs,
  DEFAULT_EXCLUDE_APPS, DEFAULT_EXCLUDE_TITLE_KEYWORDS,
} from '../lib/store.js'
import { dayKey, addDaysKey } from '../lib/dates.js'

async function tmpDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'dsh-habit-test-'))
}

test('defaults: built-in exclusions stay on and config lists extend them unless disabled', () => {
  const d = defaultsFromConfig({})
  assert.equal(d.enabled, true)
  assert.equal(d.autoStart, true)
  assert.equal(d.analysisTime, '22:00')
  assert.equal(d.sampleIntervalMs, 5000)
  assert.equal(d.idleThresholdSec, 300)
  assert.deepEqual(d.excludeApps, DEFAULT_EXCLUDE_APPS)
  assert.deepEqual(d.excludeTitleKeywords, DEFAULT_EXCLUDE_TITLE_KEYWORDS)
  // Schema materializes omitted arrays as []; defaults must survive that.
  const extended = defaultsFromConfig({ excludeApps: ['MyApp'], excludeTitleKeywords: ['MyWindow'], analysisTime: '25:99', sampleIntervalMs: 5 })
  assert.deepEqual(extended.excludeApps, [...DEFAULT_EXCLUDE_APPS, 'MyApp'])
  assert.deepEqual(extended.excludeTitleKeywords, [...DEFAULT_EXCLUDE_TITLE_KEYWORDS, 'MyWindow'])
  assert.equal(extended.analysisTime, '22:00')
  assert.equal(extended.sampleIntervalMs, 1000)
  const custom = defaultsFromConfig({ useDefaultExclusions: false, excludeApps: ['OnlyMe'], excludeTitleKeywords: [] })
  assert.deepEqual(custom.excludeApps, ['OnlyMe'])
  assert.deepEqual(custom.excludeTitleKeywords, [])
})

test('validatePatch accepts valid values and rejects bad ones', () => {
  assert.equal(validatePatch({ enabled: false, analysisTime: '7:05', excludeApps: ['Chrome', 'Chrome', ' '] }).ok, true)
  const ok = validatePatch({ analysisTime: '7:05', excludeApps: ['Chrome', 'Chrome', ' '] })
  assert.equal(ok.value.analysisTime, '07:05')
  assert.deepEqual(ok.value.excludeApps, ['Chrome'])
  assert.equal(validatePatch({ nope: 1 }).ok, false)
  assert.equal(validatePatch({ enabled: 'yes' }).ok, false)
  assert.equal(validatePatch({ analysisTime: '25:00' }).ok, false)
  assert.equal(validatePatch({ sampleIntervalMs: 10 }).ok, false)
  assert.equal(validatePatch({ excludeApps: 'Chrome' }).ok, false)
  assert.equal(validatePatch({ excludeApps: [1] }).ok, false)
  assert.equal(validatePatch(null).ok, false)
})

test('resolveDataDir honors explicit config, env and default', () => {
  const old = process.env.DSH_HABIT_DIR
  try {
    process.env.DSH_HABIT_DIR = path.join(os.tmpdir(), 'habit-env-dir')
    assert.equal(resolveDataDir(''), path.resolve(process.env.DSH_HABIT_DIR))
    assert.equal(resolveDataDir('~/habit-x'), path.join(os.homedir(), 'habit-x'))
    delete process.env.DSH_HABIT_DIR
    assert.ok(resolveDataDir('').endsWith(path.join('.dsh', 'dsh-habit')))
  } finally {
    if (old === undefined) delete process.env.DSH_HABIT_DIR
    else process.env.DSH_HABIT_DIR = old
  }
})

test('effective settings = config defaults overlaid by panel overrides', async () => {
  const dir = await tmpDir()
  try {
    await ensureDirs(dir)
    const config = { analysisTime: '21:30', excludeApps: ['MyApp'] }
    let { settings } = await readEffectiveSettings(dir, config)
    assert.equal(settings.analysisTime, '21:30')
    assert.deepEqual(settings.excludeApps, [...DEFAULT_EXCLUDE_APPS, 'MyApp'])
    await updateOverrides(dir, { analysisTime: '23:15', excludeApps: ['Bank'], autoAnalyze: false })
    ;({ settings } = await readEffectiveSettings(dir, config))
    assert.equal(settings.analysisTime, '23:15')
    assert.deepEqual(settings.excludeApps, ['Bank'])
    assert.equal(settings.autoAnalyze, false)
    assert.deepEqual(settings.excludeTitleKeywords, DEFAULT_EXCLUDE_TITLE_KEYWORDS)
    const snap = await writeEffectiveSnapshot(dir, config)
    const raw = JSON.parse(await fs.readFile(path.join(dir, 'settings.json'), 'utf8'))
    assert.equal(raw.analysisTime, '23:15')
    assert.equal(raw.autoAnalyze, false)
    assert.equal('llmTimeoutSec' in raw, false)
    assert.equal(snap.settings.analysisTime, '23:15')
    // invalid override values are rejected and leave existing values intact
    const bad = await updateOverrides(dir, { analysisTime: '99:99' })
    assert.equal(bad.ok, false)
    ;({ settings } = await readEffectiveSettings(dir, config))
    assert.equal(settings.analysisTime, '23:15')
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('samples roundtrip skips broken lines and sorts by time', async () => {
  const dir = await tmpDir()
  try {
    await ensureDirs(dir)
    const file = rawPathFor(dir, '2026-12-16')
    const lines = [
      JSON.stringify({ v: 1, t: 2000, app: 'Code', title: 'b', idle: false }),
      '{broken json',
      JSON.stringify({ v: 1, t: 1000, app: 'Code', title: 'a', idle: false }),
      JSON.stringify({ v: 1, t: 3000, app: 'Chrome', title: 'c', idle: true }),
      JSON.stringify({ v: 1, t: 'x', app: 'Code', title: 'bad', idle: false }),
      JSON.stringify({ v: 1, t: 4000, app: 'Code', title: 'missing idle' }),
      '',
    ]
    await fs.writeFile(file, lines.join('\n'), 'utf8')
    const samples = await readSamples(dir, '2026-12-16')
    assert.deepEqual(samples.map((s) => s.t), [1000, 2000, 3000])
    assert.equal(samples[2].idle, true)
    assert.equal((await readSamples(dir, '2026-12-17')).length, 0)
    assert.equal((await readSamples(dir, '../../etc')).length, 0)
    assert.deepEqual(await listRawDates(dir), ['2026-12-16'])
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('reports write/read roundtrip and list dates', async () => {
  const dir = await tmpDir()
  try {
    await ensureDirs(dir)
    const report = { summary: 's', suggestions: [{ title: 't', detail: 'd', evidence: 'e' }], focusBlocks: [], distractions: [], tomorrowExperiment: '' }
    const meta = { date: '2026-12-16', generatedAt: 123, model: 'p/m' }
    await writeReport(dir, '2026-12-16', { report, markdown: '# md', meta })
    const got = await readReport(dir, '2026-12-16')
    assert.equal(got.report.summary, 's')
    assert.equal(got.report.meta.model, 'p/m')
    assert.equal(got.meta.generatedAt, 123)
    assert.equal(got.markdown, '# md')
    assert.deepEqual(await listReportDates(dir), ['2026-12-16'])
    assert.equal(await readReport(dir, '2026-12-17'), null)
    assert.equal(await readReport(dir, 'bad-date'), null)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('cleanupRaw keeps the configured window and never deletes when keepDays=0', async () => {
  const dir = await tmpDir()
  try {
    await ensureDirs(dir)
    const now = new Date(2026, 11, 16, 12, 0, 0).getTime()
    const today = dayKey(now)
    const dates = [-5, -4, -3, -2, -1, 0].map((d) => addDaysKey(today, d))
    for (const d of dates) await fs.writeFile(rawPathFor(dir, d), '', 'utf8')
    const removed = await cleanupRaw(dir, 3, now)
    // keepDays=3 keeps today and the 2 previous days; older ones are removed
    assert.deepEqual(removed.sort(), [-5, -4, -3].map((d) => addDaysKey(today, d)).sort())
    assert.deepEqual((await listRawDates(dir)).sort(), [-2, -1, 0].map((d) => addDaysKey(today, d)).sort())
    assert.deepEqual(await cleanupRaw(dir, 0, now), [])
    assert.equal((await listRawDates(dir)).length, 3)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('settings/report JSON with a UTF-8 BOM is still parsed', async () => {
  const dir = await tmpDir()
  try {
    await ensureDirs(dir)
    // Windows PowerShell 5.1 Set-Content -Encoding UTF8 writes a BOM; hand-edited files may carry one.
    await fs.writeFile(path.join(dir, 'overrides.json'), '\uFEFF{"analysisTime":"06:30"}', 'utf8')
    const { settings } = await readEffectiveSettings(dir, {})
    assert.equal(settings.analysisTime, '06:30')
    const raw = rawPathFor(dir, '2026-12-16')
    await fs.writeFile(raw, '\uFEFF' + JSON.stringify({ v: 1, t: 1000, app: 'Code', title: 'a', idle: false }) + '\n', 'utf8')
    const samples = await readSamples(dir, '2026-12-16')
    assert.equal(samples.length, 1)
    assert.equal(samples[0].app, 'Code')
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('analysis state persists as a map', async () => {
  const dir = await tmpDir()
  try {
    await ensureDirs(dir)
    assert.deepEqual(await readAnalysisState(dir), {})
    await writeAnalysisState(dir, { '2026-12-16': { status: 'ok', at: 1 } })
    assert.equal((await readAnalysisState(dir))['2026-12-16'].status, 'ok')
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
