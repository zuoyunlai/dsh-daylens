/* dsh-habit Client half: right-sidebar "电脑习惯" panel. No build step; loaded by the DSH client module loader. */
window.__ModuleLoader__.load({
  id: 'dsh-habit',
  factory(require) {
    'use strict'
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback, useRef } = React

    const API = '/dsh-habit/api'
    const C = {
      primary: 'var(--dsw-alias-label-primary)',
      secondary: 'var(--dsw-alias-label-secondary, var(--dsw-alias-label-tertiary))',
      tertiary: 'var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary))',
      brand: 'var(--dsw-alias-brand-primary)',
      border: 'var(--dsw-alias-border-l1)',
      borderStrong: 'var(--dsw-alias-border-l2)',
      layer1: 'var(--dsw-alias-bg-layer-1)',
      layer2: 'var(--dsw-alias-bg-layer-2)',
      error: 'var(--dsw-alias-label-error, #d9534f)',
      warn: 'var(--dsw-alias-state-warn-primary, #b7791f)',
      onBrand: 'var(--dsw-alias-label-on-color, #ffffff)',
      radius: 'var(--dsw-radius-md, 8px)',
    }

    function HabitIcon(props) {
      const size = (props && props.size) || 16
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, style: { display: 'block', flexShrink: 0 } },
        h('rect', { x: 3.2, y: 13.2, width: 2.6, height: 6.2, rx: 1, fill: 'currentColor', opacity: 0.65 }),
        h('rect', { x: 7.6, y: 10, width: 2.6, height: 9.4, rx: 1, fill: 'currentColor', opacity: 0.8 }),
        h('rect', { x: 12, y: 6.4, width: 2.6, height: 13, rx: 1, fill: 'currentColor' }),
        h('rect', { x: 16.4, y: 11, width: 2.6, height: 8.4, rx: 1, fill: 'currentColor', opacity: 0.75 }),
        h('path', { d: 'M2.6 6.2h4.2l1.8-2.6 2.4 5.6 2-3.6h6.8', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      )
    }

    function RefreshIcon() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, style: { display: 'block' } },
        h('path', { d: 'M20 11a8 8 0 1 0-2.3 6.3', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', fill: 'none' }),
        h('path', { d: 'M20 4v7h-7', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' }),
      )
    }

    async function request(path, options) {
      let response
      try {
        response = await fetch(API + path, Object.assign({ cache: 'no-store' }, options || {}))
      } catch (e) {
        throw new Error('无法连接插件后端：' + ((e && e.message) || e))
      }
      let body = null
      try { body = await response.json() } catch (e) { body = null }
      if (!response.ok || (body && body.ok === false)) {
        throw new Error((body && body.error) || ('HTTP ' + response.status))
      }
      return body
    }
    function getOverview(date) {
      return request('/overview' + (date ? '?date=' + encodeURIComponent(date) : ''))
    }
    function postJson(path, body) {
      return request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) })
    }

    function fmtDur(ms) {
      const totalSec = Math.max(0, Math.round((Number(ms) || 0) / 1000))
      if (totalSec < 60) return totalSec + ' 秒'
      const totalMin = Math.round(totalSec / 60)
      const hh = Math.floor(totalMin / 60)
      const mm = totalMin % 60
      if (hh === 0) return mm + ' 分钟'
      return mm === 0 ? hh + ' 小时' : hh + ' 小时 ' + mm + ' 分'
    }
    function fmtClock(ms) {
      if (!ms) return ''
      const d = new Date(ms)
      return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
    }
    function addDayKey(key, delta) {
      const p = String(key).split('-').map(Number)
      const d = new Date(p[0], p[1] - 1, p[2] + delta)
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    }
    function splitLines(text) {
      return String(text || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    }
    function parseJsonArrayText(text, label) {
      let value
      try { value = JSON.parse(String(text || '[]')) } catch (e) {
        throw new Error(label + ' JSON 解析失败：' + ((e && e.message) || e))
      }
      if (!Array.isArray(value)) throw new Error(label + ' 必须是 JSON 数组')
      return value
    }
    function pickDraft(settings) {
      const s = settings || {}
      return {
        enabled: s.enabled !== false,
        autoStart: s.autoStart !== false,
        autoAnalyze: s.autoAnalyze !== false,
        analysisTime: s.analysisTime || '22:00',
        redactLocalReports: s.redactLocalReports !== false,
        excludeAppsText: (Array.isArray(s.excludeApps) ? s.excludeApps : []).join('\n'),
        excludeTitleKeywordsText: (Array.isArray(s.excludeTitleKeywords) ? s.excludeTitleKeywords : []).join('\n'),
        aiTitleMode: s.aiTitleMode === 'none' ? 'none' : 'redacted',
        aiExcludeUncategorized: s.aiExcludeUncategorized === true,
        categoriesText: JSON.stringify(Array.isArray(s.categories) ? s.categories : [], null, 2),
        privacyRulesText: JSON.stringify(Array.isArray(s.privacyRules) ? s.privacyRules : [], null, 2),
      }
    }
    function collectorStatus(ov) {
      const c = ov.collector || {}
      const s = ov.settings || {}
      if (s.enabled === false) return { text: '已暂停', tone: 'muted' }
      if (!c.supported) return { text: '仅支持 Windows', tone: 'warn' }
      if (c.alive) return { text: '采集中', tone: 'ok' }
      if (c.sync && c.sync.ok === false) return { text: '采集器未启动', tone: 'error' }
      if (c.sync && c.sync.starting) return { text: '启动中…', tone: 'muted' }
      return { text: '等待心跳', tone: 'muted' }
    }
    function collectorDetail(ov) {
      const c = ov.collector || {}
      if (!c.supported) return '采集器目前只支持 Windows 桌面端。'
      if (ov.settings.enabled === false) return '采集已暂停：采集器已停止，开机自启已移除。'
      const bits = []
      if (c.alive) {
        bits.push('采集器运行中')
        if (Number.isFinite(c.heartbeatAgeMs)) bits.push('心跳 ' + Math.max(0, Math.round(c.heartbeatAgeMs / 1000)) + ' 秒前')
      } else if (c.sync && c.sync.ok === false) {
        bits.push('采集器未运行')
      } else {
        bits.push('采集器启动中')
      }
      bits.push(c.autostart ? '开机自启已开启' : '开机自启已关闭')
      return bits.join(' · ')
    }

    const S = {
      root: { height: '100%', overflowY: 'auto', overflowX: 'hidden', padding: '12px 14px 28px', boxSizing: 'border-box', fontSize: 12.5, lineHeight: 1.55, color: C.primary, display: 'flex', flexDirection: 'column', gap: 14 },
      row: { display: 'flex', alignItems: 'center', gap: 8 },
      between: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
      title: { margin: 0, fontSize: 15, fontWeight: 650, letterSpacing: 0.2 },
      secTitle: { fontSize: 11.5, fontWeight: 650, color: C.secondary, letterSpacing: 0.6, textTransform: 'uppercase' },
      muted: { color: C.secondary },
      faint: { color: C.tertiary, fontSize: 11.5 },
      card: { background: C.layer1, border: '1px solid ' + C.border, borderRadius: C.radius, padding: '10px 11px' },
      btn: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '4px 10px', fontSize: 12, lineHeight: 1.6, borderRadius: 7, border: '1px solid ' + C.borderStrong, background: 'transparent', color: C.primary, cursor: 'pointer', whiteSpace: 'nowrap' },
      btnPrimary: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '4px 11px', fontSize: 12, lineHeight: 1.6, borderRadius: 7, border: '1px solid transparent', background: C.brand, color: C.onBrand, cursor: 'pointer', whiteSpace: 'nowrap', fontWeight: 600 },
      btnDisabled: { opacity: 0.45, cursor: 'not-allowed' },
      iconBtn: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, borderRadius: 6, border: '1px solid ' + C.border, background: 'transparent', color: C.primary, cursor: 'pointer', padding: 0, flexShrink: 0 },
      select: { flex: 1, minWidth: 0, padding: '3px 8px', fontSize: 12, lineHeight: 1.6, borderRadius: 7, border: '1px solid ' + C.borderStrong, background: 'transparent', color: C.primary, colorScheme: 'inherit' },
      input: { padding: '3px 8px', fontSize: 12, lineHeight: 1.6, borderRadius: 7, border: '1px solid ' + C.borderStrong, background: 'transparent', color: C.primary, colorScheme: 'inherit', fontFamily: 'inherit' },
      textarea: { width: '100%', boxSizing: 'border-box', padding: '6px 8px', fontSize: 12, lineHeight: 1.5, borderRadius: 7, border: '1px solid ' + C.borderStrong, background: 'transparent', color: C.primary, resize: 'vertical', fontFamily: 'inherit' },
      checkRow: { display: 'flex', alignItems: 'flex-start', gap: 7, cursor: 'pointer', fontSize: 12 },
      checkbox: { marginTop: 3, accentColor: C.brand, flexShrink: 0 },
      linkBtn: { border: 'none', background: 'transparent', color: C.brand, cursor: 'pointer', fontSize: 12, padding: '2px 0' },
      bannerError: { border: '1px solid ' + C.error, color: C.error, borderRadius: C.radius, padding: '6px 9px', fontSize: 12, wordBreak: 'break-word' },
      bannerOk: { border: '1px solid ' + C.border, background: C.layer1, color: C.primary, borderRadius: C.radius, padding: '6px 9px', fontSize: 12, wordBreak: 'break-word' },
    }

    function Button(props) {
      const primary = props.variant === 'primary'
      const style = Object.assign({}, primary ? S.btnPrimary : S.btn, props.disabled ? S.btnDisabled : null, props.style || null)
      return h('button', { type: 'button', style, onClick: props.onClick, disabled: Boolean(props.disabled), title: props.title }, props.children)
    }

    function Section(props) {
      return h('section', { style: { display: 'flex', flexDirection: 'column', gap: 7, minWidth: 0 } },
        h('div', { style: S.between },
          h('span', { style: S.secTitle }, props.title),
          props.right ? h('div', { style: S.row }, props.right) : null,
        ),
        props.children,
      )
    }

    function StatCard(props) {
      return h('div', { style: Object.assign({}, S.card, { padding: '8px 10px', minWidth: 0 }) },
        h('div', { style: { fontSize: 11.5, color: C.secondary } }, props.label),
        h('div', { style: { fontSize: 15, fontWeight: 650, marginTop: 1, lineHeight: 1.35, whiteSpace: 'nowrap' } }, props.value),
        props.sub ? h('div', { style: { fontSize: 11, color: C.tertiary, marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: props.sub }, props.sub) : null,
      )
    }

    function AppRows(props) {
      const apps = (props.apps || []).slice(0, 8)
      if (apps.length === 0) return h('div', { style: S.faint }, '还没有应用记录。')
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 7 } }, apps.map((a) => {
        const pct = Math.max(0, Math.min(100, Math.round((a.share || 0) * 100)))
        return h('div', { key: 'app-' + a.app, style: { display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 } },
          h('div', { style: S.between },
            h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }, title: a.app }, a.app),
            h('span', { style: { color: C.secondary, flexShrink: 0, marginLeft: 8, fontVariantNumeric: 'tabular-nums' } }, fmtDur(a.activeMs) + ' · ' + pct + '%'),
          ),
          h('div', { style: { height: 4, borderRadius: 999, background: C.border, overflow: 'hidden' } },
            h('div', { style: { width: Math.max(2, pct) + '%', height: '100%', background: C.brand, borderRadius: 999, opacity: 0.85 } }),
          ),
        )
      }))
    }

    function CategoryRows(props) {
      const list = (props.categories || []).slice(0, 8)
      if (list.length === 0) return h('div', { style: S.faint }, '还没有分类统计。')
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 7 } }, list.map((cat) => {
        const pct = Math.max(0, Math.min(100, Math.round((cat.share || 0) * 100)))
        return h('div', { key: 'cat-' + cat.name, style: { display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 } },
          h('div', { style: S.between },
            h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }, title: cat.name },
              cat.name,
              cat.private ? h('span', { style: { marginLeft: 6, fontSize: 10.5, color: C.warn, border: '1px solid ' + C.border, borderRadius: 999, padding: '0 5px' } }, '私有 · 不进 AI') : null,
              cat.uncategorized ? h('span', { style: { marginLeft: 6, fontSize: 10.5, color: C.tertiary } }, '可在设置里加规则') : null,
            ),
            h('span', { style: { color: C.secondary, flexShrink: 0, marginLeft: 8, fontVariantNumeric: 'tabular-nums' } }, fmtDur(cat.activeMs) + ' · ' + pct + '%'),
          ),
          h('div', { style: { height: 4, borderRadius: 999, background: C.border, overflow: 'hidden' } },
            h('div', { style: { width: Math.max(2, pct) + '%', height: '100%', background: cat.private ? C.warn : C.brand, borderRadius: 999, opacity: 0.8 } }),
          ),
        )
      }))
    }

    function TimelineRows(props) {
      const segs = (props.segments || []).slice().sort((a, b) => a.start - b.start)
      if (segs.length === 0) return h('div', { style: S.faint }, '这一天还没有主要活动片段。')
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } }, segs.map((s, i) => h('div', { key: 'seg-' + s.start + '-' + i, style: { display: 'flex', gap: 8, minWidth: 0 } },
        h('div', { style: { width: 86, flexShrink: 0, color: C.secondary, fontVariantNumeric: 'tabular-nums', fontSize: 11.5, paddingTop: 1 } }, s.period),
        h('div', { style: { minWidth: 0, flex: 1 } },
          h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: 8 } },
            h('span', { style: { fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, s.app),
            h('span', { style: { color: C.secondary, flexShrink: 0, fontVariantNumeric: 'tabular-nums' } }, fmtDur(s.activeMs)),
          ),
          s.title ? h('div', { style: { color: C.tertiary, fontSize: 11.5, wordBreak: 'break-word', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }, title: s.title }, s.title) : null,
        ),
      )))
    }

    function ReportBlock(props) {
      const data = props.data
      const rep = data.report.report || {}
      const meta = data.report.meta || rep.meta || {}
      const suggestions = Array.isArray(rep.suggestions) ? rep.suggestions : []
      const focus = Array.isArray(rep.focusBlocks) ? rep.focusBlocks : []
      const distractions = Array.isArray(rep.distractions) ? rep.distractions : []
      const detailsOpen = props.detailsOpen
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
        h('div', { style: { fontSize: 12.5, lineHeight: 1.65, whiteSpace: 'pre-wrap', wordBreak: 'break-word' } }, rep.summary || ''),
        suggestions.map((s, i) => h('div', { key: 'sug-' + i, style: Object.assign({}, S.card, { display: 'flex', flexDirection: 'column', gap: 4 }) },
          h('div', { style: { display: 'flex', gap: 7, alignItems: 'flex-start' } },
            h('span', { style: { flexShrink: 0, width: 18, height: 18, borderRadius: 999, background: C.brand, color: C.onBrand, fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginTop: 1 } }, String(i + 1)),
            h('span', { style: { fontWeight: 650, fontSize: 13, lineHeight: 1.45, wordBreak: 'break-word' } }, s.title || ''),
          ),
          h('div', { style: { whiteSpace: 'pre-wrap', wordBreak: 'break-word' } }, s.detail || ''),
          s.evidence ? h('div', { style: { fontSize: 11.5, color: C.secondary, background: C.layer2, borderRadius: 6, padding: '4px 7px', wordBreak: 'break-word' } }, '证据：' + s.evidence) : null,
        )),
        rep.tomorrowExperiment ? h('div', { style: { borderLeft: '3px solid ' + C.brand, background: C.layer1, borderRadius: '0 6px 6px 0', padding: '7px 10px' } },
          h('div', { style: { fontSize: 11.5, fontWeight: 650, color: C.secondary, marginBottom: 2 } }, '明天试一件事'),
          h('div', { style: { whiteSpace: 'pre-wrap', wordBreak: 'break-word' } }, rep.tomorrowExperiment),
        ) : null,
        (focus.length > 0 || distractions.length > 0 || data.report.markdown) ? h('details', { open: Boolean(detailsOpen), onToggle: props.onToggleDetails, style: { fontSize: 12 } },
          h('summary', { style: { cursor: 'pointer', color: C.secondary, fontSize: 12 } }, '专注时段、干扰与完整日报'),
          h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 } },
            focus.length > 0 ? h('div', null,
              h('div', { style: { fontSize: 11.5, fontWeight: 650, color: C.secondary, marginBottom: 3 } }, '专注时段'),
              focus.map((b, i) => h('div', { key: 'fb-' + i, style: { marginBottom: 3, wordBreak: 'break-word' } },
                h('span', { style: { fontVariantNumeric: 'tabular-nums' } }, b.period || '—'), ' · ', b.app || '—', b.minutes ? '（' + b.minutes + ' 分钟）' : '', b.note ? ' — ' + b.note : '')),
            ) : null,
            distractions.length > 0 ? h('div', null,
              h('div', { style: { fontSize: 11.5, fontWeight: 650, color: C.secondary, marginBottom: 3 } }, '干扰与碎片'),
              distractions.map((d, i) => h('div', { key: 'ds-' + i, style: { marginBottom: 4, wordBreak: 'break-word' } },
                h('span', { style: { fontWeight: 600 } }, d.title || '—'), '：', d.evidence || '', d.impact ? ' → ' + d.impact : '')),
            ) : null,
            data.report.markdown ? h('details', { style: { marginTop: 2 } },
              h('summary', { style: { cursor: 'pointer', color: C.secondary, fontSize: 12 } }, 'Markdown 原文'),
              h('pre', { style: { whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontFamily: 'var(--dsw-font-markdown-code-font-family, ui-monospace, monospace)', fontSize: 11.5, lineHeight: 1.55, background: C.layer2, borderRadius: 6, padding: '8px 9px', margin: '6px 0 0', maxHeight: 320, overflowY: 'auto' } }, data.report.markdown),
            ) : null,
          ),
        ) : null,
        h('div', { style: Object.assign({}, S.between, { flexWrap: 'wrap' }) },
          h('span', { style: S.faint }, [meta.generatedAt ? '生成于 ' + fmtClock(meta.generatedAt) : '', meta.model ? '模型 ' + meta.model : ''].filter(Boolean).join(' · ')),
          data.report.markdown ? h(Button, { onClick: props.onCopy, style: { padding: '2px 8px', fontSize: 11.5 } }, props.copied ? '已复制' : '复制 Markdown') : null,
        ),
      )
    }

    function Panel() {
      const [selectedDate, setSelectedDate] = useState(null)
      const [data, setData] = useState(null)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState('')
      const [actionError, setActionError] = useState('')
      const [notice, setNotice] = useState('')
      const [analyzing, setAnalyzing] = useState(false)
      const [saving, setSaving] = useState(false)
      const [draft, setDraft] = useState(null)
      const [copied, setCopied] = useState(false)
      const [detailsOpen, setDetailsOpen] = useState(false)
      const [preview, setPreview] = useState(null)
      const [previewLoading, setPreviewLoading] = useState(false)
      const [previewError, setPreviewError] = useState('')
      const dateRef = useRef(null)
      const loadedOnceRef = useRef(false)
      dateRef.current = selectedDate

      const load = useCallback(async (date, keepDate) => {
        try {
          const res = await getOverview(date || undefined)
          setData(res)
          setLoadError('')
          if (!keepDate) setSelectedDate(res.date)
          loadedOnceRef.current = true
        } catch (e) {
          setLoadError(String((e && e.message) || e))
        } finally {
          setLoading(false)
        }
      }, [])

      useEffect(() => { void load(null) }, [load])
      useEffect(() => {
        if (!selectedDate) return
        if (data && data.date === selectedDate && loadedOnceRef.current) {
          // initial load already returned this date; avoid a duplicate immediate request
          loadedOnceRef.current = false
          return
        }
        void load(selectedDate, true)
      }, [selectedDate, load])
      useEffect(() => {
        if (data && draft === null) setDraft(pickDraft(data.settings))
      }, [data, draft])
      useEffect(() => {
        const t = setInterval(() => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
          if (!analyzing && !saving) void load(dateRef.current || undefined, true)
        }, 15000)
        return () => clearInterval(t)
      }, [load, analyzing, saving])
      const activeDateKey = data ? data.date : ''
      useEffect(() => {
        setPreview(null)
        setPreviewError('')
      }, [activeDateKey])

      const flash = useCallback((msg) => {
        setNotice(msg)
        setActionError('')
      }, [])

      async function handleAnalyze() {
        if (!data || analyzing) return
        setAnalyzing(true); setActionError(''); setNotice('')
        try {
          await postJson('/analyze', { date: data.date, force: true })
          flash('日报已生成')
          await load(data.date, true)
        } catch (e) {
          setActionError(String((e && e.message) || e))
          await load(data.date, true)
        } finally {
          setAnalyzing(false)
        }
      }

      async function handleSaveSettings() {
        if (!draft || saving) return
        setSaving(true); setActionError(''); setNotice('')
        try {
          const res = await postJson('/settings', {
            enabled: Boolean(draft.enabled),
            autoStart: Boolean(draft.autoStart),
            autoAnalyze: Boolean(draft.autoAnalyze),
            analysisTime: draft.analysisTime,
            redactLocalReports: Boolean(draft.redactLocalReports),
            excludeApps: splitLines(draft.excludeAppsText),
            excludeTitleKeywords: splitLines(draft.excludeTitleKeywordsText),
            categories: parseJsonArrayText(draft.categoriesText, '分类规则'),
            privacyRules: parseJsonArrayText(draft.privacyRulesText, '隐私规则'),
            aiTitleMode: draft.aiTitleMode,
            aiExcludeUncategorized: Boolean(draft.aiExcludeUncategorized),
          })
          setDraft(pickDraft(res.settings))
          setPreview(null)
          flash(res.settings.enabled ? '设置已保存，采集已开启' : '设置已保存，采集已暂停')
          await load(data ? data.date : undefined, true)
        } catch (e) {
          setActionError(String((e && e.message) || e))
          try { await load(data ? data.date : undefined, true) } catch (ignore) { /* ignore */ }
        } finally {
          setSaving(false)
        }
      }

      async function loadPreview() {
        if (!data || previewLoading) return
        setPreviewLoading(true); setPreviewError('')
        try {
          const res = await request('/preview?date=' + encodeURIComponent(data.date))
          setPreview(res)
        } catch (e) {
          setPreview(null)
          setPreviewError(String((e && e.message) || e))
        } finally {
          setPreviewLoading(false)
        }
      }

      async function handleCopy() {
        try {
          const md = data && data.report && data.report.markdown
          if (!md) return
          if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(md)
          else throw new Error('clipboard unavailable')
          setCopied(true)
          setTimeout(() => setCopied(false), 1600)
        } catch (e) {
          setActionError('复制失败：' + String((e && e.message) || e))
        }
      }

      if (!data) {
        return h('div', { style: S.root },
          h('div', { style: S.row }, h(HabitIcon, { size: 18 }), h('h2', { style: S.title }, '电脑习惯')),
          loadError ? h('div', { style: S.bannerError }, loadError) : h('div', { style: S.faint }, loading ? '读取中…' : '暂无数据'),
          loadError ? h('div', null, h(Button, { onClick: () => { setLoading(true); void load(null) } }, '重试')) : null,
        )
      }

      const agg = data.aggregation || {}
      const settings = data.settings || {}
      const reportData = data.report
      const analysis = data.analysis || {}
      const status = collectorStatus(data)
      const dates = Array.isArray(data.dates) && data.dates.length ? data.dates : [data.today]
      const liveError = analysis.status === 'error' && analysis.error ? analysis.error : ''
      const hasEnough = Number(agg.activeMs) >= 60000
      const applyDraft = (patch) => setDraft(Object.assign({}, draft, patch))
      const settingsDirty = draft && JSON.stringify(draft) !== JSON.stringify(pickDraft(settings))
      const diag = data.diagnostics || {}

      return h('div', { style: S.root },
        // Header
        h('div', { style: S.between },
          h('div', { style: S.row }, h('span', { style: { color: C.brand } }, h(HabitIcon, { size: 19 })), h('h2', { style: S.title }, '电脑习惯')),
          h('div', { style: S.row },
            h('span', {
              style: {
                fontSize: 11, padding: '1px 7px', borderRadius: 999, border: '1px solid ' + (status.tone === 'error' ? C.error : status.tone === 'warn' ? C.warn : C.border),
                color: status.tone === 'error' ? C.error : status.tone === 'warn' ? C.warn : C.secondary, whiteSpace: 'nowrap',
              },
            }, status.text),
            h('button', { type: 'button', title: '刷新', style: S.iconBtn, onClick: () => { setActionError(''); void load(data.date, true) } }, h(RefreshIcon)),
          ),
        ),
        // Date bar
        h('div', { style: S.row },
          h('button', { type: 'button', style: S.iconBtn, title: '前一天', onClick: () => { setNotice(''); setActionError(''); setSelectedDate(addDayKey(data.date, -1)) } }, '‹'),
          h('select', { style: S.select, value: data.date, 'aria-label': '选择日期', onChange: (e) => { setNotice(''); setActionError(''); setSelectedDate(e.target.value) } },
            dates.map((d) => h('option', { key: d, value: d }, d === data.today ? '今天 · ' + d.slice(5) : d)),
          ),
          h('button', { type: 'button', style: Object.assign({}, S.iconBtn, data.date >= data.today ? S.btnDisabled : null), title: '后一天', disabled: data.date >= data.today, onClick: () => { setNotice(''); setActionError(''); setSelectedDate(addDayKey(data.date, 1)) } }, '›'),
          data.date !== data.today ? h('button', { type: 'button', style: S.linkBtn, onClick: () => { setNotice(''); setActionError(''); setSelectedDate(data.today) } }, '回到今天') : null,
        ),
        loadError ? h('div', { style: S.bannerError }, '刷新失败：' + loadError) : null,
        actionError ? h('div', { style: S.bannerError }, actionError) : null,
        notice ? h('div', { style: S.bannerOk }, notice) : null,

        // Stats
        h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 } },
          h(StatCard, { label: '活跃时长', value: fmtDur(agg.activeMs) }),
          h(StatCard, { label: '应用切换', value: (agg.switches || 0) + ' 次', sub: agg.averageBlockMs ? '平均连续 ' + fmtDur(agg.averageBlockMs) : null }),
          h(StatCard, { label: '空闲 / 离开', value: fmtDur(agg.idleMs) }),
          h(StatCard, { label: '最长专注', value: agg.focusBlocks && agg.focusBlocks[0] ? fmtDur(agg.focusBlocks[0].activeMs) : '—', sub: agg.focusBlocks && agg.focusBlocks[0] ? agg.focusBlocks[0].app + ' ' + agg.focusBlocks[0].period : null }),
        ),

        // AI report
        h(Section, {
          title: 'AI 日报与建议',
          right: h(Button, {
            variant: 'primary',
            onClick: handleAnalyze,
            disabled: analyzing || !hasEnough,
            title: hasEnough ? '' : '这一天的活跃记录不足 1 分钟，无法分析',
          }, analyzing ? '分析中…' : reportData ? '重新分析' : '立即分析'),
        },
          analyzing ? h('div', { style: { fontSize: 12, color: C.secondary } }, '模型正在阅读这一天的统计上下文（按你的隐私设置生成），通常需要几十秒…') : null,
          !analyzing && !reportData ? (
            liveError
              ? h('div', { style: Object.assign({}, S.bannerError, { display: 'flex', flexDirection: 'column', gap: 6 }) },
                  h('div', null, '自动/上次分析失败：' + liveError),
                  hasEnough ? h('div', null, h(Button, { onClick: handleAnalyze }, '重试分析')) : null,
                )
              : h('div', { style: Object.assign({}, S.card, { color: C.secondary, display: 'flex', flexDirection: 'column', gap: 3 }) },
                  h('div', null, hasEnough ? (data.date === data.today ? '今天还没有日报。' : '这一天还没有日报。') : '这一天还没有可分析的活跃记录。'),
                  h('div', { style: { fontSize: 11.5, color: C.tertiary } }, settings.autoAnalyze ? '每天 ' + settings.analysisTime + ' 自动生成；现在也可以点右上角“立即分析”。' : '自动分析已关闭；需要时点右上角“立即分析”。'),
                )
          ) : null,
          reportData && liveError ? h('div', { style: S.bannerError }, '重新分析失败，下面是上一次的日报：' + liveError) : null,
          reportData ? h(ReportBlock, { data, detailsOpen, onToggleDetails: (e) => setDetailsOpen(Boolean(e.currentTarget && e.currentTarget.open)), onCopy: handleCopy, copied }) : null,
          h('details', {
            style: { borderTop: '1px solid ' + C.border, paddingTop: 8, marginTop: 2 },
            onToggle: (e) => { if (e.currentTarget && e.currentTarget.open && !preview && !previewLoading) void loadPreview() },
          },
            h('summary', { style: { cursor: 'pointer', fontSize: 12, color: C.secondary } }, '查看将发送给 AI 的数据'),
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 } },
              previewLoading ? h('div', { style: S.faint }, '读取中…') : null,
              previewError ? h('div', { style: S.bannerError }, '预览失败：' + previewError) : null,
              preview ? h('div', null,
                h('div', { style: S.faint }, '日期 ' + preview.date + ' · 完整提示词共 ' + preview.chars + ' 字符（与「立即分析」使用同一个构建函数，预览不会调用模型）'),
                h('div', { style: { display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' } },
                  h(Button, { onClick: loadPreview, style: { padding: '2px 8px', fontSize: 11.5 } }, '重新读取预览'),
                ),
                h('pre', { style: { whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontFamily: 'var(--dsw-font-markdown-code-font-family, ui-monospace, monospace)', fontSize: 11, lineHeight: 1.5, background: C.layer2, borderRadius: 6, padding: '8px 9px', margin: '6px 0 0', maxHeight: 260, overflowY: 'auto' } }, JSON.stringify(preview.payload, null, 2)),
                h('details', { style: { marginTop: 4 } },
                  h('summary', { style: { cursor: 'pointer', color: C.secondary, fontSize: 11.5 } }, '完整提示词'),
                  h('pre', { style: { whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontFamily: 'var(--dsw-font-markdown-code-font-family, ui-monospace, monospace)', fontSize: 11, lineHeight: 1.5, background: C.layer2, borderRadius: 6, padding: '8px 9px', margin: '6px 0 0', maxHeight: 260, overflowY: 'auto' } }, preview.prompt || ''),
                ),
              ) : (!previewLoading && !previewError ? h('div', { style: S.faint }, '打开后自动读取；内容按当前隐私设置实时生成，不会调用模型。') : null),
            ),
          ),
        ),

        // Apps
        h(Section, { title: '应用时长排行' },
          hasEnough || (agg.apps && agg.apps.length) ? h(AppRows, { apps: agg.apps }) : h('div', { style: S.faint }, '这一天还没有应用记录。今天开启采集后，数据会出现在这里。'),
        ),

        // Categories
        h(Section, { title: '意图分类（本机规则）' },
          agg.categories && agg.categories.length ? h(CategoryRows, { categories: agg.categories }) : h('div', { style: S.faint }, '还没有分类统计。'),
          agg.categories && agg.categories.length ? h('div', { style: S.faint }, '按应用名/标题匹配本机规则；私有分类不会进入 AI。规则可在下方设置里改。') : null,
        ),

        // Timeline
        h(Section, { title: '主要活动片段' },
          h(TimelineRows, { segments: agg.topSegments || [] }),
          agg.topSegments && agg.topSegments.length ? h('div', { style: S.faint }, '按停留时长取前 12 段，标题仅显示在本机面板。') : null,
        ),

        // Collector line
        h('div', { style: { fontSize: 11.5, color: C.secondary, borderTop: '1px solid ' + C.border, paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 2 } },
          h('div', null, collectorDetail(data)),
          data.collector && data.collector.sync && data.collector.sync.ok === false ? h('div', { style: { color: C.error, wordBreak: 'break-word' } }, '采集器同步失败：' + (data.collector.sync.error || '')) : null,
        ),

        // Settings
        h('details', { style: { borderTop: '1px solid ' + C.border, paddingTop: 10 } },
          h('summary', { style: { cursor: 'pointer', fontSize: 12.5, fontWeight: 650, color: C.primary } }, '采集与隐私设置'),
          draft ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 } },
            h('label', { style: S.checkRow },
              h('input', { type: 'checkbox', style: S.checkbox, checked: Boolean(draft.enabled), onChange: (e) => applyDraft({ enabled: e.target.checked }) }),
              h('span', null, h('span', { style: { fontWeight: 600 } }, '开启采集'), h('span', { style: { color: C.secondary, display: 'block', fontSize: 11.5 } }, '关闭会停止后台采集器并移除开机自启；已记录的原始数据保留。')),
            ),
            h('label', { style: S.checkRow },
              h('input', { type: 'checkbox', style: S.checkbox, checked: Boolean(draft.autoStart), disabled: !draft.enabled, onChange: (e) => applyDraft({ autoStart: e.target.checked }) }),
              h('span', null, h('span', { style: { fontWeight: 600 } }, '开机自启采集器'), h('span', { style: { color: C.secondary, display: 'block', fontSize: 11.5 } }, 'Windows 登录后自动在后台采集（当前用户级，不请求管理员权限）。')),
            ),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
              h('label', { style: Object.assign({}, S.checkRow, { flex: 1, minWidth: 130 }) },
                h('input', { type: 'checkbox', style: S.checkbox, checked: Boolean(draft.autoAnalyze), onChange: (e) => applyDraft({ autoAnalyze: e.target.checked }) }),
                h('span', null, h('span', { style: { fontWeight: 600 } }, '每天自动生成日报'), h('span', { style: { color: C.secondary, display: 'block', fontSize: 11.5 } }, 'DSH 当时没开，会在下次启动补跑前一天。')),
              ),
              h('input', { type: 'time', value: draft.analysisTime, disabled: !draft.autoAnalyze, style: Object.assign({}, S.input, { width: 88, colorScheme: 'inherit' }), 'aria-label': '自动分析时间', onChange: (e) => applyDraft({ analysisTime: e.target.value || '22:00' }) }),
            ),
            h('label', { style: S.checkRow },
              h('input', { type: 'checkbox', style: S.checkbox, checked: Boolean(draft.redactLocalReports), onChange: (e) => applyDraft({ redactLocalReports: e.target.checked }) }),
              h('span', null, h('span', { style: { fontWeight: 600 } }, '本地日报也做脱敏'), h('span', { style: { color: C.secondary, display: 'block', fontSize: 11.5 } }, '日报 Markdown 也去掉 URL 参数、邮箱和长 Token。')),
            ),
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
              h('label', { style: { fontSize: 12, fontWeight: 600 } }, '发给 AI 的标题档位'),
              h('select', { style: Object.assign({}, S.select, { width: '100%' }), value: draft.aiTitleMode, onChange: (e) => applyDraft({ aiTitleMode: e.target.value }) },
                h('option', { value: 'redacted' }, '脱敏标题（默认：去 URL 参数、邮箱、长 Token）'),
                h('option', { value: 'none' }, '仅统计：不发送任何窗口标题'),
              ),
            ),
            h('label', { style: S.checkRow },
              h('input', { type: 'checkbox', style: S.checkbox, checked: Boolean(draft.aiExcludeUncategorized), onChange: (e) => applyDraft({ aiExcludeUncategorized: e.target.checked }) }),
              h('span', null, h('span', { style: { fontWeight: 600 } }, '未分类的活动也不进 AI'), h('span', { style: { color: C.secondary, display: 'block', fontSize: 11.5 } }, '勾选后，未命中任何分类规则的样本在送入 AI 前被剔除；本地面板仍可见。')),
            ),
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
              h('label', { style: { fontSize: 12, fontWeight: 600 } }, '分类规则（JSON 数组；name 用 > 分层，regex 忽略大小写匹配应用名或标题，priority 可省略，private: true 不进 AI）'),
              h('textarea', { rows: 10, style: Object.assign({}, S.textarea, { fontFamily: 'var(--dsw-font-markdown-code-font-family, ui-monospace, monospace)', fontSize: 11 }), value: draft.categoriesText, spellCheck: false, onChange: (e) => applyDraft({ categoriesText: e.target.value }) }),
              h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' } },
                h(Button, { onClick: () => applyDraft({ categoriesText: JSON.stringify(Array.isArray(data.defaultCategories) ? data.defaultCategories : [], null, 2) }), style: { padding: '2px 8px', fontSize: 11.5 } }, '恢复内置默认分类'),
                h('span', { style: S.faint }, '保存时校验正则；无效规则会被拒绝'),
              ),
            ),
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
              h('label', { style: { fontSize: 12, fontWeight: 600 } }, '排除的应用（每行一个进程名，忽略大小写与 .exe；命中不写入）'),
              h('textarea', { rows: 4, style: S.textarea, value: draft.excludeAppsText, spellCheck: false, onChange: (e) => applyDraft({ excludeAppsText: e.target.value }) }),
            ),
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
              h('label', { style: { fontSize: 12, fontWeight: 600 } }, '排除的窗口标题关键词（每行一个，子串匹配；命中不写入）'),
              h('textarea', { rows: 3, style: S.textarea, value: draft.excludeTitleKeywordsText, spellCheck: false, onChange: (e) => applyDraft({ excludeTitleKeywordsText: e.target.value }) }),
            ),
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
              h('label', { style: { fontSize: 12, fontWeight: 600 } }, '隐私规则（JSON 数组）：{ pattern, field: "app" | "title", action: "drop" | "redact", replacement? }'),
              h('textarea', { rows: 4, style: Object.assign({}, S.textarea, { fontFamily: 'var(--dsw-font-markdown-code-font-family, ui-monospace, monospace)', fontSize: 11 }), value: draft.privacyRulesText, spellCheck: false, onChange: (e) => applyDraft({ privacyRulesText: e.target.value }) }),
              h('span', { style: S.faint }, 'drop = 整条不记录；redact = 把命中的字段替换为 replacement（默认「已隐藏」）并保留应用/时长。示例：[{"pattern":"银行|网银","field":"title","action":"redact","replacement":"[已隐藏]"}]。新规则对采集即时生效，也会在读聚合时重新过滤旧原始数据；磁盘上的旧 JSONL 文件要等保留期轮转或手动清理才会消失。'),
            ),
            diag.initError || diag.tickError || diag.syncError ? h('div', { style: { fontSize: 11.5, color: C.warn, wordBreak: 'break-word' } },
              [diag.initError ? '初始化：' + diag.initError : '', diag.tickError ? '调度：' + diag.tickError : '', diag.syncError ? '采集器：' + diag.syncError : ''].filter(Boolean).join('；')) : null,
            diag.routeOk === false && diag.routeReason && diag.routeReason !== 'not-run' ? h('div', { style: { fontSize: 11.5, color: C.warn } }, '面板接口状态：' + diag.routeReason) : null,
            h('div', { style: S.row },
              h(Button, { variant: 'primary', onClick: handleSaveSettings, disabled: saving || !settingsDirty }, saving ? '保存中…' : '保存设置'),
              h(Button, { onClick: () => { setDraft(pickDraft(settings)); setActionError(''); setNotice('') }, disabled: saving || !settingsDirty }, '撤销修改'),
              settingsDirty ? h('span', { style: S.faint }, '有未保存的修改') : null,
            ),
            h('div', { style: { fontSize: 11.5, color: C.tertiary, lineHeight: 1.6 } },
              '所有原始记录只保存在这台电脑。不截屏、不记录按键、不读取剪贴板；生成日报时按上方「发给 AI 的标题档位」把聚合统计（以及脱敏标题或仅统计）交给 DSH 的模型服务；私有分类与勾选排除的未分类活动在送入 AI 前整体剔除。',
              data.dataDir ? h('div', { style: { marginTop: 3, wordBreak: 'break-all' } }, '数据目录：' + data.dataDir) : null,
            ),
          ) : h('div', { style: S.faint }, '读取中…'),
        ),
        diag.modelTarget === null && !reportData ? h('div', { style: { fontSize: 11, color: C.tertiary } }, '提示：生成日报需要先在 DSH 里选择可用的模型。') : null,
      )
    }

    class Boundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null } }
      static getDerivedStateFromError(error) { return { error } }
      render() {
        if (this.state.error) {
          return h('div', { style: { padding: 14, fontSize: 12, color: 'var(--dsw-alias-label-error, #d9534f)' } },
            '电脑习惯面板出错：' + String((this.state.error && this.state.error.message) || this.state.error),
            h('div', { style: { marginTop: 8 } }, h('button', { type: 'button', onClick: () => this.setState({ error: null }), style: S.btn }, '重试')),
          )
        }
        return this.props.children
      }
    }

    const Body = () => h(Boundary, null, h(Panel))
    const TAB_ID = 'dsh-habit'

    return {
      inject: ['slots', 'sidebarRightTabs', 'sidebarRight', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.inject(['sidebarRightTabs', 'sidebarRight'], (injected) => {
          const tabs = injected.get('sidebarRightTabs')
          if (!tabs || typeof tabs.register !== 'function') return
          const disposers = []
          try {
            disposers.push(tabs.register({
              id: TAB_ID,
              kind: TAB_ID,
              keepMounted: true,
              priority: 'extension',
              title: () => '电脑习惯',
              guide: [{ id: TAB_ID, order: 61, title: () => '电脑习惯', icon: HabitIcon }],
            }))
          } catch (error) {
            try { console.warn('[dsh-habit] tab registration failed:', (error && error.message) || error) } catch (ignore) { /* ignore */ }
            return
          }
          try {
            disposers.push(ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID }, Body)))
            disposers.push(ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: TAB_ID }, () =>
              h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } }, h(HabitIcon, { size: 16 }), h('span', { style: { fontSize: 12 } }, '电脑习惯')),
            )))
          } catch (error) {
            try { console.warn('[dsh-habit] slot registration failed:', (error && error.message) || error) } catch (ignore) { /* ignore */ }
          }
          return () => {
            for (const dispose of disposers) {
              try { if (typeof dispose === 'function') dispose() } catch (ignore) { /* ignore */ }
            }
          }
        }))
      },
    }
  },
})
