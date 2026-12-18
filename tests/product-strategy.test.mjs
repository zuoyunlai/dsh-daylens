import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defaultsFromConfig, validatePatch, ensureDirs, rawPathFor } from '../lib/store.js'
import { appendEgress, readEgressLog, clearEgressLog } from '../lib/egress-log.js'
import { createHabitTool } from '../lib/agent-tool.js'
import { readReportFeedback, saveReportFeedback, FEEDBACK_REASONS } from '../lib/report-feedback.js'
import { buildWeeklyReview } from '../lib/weekly-review.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')

test('privacy defaults: fresh install has no automatic AI egress until onboarding consent', () => {
  const d = defaultsFromConfig({})
  assert.equal(d.autoAnalyze, false)
  assert.equal(d.onboardingDone, false)
  assert.equal(d.aiEnabled, true)
  assert.equal(d.agentToolsEnabled, false)
  assert.equal(d.aiTitleMode, 'redacted')
  // Existing explicit choices are preserved.
  const chosen = defaultsFromConfig({ autoAnalyze: true, onboardingDone: true, aiEnabled: false })
  assert.equal(chosen.autoAnalyze, true)
  assert.equal(chosen.onboardingDone, true)
  assert.equal(chosen.aiEnabled, false)
  for (const key of ['aiEnabled', 'onboardingDone']) {
    assert.equal(validatePatch({ [key]: true }).ok, true)
    assert.equal(validatePatch({ [key]: false }).ok, true)
    assert.equal(validatePatch({ [key]: 'yes' }).ok, false)
  }
})

