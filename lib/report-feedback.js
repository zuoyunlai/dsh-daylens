/**
 * Local-only user feedback on an AI daily report. Never uploaded automatically.
 * Used to collect quality signals locally (useful / not useful + structured reasons).
 */
import { pathsOf, readJsonFile, atomicWrite, withFileLock } from './store.js'
import { isValidDate } from './dates.js'

export const FEEDBACK_REASONS = ['inaccurate', 'no_evidence', 'too_generic', 'repetitive', 'offensive']

export async function readReportFeedbackStore(dataDir) {
  try {
    const store = await readJsonFile(pathsOf(dataDir).reportFeedbackFile, { v: 1, byDate: {} })
    return store && typeof store === 'object' && store.byDate && typeof store.byDate === 'object' ? { v: 1, byDate: store.byDate } : { v: 1, byDate: {} }
  } catch {
    return { v: 1, byDate: {} }
  }
}

export async function readReportFeedback(dataDir, date) {
  const store = await readReportFeedbackStore(dataDir)
  return isValidDate(date) && store.byDate[date] ? store.byDate[date] : null
}

export async function saveReportFeedback(dataDir, { date, rating, reasons } = {}) {
  if (!isValidDate(date)) return { ok: false, error: '日期格式应为 YYYY-MM-DD' }
  if (rating !== 'useful' && rating !== 'not_useful') return { ok: false, error: "rating 只能是 'useful' 或 'not_useful'" }
  const list = []
  if (rating === 'not_useful' && Array.isArray(reasons)) {
    for (const r of reasons) {
      if (FEEDBACK_REASONS.includes(r) && !list.includes(r)) list.push(r)
      if (list.length >= FEEDBACK_REASONS.length) break
    }
  }
  const entry = { rating, reasons: list, at: Date.now() }
  try {
    await withFileLock(pathsOf(dataDir).reportFeedbackFile, async () => {
      const store = await readReportFeedbackStore(dataDir)
      store.byDate[date] = entry
      const dates = Object.keys(store.byDate).sort()
      for (const old of dates.slice(0, Math.max(0, dates.length - 366))) delete store.byDate[old]
      await atomicWrite(pathsOf(dataDir).reportFeedbackFile, JSON.stringify({ v: 1, byDate: store.byDate }, null, 0))
    })
    return { ok: true, date, feedback: entry }
  } catch (error) {
    return { ok: false, error: '保存反馈失败：' + String((error && error.message) || error).slice(0, 120) }
  }
}
