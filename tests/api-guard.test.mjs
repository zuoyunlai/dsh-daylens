import test from 'node:test'
import assert from 'node:assert/strict'
import { guardHabitRequest, registerHabitRoutes } from '../lib/api.js'

function req(overrides = {}) {
  return {
    method: 'GET',
    socket: { remoteAddress: '127.0.0.1' },
    headers: { host: '127.0.0.1:8104' },
    ...overrides,
  }
}

test('loopback GET requests are accepted', () => {
  assert.equal(guardHabitRequest(req()).ok, true)
  assert.equal(guardHabitRequest(req({ headers: { host: 'localhost:8104' } })).ok, true)
  assert.equal(guardHabitRequest(req({ headers: { host: '127.0.0.1:8104', origin: 'http://127.0.0.1:8104' } })).ok, true)
  assert.equal(guardHabitRequest(req({ socket: { remoteAddress: '::1' } })).ok, true)
  assert.equal(guardHabitRequest(req({ socket: { remoteAddress: '::ffff:127.0.0.1' } })).ok, true)
})

test('non-loopback peers, hosts and origins are rejected', () => {
  assert.equal(guardHabitRequest(req({ socket: { remoteAddress: '192.168.1.5' } })).status, 403)
  assert.equal(guardHabitRequest(req({ headers: { host: '127.0.0.1.evil.com' } })).status, 403)
  assert.equal(guardHabitRequest(req({ headers: { host: 'evil.example' } })).status, 403)
  assert.equal(guardHabitRequest(req({ headers: { host: '127.0.0.1:8104', origin: 'https://evil.example' } })).status, 403)
  assert.equal(guardHabitRequest(req({ headers: { host: '127.0.0.1:8104', origin: 'null' } })).status, 403)
})

test('writes require POST + JSON content type; other methods are 405', () => {
  assert.equal(guardHabitRequest(req({ method: 'DELETE' })).status, 405)
  assert.equal(guardHabitRequest(req({ method: 'POST', headers: { host: '127.0.0.1:8104' } })).status, 415)
  assert.equal(guardHabitRequest(req({ method: 'POST', headers: { host: '127.0.0.1:8104', 'content-type': 'text/plain' } })).status, 415)
  assert.equal(guardHabitRequest(req({ method: 'POST', headers: { host: '127.0.0.1:8104', 'content-type': 'application/json; charset=utf-8' } })).ok, true)
})

test('route registration reports success and returns disposers', () => {
  const routes = []
  const webServer = { register(route) { routes.push(route); return () => { routes.pop() } } }
  const report = {}
  const res = registerHabitRoutes(webServer, {}, report)
  assert.equal(res.ok, true)
  assert.equal(report.ok, true)
  assert.equal(report.disposers, 1)
  assert.equal(routes.length, 1)
  assert.equal(routes[0].kind, 'prefix')
  assert.equal(routes[0].path, '/dsh-habit/api')
  assert.equal(typeof routes[0].handler, 'function')
})

test('route registration reports unavailable webServer without throwing', () => {
  const report = {}
  const res = registerHabitRoutes(null, {}, report)
  assert.equal(res.ok, false)
  assert.equal(report.reason, 'webServer-unavailable')
  assert.equal(report.disposers, 0)
  assert.deepEqual(res.disposers, [])
})
