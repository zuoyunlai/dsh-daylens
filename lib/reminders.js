/**
 * Reminder settings, validation and collector snapshot (pure data; the PowerShell collector
 * owns the clock loop and actually sends the Windows notifications).
 *
 * Defaults are deliberately all OFF: reminders are an opt-in feature.
 * Notification text lives here (UTF-8 JS) and is copied into settings.json for the collector,
 * so collector.ps1 can stay ASCII-only without embedding mojibake-prone Chinese literals.
 */

export const REMINDER_MUTE_APPS_DEFAULT = [
  'TencentMeeting', 'wemeetapp', 'WeMeet', 'Zoom', 'Teams', 'ms-teams', 'webex', 'DingTalk',
]
export const WORK_REMINDER_MIN = 20
export const WORK_REMINDER_MAX = 180
export const WORK_REMINDER_DEFAULT = 50

export const REMINDER_BOOLEAN_KEYS = [
  'nightReminderEnabled', 'workBreakReminderEnabled', 'reminderQuietHoursEnabled', 'reportNotifyEnabled',
]
export const REMINDER_TIME_KEYS = [
  'nightReminderTime', 'nightReminderEnd', 'reminderQuietStart', 'reminderQuietEnd',
]
export const REMINDER_KEYS = [
  ...REMINDER_BOOLEAN_KEYS, ...REMINDER_TIME_KEYS, 'workBreakMinutes', 'reminderMuteApps', 'reminderMutedUntil',
]

export const REMINDER_MESSAGES = {
  workTitle: '电脑习惯 · 休息一下',
  workBody: '已经连续活跃 {minutes} 分钟了。站起来活动 2 分钟、看看远处吧。',
  nightTitle: '电脑习惯 · 该收工了',
  nightBodyHours: '现在 {time}，今天已活跃约 {hours} 小时 {minutes} 分钟。今天先到这儿，明天再继续。',
  nightBodyMinutes: '现在 {time}，今天已活跃约 {minutes} 分钟。今天先到这儿，明天再继续。',
  testTitle: '电脑习惯 · 测试提醒',
  testText: '提醒通道正常：看到这条通知，说明提醒可以送达。',
  reportTitle: '电脑习惯 · 日报已生成',
  reportText: '今天的电脑习惯日报已经生成，打开右侧栏「电脑习惯」查看。',
}

/** Accept H:MM / HH:MM; returns normalized HH:MM or fallback. */
export function normalizeClock(value, fallback = null) {
  const raw = String(value ?? '').trim()
  if (!/^\d{1,2}:\d{2}$/.test(raw)) return fallback
  const [h, m] = raw.split(':').map(Number)
  if (h > 23 || m > 59) return fallback
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Normalize process names: trim, lowercase, strip .exe, dedupe, cap 100. */
export function normalizeMuteApps(value, fallback = REMINDER_MUTE_APPS_DEFAULT) {
  const list = (value === undefined || value === null || !Array.isArray(value)) ? fallback : value
  const out = []
  for (const item of list) {
    if (typeof item !== 'string') continue
    let s = item.trim().toLowerCase()
    if (s.endsWith('.exe')) s = s.slice(0, -4)
    s = s.trim()
    if (s && !out.includes(s)) out.push(s)
    if (out.length >= 100) break
  }
  return out
}

export function normalizeWorkMinutes(value, fallback = WORK_REMINDER_DEFAULT) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(WORK_REMINDER_MAX, Math.max(WORK_REMINDER_MIN, Math.round(n)))
}

export function normalizeMutedUntil(value) {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.floor(n)
}

