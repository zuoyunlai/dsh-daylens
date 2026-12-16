import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  ensureDirs, pathsOf, rawPathFor, defaultsFromConfig, validatePatch, writeEffectiveSnapshot,
  storageUsage, clearRawData, readOverrides, writeReport, listRawDates,
} from '../lib/store.js'
import { createHabitApi } from '../lib/api.js'
import { ensureDailyStats } from '../lib/snapshots.js'
import { dayKey, addDaysKey } from '../lib/dates.js'

const STEP = 5000

test('pauseUntil settings: default 0, validation, snapshot and overrides', async () => {
  assert.equal(defaultsFromConfig({}).pauseUntil, 0)
  assert.equal(defaultsFromConfig({ pauseUntil: 12345 }).pauseUntil, 12345)
  assert.equal(defaultsFromConfig({ pauseUntil: -5 }).pauseUntil, 0)
  assert.equal(validatePatch({ pauseUntil: 0 }).ok, true)
  assert.equal(validatePatch({ pauseUntil: 1700000000000 }).value.pauseUntil, 1700000000000)
  assert.equal(validatePatch({ pauseUntil: -1 }).ok, false)
  assert.equal(validatePatch({ pauseUntil: 'soon' }).ok, false)
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-pause-'))
  try {
    await ensureDirs(dir)
    const future = Date.now() + 3600000
    await writeEffectiveSnapshot(dir, { pauseUntil: future })
    const snap = JSON.parse(await fs.readFile(pathsOf(dir).settingsFile, 'utf8'))
    assert.equal(snap.pauseUntil, future)
    assert.equal(snap.reminders.nightEnabled, false)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('storageUsage and clearRawData only touch raw JSONL files', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-data-'))
  try {
    await ensureDirs(dir)
    const today = dayKey()
    const yesterday = addDaysKey(today, -1)
    await fs.writeFile(rawPathFor(dir, today), JSON.stringify({ v: 1, t: 1, app: 'a', title: 'b', idle: false }) + '\n', 'utf8')
    await fs.writeFile(rawPathFor(dir, yesterday), JSON.stringify({ v: 1, t: 1, app: 'a', title: 'b', idle: false }) + '\n', 'utf8')
    await fs.writeFile(path.join(pathsOf(dir).rawDir, 'notes.txt'), 'keep me', 'utf8')
    await writeReport(dir, today, { report: { summary: 'x' }, markdown: '# x', meta: { date: today } })
    const usage = await storageUsage(dir)
    assert.equal(usage.rawFiles, 2)
    assert.ok(usage.rawBytes > 0)
    assert.equal(usage.reportFiles, 2) // json + md
    assert.ok(usage.reportBytes > 0)
    assert.equal(usage.totalBytes, usage.rawBytes + usage.reportBytes)

    const removedToday = await clearRawData(dir, 'today')
    assert.deepEqual(removedToday, [today + '.jsonl'])
    let rawDates = await listRawDates(dir)
    assert.deepEqual(rawDates, [yesterday])
    assert.ok((await fs.stat(path.join(pathsOf(dir).rawDir, 'notes.txt'))).isFile(), 'non-raw file kept')
    assert.ok((await fs.stat(path.join(pathsOf(dir).reportsDir, today + '.json'))).isFile(), 'report JSON kept')
    assert.ok((await fs.stat(path.join(pathsOf(dir).reportsDir, today + '.md'))).isFile(), 'report MD kept')

    const removedAll = await clearRawData(dir, 'all')
    assert.deepEqual(removedAll, [yesterday + '.jsonl'])
    rawDates = await listRawDates(dir)
    assert.deepEqual(rawDates, [])
    assert.ok((await fs.stat(path.join(pathsOf(dir).rawDir, 'notes.txt'))).isFile(), 'non-raw file kept after all')
    await assert.rejects(() => clearRawData(dir, 'yesterday'), /scope/)
    const usageAfter = await storageUsage(dir)
    assert.equal(usageAfter.rawFiles, 0)
    assert.equal(usageAfter.reportFiles, 2)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('data center API: overview storage, pause blocks test reminder, clear raw keeps reports/snapshots, export JSON', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-data-api-'))
  try {
    await ensureDirs(dir)
    const today = dayKey()
    const base = new Date(); base.setHours(9, 0, 0, 0)
    const rows = []
    for (let i = 0; i < 14; i += 1) rows.push({ v: 1, t: base.getTime() + i * STEP, app: 'Code', title: 'a.js - Visual Studio Code', idle: false })
    await fs.writeFile(rawPathFor(dir, today), rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
    await writeReport(dir, today, { report: { summary: '测试日报', suggestions: [] }, markdown: '# 测试日报\n', meta: { date: today, model: 'mock' } })
    const config = { autoAnalyze: false }
    await writeEffectiveSnapshot(dir, config)
    const runtime = { running: new Map(), resolveTarget: () => null, collectorSync: null, routeReport: { ok: true } }
    const api = createHabitApi({ dataDir: dir, getConfig: () => config, runAnalysis: async () => null, reconcile: async () => ({ ok: true }), runtime })

    const ov = await api.overview(today)
    // GET overview is read-only now; the background tick persists the refreshed snapshot.
    await ensureDailyStats(dir, defaultsFromConfig(config), { today, now: Date.now() })
    assert.equal(ov.storage.rawFiles, 1)
    assert.equal(ov.storage.reportFiles, 2)
    assert.ok(ov.storage.snapshotDays >= 1)
    assert.equal(ov.settings.pauseUntil, 0)

    const future = Date.now() + 1800000
    const upd = await api.updateSettings({ pauseUntil: future })
    assert.equal(upd.settings.pauseUntil, future)
    assert.equal((await readOverrides(dir)).pauseUntil, future)
    assert.equal(JSON.parse(await fs.readFile(pathsOf(dir).settingsFile, 'utf8')).pauseUntil, future)
    await assert.rejects(() => api.testReminder(), (e) => e.status === 409 && /临时暂停/.test(e.message))
    await api.updateSettings({ pauseUntil: 0 })

    const cleared = await api.clearRaw({ scope: 'today' })
    assert.equal(cleared.ok, true)
    assert.equal(cleared.count, 1)
    assert.deepEqual(await listRawDates(dir), [])
    assert.ok((await fs.stat(path.join(pathsOf(dir).reportsDir, today + '.json'))).isFile(), 'report kept after clear raw')
    assert.ok((await fs.stat(pathsOf(dir).dailyStatsFile)).isFile(), 'daily snapshots kept after clear raw')
    const ovAfter = await api.overview(today)
    assert.equal(ovAfter.aggregation.activeMs, 0)
    await assert.rejects(() => api.clearRaw({ scope: 'bogus' }), (e) => e.status === 400)

    const expSettings = await api.exportData('settings')
    assert.equal(expSettings.ok, true)
    assert.equal(expSettings.kind, 'settings')
    assert.ok(expSettings.overrides && typeof expSettings.overrides === 'object')
    assert.equal(expSettings.overrides.pauseUntil, 0)
    assert.ok(expSettings.effectiveSettings && Array.isArray(expSettings.effectiveSettings.reminderMuteApps))
    assert.equal('pauseUntil' in expSettings.effectiveSettings, true)
    const expReports = await api.exportData('reports')
    assert.equal(expReports.ok, true)
    assert.equal(expReports.kind, 'reports')
    assert.equal(expReports.count, 1)
    assert.equal(expReports.reports[0].date, today)
    assert.equal(expReports.reports[0].report.summary, '测试日报')
    assert.ok(expReports.reports[0].markdown.includes('测试日报'))
    await assert.rejects(() => api.exportData('raw'), (e) => e.status === 400)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
