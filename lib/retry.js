/**
 * LLM retry policy (principle borrowed from ActivityWatch aw-client RequestQueue):
 * retry only transient failures (timeouts, aborted streams, network errors, 429/5xx) with capped
 * exponential backoff; never blindly retry 4xx / auth errors / invalid model output.
 * We do not borrow the network queue itself: our collector writes local files, and the LLM call is
 * a single daily request.
 */
export const DEFAULT_LLM_MAX_RETRIES = 2
export const RETRY_BASE_DELAY_MS = 2000
export const RETRY_MAX_DELAY_MS = 30000

const RETRYABLE_STATUS = /\b429\b|\b(?:http|status|error)[\s:]*?(?:500|502|503|504)\b/i
const RETRYABLE_PATTERNS = [
  /超时/,
  /timed?\s*out/i,
  /\btimeout\b/i,
  /模型调用失败：aborted/i,
  /\baborted\b/i,
  /ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|ECONNREFUSED|EPIPE|socket hang up|fetch failed|network error/i,
  /rate.?limit|too many requests|overloaded|server error|temporarily unavailable|service unavailable|bad gateway|gateway timeout/i,
]
const NON_RETRYABLE_PATTERNS = [
  /\b(?:400|401|403|404|405|422)\b/,
  /模型输出不是有效的日报/,
  /invalid api key|unauthorized|forbidden|model.*not.*found|permission denied/i,
]

export function isRetryableLlmError(error) {
  if (error && typeof error === 'object') {
    const status = Number(error.status ?? error.statusCode ?? error.response?.status)
    if (Number.isFinite(status) && status > 0) {
      if (status === 429) return true
      if (status >= 500 && status < 600) return true
      if (status >= 400 && status < 500) return false
    }
    const code = String(error.code || error.cause?.code || '')
    if (/^(?:ETIMEDOUT|ECONNRESET|ENOTFOUND|EAI_AGAIN|ECONNREFUSED|EPIPE|UND_ERR_)/i.test(code)) return true
  }
  const message = typeof error === 'string' ? error : String((error && error.message) || error || '') + (error && typeof error === 'object' && error.code ? ' ' + String(error.code) : '')
  if (!message.toLowerCase()) return false
  if (NON_RETRYABLE_PATTERNS.some((re) => re.test(message))) return false
  return RETRYABLE_STATUS.test(message) || RETRYABLE_PATTERNS.some((re) => re.test(message))
}

/** Delay before retry number `attempt` (0-based): 2s, 4s, 8s … capped at 30s. */
export function retryDelayMs(attempt, baseMs = RETRY_BASE_DELAY_MS, maxMs = RETRY_MAX_DELAY_MS) {
  const n = Math.max(0, Math.floor(Number(attempt) || 0))
  const base = Number.isFinite(Number(baseMs)) && Number(baseMs) > 0 ? Number(baseMs) : RETRY_BASE_DELAY_MS
  const cap = Number.isFinite(Number(maxMs)) && Number(maxMs) > 0 ? Number(maxMs) : RETRY_MAX_DELAY_MS
  return Math.min(cap, base * (2 ** Math.min(n, 16)))
}

/** Clamp the user-configurable retry count to 0–5 (default 2). */
export function maxRetriesFromConfig(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return DEFAULT_LLM_MAX_RETRIES
  return Math.min(5, Math.max(0, Math.round(n)))
}

/** Decide whether a failed attempt should be retried and how long to wait (attempt is 0-based). */
export function retryDecision(error, attempt, maxRetries) {
  const limit = maxRetriesFromConfig(maxRetries)
  const n = Math.max(0, Math.floor(Number(attempt) || 0))
  if (n >= limit || !isRetryableLlmError(error)) return { retry: false, delayMs: 0 }
  return { retry: true, delayMs: retryDelayMs(n) }
}
