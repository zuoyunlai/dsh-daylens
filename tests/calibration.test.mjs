import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { addGoal, setGoalStatus, removeGoal, normalizeGoalStore, readGoals, writeGoals, MAX_GOALS } from '../lib/goals.js'
import { weekStartOf, setSelfReview, reviewForDate, reviewsInWindow, readSelfReviews, writeSelfReviews } from '../lib/self-reviews.js'
import { buildPortraitNarrativePrompt } from '../lib/portrait-narrative.js'
import { ensureDirs, rawPathFor, writeEffectiveSnapshot } from '../lib/store.js'
import { createHabitApi } from '../lib/api.js'
import { dayKey } from '../lib/dates.js'

test('goals: add, complete/reopen, remove, validation and file roundtrip', async () => {
  let store = { v: 1, items: [] }
  const a = addGoal(store, { text: '  上午把主线项目推进 25 分钟  ', now: 1000 })
  assert.equal(a.ok, true)
  assert.equal(a.item.text, '上午把主线项目推进 25 分钟')
  assert.equal(a.item.status, 'active')
  store = a.store
  const b = addGoal(store, { text: '第二周复盘一次', now: 2000 })
  store = b.store
  assert.equal(store.items[0].text, '第二周复盘一次') // newest first
  assert.equal(addGoal(store, { text: '   ' }).ok, false)
  assert.equal(addGoal(store, { text: 'x'.repeat(201) }).ok, false)
  const done = setGoalStatus(store, { id: a.item.id, status: 'done', now: 3000 })
  assert.equal(done.ok, true)
  assert.equal(done.item.status, 'done')
  assert.equal(done.item.doneAt, 3000)
  assert.equal(setGoalStatus(done.store, { id: a.item.id, status: 'active', now: 4000 }).item.doneAt, null)
  assert.equal(setGoalStatus(done.store, { id: a.item.id, status: 'bogus' }).ok, false)
  assert.equal(setGoalStatus(done.store, { id: 'missing', status: 'done' }).ok, false)
  assert.equal(removeGoal(done.store, { id: b.item.id }).ok, true)
  assert.equal(removeGoal(done.store, { id: 'missing' }).ok, false)
  // cap at MAX_GOALS
  let capped = { v: 1, items: [] }
  for (let i = 0; i < MAX_GOALS; i += 1) capped = addGoal(capped, { text: '目标 ' + i, now: 10 + i }).store
  assert.equal(capped.items.length, MAX_GOALS)
  assert.equal(addGoal(capped, { text: '超出上限' }).ok, false)
  // normalization drops junk
  const norm = normalizeGoalStore({ v: 1, items: [{ id: 'g1', text: 'ok', status: 'done', createdAt: 5, doneAt: 9 }, { id: 'g2', text: '' }, { id: 'g1', text: 'dup' }, null] })
  assert.equal(norm.items.length, 1)
  assert.equal(norm.items[0].status, 'done')
  // file roundtrip
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-goals-'))
  try {
    await ensureDirs(dir)
    await writeGoals(dir, capped)
    const read = await readGoals(dir)
    assert.equal(read.items.length, MAX_GOALS)
    assert.equal(read.items[0].text, '目标 ' + (MAX_GOALS - 1))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('self reviews: Monday-based weeks, rating validation, clearing and window overlap', async () => {
  assert.equal(weekStartOf('2026-12-16'), '2026-12-14') // Wednesday → Monday
  assert.equal(weekStartOf('2026-12-20'), '2026-12-14') // Sunday belongs to previous Monday's week
  assert.equal(weekStartOf('2026-12-14'), '2026-12-14')
  assert.equal(weekStartOf('2026-12-21'), '2026-12-21')
  assert.throws(() => weekStartOf('2026-99-99'))
  let store = { v: 1, items: {} }
  const saved = setSelfReview(store, { date: '2026-12-16', energy: 4, satisfaction: '5', note: '  这周上午状态更好  ', now: 100 })
  assert.equal(saved.ok, true)
  assert.equal(saved.weekStart, '2026-12-14')
  assert.equal(saved.review.energy, 4)
  assert.equal(saved.review.satisfaction, 5)
  assert.equal(saved.review.note, '这周上午状态更好')
  store = saved.store
  assert.equal(setSelfReview(store, { date: '2026-12-16', energy: 4, satisfaction: 5, note: 'x'.repeat(501) }).ok, false)
  assert.equal(setSelfReview(store, { date: '2026-12-16', energy: 0, satisfaction: 5, note: '' }).ok, false)
  assert.equal(setSelfReview(store, { date: '2026-12-16', energy: 3.5, satisfaction: 5, note: '' }).ok, false)
  assert.equal(setSelfReview(store, { date: '2026-12-16', energy: 6, satisfaction: 5, note: '' }).ok, false)
  assert.equal(setSelfReview(store, { date: 'bad', energy: 4, satisfaction: 5, note: '' }).ok, false)
  // Sunday still writes to the same week and overwrites
  const sunday = setSelfReview(store, { date: '2026-12-20', energy: 3, satisfaction: null, note: '周日晚复盘', now: 200 })
  assert.equal(sunday.weekStart, '2026-12-14')
  assert.equal(sunday.review.energy, 3)
  assert.equal(sunday.review.satisfaction, null)
  assert.equal(Object.keys(sunday.store.items).length, 1)
  store = sunday.store
  // another week
  store = setSelfReview(store, { date: '2026-12-23', energy: 2, satisfaction: 3, note: '下一周', now: 300 }).store
  assert.equal(Object.keys(store.items).length, 2)
  // overlapping window: 2026-12-16..2026-12-22 includes the week of 12-14 but not the week starting 12-21? Monday 12-21 overlaps 12-22, so both
  assert.deepEqual(reviewsInWindow(store, '2026-12-16', '2026-12-22').map((r) => r.weekStart), ['2026-12-14', '2026-12-21'])
  assert.deepEqual(reviewsInWindow(store, '2026-12-01', '2026-12-13').map((r) => r.weekStart), [])
  assert.equal(reviewForDate(store, '2026-12-18').weekStart, '2026-12-14')
  // clearing all fields removes the week
  const cleared = setSelfReview(store, { date: '2026-12-24', energy: null, satisfaction: '', note: '   ', now: 400 })
  assert.equal(cleared.ok, true)
  assert.equal(cleared.review, null)
  assert.equal(cleared.store.items['2026-12-21'], undefined)
  // file roundtrip
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-reviews-'))
  try {
    await ensureDirs(dir)
    await writeSelfReviews(dir, store)
    const read = await readSelfReviews(dir)
    assert.equal(read.items['2026-12-14'].note, '周日晚复盘')
    assert.equal(read.items['2026-12-21'].note, '下一周')
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('calibration API: goals CRUD, self-review save/clear, portrait includes both and AI narrative gets userInput', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-calibration-api-'))
  try {
    await ensureDirs(dir)
    const today = dayKey()
    const base = new Date(); base.setHours(9, 0, 0, 0)
    const rows = Array.from({ length: 6 }, (_, i) => ({ v: 1, t: base.getTime() + i * 5000, app: 'Code', title: 'a.js - Visual Studio Code', idle: false }))
    await fs.writeFile(rawPathFor(dir, today), rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
    const config = { autoAnalyze: false }
    await writeEffectiveSnapshot(dir, config)
    const runtime = { running: new Map(), resolveTarget: () => null, collectorSync: null, routeReport: { ok: true } }
    let received = null
    const api = createHabitApi({
      dataDir: dir, getConfig: () => config, runAnalysis: async () => null, reconcile: async () => ({ ok: true }), runtime,
      runPortraitNarrative: async (args) => { received = args; return { text: '观察与自评对照（测试）。', provider: 'mock', model: 'mock-model' } },
    })
    const g1 = await api.addGoal({ text: '把上午 9–11 点留给主线项目' })
    assert.equal(g1.ok, true)
    const g2 = await api.addGoal({ text: '每周复盘一次' })
    const done = await api.setGoalStatus({ id: g2.goal.id, status: 'done' })
    assert.equal(done.goal.status, 'done')
    assert.equal((await api.goals()).goals.length, 2)
    await assert.rejects(() => api.addGoal({ text: '' }), (e) => e.status === 400)
    await assert.rejects(() => api.setGoalStatus({ id: 'nope', status: 'done' }), (e) => e.status === 400)

    const saved = await api.saveSelfReview({ date: today, energy: 4, satisfaction: 3, note: '上午更有精力，下午容易被消息打断' })
    assert.equal(saved.ok, true)
    assert.equal(saved.review.energy, 4)
    assert.equal(saved.review.note, '上午更有精力，下午容易被消息打断')
    assert.equal((await api.getSelfReview({ date: today })).review.satisfaction, 3)
    await assert.rejects(() => api.saveSelfReview({ date: today, energy: 9, note: '' }), (e) => e.status === 400)

    const p = await api.portrait({ end: today, window: 'week' })
    assert.equal(p.goals.length, 2)
    assert.equal(p.selfReview.energy, 4)
    assert.ok(p.selfReviews.some((r) => r.weekStart === saved.weekStart))
    assert.ok(p.observations.some((s) => s.includes('项目归属')))

    await api.generatePortraitNarrative({ end: today, window: 'week' })
    assert.ok(received && received.reflection, 'reflection passed to host narrative callback')
    assert.deepEqual(received.reflection.goals.map((g) => g.text), ['把上午 9–11 点留给主线项目'])
    assert.equal(received.reflection.completedGoalCount, 1)
    assert.equal(received.reflection.selfReview.energy, 4)
    assert.equal(received.reflection.selfReview.note, '上午更有精力，下午容易被消息打断')
    const prompt = buildPortraitNarrativePrompt(received.portrait, { reflection: received.reflection })
    assert.ok(prompt.includes('userInput'))
    assert.ok(prompt.includes('用户自述'))
    assert.ok(prompt.includes('把上午 9–11 点留给主线项目'))
    assert.ok(prompt.includes('上午更有精力，下午容易被消息打断'))
    assert.ok(prompt.includes('把自评当作心理诊断依据'))
    assert.ok(prompt.includes('绝不能把自评当作心理诊断依据'))

    // clear self review
    const cleared = await api.saveSelfReview({ date: today, energy: null, satisfaction: null, note: '' })
    assert.equal(cleared.review, null)
    const p2 = await api.portrait({ end: today, window: 'week' })
    assert.equal(p2.selfReview, null)
    assert.equal(p2.selfReviews.length, 0)
    // remove goal
    const removed = await api.removeGoal({ id: g1.goal.id })
    assert.equal(removed.ok, true)
    assert.equal((await api.goals()).goals.length, 1)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