test('egress log records metadata only, newest first, clearable, and bounded to metadata fields', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-egress-'))
  try {
    await ensureDirs(dir)
    assert.deepEqual(await readEgressLog(dir), [])
    await appendEgress(dir, { at: 1000, trigger: 'auto', kind: 'daily_report', provider: 'p', model: 'm', fields: ['stats', 'titles'], chars: 12, ok: true, prompt: 'SECRET TITLE' })
    await appendEgress(dir, { at: 2000, trigger: 'manual', kind: 'portrait_narrative', attempt: 2, provider: 'p', model: 'm2', fields: ['ai_portrait'], chars: 30, ok: false, error: 'timeout', output: 'SECRET OUTPUT' })
    const list = await readEgressLog(dir)
    assert.equal(list.length, 2)
    assert.equal(list[0].at, 2000)
    assert.equal(list[1].at, 1000)
    const raw = await fs.readFile(path.join(dir, 'state', 'egress.json'), 'utf8')
    assert.ok(!raw.includes('SECRET TITLE'))
    assert.ok(!raw.includes('SECRET OUTPUT'))
    assert.ok(!('prompt' in list[0]) && !('output' in list[0]))
    assert.deepEqual(list[1].fields, ['stats', 'titles'])
    await clearEgressLog(dir)
    assert.deepEqual(await readEgressLog(dir), [])
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('habit_read obeys the AI master switch and audits successful reads', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-ai-switch-'))
  try {
    await ensureDirs(dir)
    const today = '2026-12-18'
    const t0 = new Date(2026, 11, 18, 10, 0, 0).getTime()
    const rows = []
    for (let i = 0; i < 6; i++) rows.push({ t: t0 + i * 5000, app: 'Code', title: 'a.js - Code', idle: false })
    await fs.writeFile(rawPathFor(dir, today), rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
    const tool = createHabitTool({ dataDir: dir, getConfig: () => ({ agentToolsEnabled: true, aiEnabled: false }) })
    const off = await tool.execute({ date: today, view: 'day' })
    assert.equal(off.ok, false)
    assert.match(off.text, /AI 功能已关闭/)
    assert.deepEqual(await readEgressLog(dir), [])
    const onTool = createHabitTool({ dataDir: dir, getConfig: () => ({ agentToolsEnabled: true }) })
    const on = await onTool.execute({ date: today, view: 'day' })
    assert.equal(on.ok, true)
    const log = await readEgressLog(dir)
    assert.equal(log.length, 1)
    assert.equal(log[0].kind, 'habit_read')
    assert.equal(log[0].trigger, 'agent_tool')
    assert.ok(log[0].chars > 0)
    assert.ok(!JSON.stringify(log[0]).includes('a.js - Code'))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('product docs: stale boundary claim is gone, privacy/contributing/changelog exist and match new defaults', async () => {
  const readme = await fs.readFile(path.join(ROOT, 'README.md'), 'utf8')
  const readmeEn = await fs.readFile(path.join(ROOT, 'README.en.md'), 'utf8')
  const privacy = await fs.readFile(path.join(ROOT, 'PRIVACY.md'), 'utf8')
  const contributing = await fs.readFile(path.join(ROOT, 'CONTRIBUTING.md'), 'utf8')
  const changelog = await fs.readFile(path.join(ROOT, 'CHANGELOG.md'), 'utf8')
  assert.ok(!readme.includes('自评/个人目标尚未实现'))
  assert.match(readme, /\| `autoAnalyze` \| `false` \|/)
  assert.match(readme, /\| `aiEnabled` \| `true` \|/)
  assert.match(readme, /\| `onboardingDone` \| `false` \|/)
  assert.match(readme, /PRIVACY\.md/)
  assert.match(readme, /README\.en\.md/)
  assert.match(readmeEn, /\[简体中文\]\(\.\/README\.md\)/)
  assert.match(readmeEn, /0\.2\.0/)
  assert.match(readmeEn, /PRIVACY\.md/)
  assert.match(readmeEn, /scoop bucket add zuoyunlai/)
  assert.match(readmeEn, /winget-pkgs\/pull\/509396/)
  assert.match(readmeEn, /146 tests/)
  assert.match(privacy, /外发收据|外发记录/)
  assert.match(privacy, /aiEnabled/)
  assert.ok(contributing.length > 200)
  assert.ok(changelog.includes('0.1.1'))
})

test('report feedback is validated, stored locally per date, and clearable via derived data', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'habit-feedback-'))
  try {
    await ensureDirs(dir)
    assert.equal(await readReportFeedback(dir, '2026-12-18'), null)
    assert.equal((await saveReportFeedback(dir, { date: 'bad', rating: 'useful' })).ok, false)
    assert.equal((await saveReportFeedback(dir, { date: '2026-12-18', rating: 'other' })).ok, false)
    const saved = await saveReportFeedback(dir, { date: '2026-12-18', rating: 'not_useful', reasons: ['inaccurate', 'bogus', 'inaccurate', ...FEEDBACK_REASONS] })
    assert.equal(saved.ok, true)
    assert.deepEqual(saved.feedback.reasons, FEEDBACK_REASONS)
    assert.equal((await readReportFeedback(dir, '2026-12-18')).rating, 'not_useful')
    const useful = await saveReportFeedback(dir, { date: '2026-12-18', rating: 'useful', reasons: ['inaccurate'] })
    assert.equal(useful.ok, true)
    assert.deepEqual((await readReportFeedback(dir, '2026-12-18')).reasons, [])
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('weekly review is deterministic, local and folds in experiment outcomes', () => {
  const end = '2026-12-18'
  const days = {}
  for (const d of ['2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18']) {
    days[d] = { activeMs: 3600000, switches: 10, longestFocusMs: 1200000, apps: [{ app: 'Code', activeMs: 3600000 }], categories: [{ name: '开发', activeMs: 3600000 }], projects: [] }
  }
  const store = { v: 1, items: [
    { id: 'a', text: '先写 25 分钟', sourceDate: '2026-12-17', targetDate: '2026-12-18', status: 'tried', createdAt: 1, resolvedAt: new Date(2026, 11, 18, 12, 0).getTime() },
    { id: 'b', text: '关闭通知', sourceDate: '2026-12-18', targetDate: '2026-12-18', status: 'planned', createdAt: 2, resolvedAt: null },
  ] }
  const r = buildWeeklyReview({ snapshotDays: days, experimentStore: store, endDate: end })
  assert.equal(r.kind, 'deterministic_local')
  assert.equal(r.startDate, '2026-12-12')
  assert.equal(r.endDate, '2026-12-18')
  assert.equal(r.daysWithData, 7)
  assert.equal(r.current.totalActiveMs, 7 * 3600000)
  assert.equal(r.experiments.counts.tried, 1)
  assert.equal(r.experiments.counts.planned, 1)
  assert.match(r.text, /试了 1 个/)
  assert.equal(r.experiments.resolved[0].text, '先写 25 分钟')
})