/** Reminder defaults derived from the cordis config row (all disabled unless explicitly enabled). */
export function reminderDefaultsFromConfig(config = {}) {
  const c = config && typeof config === 'object' ? config : {}
  const muteValue = Object.prototype.hasOwnProperty.call(c, 'reminderMuteApps') ? c.reminderMuteApps : undefined
  return {
    nightReminderEnabled: c.nightReminderEnabled === true,
    nightReminderTime: normalizeClock(c.nightReminderTime, '23:00'),
    nightReminderEnd: normalizeClock(c.nightReminderEnd, '04:00'),
    workBreakReminderEnabled: c.workBreakReminderEnabled === true,
    workBreakMinutes: normalizeWorkMinutes(c.workBreakMinutes),
    reminderQuietHoursEnabled: c.reminderQuietHoursEnabled === true,
    reminderQuietStart: normalizeClock(c.reminderQuietStart, '00:30'),
    reminderQuietEnd: normalizeClock(c.reminderQuietEnd, '07:00'),
    reminderMuteApps: normalizeMuteApps(muteValue),
    reminderMutedUntil: normalizeMutedUntil(c.reminderMutedUntil),
    reportNotifyEnabled: c.reportNotifyEnabled === true,
  }
}

/** Strict patch validation for the panel's /settings endpoint. */
export function normalizeReminderPatch(key, value) {
  if (REMINDER_BOOLEAN_KEYS.includes(key)) {
    if (typeof value !== 'boolean') return { ok: false, error: `${key} 必须是布尔值` }
    return { ok: true, value }
  }
  if (REMINDER_TIME_KEYS.includes(key)) {
    const t = normalizeClock(value, null)
    if (!t) return { ok: false, error: '时间格式应为 HH:MM（00:00–23:59）' }
    return { ok: true, value: t }
  }
  if (key === 'workBreakMinutes') {
    const n = Number(value)
    if (!Number.isFinite(n) || n < WORK_REMINDER_MIN || n > WORK_REMINDER_MAX) {
      return { ok: false, error: `提醒间隔需在 ${WORK_REMINDER_MIN}–${WORK_REMINDER_MAX} 分钟之间` }
    }
    return { ok: true, value: Math.round(n) }
  }
  if (key === 'reminderMuteApps') {
    if (!Array.isArray(value)) return { ok: false, error: 'reminderMuteApps 必须是字符串数组' }
    if (value.length > 100) return { ok: false, error: 'reminderMuteApps 最多 100 项' }
    for (const item of value) {
      if (typeof item !== 'string') return { ok: false, error: 'reminderMuteApps 只能包含字符串' }
      if (item.length > 120) return { ok: false, error: 'reminderMuteApps 单项不能超过 120 字符' }
    }
    return { ok: true, value: normalizeMuteApps(value) }
  }
  if (key === 'reminderMutedUntil') {
    const n = Number(value)
    if (!Number.isFinite(n) || n < 0) return { ok: false, error: 'reminderMutedUntil 必须是非负毫秒时间戳' }
    return { ok: true, value: n === 0 ? 0 : Math.floor(n) }
  }
  return { ok: false, error: `未知提醒设置项：${key}` }
}

/**
 * Daily-report-ready notification policy: only automatic reports notify, and only when enabled
 * and not inside a temporary mute. (Quiet hours / mute-apps only gate the two break reminders.)
 */
export function shouldNotifyReportReady({ trigger, settings = {}, now = Date.now() } = {}) {
  if (trigger !== 'auto') return false
  if (!settings || settings.reportNotifyEnabled !== true) return false
  if (Number(settings.reminderMutedUntil || 0) > now) return false
  return true
}

/** The derived reminder block the collector reads from settings.json. */
export function buildReminderSnapshot(settings = {}) {
  return {
    nightEnabled: settings.nightReminderEnabled === true,
    nightTime: normalizeClock(settings.nightReminderTime, '23:00'),
    nightEnd: normalizeClock(settings.nightReminderEnd, '04:00'),
    workEnabled: settings.workBreakReminderEnabled === true,
    workMinutes: normalizeWorkMinutes(settings.workBreakMinutes),
    quietEnabled: settings.reminderQuietHoursEnabled === true,
    quietStart: normalizeClock(settings.reminderQuietStart, '00:30'),
    quietEnd: normalizeClock(settings.reminderQuietEnd, '07:00'),
    mutedUntil: normalizeMutedUntil(settings.reminderMutedUntil),
    muteApps: normalizeMuteApps(settings.reminderMuteApps),
    messages: { ...REMINDER_MESSAGES },
  }
}
