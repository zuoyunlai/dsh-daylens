import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildResearchExport } from '../lib/research-export.js'
import { ensureDirs, rawPathFor, defaultsFromConfig, writeEffectiveSnapshot } from '../lib/store.js'
import { ensureDailyStats } from '../lib/snapshots.js'
import { createHabitApi } from '../lib/api.js'

async function seed(dir) {
  await ensureDirs(dir)
  const dayStart = (dateStr) => { const [y, m, d] = dateStr.split('-').map(Number); return new Date(y, m - 1, d, 9, 0, 0).getTime() }
  const rowsFor = (dateStr, specs) => {
    const base = dayStart(dateStr); const rows = []
    for (const [count, app, title] of specs) for (let i = 0; i < count; i += 1) rows.push({ v: 1, t: base + rows.length * 5000, app, title, idle: false })
    return rows
  }
  const raw = {
    '2026-12-15': rowsFor('2026-12-15', [
      [2, 'Code', 'Alpha main.js - Visual Studio Code'],
      [1, 'Code', 'acme personal note'],
      [1, 'Code', 'SecretWord notes'],
      [1, 'BankApp', '招商银行 - 网银 Alpha'],
      [1, 'KeePass', 'vault'],
      [1, 'chrome', 'daily site'],
    ]),
    '2026-12-16': rowsFor('2026-12-16', [
      [1, 'Code', 'beta.js - Visual Studio Code'],
      [1, 'Code', 'misc.md - Visual Studio Code'],
      [1, 'BankApp', '招商银行 - 网银'],
    ]),
  }
  for (const [date, rows] of Object.entries(raw)) {
    await fs.writeFile(rawPathFor(dir, date), rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
  }
  const config = {
    autoAnalyze: false,
    excludeApps: ['KeePass'],
    useDefaultCategories: false,
    categories: [
      { name: '工作 > 开发', regex: 'Code|Visual Studio Code' },
      { name: '私有 > 网银', regex: 'BankApp|招商银行|网银', private: true },
    ],
    privacyRules: [
      { pattern: 'acme', field: 'title', action: 'redact', replacement: '[X]' },
      { pattern: 'SecretWord', field: 'title', action: 'drop' },
    ],
    projectRules: [
      { name: '项目 Alpha', regex: 'Alpha' },
      { name: '项目 Beta', regex: 'beta\\.js' },
    ],
  }
  return { config, settings: defaultsFromConfig(config) }
}

test('research export (anonymized): AI-safe snapshots + pseudo raw samples, no titles/names', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-research-'))
  try {
    const { settings } = await seed(dir)
    await ensureDailyStats(dir, settings, { today: '2026-12-16', now: 1000 })
    const res = await buildResearchExport({ dataDir: dir, settings, anonymize: true, includeRaw: true, now: 123 })
    assert.equal(res.ok, true)
    assert.equal(res.kind, 'research')
    assert.equal(res.app, 'dsh-habit')
    assert.equal(res.exportedAt, 123)
    assert.equal(res.anonymized, true)
    assert.equal(res.rawIncluded, true)
    assert.equal(res.summary.daysWithSnapshot, 2)
    assert.equal(res.summary.rawDays, 2)
    assert.equal(res.summary.rawSamples, 6) // day1: 2 Alpha Code + 1 redacted Code + 1 chrome; day2: 2 Code; bank/KeePass/SecretWord dropped
    assert.equal(res.summary.excludedSamples, 2) // one private BankApp sample on each day (only the private/uncategorized filter counts here)
    const json = JSON.stringify(res)
    for (const leak of ['Code', 'BankApp', '招商银行', '私有 > 网银', '项目 Alpha', '项目 Beta', '工作 > 开发', 'acme', 'SecretWord', 'KeePass', 'chrome', 'daily site', 'Alpha', 'beta.js', 'misc.md']) {
      assert.ok(!json.includes(leak), 'anonymized export leaked: ' + leak)
    }
    const day1 = res.days.find((d) => d.date === '2026-12-15')
    const day2 = res.days.find((d) => d.date === '2026-12-16')
    assert.ok(day1.snapshot && day2.snapshot)
    assert.ok(day1.snapshot.apps.every((a) => /^App-\d+$/.test(a.app)))
    assert.ok(day1.snapshot.categories.every((c) => /^Category-\d+$/.test(c.name)))
    assert.ok(day1.snapshot.projects.every((p) => /^Project-\d+$/.test(p.name)))
    // no hourly detail fields can be missing? ai-safe snapshot has arrays
    assert.ok(Array.isArray(day1.snapshot.hourlyActiveMinutes))
    // raw samples: no title, offset seconds, pseudo ids stable with snapshots
    assert.ok(Array.isArray(day1.samples) && day1.samples.length === 4)
    assert.ok(Array.isArray(day2.samples) && day2.samples.length === 2)
    for (const s of [...day1.samples, ...day2.samples]) {
      assert.equal(Object.prototype.hasOwnProperty.call(s, 'title'), false)
      assert.ok(Number.isInteger(s.offsetSec))
      assert.ok(s.offsetSec >= 0)
      assert.match(s.app, /^App-\d+$/)
      assert.match(s.project, /^Project-\d+$/)
      assert.equal(s.idle, false)
    }
    const codeApp = day1.snapshot.apps.find((a) => a.app === 'App-01')
    assert.ok(codeApp, 'Code became App-01 in day1 snapshot')
    assert.equal(day1.samples[0].app, 'App-01') // same pseudo id across snapshot and raw
    assert.equal(day1.samples[0].offsetSec, 9 * 3600)
    assert.equal(day2.samples[0].app, 'App-01') // stable across days
    // project pseudo ids are stable: Alpha sample and Beta sample differ; unassigned has flag in snapshot projects
    const alphaProject = day1.samples.find((s) => s.offsetSec === 9 * 3600)
    assert.ok(alphaProject)
    assert.ok(day1.snapshot.projects.some((p) => p.unassigned === true || p.name.startsWith('Project-')))
    assert.ok(res.notes.some((n) => n.includes('Anonymized export')))
    assert.ok(res.notes.some((n) => n.includes('Free text')))

    // raw=false leaves snapshots only
    const snapOnly = await buildResearchExport({ dataDir: dir, settings, anonymize: true, includeRaw: false, now: 124 })
    assert.equal(snapOnly.rawIncluded, false)
    assert.equal(snapOnly.summary.rawDays, 0)
    assert.equal(snapOnly.summary.rawSamples, 0)
    assert.ok(snapOnly.days.every((d) => !Object.prototype.hasOwnProperty.call(d, 'samples')))
    assert.ok(snapOnly.days.every((d) => d.snapshot))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('research export (identifiable) keeps processed names/titles, still excludes private and dropped samples', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-research-named-'))
  try {
    const { settings } = await seed(dir)
    await ensureDailyStats(dir, settings, { today: '2026-12-16', now: 1000 })
    const res = await buildResearchExport({ dataDir: dir, settings, anonymize: false, includeRaw: true, now: 200 })
    assert.equal(res.anonymized, false)
    assert.equal(res.rawIncluded, true)
    const json = JSON.stringify(res)
    assert.ok(json.includes('Code'))
    assert.ok(json.includes('项目 Alpha'))
    assert.ok(json.includes('项目 Beta'))
    assert.ok(json.includes('工作 > 开发'))
    assert.ok(res.notes.some((n) => n.includes('Identifiable export')))
    // private-category samples and excluded/dropped samples are still absent
    assert.ok(!json.includes('BankApp'))
    assert.ok(!json.includes('招商银行'))
    assert.ok(!json.includes('私有 > 网银'))
    assert.ok(!json.includes('SecretWord'))
    assert.ok(!json.includes('KeePass'))
    const day1 = res.days.find((d) => d.date === '2026-12-15')
    assert.equal(day1.samples.length, 4)
    const alpha = day1.samples.find((s) => s.app === 'Code' && s.title.includes('Alpha'))
    assert.ok(alpha)
    assert.equal(alpha.title, 'Alpha main.js - Visual Studio Code')
    assert.equal(alpha.project, '项目 Alpha')
    const redacted = day1.samples.find((s) => s.title === '[X]')
    assert.ok(redacted, 'privacy redact replaced the whole field')
    assert.ok(!day1.samples.some((s) => String(s.title).includes('acme')))
    assert.ok(day1.snapshot && Array.isArray(day1.snapshot.apps) && day1.snapshot.apps.some((a) => a.app === 'Code'))
    const metrics = day1.snapshot
    assert.ok(metrics && typeof metrics.activeMinutes === 'number')
    // raw samples count matches visible rows (alpha x2 + redacted + chrome + day2 beta/misc)
    assert.equal(res.summary.rawSamples, 6)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('research export honors exclude-uncategorized boundary and API export options', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-research-api-'))
  try {
    const { config, settings } = await seed(dir)
    await writeEffectiveSnapshot(dir, config)
    await ensureDailyStats(dir, settings, { today: '2026-12-16', now: 1000 })
    const strict = defaultsFromConfig({ ...config, aiExcludeUncategorized: true })
    const res = await buildResearchExport({ dataDir: dir, settings: strict, anonymize: false, includeRaw: true, now: 300 })
    const allSamples = res.days.flatMap((d) => d.samples || [])
    assert.ok(allSamples.every((s) => s.app !== 'chrome'))
    assert.equal(res.summary.rawSamples, 5) // only visible Code samples: day1 Alpha x2 + redacted, day2 beta + misc
    assert.ok(res.days.every((d) => !JSON.stringify(d.samples || []).includes('daily site')))

    const runtime = { running: new Map(), resolveTarget: () => null, collectorSync: null, routeReport: { ok: true } }
    const api = createHabitApi({ dataDir: dir, getConfig: () => config, runAnalysis: async () => null, reconcile: async () => ({ ok: true }), runtime })
    const a = await api.exportData('research')
    assert.equal(a.ok, true)
    assert.equal(a.kind, 'research')
    assert.equal(a.anonymized, true)
    assert.equal(a.rawIncluded, true)
    const b = await api.exportData('research', { anonymize: '0', raw: '0' })
    assert.equal(b.anonymized, false)
    assert.equal(b.rawIncluded, false)
    const c = await api.exportData('research', { anonymize: false, raw: true })
    assert.equal(c.anonymized, false)
    assert.equal(c.rawIncluded, true)
    assert.ok(JSON.stringify(c).includes('项目 Alpha'))
    // empty dataset still returns a valid package
    const emptyDir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-research-empty-'))
    try {
      await ensureDirs(emptyDir)
      const empty = await buildResearchExport({ dataDir: emptyDir, settings: defaultsFromConfig({}), anonymize: true, includeRaw: true, now: 1 })
      assert.equal(empty.kind, 'research')
      assert.deepEqual(empty.days, [])
      assert.equal(empty.summary.daysWithSnapshot, 0)
      assert.equal(empty.summary.rawSamples, 0)
    } finally {
      await fs.rm(emptyDir, { recursive: true, force: true })
    }
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
