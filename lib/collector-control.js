/** Windows collector lifecycle: deploy script, HKCU autostart, spawn / heartbeat / stop. */
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn, execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createHash } from 'node:crypto'
import { pathsOf } from './store.js'

const execFileAsync = promisify(execFile)
const REG_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run'
const REG_VALUE = 'DSH-Habit-Collector'
const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function supported() {
  return process.platform === 'win32'
}

async function deployCollector(dataDir) {
  const p = pathsOf(dataDir)
  const resolved = path.resolve(dataDir)
  if (/[\r\n"]/.test(resolved) || /^[A-Za-z]:\\?$/.test(resolved)) {
    throw new Error('数据目录不能是盘符根目录，也不能包含双引号或换行符')
  }
  await fs.mkdir(p.stateDir, { recursive: true })
  const src = await fs.readFile(path.join(PACKAGE_ROOT, 'collector', 'collector.ps1'))
  const dst = path.join(dataDir, 'collector.ps1')
  let same = false
  try { same = Buffer.compare(await fs.readFile(dst), src) === 0 } catch { same = false }
  if (!same) await fs.writeFile(dst, src)
  const vbs = [
    'Set sh = CreateObject("WScript.Shell")',
    `sh.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""${dst.replace(/"/g, '""')}"" -DataDir ""${path.resolve(dataDir).replace(/"/g, '""')}""", 0, False`,
    '',
  ].join('\r\n')
  const vbsPath = path.join(dataDir, 'launcher.vbs')
  const vbsBytes = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(vbs, 'utf16le')])
  let vbsSame = false
  try { vbsSame = Buffer.compare(await fs.readFile(vbsPath), vbsBytes) === 0 } catch { vbsSame = false }
  if (!vbsSame) await fs.writeFile(vbsPath, vbsBytes)
  return { collectorPath: dst, launcherPath: vbsPath, scriptHash: createHash('sha256').update(src).digest('hex') }
}

/**
 * A collector restarted after plugin updates may still be running the previous script in memory.
 * The heartbeat carries scriptHash; missing field = pre-hash collector (restart once on upgrade),
 * empty hash = collector could not hash its own file (don't restart, to avoid a respawn loop).
 */
export function needsCollectorRestart(beat, expectedHash) {
  if (!beat || typeof beat !== 'object' || !expectedHash) return false
  if (!Object.prototype.hasOwnProperty.call(beat, 'scriptHash')) return true
  const running = typeof beat.scriptHash === 'string' ? beat.scriptHash.trim().toLowerCase() : ''
  if (!running) return false
  return running !== String(expectedHash).trim().toLowerCase()
}

async function runReg(args) {
  const { stdout } = await execFileAsync('reg.exe', args, { windowsHide: true, timeout: 8000 })
  return stdout
}

async function installAutostart(dataDir) {
  const command = `wscript.exe //B //Nologo "${path.join(dataDir, 'launcher.vbs')}"`
  await runReg(['add', REG_KEY, '/v', REG_VALUE, '/t', 'REG_SZ', '/d', command, '/f'])
}

async function removeAutostart() {
  try {
    await runReg(['delete', REG_KEY, '/v', REG_VALUE, '/f'])
  } catch (error) {
    // "unable to find the specified registry key or value" is fine: nothing to remove.
    if (!/unable to find|找不到指定的注册表项或值|系统的注册表项或值找不到/i.test(String(error?.stdout || '') + String(error?.stderr || ''))) {
      // Older reg.exe exits 1 with empty stdout on missing value; treat any exit-1 as already absent.
      if (Number(error?.code) !== 1) throw error
    }
  }
}

let autostartCache = { at: 0, value: false }
export async function queryAutostart(force = false) {
  if (!supported()) return false
  if (!force && Date.now() - autostartCache.at < 15000) return autostartCache.value
  try {
    const out = await runReg(['query', REG_KEY, '/v', REG_VALUE])
    autostartCache = { at: Date.now(), value: /DSH-Habit-Collector/i.test(out) }
    return autostartCache.value
  } catch {
    autostartCache = { at: Date.now(), value: false }
    return false
  }
}

