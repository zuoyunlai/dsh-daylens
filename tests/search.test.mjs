import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { searchSamples } from '../lib/search.js'
import { ensureDirs, rawPathFor, defaultsFromConfig, writeEffectiveSnapshot } from '../lib/store.js'
import { createHabitApi } from '../lib/api.js'
import { dayKey } from '../lib/dates.js'

const T0 = new Date(2026, 11, 16, 9, 0, 0).getTime()
const STEP = 5000
const mk = (i, app, title, idle = false) => ({ v: 1, t: T0 + i * STEP, app, title, idle })

test('searchSamples matches app/title case-insensitively and merges contiguous matches', () => {
  const settings = defaultsFromConfig({})
  const samples = [
    mk(0, 'Code', 'Project Alpha - Visual Studio Code'),
    mk(1, 'Code', 'Project Alpha - Visual Studio Code'),
    mk(2, 'Code', 'Project Alpha - Visual Studio Code'),
    mk(3, 'Code', 'beta.js - Visual Studio Code'),
    mk(4, 'Code', 'Project Alpha - Visual Studio Code'),
    mk(5, 'Code', 'Project Alpha - Visual Studio Code'),
    mk(6, 'Notepad', 'alpha notes'),
    mk(7, 'Code', 'alpha but idle', true),
  ]
  const r = searchSamples(samples, settings, 'ALPHA', { limit: 30 })
  assert.equal(r.totalMatches, 3) // 3 contiguous alpha runs: t0-t2, t4-t5, t6
  assert.equal(r.totalActiveMs, 30000)
  assert.equal(r.matches.length, 3)
  assert.deepEqual(r.matches[0], { start: T0, end: T0 + 3 * STEP, app: 'Code', title: 'Project Alpha - Visual Studio Code', project: '未归属项目', activeMs: 15000 })
  assert.deepEqual(r.matches[1], { start: T0 + 4 * STEP, end: T0 + 6 * STEP, app: 'Code', title: 'Project Alpha - Visual Studio Code', project: '未归属项目', activeMs: 10000 })
  assert.equal(r.matches[2].app, 'Notepad')
  assert.equal(r.matches[2].activeMs, 5000)
  // app name search
  const appSearch = searchSamples(samples, settings, 'notepad')
  assert.equal(appSearch.totalMatches, 1)
  // empty query
  assert.deepEqual(searchSamples(samples, settings, '   '), { query: '', matches: [], totalMatches: 0, totalActiveMs: 0 })
  // limit takes the longest segments then returns them in chronological order
  const limited = searchSamples(samples, settings, 'alpha', { limit: 1 })
  assert.equal(limited.totalMatches, 3)
  assert.equal(limited.matches.length, 1)
  assert.equal(limited.matches[0].activeMs, 15000)
})

test('search never reveals excluded samples or privacy-dropped/redacted originals', () => {
  const settings = defaultsFromConfig({
    excludeApps: ['SecretApp'],
    privacyRules: [
      { pattern: '银行|网银', field: 'title', action: 'redact', replacement: '[X]' },
      { pattern: 'TopSecret', field: 'title', action: 'drop' },
    ],
  })
  const samples = [
    mk(0, 'chrome', '招商银行 - 网银'),
    mk(1, 'chrome', 'TopSecret docs'),
    mk(2, 'SecretApp', 'alpha secret'),
    mk(3, 'Code', 'normal alpha file'),
  ]
  assert.equal(searchSamples(samples, settings, '银行').totalMatches, 0)
  assert.equal(searchSamples(samples, settings, '招商').totalMatches, 0)
  assert.equal(searchSamples(samples, settings, 'TopSecret').totalMatches, 0)
  assert.equal(searchSamples(samples, settings, 'secret').totalMatches, 0)
  const redacted = searchSamples(samples, settings, '[x]')
  assert.equal(redacted.totalMatches, 1)
  assert.equal(redacted.matches[0].title, '[X]')
  const alpha = searchSamples(samples, settings, 'alpha')
  assert.equal(alpha.totalMatches, 1)
  assert.equal(alpha.matches[0].app, 'Code')
})

test('search API reads the day and validates query length', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-search-'))
  try {
    await ensureDirs(dir)
    const today = dayKey()
    const base = new Date(); base.setHours(9, 0, 0, 0)
    const rows = []
    for (let i = 0; i < 4; i += 1) rows.push({ v: 1, t: base.getTime() + i * STEP, app: 'Code', title: 'Project Alpha - Visual Studio Code', idle: false })
    await fs.writeFile(rawPathFor(dir, today), rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
    const config = { autoAnalyze: false }
    await writeEffectiveSnapshot(dir, config)
    const runtime = { running: new Map(), resolveTarget: () => null, collectorSync: null, routeReport: { ok: true } }
    const api = createHabitApi({ dataDir: dir, getConfig: () => config, runAnalysis: async () => null, reconcile: async () => ({ ok: true }), runtime })
    const res = await api.search({ date: today, q: 'alpha' })
    assert.equal(res.ok, true)
    assert.equal(res.matches.length, 1)
    assert.equal(res.matches[0].activeMs, 20000)
    assert.equal(res.totalMatches, 1)
    const empty = await api.search({ date: today, q: '' })
    assert.deepEqual(empty.matches, [])
    await assert.rejects(() => api.search({ date: today, q: 'x'.repeat(81) }), (e) => e.status === 400)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
