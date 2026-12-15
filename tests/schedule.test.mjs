import test from 'node:test'
import assert from 'node:assert/strict'
import { autoAnalysisTargets } from '../lib/schedule.js'

function base(overrides = {}) {
  return {
    today: '2026-12-16',
    yesterday: '2026-12-15',
    nowMinutes: 21 * 60,
    analysisTime: '22:00',
    autoAnalyze: true,
    isDone: () => false,
    autoAttempted: () => false,
    hasActiveData: () => true,
    ...overrides,
  }
}

test('before the scheduled time only a missed yesterday is caught up', () => {
  assert.deepEqual(autoAnalysisTargets(base()), [{ date: '2026-12-15', reason: 'catch-up' }])
})

test('at/after the scheduled time today is scheduled too', () => {
  assert.deepEqual(autoAnalysisTargets(base({ nowMinutes: 22 * 60 })), [
    { date: '2026-12-15', reason: 'catch-up' },
    { date: '2026-12-16', reason: 'scheduled' },
  ])
})

test('autoAnalyze=false produces no targets', () => {
  assert.deepEqual(autoAnalysisTargets(base({ autoAnalyze: false, nowMinutes: 23 * 60 })), [])
})

test('existing reports, prior auto attempts and insufficient data are skipped', () => {
  assert.deepEqual(autoAnalysisTargets(base({ nowMinutes: 23 * 60, isDone: (d) => d === '2026-12-15' })), [
    { date: '2026-12-16', reason: 'scheduled' },
  ])
  assert.deepEqual(autoAnalysisTargets(base({ nowMinutes: 23 * 60, autoAttempted: (d) => d === '2026-12-16' })), [
    { date: '2026-12-15', reason: 'catch-up' },
  ])
  assert.deepEqual(autoAnalysisTargets(base({ nowMinutes: 23 * 60, hasActiveData: (d) => d === '2026-12-15' })), [
    { date: '2026-12-15', reason: 'catch-up' },
  ])
  const allDone = base({ nowMinutes: 23 * 60, isDone: () => true })
  assert.deepEqual(autoAnalysisTargets(allDone), [])
})

test('invalid analysis time schedules nothing new', () => {
  assert.deepEqual(autoAnalysisTargets(base({ analysisTime: 'nope', nowMinutes: 23 * 60 })), [
    { date: '2026-12-15', reason: 'catch-up' },
  ])
})
