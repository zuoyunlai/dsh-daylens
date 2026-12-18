import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { ensureDirs, pathsOf, readOverrides, updateOverrides, rawPathFor, writeReport } from '../lib/store.js'
import { exportEncryptedBackup, decryptBackup, importEncryptedBackup } from '../lib/backup.js'
import { buildHealthChecks } from '../lib/health.js'
import { createHabitApi } from '../lib/api.js'

test('encrypted backup round-trips selected JSON files, excludes raw, rejects wrong passphrase and tamper', async () => {
  const src = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-backup-src-'))
  const dst = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-backup-dst-'))
  try {
    await ensureDirs(src); await ensureDirs(dst)
    const p = pathsOf(src)
    await fs.writeFile(p.overridesFile, JSON.stringify({ aiEnabled: false }), 'utf8')
    await fs.writeFile(p.goalsFile, JSON.stringify({ v: 1, items: [{ id: 'g1', text: '先专注 25 分钟', status: 'active' }] }), 'utf8')
    await fs.writeFile(p.rawDir + path.sep + '2026-12-18.jsonl', '{"title":"SECRET RAW TITLE"}\n', 'utf8')
    assert.equal((await exportEncryptedBackup(src, 'short')).ok, false)
    const exp = await exportEncryptedBackup(src, 'correct horse battery')
    assert.equal(exp.ok, true)
    assert.equal(exp.includesRaw, false)
    assert.ok(!JSON.stringify(exp.backup).includes('先专注 25 分钟'))
    assert.ok(!JSON.stringify(exp.backup).includes('SECRET RAW TITLE'))
    const dec = decryptBackup(exp.backup, 'correct horse battery')
    assert.equal(dec.ok, true)
    assert.equal(dec.files['overrides.json'], JSON.stringify({ aiEnabled: false }))
    assert.ok(!('raw/2026-12-18.jsonl' in dec.files))
    assert.equal(decryptBackup(exp.backup, 'wrong horse battery').ok, false)
    const tampered = JSON.parse(JSON.stringify(exp.backup)); tampered.data = Buffer.from('tampered').toString('base64')
    assert.equal(decryptBackup(tampered, 'correct horse battery').ok, false)
    const imp = await importEncryptedBackup(dst, exp.backup, 'correct horse battery')
    assert.equal(imp.ok, true)
    assert.ok(imp.restored.includes('overrides.json'))
    assert.equal(await fs.readFile(path.join(dst, 'overrides.json'), 'utf8'), JSON.stringify({ aiEnabled: false }))
    assert.equal((await importEncryptedBackup(dst, exp.backup, 'bad passphrase')).ok, false)
  } finally {
    await fs.rm(src, { recursive: true, force: true }); await fs.rm(dst, { recursive: true, force: true })
  }
})

test('health self-check reports route, AI/collector state and warnings without leaking data', () => {
  const base = { settings: { enabled: true, autoStart: true, aiEnabled: true }, collector: { supported: true, alive: true, pid: 123, heartbeatAgeMs: 5000, autostart: true }, storage: { rawFiles: 2, rawBytes: 2048, reportFiles: 1 }, diagnostics: { routeOk: true, modelTarget: 'p/m', initError: '', tickError: '', syncError: '' }, egress: [{ at: 1 }], now: 123 }
  const h1 = buildHealthChecks(base)
  assert.equal(h1.ok, true)
  assert.equal(h1.warnings, 0)
  assert.ok(h1.checks.find((c) => c.id === 'collector' && c.status === 'ok'))
  const h2 = buildHealthChecks({ ...base, collector: { ...base.collector, alive: false }, diagnostics: { ...base.diagnostics, tickError: 'boom' } })
  assert.equal(h2.ok, false)
  assert.ok(h2.warnings >= 2)
  const h3 = buildHealthChecks({ ...base, settings: { ...base.settings, aiEnabled: false } })
  assert.equal(h3.ok, true)
  assert.ok(h3.checks.find((c) => c.id === 'ai' && c.detail.includes('关闭')))
  const h4 = buildHealthChecks({ ...base, collector: { ...base.collector, supported: false } })
  assert.equal(h4.ok, true)
})

test('clearAllData disables collection/AI, removes raw+derived data and resets safe defaults', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-clear-all-'))
  try {
    await ensureDirs(dir)
    const date = '2026-12-18'
    await updateOverrides(dir, { enabled: true, autoStart: true, autoAnalyze: true, aiEnabled: true, agentToolsEnabled: true })
    await fs.writeFile(rawPathFor(dir, date), JSON.stringify({ v: 1, t: Date.now(), app: 'Code', title: 'secret', idle: false }) + '\n', 'utf8')
    await writeReport(dir, date, { report: { summary: 'x', suggestions: [] }, markdown: '# x', meta: { date } })
    let reconciled = 0
    const api = createHabitApi({ dataDir: dir, getConfig: () => ({}), runAnalysis: async () => { throw new Error('no') }, reconcile: async () => { reconciled += 1 } })
    const res = await api.clearAllData()
    assert.equal(res.ok, true)
    assert.ok(res.count >= 2)
    assert.equal(reconciled, 1)
    assert.deepEqual(await readOverrides(dir), { enabled: false, autoStart: false, autoAnalyze: false, aiEnabled: false, agentToolsEnabled: false, onboardingDone: false })
    await assert.rejects(() => fs.readFile(rawPathFor(dir, date), 'utf8'))
    await assert.rejects(() => fs.readFile(path.join(dir, 'reports', date + '.json'), 'utf8'))
    const settings = JSON.parse(await fs.readFile(pathsOf(dir).settingsFile, 'utf8'))
    assert.equal(settings.enabled, false)
    assert.equal(settings.autoAnalyze, false)
    assert.equal(settings.autoStart, false)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
