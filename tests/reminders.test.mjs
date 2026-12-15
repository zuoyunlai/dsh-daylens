import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  REMINDER_MESSAGES, REMINDER_MUTE_APPS_DEFAULT, REMINDER_KEYS,
  normalizeClock, normalizeMuteApps, normalizeWorkMinutes, normalizeReminderPatch,
  reminderDefaultsFromConfig, buildReminderSnapshot, shouldNotifyReportReady,
} from '../lib/reminders.js'
import {
  defaultsFromConfig, validatePatch, ensureDirs, writeEffectiveSnapshot, updateOverrides, readOverrides,
  queueToastRequest, readReminderState, pathsOf,
} from '../lib/store.js'
import { needsCollectorRestart } from '../lib/collector-control.js'
import { createHabitApi } from '../lib/api.js'

test('reminder defaults are all OFF and use sane clock/interval/app defaults', () => {
  const d = reminderDefaultsFromConfig({})
  assert.equal(d.nightReminderEnabled, false)
  assert.equal(d.workBreakReminderEnabled, false)
  assert.equal(d.reminderQuietHoursEnabled, false)
  assert.equal(d.reportNotifyEnabled, false)
  assert.equal(d.nightReminderTime, '23:00')
  assert.equal(d.nightReminderEnd, '04:00')
  assert.equal(d.reminderQuietStart, '00:30')
  assert.equal(d.reminderQuietEnd, '07:00')
  assert.equal(d.workBreakMinutes, 50)
  assert.equal(d.reminderMutedUntil, 0)
  assert.ok(Array.isArray(d.reminderMuteApps) && d.reminderMuteApps.includes('zoom') && d.reminderMuteApps.includes('tencentmeeting'))
  const all = defaultsFromConfig({})
  for (const key of REMINDER_KEYS) assert.ok(Object.prototype.hasOwnProperty.call(all, key), 'defaults missing ' + key)
  assert.deepEqual(all.reminderMuteApps, d.reminderMuteApps)
  assert.equal(all.reportNotifyEnabled, false)
})

test('reminder config normalization tolerates bad values and normalizes app names', () => {
  const d = reminderDefaultsFromConfig({
    nightReminderEnabled: 'yes', nightReminderTime: '7:5', workBreakMinutes: 999, reminderMutedUntil: -5,
    reminderMuteApps: [' Zoom.exe ', 'A', 'a', '', 'Slack.EXE'], reportNotifyEnabled: 1,
  })
  assert.equal(d.nightReminderEnabled, false)
  assert.equal(d.nightReminderTime, '23:00')
  assert.equal(d.workBreakMinutes, 180)
  assert.equal(d.reminderMutedUntil, 0)
  assert.equal(d.reportNotifyEnabled, false)
  assert.deepEqual(d.reminderMuteApps, ['zoom', 'a', 'slack'])
  assert.equal(reminderDefaultsFromConfig({ workBreakMinutes: 5 }).workBreakMinutes, 20)
  assert.equal(reminderDefaultsFromConfig({ nightReminderEnabled: true, nightReminderTime: '7:05' }).nightReminderTime, '07:05')
  assert.deepEqual(reminderDefaultsFromConfig({ reminderMuteApps: [] }).reminderMuteApps, [])
  assert.deepEqual(normalizeMuteApps(undefined), REMINDER_MUTE_APPS_DEFAULT.map((x) => x.toLowerCase()))
  assert.equal(normalizeClock('23:59'), '23:59')
  assert.equal(normalizeClock('24:00', 'x'), 'x')
  assert.equal(normalizeClock('12:60', 'x'), 'x')
  assert.equal(normalizeWorkMinutes('abc', 50), 50)
})

