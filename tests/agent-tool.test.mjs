import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { ensureDirs, rawPathFor, defaultsFromConfig, validatePatch } from '../lib/store.js'
import { createHabitTool, HABIT_TOOL_NAME } from '../lib/agent-tool.js'
import { buildAgentDayView, buildAgentWeekView } from '../lib/agent-view.js'
import { dayKey, addDaysKey } from '../lib/dates.js'

const STEP = 5000

async function seed(dir) {
  await ensureDirs(dir)
  const today = dayKey()
  const yesterday = addDaysKey(today, -1)
  const mkRows = (dateStr, count, app, title) => {
    const [y, m, d] = dateStr.split('-').map(Number)
    const start = new Date(y, m - 1, d, 9, 0, 0).getTime()
    return Array.from({ length: count }, (_, i) => ({ v: 1, t: start + i * STEP, app, title, idle: false }))
  }
  const rowsToday = [
    ...mkRows(today, 6, 'Code', 'a.js - Visual Studio Code'),
    ...mkRows(today, 4, 'chrome', '招商银行 - 网银'),
  ]
  await fs.writeFile(rawPathFor(dir, today), rowsToday.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
  await fs.writeFile(rawPathFor(dir, yesterday), mkRows(yesterday, 4, 'Code', 'a.js - Visual Studio Code').map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
  return { today, yesterday }
}

test('agentToolsEnabled defaults off and validates as boolean', () => {
  assert.equal(defaultsFromConfig({}).agentToolsEnabled, false)
  assert.equal(defaultsFromConfig({ agentToolsEnabled: true }).agentToolsEnabled, true)
  assert.equal(validatePatch({ agentToolsEnabled: true }).ok, true)
  assert.equal(validatePatch({ agentToolsEnabled: 'yes' }).ok, false)
})

test('habit_read tool is disabled by default and leaks no habit data until user opts in', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-agent-off-'))
  try {
    const { today } = await seed(dir)
    const config = { autoAnalyze: false, categories: [{ name: '私有 > 网银', regex: '招商银行|网银', private: true }] }
    const tool = createHabitTool({ dataDir: dir, getConfig: () => config })
    assert.equal(tool.name, HABIT_TOOL_NAME)
    assert.equal(tool.parameters.type, 'object')
    assert.ok(tool.output && tool.output.schema && typeof tool.output.render === 'function')
    for (const args of [{}, { date: today, view: 'day' }, { date: today, view: 'week' }]) {
      const res = await tool.execute(args)
      assert.equal(res.ok, false)
      assert.ok(res.text.includes('尚未启用'))
      assert.ok(!res.text.includes('Code'))
      assert.ok(!res.text.includes('Visual Studio Code'))
      assert.ok(!res.text.includes('招商银行'))
      assert.ok(!res.text.includes('activeMinutes'))
      assert.deepEqual(Object.keys(res).sort(), ['date', 'ok', 'text', 'view'])
      const rendered = tool.output.render(args, res)
      assert.deepEqual(rendered, [{ type: 'text', text: res.text }])
    }
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('enabled day view equals the AI-visible payload (private slices excluded, title mode respected)', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-agent-day-'))
  try {
    const { today } = await seed(dir)
    const base = { autoAnalyze: false, agentToolsEnabled: true, categories: [{ name: '私有 > 网银', regex: '招商银行|网银', private: true }] }
    const redactedSettings = defaultsFromConfig(base)
    const day = await buildAgentDayView({ dataDir: dir, date: today, settings: redactedSettings })
    assert.equal(day.ok, true)
    assert.equal(day.view, 'day')
    assert.deepEqual(Object.keys(day.payload).includes('baseline'), true)
    assert.ok(day.payload.baseline)
    assert.equal(day.payload.baseline.yesterday.activeMinutes, 0.3) // 4 Code samples = 20s
    assert.ok(Array.isArray(day.payload.experiments))
    // 6 Code = 30s visible; 4 private-bank samples excluded => activeMinutes 0.5 not 0.8
    assert.equal(day.payload.activeMinutes, 0.5)
    assert.ok(!day.text.includes('招商银行'))
    assert.ok(!day.text.includes('私有 > 网银'))
    assert.ok(day.text.includes('a.js - Visual Studio Code'))
    assert.ok(day.text.includes('coverage'))
    assert.equal(day.text.includes(JSON.stringify(day.payload, null, 2)), true)

    const tool = createHabitTool({ dataDir: dir, getConfig: () => ({ ...base }) })
    const res = await tool.execute({ date: today, view: 'day' })
    assert.equal(res.ok, true)
    assert.equal(res.view, 'day')
    assert.equal(res.date, today)
    assert.deepEqual(Object.keys(res).sort(), ['date', 'ok', 'text', 'view'])
    assert.ok(!res.text.includes('招商银行'))

    // Strict title mode: no window title in the day view either.
    const noneSettings = defaultsFromConfig({ ...base, aiTitleMode: 'none' })
    const dayNone = await buildAgentDayView({ dataDir: dir, date: today, settings: noneSettings })
    assert.ok(!dayNone.text.includes('a.js - Visual Studio Code'))
    assert.ok(!dayNone.text.includes('"title"'))
    assert.ok(dayNone.text.includes('"titleMode": "none"'))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('week view is numeric-only (no app names/titles) and uses raw or snapshot fallback', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-agent-week-'))
  try {
    const { today, yesterday } = await seed(dir)
    const settings = defaultsFromConfig({ agentToolsEnabled: true, categories: [{ name: '私有 > 网银', regex: '招商银行|网银', private: true }] })
    const week = await buildAgentWeekView({ dataDir: dir, date: today, settings })
    assert.equal(week.ok, true)
    assert.equal(week.view, 'week')
    assert.equal(week.summary.windowDays, 7)
    assert.equal(week.summary.startDate, addDaysKey(today, -6))
    assert.equal(week.summary.endDate, today)
    assert.equal(week.summary.daysWithData, 2)
    assert.ok(week.summary.days.some((d) => d.date === yesterday && d.activeMinutes === 0.3))
    assert.ok(week.summary.days.some((d) => d.date === today && d.activeMinutes === 0.5))
    assert.ok(!week.text.includes('Code'))
    assert.ok(!week.text.includes('Visual Studio Code'))
    assert.ok(!week.text.includes('招商银行'))
    assert.ok(!week.text.includes('chrome'))
    const tool = createHabitTool({ dataDir: dir, getConfig: () => ({ agentToolsEnabled: true }) })
    const res = await tool.execute({ date: today, view: 'week' })
    assert.equal(res.ok, true)
    assert.equal(res.view, 'week')
    assert.ok(res.text.includes('activeMinutes'))
    assert.ok(!res.text.includes('Code'))

    // Invalid date explicit -> friendly error, no data.
    const bad = await tool.execute({ date: '2026-99-99', view: 'day' })
    assert.equal(bad.ok, false)
    assert.ok(bad.text.includes('YYYY-MM-DD'))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
