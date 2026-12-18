import test from 'node:test'
import assert from 'node:assert/strict'
import { buildReportsCsv, buildReportsMarkdown, csvCell } from '../lib/report-export.js'

test('reports CSV: headers, formula-injection guard, quoting and summary content', () => {
  const entries = [
    {
      date: '2026-12-18',
      report: {
        summary: '专注写代码，下午开会。',
        focusBlocks: [{ period: '09:00–11:00', app: 'Code', note: '功能开发' }],
        suggestions: [{ title: '=SUM(A1)', detail: '不要点击未知链接', evidence: '09:00–11:00 Code' }],
        tomorrowExperiment: '先写 25 分钟',
      },
    },
  ]
  const csv = buildReportsCsv(entries)
  assert.ok(csv.startsWith('\uFEFFdate,summary,focus_blocks,suggestions,tomorrow_experiment'))
  assert.ok(csv.includes('"2026-12-18"'))
  assert.ok(csv.includes("'=SUM(A1)"))
  assert.ok(!csv.includes('"=SUM(A1)"'))
  assert.equal(csvCell('a"b'), '"a""b"')
})

test('reports Markdown: deterministic bundle with front matter and per-day sections', () => {
  const md = buildReportsMarkdown([
    { date: '2026-12-17', markdown: '## 日报\n\n- 观察 A' },
    { date: '2026-12-18', report: { summary: '总结 B', suggestions: [{ title: '建议', detail: '细节', evidence: '证据' }] } },
  ], { now: Date.UTC(2026, 11, 18, 12, 0, 0) })
  assert.match(md, /^# 时镜 · 日报导出/)
  assert.match(md, /共 2 份/)
  assert.match(md, /2026-12-17/)
  assert.match(md, /观察 A/)
  assert.match(md, /2026-12-18/)
  assert.match(md, /总结 B/)
  assert.match(md, /建议/)
  assert.ok(md.endsWith('\n'))
})
