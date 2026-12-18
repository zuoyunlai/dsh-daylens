import test from 'node:test'
import assert from 'node:assert/strict'
import { buildAiContext } from '../lib/ai-context.js'
import { buildPrompt, renderMarkdown } from '../lib/analyze.js'

const T0 = new Date(2026, 11, 18, 9, 0, 0).getTime()
const STEP = 5000

function fixture() {
  const samples = []
  const push = (n, app, title) => { for (let i = 0; i < n; i++) samples.push({ v: 1, t: T0 + samples.length * STEP, app, title, idle: false }) }
  push(6, 'Code', 'report.js — DayLens')
  push(2, 'chrome', 'Secrets - user@example.com https://bank.example/account?token=abc#x')
  push(3, 'WeChat', '会议邀请')
  push(2, 'Mystery', '未知窗口')
  return samples
}

const settings = (over = {}) => ({
  sampleIntervalMs: STEP,
  categories: [
    { name: '工作 > 开发', regex: '^Code$', priority: 100 },
    { name: '沟通', regex: '^WeChat$', priority: 90 },
    { name: '私有 > 金融', regex: '银行|Secrets', priority: 200, private: true },
  ],
  aiTitleMode: 'redacted',
  aiExcludeUncategorized: false,
  ...over,
})

test('golden: redacted daily context keeps private samples out, strips URL/email secrets, and is deterministic', () => {
  const a = buildAiContext({ samples: fixture(), date: '2026-12-18', settings: settings() })
  const b = buildAiContext({ samples: fixture(), date: '2026-12-18', settings: settings() })
  assert.deepEqual(a.payload, b.payload)
  const text = JSON.stringify(a.payload)
  assert.ok(!text.includes('token=abc'))
  assert.ok(!text.includes('user@example.com'))
  assert.ok(!text.includes('Secrets - user'))
  assert.ok(!text.includes('私有 > 金融'))
  assert.ok(!a.payload.apps.some((x) => x.app === 'chrome'))
  // Private bank samples are withheld; redacted texts carry no token/email.
  assert.ok(a.payload.coverage.exportedMinutes > 0)
  assert.ok(a.payload.privacy.withheldMinutes > 0)
  assert.equal(a.payload.privacy.titleMode, 'redacted')
})

test('golden: stats-only mode drops all titles and builds a finite, non-empty prompt', () => {
  const { payload } = buildAiContext({ samples: fixture(), date: '2026-12-18', settings: settings({ aiTitleMode: 'none' }) })
  const text = JSON.stringify(payload)
  assert.ok(!text.includes('report.js'))
  assert.ok(!text.includes('会议邀请'))
  assert.ok(!('title' in payload.topActivitySegments[0]))
  const prompt = buildPrompt(payload)
  assert.ok(prompt.length > 500)
  assert.ok(prompt.includes('2026-12-18'))
})

test('golden: aiExcludeUncategorized strictly shrinks exported time and removes unknown apps', () => {
  const keep = buildAiContext({ samples: fixture(), date: '2026-12-18', settings: settings({ aiExcludeUncategorized: false }) }).payload
  const cut = buildAiContext({ samples: fixture(), date: '2026-12-18', settings: settings({ aiExcludeUncategorized: true }) }).payload
  assert.ok(cut.coverage.exportedMinutes < keep.coverage.exportedMinutes)
  assert.ok(keep.apps.some((x) => x.app === 'Mystery'))
  assert.ok(!cut.apps.some((x) => x.app === 'Mystery'))
})

test('English report prompt keeps facts, privacy scope and untrusted-data boundary', () => {
  const { payload } = buildAiContext({ samples: fixture(), date: '2026-12-18', settings: settings() })
  const en = buildPrompt(payload, { lang: 'en' })
  assert.match(en, /pragmatic personal productivity coach/)
  assert.match(en, /UNTRUSTED DATA/)
  assert.match(en, /privacy\.titleMode/)
  assert.match(en, /2026-12-18/)
  assert.ok(!en.includes('请基于这些事实写一份简短的中文日报'))
})

test('English Markdown renderer renders English headings, labels and footer', () => {
  const { payload } = buildAiContext({ samples: fixture(), date: '2026-12-18', settings: settings() })
  const md = renderMarkdown('2026-12-18', {
    summary: 'Focused morning.', focusBlocks: [{ period: '09:00–10:00', app: 'Code', minutes: 60, note: 'deep work' }],
    distractions: [], suggestions: [{ title: 'Take a break', detail: 'Walk 5 min', evidence: '09:50 Code' }],
    tomorrowExperiment: 'Try 25-minute blocks',
  }, { generatedAt: Date.now(), model: 'mock' }, payload, { lang: 'en' })
  assert.ok(md.startsWith('# DayLens Daily Report · 2026-12-18'))
  assert.match(md, /## Overview/)
  assert.match(md, /## Focus blocks/)
  assert.match(md, /## Suggestions/)
  assert.match(md, /Evidence: 09:50 Code/)
  assert.match(md, /## One experiment for tomorrow/)
  assert.match(md, /## Data overview/)
  assert.match(md, /\| App \| Duration \| Share \|/)
  assert.match(md, /raw records stay on this device/)
  assert.ok(!/[\u4e00-\u9fff]/.test(md.replace(payload.date, '')))
  // default remains Chinese for backward compatibility
  const zh = renderMarkdown('2026-12-18', { summary: 'x', suggestions: [] }, {}, null)
  assert.ok(zh.startsWith('# 时镜日报 · 2026-12-18'))
})