test('validatePatch accepts reminder keys, normalizes them and rejects malformed values', () => {
  const ok = validatePatch({
    nightReminderEnabled: true, nightReminderTime: '7:05', nightReminderEnd: '4:00',
    workBreakReminderEnabled: true, workBreakMinutes: 60,
    reminderQuietHoursEnabled: true, reminderQuietStart: '23:00', reminderQuietEnd: '06:30',
    reminderMuteApps: ['Zoom.exe', 'MyApp'], reminderMutedUntil: 123456789, reportNotifyEnabled: true,
  })
  assert.equal(ok.ok, true)
  assert.equal(ok.value.nightReminderTime, '07:05')
  assert.equal(ok.value.nightReminderEnd, '04:00')
  assert.equal(ok.value.workBreakMinutes, 60)
  assert.deepEqual(ok.value.reminderMuteApps, ['zoom', 'myapp'])
  assert.equal(ok.value.reminderMutedUntil, 123456789)
  assert.equal(ok.value.reportNotifyEnabled, true)
  // clearing a stale mute or switching things off is valid
  const off = validatePatch({ reminderMutedUntil: 0, nightReminderEnabled: false })
  assert.equal(off.ok, true)
  assert.equal(off.value.reminderMutedUntil, 0)
  assert.equal(off.value.nightReminderEnabled, false)

  const badCases = [
    { nightReminderEnabled: 'true' },
    { workBreakReminderEnabled: 1 },
    { reminderQuietHoursEnabled: 'no' },
    { reportNotifyEnabled: 'yes' },
    { nightReminderTime: '24:00' },
    { nightReminderEnd: 'abc' },
    { reminderQuietStart: '7' },
    { reminderQuietEnd: '12:60' },
    { workBreakMinutes: 10 },
    { workBreakMinutes: 200 },
    { workBreakMinutes: 'abc' },
    { reminderMuteApps: 'zoom' },
    { reminderMuteApps: [123] },
    { reminderMutedUntil: -1 },
    { reminderMutedUntil: 'soon' },
  ]
  for (const patch of badCases) {
    const res = validatePatch(patch)
    assert.equal(res.ok, false, 'should reject ' + JSON.stringify(patch))
  }
  assert.equal(normalizeReminderPatch('nightReminderTime', '23:59').value, '23:59')
  assert.equal(normalizeReminderPatch('unknownKey', true).ok, false)
})

test('buildReminderSnapshot carries normalized settings and notification templates', () => {
  const snap = buildReminderSnapshot({
    nightReminderEnabled: true, nightReminderTime: '22:45', nightReminderEnd: '03:30',
    workBreakReminderEnabled: true, workBreakMinutes: 75,
    reminderQuietHoursEnabled: true, reminderQuietStart: '0:15', reminderQuietEnd: '6:45',
    reminderMuteApps: ['Zoom.exe', 'Teams'], reminderMutedUntil: 123456789,
  })
  assert.equal(snap.nightEnabled, true)
  assert.equal(snap.nightTime, '22:45')
  assert.equal(snap.nightEnd, '03:30')
  assert.equal(snap.workEnabled, true)
  assert.equal(snap.workMinutes, 75)
  assert.equal(snap.quietEnabled, true)
  assert.equal(snap.quietStart, '00:15')
  assert.equal(snap.quietEnd, '06:45')
  assert.equal(snap.mutedUntil, 123456789)
  assert.deepEqual(snap.muteApps, ['zoom', 'teams'])
  assert.deepEqual(snap.messages, REMINDER_MESSAGES)
  assert.ok(snap.messages.workBody.includes('{minutes}'))
  assert.ok(snap.messages.nightBodyHours.includes('{hours}'))
  assert.ok(snap.messages.nightBodyHours.includes('{minutes}'))
  assert.ok(snap.messages.nightBodyMinutes.includes('{minutes}'))
  assert.equal(snap.nightEnabled, true)
})

