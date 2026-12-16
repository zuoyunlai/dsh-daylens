import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { addDaysKey, dayKey } from '../lib/dates.js'
import { ensureDirs, rawPathFor, defaultsFromConfig, pathsOf, writeEffectiveSnapshot } from '../lib/store.js'
import {
  adoptExperiment, resolveExperiment, experimentsView, experimentsForPrompt, normalizeExperimentStore,
  readExperimentStore, writeExperimentStore, cleanExperimentText,
} from '../lib/experiments.js'
import { createHabitApi } from '../lib/api.js'

const DAY = '2026-12-16'

test('adoptExperiment: one per source date, targetDate is the next day, text is cleaned and capped', () => {
  const store = { v: 1, items: [] }
  const a = adoptExperiment(store, { text: '  上午先写 25 分钟代码  ', sourceDate: DAY, now: 1000 })
  assert.equal(a.ok, true)
  assert.equal(a.duplicate, false)
  assert.equal(a.item.text, '上午先写 25 分钟代码')
  assert.equal(a.item.targetDate, '2026-12-17')
  assert.equal(a.item.status, 'planned')
  assert.equal(a.store.items.length, 1)
  const again = adoptExperiment(a.store, { text: '换一句', sourceDate: DAY, now: 2000 })
  assert.equal(again.ok, true)
  assert.equal(again.duplicate, true)
  assert.equal(again.item.text, '上午先写 25 分钟代码')
  assert.equal(again.store.items.length, 1)
  const other = adoptExperiment(a.store, { text: '另一天的小实验', sourceDate: '2026-12-17', now: 3000 })
  assert.equal(other.store.items.length, 2)
  assert.equal(other.item.targetDate, '2026-12-18')
  assert.equal(adoptExperiment(store, { text: '  ', sourceDate: DAY }).ok, false)
  assert.equal(adoptExperiment(store, { text: 'x', sourceDate: '2026-13-40' }).ok, false)
  assert.equal(cleanExperimentText('a'.repeat(500)).length, 300)
})

test('resolveExperiment: tried/skipped close the item; later reschedules for tomorrow', () => {
  let st = adoptExperiment({ v: 1, items: [] }, { text: '试一下 15 分钟不切窗口', sourceDate: DAY, now: 1000 }).store
  const id = st.items[0].id
  const later = resolveExperiment(st, { id, result: 'later', today: '2026-12-17', now: 2000 })
  assert.equal(later.ok, true)
  assert.equal(later.item.status, 'planned')
  assert.equal(later.item.targetDate, '2026-12-18')
  assert.equal(later.item.resolvedAt, null)
  const tried = resolveExperiment(later.store, { id, result: 'tried', today: '2026-12-18', now: 3000 })
  assert.equal(tried.ok, true)
  assert.equal(tried.item.status, 'tried')
  assert.equal(tried.item.resolvedAt, 3000)
  const bad = resolveExperiment(tried.store, { id, result: 'done' })
  assert.equal(bad.ok, false)
  assert.equal(resolveExperiment(tried.store, { id: 'missing', result: 'tried' }).ok, false)
  const skipped = resolveExperiment({ v: 1, items: [{ id: 'x', text: 'abc', sourceDate: DAY, targetDate: DAY, status: 'planned' }] }, { id: 'x', result: 'skipped', today: DAY, now: 4000 })
  assert.equal(skipped.item.status, 'skipped')
})

