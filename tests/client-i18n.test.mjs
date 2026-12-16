import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const CLIENT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'client.js')
const CJK = /[\u4e00-\u9fff]/

test('client i18n: every tr() source string has an English dictionary entry', async () => {
  const src = await readFile(CLIENT, 'utf8')
  const enStart = src.indexOf('const EN =')
  assert.ok(enStart >= 0, 'EN dictionary missing')
  const brace = src.indexOf('{', enStart)
  const enEnd = src.indexOf('\n    function normalizeLang', brace)
  assert.ok(enEnd > brace, 'EN dictionary end marker missing')
  let body = src.slice(brace, enEnd).trim()
  assert.ok(body.endsWith(';'))
  body = body.slice(0, -1)
  const EN = JSON.parse(body)
  const trRe = /\btr\('((?:[^'\\]|\\.)*)'/g
  const keys = new Map()
  let m
  while ((m = trRe.exec(src))) {
    let key
    try { key = new Function("return '" + m[1] + "'")() } catch { key = m[1] }
    if (CJK.test(key)) keys.set(key, (keys.get(key) || 0) + 1)
  }
  assert.ok(keys.size > 400, 'expected the full UI source table, got only ' + keys.size)
  const missing = [...keys.keys()].filter((k) => !(k in EN))
  assert.deepEqual(missing, [])
  // Every English value should be non-empty except intentional unit/prefix strippers, and contain no Chinese.
  const emptyOk = new Set(['周', ' 次', ' 项', ' 条'])
  for (const [k, v] of Object.entries(EN)) {
    assert.equal(typeof v, 'string', 'non-string translation for ' + k)
    if (!emptyOk.has(k)) assert.ok(v.length > 0, 'empty English translation for ' + JSON.stringify(k))
    assert.ok(!CJK.test(v), 'English translation still contains CJK for ' + JSON.stringify(k))
  }
  // The locale service subscription and fallbacks are wired in the client module.
  assert.ok(src.includes("ctx.inject(['locale']"))
  assert.ok(src.includes('setLocaleService(loc)'))
  assert.ok(src.includes('loc.subscribe(() => refreshLang(true))'))
  assert.ok(src.includes("if (I18N.lang === 'en')"))
})
