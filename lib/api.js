/** Host HTTP API for the panel (Node IncomingMessage/ServerResponse contract, loopback only). */
import {
  readSamples, listRawDates, listReportDates, readReport, readAnalysisState,
  readEffectiveSettings, writeEffectiveSnapshot, updateOverrides, validatePatch,
  readReminderState, queueToastRequest,
} from './store.js'
import { REMINDER_MESSAGES } from './reminders.js'
import { aggregateSamples } from './aggregate.js'
import { buildAiContext } from './ai-context.js'
import { buildPrompt } from './analyze.js'
import { DEFAULT_CATEGORIES } from './categories.js'
import { dayKey, isValidDate } from './dates.js'
import { statusSnapshot } from './collector-control.js'

export function httpError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

function sendJson(res, status, body) {
  const text = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(text),
  })
  res.end(text)
}

function isLoopbackAddress(address) {
  const value = String(address || '').toLowerCase().replace(/^::ffff:/, '')
  if (value === '::1' || value === 'localhost') return true
  if (!/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(value)) return false
  return value.split('.').every((part) => Number(part) <= 255)
}

function isLoopbackHost(host) {
  const value = String(host || '').trim().toLowerCase()
  if (!value) return false
  const name = value.startsWith('[') ? value.slice(1, value.indexOf(']')) : value.replace(/:\d+$/, '')
  return isLoopbackAddress(name)
}

function isLoopbackOrigin(origin) {
  try {
    const u = new URL(String(origin))
    return isLoopbackHost(u.host)
  } catch {
    return false
  }
}

/** Loopback + Host + Origin guard; writes additionally require a JSON content type. */
export function guardHabitRequest(req) {
  const method = String(req?.method || 'GET').toUpperCase()
  if (!['GET', 'HEAD', 'POST'].includes(method)) return { ok: false, status: 405, error: 'method not allowed' }
  const peer = req?.socket?.remoteAddress
  if (typeof peer === 'string' && peer.length > 0 && !isLoopbackAddress(peer)) return { ok: false, status: 403, error: 'unauthorized' }
  const host = req?.headers?.host
  if (typeof host === 'string' && host.length > 0 && !isLoopbackHost(host)) return { ok: false, status: 403, error: 'unauthorized' }
  const origin = req?.headers?.origin
  if (typeof origin === 'string' && origin.length > 0 && !isLoopbackOrigin(origin)) return { ok: false, status: 403, error: 'unauthorized' }
  if (method === 'POST') {
    const ct = String(req?.headers?.['content-type'] || '').toLowerCase()
    if (!ct.startsWith('application/json')) return { ok: false, status: 415, error: 'content-type must be application/json' }
  }
  return { ok: true }
}

function readBody(req, limit = 262144) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(httpError(413, 'request body too large'))
        try { req.destroy() } catch { /* ignore */ }
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8').trim()
      if (!text) return resolve({})
      try {
        const value = JSON.parse(text)
        if (!value || typeof value !== 'object' || Array.isArray(value)) return reject(httpError(400, 'body must be a JSON object'))
        resolve(value)
      } catch {
        reject(httpError(400, 'invalid JSON body'))
      }
    })
    req.on('error', (error) => reject(error))
  })
}