async function readCollectorState(dataDir) {
  // The collector updates heartbeat from another process; retry a partial/atomic-replace read
  // instead of treating a transient parse failure as "collector died" (which spawned loops).
  const file = path.join(pathsOf(dataDir).stateDir, 'collector.json')
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const text = await fs.readFile(file, 'utf8')
      const state = JSON.parse(text.replace(/^\uFEFF/, ''))
      if (state && typeof state === 'object' && !Array.isArray(state)) return state
    } catch { /* retry */ }
    if (attempt < 2) await new Promise((r) => setTimeout(r, 35))
  }
  return null
}

async function readPidFile(dataDir) {
  try {
    const raw = await fs.readFile(path.join(pathsOf(dataDir).stateDir, 'collector.pid'), 'utf8')
    const pid = Number(String(raw).trim())
    return Number.isInteger(pid) && pid > 0 ? pid : null
  } catch {
    return null
  }
}

export function heartbeatThresholdMs(settings = {}) {
  const interval = Math.max(1000, Number(settings.sampleIntervalMs) || 5000)
  return Math.max(20000, interval * 3 + 5000)
}

async function collectorAlive(dataDir, settings, now = Date.now()) {
  const state = await readCollectorState(dataDir)
  if (!state || !Number.isFinite(Number(state.lastBeat))) return false
  return now - Number(state.lastBeat) <= heartbeatThresholdMs(settings)
}

function powershellExe() {
  return path.join(process.env.SystemRoot || process.env.windir || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
}

function wscriptExe() {
  return path.join(process.env.SystemRoot || process.env.windir || 'C:\\Windows', 'System32', 'wscript.exe')
}

/**
 * Launch the collector through the generated WScript launcher (the same path the logon autostart uses).
 * Direct `spawn('powershell.exe', …, {detached:true, stdio:'ignore'})` from Node was observed to exit
 * immediately without running the script; wscript's hidden Run detaches the PowerShell process cleanly.
 */
function startCollector(dataDir) {
  const vbs = path.join(dataDir, 'launcher.vbs')
  return new Promise((resolve, reject) => {
    let settled = false
    let child
    const finish = (fn, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      fn(value)
    }
    const timer = setTimeout(() => finish(reject, new Error('采集器启动器超时未退出')), 8000)
    try {
      child = spawn(wscriptExe(), ['//B', '//Nologo', vbs], { stdio: 'ignore', windowsHide: true, cwd: dataDir })
    } catch (error) {
      finish(reject, new Error('无法启动采集器：' + String(error?.message || error)))
      return
    }
    child.once('error', (error) => finish(reject, new Error('无法启动采集器：' + String(error?.message || error))))
    child.once('exit', (code) => {
      if (code === 0) finish(resolve, { launched: true, launcherPid: child.pid })
      else finish(reject, new Error('采集器启动器退出码 ' + code))
    })
  })
}

function pidExists(pid) {
  try { process.kill(pid, 0); return true } catch (error) { return error?.code === 'EPERM' }
}

async function isOurCollectorProcess(pid, dataDir) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  const script = `$p = Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}' -ErrorAction SilentlyContinue; if ($p) { [Console]::Out.Write($p.CommandLine) }`
  try {
    const { stdout } = await execFileAsync(powershellExe(), ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true, timeout: 8000 })
    const cmd = String(stdout || '').toLowerCase()
    const dataDirLower = path.resolve(dataDir).toLowerCase()
    return cmd.includes('collector.ps1') && cmd.includes(dataDirLower)
  } catch {
    return false
  }
}

