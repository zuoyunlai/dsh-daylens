import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildPrompt, extractJsonObject, validateReport, pickReport, collectText, renderMarkdown, redactMarkdown,
} from '../lib/analyze.js'

const VALID = {
  summary: '今天主要在写代码。',
  focusBlocks: [{ period: '09:00–10:00', app: 'Code', minutes: 60, note: '连续编码' }],
  distractions: [{ title: '聊天', evidence: '10:00–10:10 在 Chat 10 分钟', impact: '打断专注' }],
  suggestions: [{ title: '把聊天集中在整点', detail: '每 60 分钟集中处理 5 分钟消息。', evidence: '今天 3 次切到 Chat，共 25 分钟' }],
  tomorrowExperiment: '上午先写 45 分钟代码再看消息',
}

test('extractJsonObject tolerates fences and surrounding prose', () => {
  const raw = JSON.stringify(VALID)
  assert.deepEqual(extractJsonObject(raw), VALID)
  assert.deepEqual(extractJsonObject('```json\n' + raw + '\n```'), VALID)
  assert.deepEqual(extractJsonObject('Here is the report:\n' + raw + '\nThanks'), VALID)
  assert.equal(extractJsonObject('not json at all'), null)
  assert.equal(extractJsonObject('[1,2,3]'), null)
})

test('extractJsonObject handles braces inside strings', () => {
  const raw = 'prefix {"summary":"a } brace { inside","suggestions":[{"title":"t","detail":"d","evidence":"e"}]} suffix'
  const out = extractJsonObject(raw)
  assert.equal(out.summary, 'a } brace { inside')
  assert.equal(out.suggestions.length, 1)
})

test('validateReport normalizes fields and drops incomplete suggestions', () => {
  const out = validateReport({
    summary: '  summary  ',
    focusBlocks: [{ period: '09:00–10:00', app: 'Code', minutes: '30', note: 'n' }, { note: 'missing period and app' }],
    distractions: [{ title: 'Chat', evidence: 'ev' }, 'bad'],
    suggestions: [
      { title: 'ok', detail: 'do it', evidence: '09:00 Code 30 分钟' },
      { title: 'missing detail', evidence: 'x' },
      { title: 'missing evidence', detail: 'y' },
    ],
    tomorrowExperiment: ' try this ',
  })
  assert.equal(out.summary, 'summary')
  assert.equal(out.focusBlocks.length, 1)
  assert.equal(out.focusBlocks[0].minutes, 30)
  assert.equal(out.distractions.length, 1)
  assert.equal(out.suggestions.length, 1)
  assert.equal(out.tomorrowExperiment, 'try this')
  assert.equal(validateReport({ summary: 'no suggestions', suggestions: [] }), null)
  assert.equal(validateReport({ summary: '', suggestions: VALID.suggestions }), null)
  assert.equal(validateReport(null), null)
})

test('pickReport falls back to reasoning text', () => {
  assert.equal(pickReport('') === null, true)
  const fromReasoning = pickReport('', 'thinking... ' + JSON.stringify(VALID))
  assert.equal(fromReasoning.summary, VALID.summary)
  const fromText = pickReport(JSON.stringify(VALID), JSON.stringify({ summary: 'wrong', suggestions: [] }))
  assert.equal(fromText.summary, VALID.summary)
})

test('prompt embeds the payload and evidence rules', () => {
  const payload = { date: '2026-12-16', activeMinutes: 60, apps: [{ app: 'Code', minutes: 60, sharePct: 100 }] }
  const prompt = buildPrompt(payload)
  assert.ok(prompt.includes('2026-12-16'))
  assert.ok(prompt.includes('"activeMinutes": 60'))
  assert.ok(prompt.includes('只能引用数据中出现的事实'))
  assert.ok(prompt.includes('suggestions'))
})

test('collectText handles deltas, finish and failures', async () => {
  async function* gen(chunks) { for (const c of chunks) yield c }
  const ok = await collectText(gen([
    { type: 'reasoning-delta', text: 'think' },
    { type: 'text-delta', text: 'hello ' },
    { type: 'text-delta', text: 'world' },
    { type: 'finish', reason: { kind: 'stop' } },
  ]))
  assert.equal(ok.text, 'hello world')
  assert.equal(ok.reasoning, 'think')
  assert.equal(ok.finish, 'stop')
  await assert.rejects(() => collectText(gen([{ type: 'finish', reason: { kind: 'error', failure: { message: 'boom' } } }])), /boom/)
  await assert.rejects(() => collectText(gen([{ type: 'finish', reason: { kind: 'aborted' } }])), /aborted/)
})

test('renderMarkdown includes the report, evidence and data overview', () => {
  const payload = {
    activeMinutes: 90, idleMinutes: 10, appSwitchCount: 5,
    apps: [{ app: 'Code', minutes: 60, sharePct: 67 }, { app: 'Chrome', minutes: 30, sharePct: 33 }],
  }
  const meta = { generatedAt: new Date(2026, 11, 16, 22, 0, 0).getTime(), model: 'p/m' }
  const md = renderMarkdown('2026-12-16', VALID, meta, payload)
  assert.ok(md.startsWith('# 电脑习惯日报 · 2026-12-16'))
  assert.ok(md.includes(VALID.summary))
  assert.ok(md.includes('1. 把聊天集中在整点'))
  assert.ok(md.includes('证据：今天 3 次切到 Chat，共 25 分钟'))
  assert.ok(md.includes('明天试一件事'))
  assert.ok(md.includes('| Code | 60 分钟 | 67% |'))
  assert.ok(md.includes('22:00'))
  assert.ok(md.includes('p/m'))
})

test('redactMarkdown keeps newlines while removing sensitive tokens', () => {
  const md = '## 标题\n\n- 联系 a@b.com\n- 第二行'
  const out = redactMarkdown(md, { redactPatterns: [] })
  assert.ok(out.includes('## 标题\n\n- 联系 [email]\n- 第二行'))
})