export function createHabitApi({ dataDir, getConfig, runAnalysis, reconcile, runtime = {} }) {
  async function overview(dateParam) {
    const config = getConfig?.() || {}
    const { settings } = await readEffectiveSettings(dataDir, config)
    const now = Date.now()
    const today = dayKey(now)
    const date = isValidDate(dateParam) ? dateParam : today
    const [samples, rawDates, reportDates, reportData, analysisMap, collector, reminderState] = await Promise.all([
      readSamples(dataDir, date),
      listRawDates(dataDir),
      listReportDates(dataDir),
      readReport(dataDir, date),
      readAnalysisState(dataDir),
      statusSnapshot(dataDir, settings),
      readReminderState(dataDir),
    ])
    const aggregation = aggregateSamples(samples, { date, settings, sampleIntervalMs: settings.sampleIntervalMs })
    const running = Boolean(runtime.running && runtime.running.has(date))
    let analysis = analysisMap[date] || null
    if (analysis && analysis.status === 'running' && !running) {
      analysis = { ...analysis, status: 'error', error: '上次分析被中断，请重新分析' }
    }
    const dates = [...new Set([today, ...rawDates, ...reportDates])].filter(isValidDate).sort().reverse().slice(0, 90)
    let modelTarget = null
    try { modelTarget = runtime.resolveTarget ? runtime.resolveTarget() : null } catch { modelTarget = null }
    return {
      ok: true,
      now,
      today,
      date,
      dataDir,
      settings,
      aggregation,
      report: reportData,
      analysis: { ...(analysis || {}), running },
      dates,
      defaultCategories: DEFAULT_CATEGORIES,
      collector: {
        ...collector,
        sync: runtime.collectorSync || null,
      },
      reminderState,
      diagnostics: {
        initError: runtime.initError || '',
        tickError: runtime.tickError || '',
        syncError: runtime.syncError || '',
        routeOk: Boolean(runtime.routeReport?.ok),
        routeReason: runtime.routeReport?.reason || '',
        modelTarget: modelTarget ? `${modelTarget.provider}/${modelTarget.model}` : null,
      },
    }
  }

  async function updateSettings(patch) {
    const check = validatePatch(patch)
    if (!check.ok) throw httpError(400, check.error)
    const res = await updateOverrides(dataDir, check.value)
    if (!res.ok) throw httpError(400, res.error || 'invalid settings')
    const config = getConfig?.() || {}
    const { settings } = await writeEffectiveSnapshot(dataDir, config)
    if (typeof reconcile === 'function') await reconcile()
    const collector = await statusSnapshot(dataDir, settings)
    return { ok: true, settings, collector: { ...collector, sync: runtime.collectorSync || null } }
  }

  async function analyze({ date, force } = {}) {
    const d = isValidDate(date) ? date : dayKey()
    const report = await runAnalysis(d, { trigger: 'manual', force: force !== false })
    return { ok: true, date: d, report }
  }

  /** Exactly what would be handed to the model for this date (same builder as runAnalysis). */
  async function preview(dateParam) {
    const config = getConfig?.() || {}
    const { settings } = await readEffectiveSettings(dataDir, config)
    const date = isValidDate(dateParam) ? dateParam : dayKey()
    const samples = await readSamples(dataDir, date)
    const { payload } = buildAiContext({ samples, date, settings })
    const prompt = buildPrompt(payload)
    return { ok: true, date, payload, prompt, chars: prompt.length }
  }

  /** Queue a test notification; the running collector shows it via Windows on its next sample tick. */
  async function testReminder() {
    const config = getConfig?.() || {}
    const { settings } = await readEffectiveSettings(dataDir, config)
    if (settings.enabled === false) throw httpError(409, '采集已暂停，无法发送测试提醒')
    const collector = await statusSnapshot(dataDir, settings)
    if (!collector.supported) throw httpError(400, '提醒只支持 Windows 桌面端')
    if (!collector.alive) throw httpError(503, '采集器未运行，无法发送测试提醒')
    const queued = await queueToastRequest(dataDir, {
      title: REMINDER_MESSAGES.testTitle,
      text: REMINDER_MESSAGES.testText,
      kind: 'test',
    })
    return { ok: true, queued: true, queuedAt: queued.at }
  }

  return { overview, updateSettings, analyze, preview, testReminder }
}

export function registerHabitRoutes(webServer, api, report = {}) {
  report.attempts = []
  report.disposers = 0
  if (!webServer || typeof webServer.register !== 'function') {
    report.ok = false
    report.reason = 'webServer-unavailable'
    return { ok: false, report, disposers: [] }
  }
  const disposers = []

  async function handler(req, res) {
    const verdict = guardHabitRequest(req)
    if (!verdict.ok) return sendJson(res, verdict.status, { ok: false, error: verdict.error })
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1')
      const tail = url.pathname.slice('/dsh-habit/api'.length).replace(/^\/+/, '')
      const method = String(req.method || 'GET').toUpperCase()
      if (tail === 'overview' && (method === 'GET' || method === 'HEAD')) {
        return sendJson(res, 200, await api.overview(url.searchParams.get('date') || undefined))
      }
      if (tail === 'preview' && (method === 'GET' || method === 'HEAD')) {
        return sendJson(res, 200, await api.preview(url.searchParams.get('date') || undefined))
      }
      if (tail === 'settings' && method === 'POST') {
        const body = await readBody(req)
        return sendJson(res, 200, await api.updateSettings(body))
      }
      if (tail === 'analyze' && method === 'POST') {
        const body = await readBody(req)
        return sendJson(res, 200, await api.analyze({ date: body.date, force: body.force }))
      }
      if (tail === 'reminders/test' && method === 'POST') {
        await readBody(req)
        return sendJson(res, 200, await api.testReminder())
      }
      return sendJson(res, 404, { ok: false, error: 'unknown dsh-habit endpoint' })
    } catch (error) {
      if (res.headersSent) return
      const status = Number(error?.status) || 500
      return sendJson(res, status, { ok: false, error: String(error?.message || error).slice(0, 500) })
    }
  }

  try {
    disposers.push(webServer.register({ kind: 'prefix', path: '/dsh-habit/api', handler }))
    report.attempts.push({ kind: 'prefix', path: '/dsh-habit/api', ok: true })
    report.ok = true
    report.reason = 'registered'
  } catch (error) {
    report.attempts.push({ kind: 'prefix', path: '/dsh-habit/api', ok: false, error: String(error?.message || error) })
    report.ok = false
    report.reason = 'register-failed'
  }
  report.disposers = disposers.length
  return { ok: report.ok, report, disposers }
}
