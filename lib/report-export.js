/** Local report export helpers: Markdown bundle and spreadsheet-safe CSV summary. */

export function csvCell(value) {
  let s = String(value == null ? '' : value).replace(/\r\n?/g, '\n')
  // Guard against spreadsheet formula injection when opened in Excel/WPS.
  if (/^[\s]*[=+\-@\t\r]/.test(s)) s = "'" + s
  s = s.replace(/"/g, '""')
  return '"' + s + '"'
}

function oneLine(value, max = 4000) {
  return String(value == null ? '' : value).replace(/[\r\n]+/g, ' ').trim().slice(0, max)
}

export function buildReportsCsv(entries) {
  const rows = ['date,summary,focus_blocks,suggestions,tomorrow_experiment']
  for (const entry of Array.isArray(entries) ? entries : []) {
    const report = (entry && entry.report) || {}
    const focus = Array.isArray(report.focusBlocks)
      ? report.focusBlocks.map((b) => [b.period, b.app, b.note].filter(Boolean).join(' ')).join(' | ')
      : ''
    const suggestions = Array.isArray(report.suggestions)
      ? report.suggestions.map((s) => [s.title, s.detail, s.evidence].filter(Boolean).join(' — ')).join(' | ')
      : ''
    rows.push([entry.date, report.summary || '', focus, suggestions, report.tomorrowExperiment || ''].map((v) => csvCell(oneLine(v))).join(','))
  }
  return '\uFEFF' + rows.join('\r\n') + '\r\n'
}

export function buildReportsMarkdown(entries, { now = Date.now() } = {}) {
  const list = Array.isArray(entries) ? entries : []
  const lines = ['# 时镜 · 日报导出', '', `> 导出时间：${new Date(now).toISOString()} · 共 ${list.length} 份 · 仅本机生成，不含原始采样`, '']
  for (const entry of list) {
    const date = entry.date || 'unknown'
    const md = String((entry && entry.markdown) || '').trim()
    if (md) {
      lines.push(`## ${date}`, '', md.replace(/^##\s+/, '').trim(), '')
    } else {
      const report = (entry && entry.report) || {}
      lines.push(`## ${date}`, '', String(report.summary || '').trim(), '')
      for (const s of Array.isArray(report.suggestions) ? report.suggestions : []) {
        lines.push(`- **${oneLine(s.title, 200)}** ${oneLine(s.detail, 1000)}${s.evidence ? '（' + oneLine(s.evidence, 500) + '）' : ''}`)
      }
      lines.push('')
    }
  }
  return lines.join('\n').replace(/\n{4,}/g, '\n\n\n').trimEnd() + '\n'
}
