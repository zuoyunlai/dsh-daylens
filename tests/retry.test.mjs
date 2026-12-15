import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isRetryableLlmError, retryDelayMs, retryDecision, maxRetriesFromConfig, DEFAULT_LLM_MAX_RETRIES,
} from '../lib/retry.js'

test('transient LLM failures are retryable', () => {
  for (const msg of [
    '模型调用超时（150 秒）',
    '模型调用失败：error 503 Service Unavailable',
    'fetch failed',
    'read ECONNRESET',
    '模型调用失败：aborted',
    '429 Too Many Requests',
    'Rate limit exceeded, retry later',
    'socket hang up',
    'request timed out',
  ]) {
    assert.equal(isRetryableLlmError(msg), true, 'should retry: ' + msg)
  }
  assert.equal(isRetryableLlmError(new Error('模型调用失败：error 502 Bad Gateway')), true)
})

test('client errors and invalid model output are not retried', () => {
  for (const msg of [
    '模型输出不是有效的日报 JSON（输出被截断）',
    '模型调用失败：error 400 Bad Request',
    '模型调用失败：error 401 Unauthorized',
    '403 Forbidden',
    '404 Not Found',
    'invalid api key',
    'model gpt-x not found',
    '',
  ]) {
    assert.equal(isRetryableLlmError(msg), false, 'should not retry: ' + msg)
  }
  assert.equal(isRetryableLlmError(null), false)
  assert.equal(isRetryableLlmError(undefined), false)
})

test('backoff grows exponentially and is capped at 30s', () => {
  assert.equal(retryDelayMs(0), 2000)
  assert.equal(retryDelayMs(1), 4000)
  assert.equal(retryDelayMs(2), 8000)
  assert.equal(retryDelayMs(3), 16000)
  assert.equal(retryDelayMs(4), 30000)
  assert.equal(retryDelayMs(10), 30000)
  assert.equal(retryDelayMs(-1), 2000)
  assert.equal(retryDelayMs(1, 100, 500), 200)
  assert.equal(retryDelayMs(5, 100, 500), 500)
})

test('retryDecision retries only transient errors up to the configured limit', () => {
  assert.deepEqual(retryDecision('模型调用超时（150 秒）', 0, 2), { retry: true, delayMs: 2000 })
  assert.deepEqual(retryDecision('模型调用超时（150 秒）', 1, 2), { retry: true, delayMs: 4000 })
  assert.deepEqual(retryDecision('模型调用超时（150 秒）', 2, 2), { retry: false, delayMs: 0 })
  assert.deepEqual(retryDecision('模型调用超时（150 秒）', 0, 0), { retry: false, delayMs: 0 })
  assert.deepEqual(retryDecision('模型输出不是有效的日报 JSON', 0, 2), { retry: false, delayMs: 0 })
})

test('retry count clamping', () => {
  assert.equal(DEFAULT_LLM_MAX_RETRIES, 2)
  assert.equal(maxRetriesFromConfig(undefined), 2)
  assert.equal(maxRetriesFromConfig('abc'), 2)
  assert.equal(maxRetriesFromConfig(0), 0)
  assert.equal(maxRetriesFromConfig(99), 5)
  assert.equal(maxRetriesFromConfig(-1), 0)
  assert.equal(maxRetriesFromConfig(2.6), 3)
})