async function stopCollector(dataDir) {
  const state = await readCollectorState(dataDir)
  const pid = (await readPidFile(dataDir)) || (Number.isInteger(Number(state?.pid)) ? Number(state.pid) : null)
  if (!pid) return { stopped: true, alreadyStopped: true }
  if (!pidExists(pid)) return { stopped: true, alreadyStopped: true }
  if (!(await isOurCollectorProcess(pid, dataDir))) {
    return { stopped: false, reason: 'pid-not-ours' }
  }
  // Re-check identity immediately before terminating to shrink the PID-reuse TOCTOU window.
  if (!(await isOurCollectorProcess(pid, dataDir))) return { stopped: false, reason: 'pid-not-ours' }
  try { process.kill(pid) } catch { /* maybe already gone */ }
  for (let i = 0; i < 15; i += 1) {
    await new Promise((r) => setTimeout(r, 100))
    if (!pidExists(pid)) return { stopped: true }
  }
  try { process.kill(pid, 'SIGKILL') } catch { /* ignore */ }
  await new Promise((r) => setTimeout(r, 200))
  return { stopped: !pidExists(pid) }
}

export async function statusSnapshot(dataDir, settings = {}) {
  const state = await readCollectorState(dataDir)
  const alive = await collectorAlive(dataDir, settings)
  const autostart = await queryAutostart()
  return {
    supported: supported(),
    enabled: settings.enabled !== false,
    alive,
    pid: state?.pid ?? null,
    lastBeat: state?.lastBeat ?? null,
    heartbeatAgeMs: state?.lastBeat ? Math.max(0, Date.now() - Number(state.lastBeat)) : null,
    autostart,
    errorLog: path.join(pathsOf(dataDir).stateDir, 'collector.err.log'),
  }
}

/**
 * Reconcile the real collector with the effective settings. Idempotent; serialized by the caller.
 * runtime.lastStartAt throttles respawn attempts.
 */
export async function syncCollector({ dataDir, settings, runtime = {}, now = Date.now() }) {
  if (!supported()) return { ok: false, supported: false, error: '采集器目前仅支持 Windows', alive: false, autostart: false }
  const deployed = await deployCollector(dataDir)

  if (!settings.enabled) {
    try { await removeAutostart(); autostartCache = { at: Date.now(), value: false } } catch { /* best effort on disable */ }
    if (await collectorAlive(dataDir, settings)) {
      const res = await stopCollector(dataDir)
      if (!res.stopped) throw new Error(res.reason === 'pid-not-ours' ? '无法停止采集器：进程标识不匹配' : '无法停止采集器进程')
    }
    return { ok: true, supported: true, enabled: false, alive: false, autostart: false, started: false }
  }

  const autostartNow = await queryAutostart(true)
  if (settings.autoStart) {
    if (!autostartNow) { await installAutostart(dataDir); autostartCache = { at: Date.now(), value: true } }
  } else if (autostartNow) {
    await removeAutostart(); autostartCache = { at: Date.now(), value: false }
  }

  let alive = await collectorAlive(dataDir, settings, now)
  let restartedForUpdate = false
  if (alive) {
    const beat = await readCollectorState(dataDir)
    if (needsCollectorRestart(beat, deployed.scriptHash)) {
      const stopped = await stopCollector(dataDir)
      if (stopped.stopped) {
        alive = false
        restartedForUpdate = true
      }
    }
  }
  let started = false
  let verifiedAlive = alive
  if (!alive) {
    const last = Number(runtime.lastStartAt) || 0
    if (now - last > 15000) {
      runtime.lastStartAt = now
      const launched = await startCollector(dataDir)
      runtime.collectorPid = launched.launcherPid || null
      // Verify a real heartbeat instead of trusting the detached launcher's exit code.
      for (let i = 0; i < 8; i += 1) {
        await new Promise((r) => setTimeout(r, 250))
        if (await collectorAlive(dataDir, settings, Date.now())) { verifiedAlive = true; break }
      }
      if (verifiedAlive) started = true
      else runtime.lastStartAt = now - 10000 // allow a retry on the next tick without respawn churn
    }
  }
  return {
    ok: true, supported: true, enabled: true, alive: verifiedAlive, starting: started, started,
    restartedForUpdate, autostart: Boolean(settings.autoStart), scriptHash: deployed.scriptHash,
  }
}

export { deployCollector, collectorAlive }
