import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  sanitizePrivacyRules, compilePrivacyRules, applyCompiledPrivacyRules, applyPrivacyRules, PRIVACY_DEFAULT_REPLACEMENT,
} from '../lib/privacy.js'
import { validatePatch, defaultsFromConfig, ensureDirs, writeEffectiveSnapshot, readEffectiveSettings } from '../lib/store.js'
import { aggregateSamples } from '../lib/aggregate.js'

const T0 = new Date(2026, 11, 16, 9, 0, 0).getTime()
const STEP = 5000

test('sanitizePrivacyRules normalizes defaults and rejects malformed rules', () => {
  const ok = sanitizePrivacyRules([
    { pattern: '银行|网银', field: 'title', action: 'redact', replacement: '[已隐藏]' },
    { pattern: 'KeePass', field: 'app', action: 'drop' },
    { pattern: 'secret' },
  ])
  assert.equal(ok.ok, true)
  assert.deepEqual(ok.rules, [
    { pattern: '银行|网银', field: 'title', action: 'redact', replacement: '[已隐藏]' },
    { pattern: 'KeePass', field: 'app', action: 'drop' },
    { pattern: 'secret', field: 'title', action: 'redact', replacement: PRIVACY_DEFAULT_REPLACEMENT },
  ])
  assert.equal(sanitizePrivacyRules('x').ok, false)
  const bad = sanitizePrivacyRules([
    { pattern: '', field: 'title', action: 'drop' },
    { pattern: '[', field: 'title', action: 'drop' },
    { pattern: 'x', field: 'url', action: 'drop' },
    { pattern: 'x', field: 'title', action: 'mask' },
    { pattern: 'x', field: 'title', action: 'redact', replacement: 123 },
  ])
  assert.equal(bad.ok, false)
  assert.equal(bad.rules.length, 0)
  assert.equal(bad.errors.length, 5)
})

test('applyCompiledPrivacyRules: drop removes the sample, redact replaces only the matched field', () => {
  const compiled = compilePrivacyRules([
    { pattern: 'keepass', field: 'app', action: 'drop' },
    { pattern: '银行|保密', field: 'title', action: 'redact', replacement: '[X]' },
    { pattern: 'password', field: 'title', action: 'redact' },
  ])
  assert.equal(applyCompiledPrivacyRules(compiled, 'KeePassXC', 'Passwords'), null)
  assert.deepEqual(applyCompiledPrivacyRules(compiled, 'Code', '银行转账 - 明细'), { app: 'Code', title: '[X]' })
  assert.deepEqual(applyCompiledPrivacyRules(compiled, 'Code', 'my PASSWORD plan'), { app: 'Code', title: PRIVACY_DEFAULT_REPLACEMENT })
  // case-insensitive matching, no match leaves values unchanged
  assert.deepEqual(applyCompiledPrivacyRules(compiled, 'Code', 'normal.js'), { app: 'Code', title: 'normal.js' })
  assert.deepEqual(applyPrivacyRules({ app: 'x', title: '保密材料' }, [{ pattern: '保密', field: 'title', action: 'redact' }]).title, PRIVACY_DEFAULT_REPLACEMENT)
  assert.deepEqual(applyCompiledPrivacyRules(compilePrivacyRules([]), 'a', 'b'), { app: 'a', title: 'b' })
})

test('aggregateSamples re-applies privacy rules on read: redact keeps time, drop removes time and breaks continuity', () => {
  const push = (arr, n, app, title) => { for (let i = 0; i < n; i += 1) arr.push({ v: 1, t: T0 + arr.length * STEP, app, title, idle: false }) }
  const samples = []
  push(samples, 2, 'Code', '普通文档')
  push(samples, 2, 'Code', '银行转账明细')
  push(samples, 2, 'Code', '普通文档')

  const redacted = aggregateSamples(samples, {
    sampleIntervalMs: STEP,
    settings: { privacyRules: [{ pattern: '银行', field: 'title', action: 'redact', replacement: '[X]' }] },
  })
  assert.equal(redacted.activeMs, 30000)
  assert.equal(redacted.excludedSampleCount, 0)
  assert.ok(redacted.topSegments.some((s) => s.title === '[X]'))
  assert.ok(!JSON.stringify(redacted).includes('银行转账'))
  assert.equal(redacted.apps[0].activeMs, 30000)

  const dropped = aggregateSamples(samples, {
    sampleIntervalMs: STEP,
    settings: { privacyRules: [{ pattern: '银行', field: 'title', action: 'drop' }] },
  })
  assert.equal(dropped.activeMs, 20000)
  assert.equal(dropped.excludedSampleCount, 2)
  assert.equal(dropped.blockCount, 2) // dropped interval is a gap; same app before/after is not glued together
  assert.equal(dropped.switches, 0)
  assert.ok(!JSON.stringify(dropped).includes('银行转账'))
})

test('privacyRules config validation, defaults and effective snapshot for the collector', async () => {
  const rules = [{ pattern: '银行', field: 'title', action: 'redact', replacement: '[X]' }]
  const ok = validatePatch({ privacyRules: rules })
  assert.equal(ok.ok, true)
  assert.deepEqual(ok.value.privacyRules, rules)
  assert.equal(validatePatch({ privacyRules: [{ pattern: 'x', field: 'title', action: 'mask' }] }).ok, false)
  assert.equal(validatePatch({ privacyRules: 'x' }).ok, false)
  assert.deepEqual(defaultsFromConfig({ privacyRules: rules }).privacyRules, rules)
  assert.deepEqual(defaultsFromConfig({}).privacyRules, [])

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-privacy-'))
  try {
    await ensureDirs(dir)
    await writeEffectiveSnapshot(dir, { privacyRules: rules })
    const snapshot = JSON.parse(await fs.readFile(path.join(dir, 'settings.json'), 'utf8'))
    assert.deepEqual(snapshot.privacyRules, rules)
    const { settings } = await readEffectiveSettings(dir, {})
    assert.deepEqual(settings.privacyRules, [])
    const { settings: settings2 } = await writeEffectiveSnapshot(dir, { privacyRules: rules })
    assert.deepEqual(settings2.privacyRules, rules)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
