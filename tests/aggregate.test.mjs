import test from 'node:test'
import assert from 'node:assert/strict'
import {
  aggregateSamples, buildAiPayload, redactTitle, redactText, formatDuration, normalizeAppKey, isExcluded,
} from '../lib/aggregate.js'

const T0 = new Date(2026, 11, 16, 9, 0, 0).getTime()
const STEP = 5000
function samplesFor(app, title, count, startMs, idle = false) {
  return Array.from({ length: count }, (_, i) => ({ v: 1, t: startMs + i * STEP, app, title, idle }))
}

test('aggregates active/idle time, apps, switches and blocks', () => {
  const samples = [
    ...samplesFor('Code', 'a.js - VS Code', 3, T0),
    ...samplesFor('chrome', 'Docs - Google Chrome', 2, T0 + 3 * STEP),
    ...samplesFor('Desktop', '', 2, T0 + 5 * STEP, true),
  ]
  const agg = aggregateSamples(samples, { date: '2026-12-16', sampleIntervalMs: STEP })
  assert.equal(agg.activeMs, 25000)
  assert.equal(agg.idleMs, 10000)
  assert.equal(agg.sampleCount, 5)
  assert.equal(agg.idleSampleCount, 2)
  assert.equal(agg.switches, 1)
  assert.equal(agg.blockCount, 2)
  assert.equal(agg.apps.length, 2)
  assert.equal(agg.apps[0].app, 'Code')
  assert.equal(agg.apps[0].activeMs, 15000)
  assert.ok(Math.abs(agg.apps[0].share - 0.6) < 1e-9)
  assert.equal(agg.apps[1].app, 'chrome')
  assert.equal(agg.focusBlocks[0].app, 'Code')
  assert.equal(agg.focusBlocks[0].activeMs, 15000)
  assert.equal(agg.hourly[9].activeMs, 25000)
  assert.equal(agg.hourly[9].switches, 1)
  assert.equal(agg.hourly[9].idleMs, 10000)
  assert.equal(agg.isEmpty, false)
  assert.equal(agg.topSegments[0].title, 'a.js - VS Code')
  assert.equal(agg.topSegments[0].period.startsWith('09:00'), true)
})

test('same app with changing titles stays one focus block but splits segments', () => {
  const samples = [
    ...samplesFor('Code', 'a.js', 4, T0),
    ...samplesFor('Code', 'b.ts', 2, T0 + 4 * STEP),
  ]
  const agg = aggregateSamples(samples, { sampleIntervalMs: STEP })
  assert.equal(agg.switches, 0)
  assert.equal(agg.blockCount, 1)
  assert.equal(agg.focusBlocks[0].activeMs, 30000)
  assert.equal(agg.focusBlocks[0].app, 'Code')
  assert.equal(agg.topSegments.length, 2)
})

test('idle time breaks continuity: resuming the same app is not a switch', () => {
  const samples = [
    ...samplesFor('Code', 'a.js', 2, T0),
    ...samplesFor('Desktop', '', 1, T0 + 2 * STEP, true),
    ...samplesFor('Code', 'a.js', 2, T0 + 3 * STEP),
  ]
  const agg = aggregateSamples(samples, { sampleIntervalMs: STEP })
  assert.equal(agg.switches, 0)
  assert.equal(agg.activeMs, 20000)
  assert.equal(agg.blockCount, 2)
})

test('exclusion filters apps (case-insensitive, optional .exe) and title keywords', () => {
  assert.equal(normalizeAppKey('KeePassXC.EXE'), 'keepassxc')
  assert.equal(isExcluded({ app: 'Chrome', title: 'x' }, { excludeApps: ['chrome.exe'], excludeTitleKeywords: [] }), true)
  assert.equal(isExcluded({ app: 'Code', title: 'my Secret notes' }, { excludeApps: [], excludeTitleKeywords: ['secret'] }), true)
  assert.equal(isExcluded({ app: 'Code', title: 'notes' }, { excludeApps: ['Chrome'], excludeTitleKeywords: ['secret'] }), false)

  const samples = [
    ...samplesFor('Chrome', 'Docs', 2, T0),
    ...samplesFor('KeePassXC', 'Passwords', 2, T0 + 2 * STEP),
    ...samplesFor('Code', 'Bank - Secret.txt', 2, T0 + 4 * STEP),
    ...samplesFor('Code', 'ok.txt', 1, T0 + 6 * STEP),
  ]
  const agg = aggregateSamples(samples, {
    sampleIntervalMs: STEP,
    settings: { excludeApps: ['chrome.exe', 'keepassxc'], excludeTitleKeywords: ['secret'] },
  })
  assert.equal(agg.excludedSampleCount, 6)
  assert.equal(agg.activeMs, 5000)
  assert.deepEqual(agg.apps.map((a) => a.app), ['Code'])
})

