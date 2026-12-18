/**
 * Local encrypted backup/migration for DayLens.
 * AES-256-GCM + scrypt(passphrase, random salt). Default payload excludes raw samples/titles.
 * This is a user-initiated file export/import; nothing is uploaded.
 */
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathsOf, atomicWrite } from './store.js'

const FORMAT = 'dsh-daylens-encrypted-backup'
const PAYLOAD_FORMAT = 'dsh-daylens-backup'
const ALLOWED = [
  'overrides.json',
  'state/daily-stats.json',
  'state/goals.json',
  'state/self-reviews.json',
  'state/experiments.json',
  'state/portrait-narratives.json',
  'state/report-feedback.json',
]

function deriveKey(passphrase, salt) {
  return crypto.scryptSync(String(passphrase), salt, 32, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
}

export async function exportEncryptedBackup(dataDir, passphrase, { now = Date.now() } = {}) {
  if (typeof passphrase !== 'string' || passphrase.length < 8) return { ok: false, error: '备份口令至少 8 个字符' }
  if (passphrase.length > 200) return { ok: false, error: '备份口令最多 200 个字符' }
  const p = pathsOf(dataDir)
  const files = {}
  for (const rel of ALLOWED) {
    try {
      const text = await fs.readFile(path.join(p.dataDir, rel), 'utf8')
      if (text.length <= 20 * 1024 * 1024) files[rel] = text
    } catch (error) { if (!error || error.code !== 'ENOENT') throw error }
  }
  const payload = JSON.stringify({ format: PAYLOAD_FORMAT, version: 1, app: 'dsh-daylens', createdAt: now, files })
  const salt = crypto.randomBytes(16)
  const iv = crypto.randomBytes(12)
  const key = deriveKey(passphrase, salt)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const encrypted = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  const backup = {
    format: FORMAT,
    version: 1,
    kdf: 'scrypt',
    cipher: 'aes-256-gcm',
    createdAt: now,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    data: encrypted.toString('base64'),
  }
  return { ok: true, backup, filename: `dsh-daylens-backup-${new Date(now).toISOString().slice(0, 10)}.json`, fileCount: Object.keys(files).length, includesRaw: false }
}

export function decryptBackup(backup, passphrase) {
  if (typeof passphrase !== 'string' || passphrase.length < 8) return { ok: false, error: '备份口令至少 8 个字符' }
  let b = backup
  if (typeof b === 'string') {
    try { b = JSON.parse(b) } catch { return { ok: false, error: '备份文件不是有效 JSON' } }
  }
  if (!b || typeof b !== 'object' || b.format !== FORMAT || b.version !== 1 || b.kdf !== 'scrypt' || b.cipher !== 'aes-256-gcm') {
    return { ok: false, error: '不是时镜支持的加密备份格式' }
  }
  try {
    const salt = Buffer.from(String(b.salt || ''), 'base64')
    const iv = Buffer.from(String(b.iv || ''), 'base64')
    const tag = Buffer.from(String(b.tag || ''), 'base64')
    const data = Buffer.from(String(b.data || ''), 'base64')
    if (salt.length !== 16 || iv.length !== 12 || tag.length !== 16 || data.length === 0 || data.length > 64 * 1024 * 1024) {
      return { ok: false, error: '备份结构无效或过大' }
    }
    const key = deriveKey(passphrase, salt)
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
    decipher.setAuthTag(tag)
    const plain = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
    const payload = JSON.parse(plain)
    if (!payload || payload.format !== PAYLOAD_FORMAT || payload.version !== 1 || !payload.files || typeof payload.files !== 'object') {
      return { ok: false, error: '备份内容格式无效' }
    }
    const files = {}
    for (const rel of ALLOWED) {
      if (typeof payload.files[rel] !== 'string') continue
      if (payload.files[rel].length > 20 * 1024 * 1024) return { ok: false, error: '备份内文件过大：' + rel }
      // Ensure the inner JSON is parseable when it is JSON (all allowed files are JSON).
      try { JSON.parse(payload.files[rel]) } catch { return { ok: false, error: '备份内 JSON 损坏：' + rel } }
      files[rel] = payload.files[rel]
    }
    return { ok: true, createdAt: Number(payload.createdAt) || 0, files }
  } catch (error) {
    return { ok: false, error: '解密失败：口令错误或备份已损坏' }
  }
}

export async function importEncryptedBackup(dataDir, backup, passphrase) {
  const dec = decryptBackup(backup, passphrase)
  if (!dec.ok) return dec
  const p = pathsOf(dataDir)
  const restored = []
  for (const [rel, text] of Object.entries(dec.files)) {
    if (!ALLOWED.includes(rel)) continue
    const target = path.join(p.dataDir, rel)
    await fs.mkdir(path.dirname(target), { recursive: true })
    await atomicWrite(target, text)
    restored.push(rel)
  }
  return { ok: true, restored, createdAt: dec.createdAt || null, note: '仅恢复设置覆盖/快照/目标/自评/实验/画像叙述/反馈；不含原始采样。重启插件或刷新后生效。' }
}
