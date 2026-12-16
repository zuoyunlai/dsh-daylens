import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeAliasKey, normalizeAppAliases, validateAppAliases, buildAliasMap } from '../lib/aliases.js'
import { defaultsFromConfig, validatePatch } from '../lib/store.js'
import { aggregateSamples, prepareItems } from '../lib/aggregate.js'

const T0 = new Date(2026, 11, 16, 9, 0, 0).getTime()
const STEP = 5000
const mk = (i, app, title) => ({ v: 1, t: T0 + i * STEP, app, title, idle: false })

test('alias normalization and validation', () => {
  assert.equal(normalizeAliasKey(' Claude.EXE '), 'claude')
  assert.deepEqual(normalizeAppAliases([
    { from: 'claude.exe', to: 'Claude Code' },
    { from: 'Claude', to: 'Duplicate ignored' },
    { from: '', to: 'x' },
    { from: 'x', to: '' },
    null,
  ]), [{ from: 'claude.exe', to: 'Claude Code' }])
  assert.equal(validateAppAliases([{ from: 'a', to: 'A!' }]).ok, true)
  assert.equal(validateAppAliases('nope').ok, false)
  assert.equal(validateAppAliases([{ from: 'a', to: '' }]).ok, false)
  assert.equal(validateAppAliases([{ from: 'a', to: 'A' }, { from: 'A.exe', to: 'B' }]).ok, false) // duplicate key
  assert.equal(validateAppAliases([{ from: 'a', to: 'x'.repeat(81) }]).ok, false)
  const d = defaultsFromConfig({ appAliases: [{ from: 'claude.exe', to: 'Claude Code' }] })
  assert.deepEqual(d.appAliases, [{ from: 'claude.exe', to: 'Claude Code' }])
  assert.equal(validatePatch({ appAliases: [{ from: 'claude', to: 'Claude Code' }] }).ok, true)
  assert.equal(validatePatch({ appAliases: [{ from: 'claude', to: '' }] }).ok, false)
  assert.equal(buildAliasMap([{ from: 'CLAUDE.EXE', to: 'Claude Code' }]).get('claude'), 'Claude Code')
})

test('aggregation merges aliased apps for apps/segments/categories while raw stays untouched', () => {
  const samples = [
    mk(0, 'claude.exe', 'chat 1'),
    mk(1, 'claude', 'chat 2'),
    mk(2, 'Claude', 'chat 1'),
    mk(3, 'Code', 'a.js - Visual Studio Code'),
  ]
  const settings = defaultsFromConfig({
    appAliases: [{ from: 'claude.exe', to: 'Claude Code' }],
    categories: [{ name: 'AI 工具', regex: '^Claude Code$' }],
  })
  const agg = aggregateSamples(samples, { date: '2026-12-16', settings, sampleIntervalMs: STEP })
  const claude = agg.apps.find((a) => a.app === 'Claude Code')
  assert.ok(claude)
  assert.equal(claude.activeMs, 15000)
  assert.equal(claude.titleCount, 2) // chat 1 + chat 2 merged under the alias
  assert.equal(agg.apps.some((a) => a.app.toLowerCase().startsWith('claude') && a.app !== 'Claude Code'), false)
  assert.equal(agg.uncategorizedApps.some((u) => u.app === 'Claude Code'), false)
  assert.ok(agg.categories.some((c) => c.name === 'AI 工具' && c.activeMs === 15000))
  assert.equal(agg.topSegments.filter((s) => s.app === 'Claude Code').length >= 1, true)
  // raw sample objects and titles are not rewritten
  assert.equal(samples[0].app, 'claude.exe')
  assert.equal(samples[1].app, 'claude')
  assert.equal(samples[2].app, 'Claude')
})

test('exclusions and privacy rules still see the original process name before aliasing', () => {
  const base = { appAliases: [{ from: 'claude.exe', to: 'Claude Code' }] }
  // excluded by original name
  const excluded = defaultsFromConfig({ ...base, excludeApps: ['claude'] })
  const r1 = prepareItems([mk(0, 'claude.exe', 'x'), mk(1, 'Code', 'y')], excluded)
  assert.equal(r1.items.length, 1)
  assert.equal(r1.items[0].app, 'Code')
  // privacy drop on original app removes it even with alias present
  const dropped = defaultsFromConfig({ ...base, privacyRules: [{ pattern: 'claude', field: 'app', action: 'drop' }] })
  const r2 = prepareItems([mk(0, 'claude.exe', 'x'), mk(1, 'Code', 'y')], dropped)
  assert.equal(r2.items.length, 1)
  // privacy redact on app produces the replacement (alias applies to the transformed value)
  const redacted = defaultsFromConfig({ ...base, privacyRules: [{ pattern: 'claude', field: 'app', action: 'redact', replacement: '已隐藏' }] })
  const r3 = prepareItems([mk(0, 'claude.exe', 'x')], redacted)
  assert.equal(r3.items.length, 1)
  assert.equal(r3.items[0].app, '已隐藏') // transformed app no longer matches alias key
})