test('gaps larger than the sampling interval are not estimated as usage', () => {
  const samples = [
    ...samplesFor('Code', 'a.js', 2, T0),
    ...samplesFor('Code', 'a.js', 1, T0 + 3600 * 1000),
  ]
  const agg = aggregateSamples(samples, { sampleIntervalMs: STEP })
  assert.equal(agg.activeMs, 15000)
  assert.equal(agg.switches, 0)
  assert.equal(agg.blockCount, 2)
})

test('empty input is empty and safe', () => {
  const agg = aggregateSamples([], { sampleIntervalMs: STEP })
  assert.equal(agg.isEmpty, true)
  assert.equal(agg.activeMs, 0)
  assert.equal(agg.apps.length, 0)
  assert.equal(agg.focusBlocks.length, 0)
})

test('redaction removes URL query/fragment, emails, tokens and extra patterns', () => {
  assert.equal(
    redactTitle('Doc https://example.com/path?token=abc123&user=bob#part', []),
    'Doc https://example.com/path',
  )
  assert.equal(redactTitle('Mail from alice@example.com about plan', []), 'Mail from [email] about plan')
  assert.equal(redactTitle('build a1b2c3d4e5f6g7h8i9j0 done', []), 'build [token] done')
  assert.equal(redactTitle('Project   Nebula - Chrome', []), 'Project Nebula - Chrome')
  assert.equal(redactTitle('Project Nebula client ACME', ['acme']), 'Project Nebula client [redacted]')
  assert.equal(redactTitle('keep [unclosed pattern', ['[invalid']), 'keep [unclosed pattern')
})

test('redactText keeps line structure for Markdown reports', () => {
  const md = '## Title\n\n- a@b.com\n- next line'
  const out = redactText(md, [])
  assert.ok(out.includes('\n\n'))
  assert.ok(out.includes('## Title'))
  assert.ok(!out.includes('a@b.com'))
})

test('AI payload carries aggregates and only redacted titles', () => {
  const secretEmail = 'private.person@example.com'
  const samples = [
    ...samplesFor('Chrome', `Inbox ${secretEmail} https://mail.example.com/inbox?sid=abcdef123456#x`, 3, T0),
    ...samplesFor('Code', 'repo/src/secret-project.ts - VS Code', 2, T0 + 3 * STEP),
  ]
  const settings = { excludeApps: [], excludeTitleKeywords: [], redactPatterns: [] }
  const agg = aggregateSamples(samples, { sampleIntervalMs: STEP, settings })
  const payload = buildAiPayload('2026-12-16', agg, settings)
  const json = JSON.stringify(payload)
  assert.ok(!json.includes(secretEmail))
  assert.ok(!json.includes('sid=abcdef123456'))
  assert.ok(!json.includes('#x'))
  assert.ok(json.includes('[email]'))
  assert.equal(payload.date, '2026-12-16')
  assert.equal(payload.activeMinutes, 0.4)
  assert.equal(payload.apps.length, 2)
  assert.equal(payload.hourlyActiveMinutes.length, 24)
  assert.equal(payload.hourlyActiveMinutes[9], 0.4)
  assert.equal(payload.topActivitySegments.length, 2)
  assert.equal(payload.appSwitchCount, 1)
  assert.ok(payload.longestFocusBlocks.length >= 1)
  // raw aggregation still has the local title for the panel
  assert.ok(agg.apps.length === 2)
})

test('formatDuration is human friendly', () => {
  assert.equal(formatDuration(0), '0 秒')
  assert.equal(formatDuration(45000), '45 秒')
  assert.equal(formatDuration(60000), '1 分钟')
  assert.equal(formatDuration(3600000), '1 小时')
  assert.equal(formatDuration(4980000), '1 小时 23 分')
})