test('effective settings snapshot ships reminders to the collector and overrides persist', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-rem-store-'))
  try {
    await ensureDirs(dir)
    await writeEffectiveSnapshot(dir, { nightReminderEnabled: true, workBreakReminderEnabled: true, workBreakMinutes: 75, reminderMuteApps: ['Slack.exe'] })
    const file = JSON.parse(await fs.readFile(pathsOf(dir).settingsFile, 'utf8'))
    assert.equal(file.reminders.nightEnabled, true)
    assert.equal(file.reminders.nightTime, '23:00')
    assert.equal(file.reminders.workEnabled, true)
    assert.equal(file.reminders.workMinutes, 75)
    assert.deepEqual(file.reminders.muteApps, ['slack'])
    assert.equal(file.reminders.messages.workTitle, REMINDER_MESSAGES.workTitle)

    const upd = await updateOverrides(dir, { reminderMutedUntil: 1700000000000 })
    assert.equal(upd.ok, true)
    assert.equal((await readOverrides(dir)).reminderMutedUntil, 1700000000000)
    await writeEffectiveSnapshot(dir, {})
    const file2 = JSON.parse(await fs.readFile(pathsOf(dir).settingsFile, 'utf8'))
    assert.equal(file2.reminders.mutedUntil, 1700000000000)
    assert.equal(file2.reminders.nightEnabled, false)

    const queued = await queueToastRequest(dir, { title: '标题', text: '正文', kind: 'test' })
    assert.equal(queued.kind, 'test')
    const requestFile = JSON.parse(await fs.readFile(pathsOf(dir).toastRequestFile, 'utf8'))
    assert.equal(requestFile.title, '标题')
    assert.equal(requestFile.text, '正文')
    assert.ok(Number.isFinite(requestFile.at))
    assert.deepEqual(await readReminderState(dir), {})
    await fs.writeFile(pathsOf(dir).reminderStateFile, JSON.stringify({ v: 1, lastKind: 'night', lastAttemptAt: 42 }), 'utf8')
    assert.equal((await readReminderState(dir)).lastKind, 'night')
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('report-ready notification policy: auto only, enabled only, respects temporary mute', () => {
  const now = 1_000_000
  assert.equal(shouldNotifyReportReady({ trigger: 'auto', settings: { reportNotifyEnabled: true }, now }), true)
  assert.equal(shouldNotifyReportReady({ trigger: 'manual', settings: { reportNotifyEnabled: true }, now }), false)
  assert.equal(shouldNotifyReportReady({ trigger: 'auto', settings: { reportNotifyEnabled: false }, now }), false)
  assert.equal(shouldNotifyReportReady({ trigger: 'auto', settings: {}, now }), false)
  assert.equal(shouldNotifyReportReady({ trigger: 'auto', settings: { reportNotifyEnabled: true, reminderMutedUntil: now + 1 }, now }), false)
  assert.equal(shouldNotifyReportReady({ trigger: 'auto', settings: { reportNotifyEnabled: true, reminderMutedUntil: now }, now }), true)
})

test('needsCollectorRestart: upgrade detection without a respawn loop', () => {
  assert.equal(needsCollectorRestart(null, 'abc'), false)
  assert.equal(needsCollectorRestart({}, ''), false)
  assert.equal(needsCollectorRestart({ lastBeat: 1 }, 'abc'), true) // pre-hash heartbeat => old script
  assert.equal(needsCollectorRestart({ scriptHash: 'ABC' }, 'abc'), false)
  assert.equal(needsCollectorRestart({ scriptHash: 'abc' }, 'abc'), false)
  assert.equal(needsCollectorRestart({ scriptHash: 'def' }, 'abc'), true)
  assert.equal(needsCollectorRestart({ scriptHash: '' }, 'abc'), false) // hash unavailable => avoid loop
})

test('testReminder queues a toast only when the collector is alive', { skip: process.platform !== 'win32' }, async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-rem-api-'))
  try {
    await ensureDirs(dir)
    const config = { autoAnalyze: false }
    await writeEffectiveSnapshot(dir, config)
    const runtime = { running: new Map(), resolveTarget: () => null, collectorSync: null, routeReport: { ok: true } }
    const api = createHabitApi({ dataDir: dir, getConfig: () => config, runAnalysis: async () => null, reconcile: async () => ({ ok: true }), runtime })
    await assert.rejects(() => api.testReminder(), (error) => error.status === 503 && /采集器未运行/.test(error.message))

    // Fresh heartbeat makes statusSnapshot report alive. The pid here is only informational for the API.
    await fs.writeFile(path.join(pathsOf(dir).stateDir, 'collector.json'), JSON.stringify({ v: 1, pid: 424242, startedAt: Date.now(), lastBeat: Date.now(), samples: 3 }), 'utf8')
    const res = await api.testReminder()
    assert.equal(res.ok, true)
    assert.equal(res.queued, true)
    const req = JSON.parse(await fs.readFile(pathsOf(dir).toastRequestFile, 'utf8'))
    assert.equal(req.kind, 'test')
    assert.equal(req.title, REMINDER_MESSAGES.testTitle)
    assert.equal(req.text, REMINDER_MESSAGES.testText)

    await fs.writeFile(pathsOf(dir).reminderStateFile, JSON.stringify({ v: 1, lastKind: 'test', lastAttemptAt: 123, lastError: '' }), 'utf8')
    const ov = await api.overview()
    assert.equal(ov.reminderState.lastKind, 'test')
    assert.equal(ov.settings.nightReminderEnabled, false)
    assert.equal(ov.settings.workBreakMinutes, 50)

    // Paused capture must refuse to queue a test toast.
    await api.updateSettings({ enabled: false })
    await assert.rejects(() => api.testReminder(), (error) => error.status === 409)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