test('experimentsView shows only planned items whose target date is due; recent keeps history', () => {
  const st = normalizeExperimentStore({ v: 1, items: [
    { id: 'e1', text: '早该反馈', sourceDate: '2026-12-14', targetDate: '2026-12-15', status: 'planned', createdAt: 1 },
    { id: 'e2', text: '明天的小实验', sourceDate: '2026-12-16', targetDate: '2026-12-17', status: 'planned', createdAt: 2 },
    { id: 'e3', text: '已完成', sourceDate: '2026-12-13', targetDate: '2026-12-14', status: 'tried', createdAt: 3, resolvedAt: 10 },
  ] })
  const today = '2026-12-16'
  const view = experimentsView(st, { today })
  assert.deepEqual(view.due.map((i) => i.id), ['e1'])
  assert.equal(view.recent.length, 3)
  assert.equal(view.recent[0].id, 'e3') // newest createdAt first
  const prompt = experimentsForPrompt(st, { today })
  assert.deepEqual(prompt, []) // resolvedAt=10 is far in the past relative to calendar? dayKey(10)=1970-01-01, outside cutoff
  const st2 = normalizeExperimentStore({ v: 1, items: [
    { id: 'e4', text: '已尝试', sourceDate: '2026-12-15', targetDate: '2026-12-16', status: 'tried', createdAt: 100, resolvedAt: new Date(2026, 11, 16, 10, 0, 0).getTime() },
  ] })
  const ctx = experimentsForPrompt(st2, { today })
  assert.equal(ctx.length, 1)
  assert.deepEqual(ctx[0], { date: '2026-12-16', result: 'tried', text: '已尝试' })
})

test('experiment store round-trips and API adopt/resolve/overview/preview work together', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-exp-'))
  try {
    await ensureDirs(dir)
    const today = dayKey()
    const yesterday = addDaysKey(today, -1)
    const config = { autoAnalyze: false }
    await writeEffectiveSnapshot(dir, config)
    // Seed today's raw so preview works.
    const base = new Date(); base.setHours(9, 0, 0, 0)
    const rows = []
    for (let i = 0; i < 14; i += 1) rows.push({ v: 1, t: base.getTime() + i * 5000, app: 'Code', title: 'a.js - Visual Studio Code', idle: false })
    await fs.writeFile(rawPathFor(dir, today), rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
    const runtime = { running: new Map(), resolveTarget: () => null, collectorSync: null, routeReport: { ok: true } }
    const api = createHabitApi({ dataDir: dir, getConfig: () => config, runAnalysis: async () => null, reconcile: async () => ({ ok: true }), runtime })

    const adopted = await api.adoptExperiment({ text: '上午先写 25 分钟代码', sourceDate: today })
    assert.equal(adopted.ok, true)
    assert.equal(adopted.item.targetDate, addDaysKey(today, 1))
    assert.equal(adopted.duplicate, false)
    const dup = await api.adoptExperiment({ text: '别的', sourceDate: today })
    assert.equal(dup.duplicate, true)
    assert.equal(dup.item.text, '上午先写 25 分钟代码')
    assert.ok((await readExperimentStore(dir)).items.length === 1)
    const ov1 = await api.overview(today)
    assert.equal(ov1.experiments.recent.length, 1)
    assert.equal(ov1.experiments.due.length, 0)

    // Make a due experiment (from yesterday) and resolve it as tried.
    await writeExperimentStore(dir, { v: 1, items: [{ id: 'due-1', text: '昨天的小实验', sourceDate: addDaysKey(today, -2), targetDate: yesterday, status: 'planned', createdAt: 1 }] })
    const ov2 = await api.overview(today)
    assert.deepEqual(ov2.experiments.due.map((i) => i.id), ['due-1'])
    const tried = await api.resolveExperiment({ id: 'due-1', result: 'tried' })
    assert.equal(tried.ok, true)
    assert.equal(tried.item.status, 'tried')
    const p = await api.preview(today)
    assert.equal(p.ok, true)
    assert.ok(Array.isArray(p.payload.experiments))
    assert.ok(p.payload.experiments.some((e) => e.result === 'tried' && e.text === '昨天的小实验'))
    assert.ok(p.prompt.includes('昨天的小实验'))
    await assert.rejects(() => api.resolveExperiment({ id: 'missing', result: 'tried' }), (e) => e.status === 400)
    // store is a plain JSON file under state/
    const raw = JSON.parse(await fs.readFile(pathsOf(dir).experimentsFile, 'utf8'))
    assert.ok(raw.items.some((i) => i.id === 'due-1' && i.status === 'tried'))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
