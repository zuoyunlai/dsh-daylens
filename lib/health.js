/** Local read-only self-check for the panel; never includes paths, titles, secrets, or raw data. */
export function buildHealthChecks({ settings = {}, collector = {}, storage = {}, diagnostics = {}, egress = [], now = Date.now() } = {}) {
  const checks = []
  const add = (id, status, detail) => checks.push({ id, status, detail })
  const routeOk = diagnostics.routeOk !== false
  add('route', routeOk ? 'ok' : 'warn', routeOk ? '本地面板接口已注册' : ('接口注册异常：' + String(diagnostics.routeReason || 'unknown')))
  if (collector.supported === false) {
    add('collector', 'info', '当前平台不支持 Windows 采集器；本地分析与界面仍可用')
  } else if (settings.enabled === false) {
    add('collector', 'info', '采集已关闭（已暂停后台采集）')
  } else if (collector.alive) {
    add('collector', 'ok', '采集器存活，PID ' + (collector.pid || '未知'))
  } else {
    add('collector', 'warn', '采集器未运行；请确认 DSH 保持开启或点击刷新重试')
  }
  if (collector.alive) {
    const age = Number(collector.heartbeatAgeMs)
    if (!Number.isFinite(age)) add('heartbeat', 'warn', '还没有收到采集器心跳')
    else if (age > 60000) add('heartbeat', 'warn', '心跳已超过 60 秒未更新')
    else add('heartbeat', 'ok', '心跳正常（最近 ' + Math.round(age / 1000) + ' 秒内）')
  }
  if (collector.supported !== false && settings.enabled !== false) {
    if (settings.autoStart && !collector.autostart) add('autostart', 'warn', '已开启开机自启但未检测到自启项')
    else add('autostart', 'ok', settings.autoStart ? '开机自启已启用' : '开机自启已关闭（当前设置）')
  }
  if (settings.aiEnabled === false) add('ai', 'ok', 'AI 总开关已关闭（不会调用模型或外发）')
  else {
    add('ai', 'ok', 'AI 总开关开启')
    if (diagnostics.modelTarget === null) add('model', 'warn', '未解析到默认模型；AI 日报/画像叙述可能无法生成')
    else if (diagnostics.modelTarget) add('model', 'ok', '可用模型：' + diagnostics.modelTarget)
  }
  const errors = [diagnostics.initError, diagnostics.tickError, diagnostics.syncError].filter(Boolean)
  add('errors', errors.length ? 'warn' : 'ok', errors.length ? errors.join('；').slice(0, 240) : '最近没有初始化/调度/采集器错误')
  const rawBytes = Number(storage.rawBytes) || 0
  add('storage', 'ok', '原始文件 ' + (Number(storage.rawFiles) || 0) + ' 个（' + Math.max(0, Math.round(rawBytes / 1024)) + ' KB）；日报 ' + (Number(storage.reportFiles) || 0) + ' 个')
  add('egress', 'ok', '本地记录到 ' + (Array.isArray(egress) ? egress.length : 0) + ' 条最近模型外发元数据')
  const warnings = checks.filter((c) => c.status === 'warn').length
  return { ok: warnings === 0, generatedAt: now, warnings, checks }
}
