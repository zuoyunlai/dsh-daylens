/** Pure scheduling decision: which local dates should be auto-analysed right now. */
import { parseHHMM } from './dates.js'

/**
 * @param {object} input
 * @param {string} input.today
 * @param {string} input.yesterday
 * @param {number} input.nowMinutes minutes since local midnight
 * @param {string} input.analysisTime "HH:MM"
 * @param {boolean} input.autoAnalyze
 * @param {(date:string)=>boolean} input.isDone report exists
 * @param {(date:string)=>boolean} input.autoAttempted auto analysis was already attempted (success or failure)
 * @param {(date:string)=>boolean} input.hasActiveData enough active samples to analyse
 * @returns {{date:string, reason:'catch-up'|'scheduled'}[]}
 */
export function autoAnalysisTargets({ today, yesterday, nowMinutes, analysisTime, autoAnalyze, isDone, autoAttempted, hasActiveData }) {
  if (!autoAnalyze) return []
  const out = []
  const done = (d) => Boolean(isDone(d) || autoAttempted(d) || !hasActiveData(d))
  // 1) Yesterday was missed (DSH was closed at the scheduled time): catch up once.
  if (!done(yesterday)) out.push({ date: yesterday, reason: 'catch-up' })
  // 2) Today's scheduled run.
  const at = parseHHMM(analysisTime)
  if (at !== null && Number(nowMinutes) >= at && today !== yesterday && !done(today)) {
    out.push({ date: today, reason: 'scheduled' })
  }
  return out
}
