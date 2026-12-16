# dsh-habit foreground-window collector (Windows PowerShell 5.1+, ASCII source only).
# It samples the foreground window every few seconds and appends one JSON line per sample.
# No keystrokes, clipboard or screenshots are ever read. Excluded apps/titles are skipped
# before anything is written. The dsh-habit plugin copies this file into its data dir.
param(
  [string]$DataDir = "",
  [int]$MaxSamples = 0,
  [string]$MutexName = "Local\dsh-habit-collector",
  [string]$ToastFile = ""
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($DataDir)) {
  if ($env:DSH_HABIT_DIR) { $DataDir = $env:DSH_HABIT_DIR }
  else { $DataDir = Join-Path $env:USERPROFILE '.dsh\dsh-habit' }
}
$rawDir = Join-Path $DataDir 'raw'
$stateDir = Join-Path $DataDir 'state'
# Default redaction text (the Chinese word for "hidden") as Unicode code points so this source stays ASCII-only for PowerShell 5.1.
$privacyDefaultReplacement = ([string][char]0x5DF2) + [char]0x9690 + [char]0x85CF
$settingsPath = Join-Path $DataDir 'settings.json'
$beatPath = Join-Path $stateDir 'collector.json'
$pidPath = Join-Path $stateDir 'collector.pid'
$errLog = Join-Path $stateDir 'collector.err.log'
$utf8 = New-Object System.Text.UTF8Encoding($false)

try {
  New-Item -ItemType Directory -Force -Path $rawDir, $stateDir | Out-Null
} catch { exit 1 }

function Write-ErrLog([string]$msg) {
  try {
    $stamp = [System.DateTimeOffset]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ssZ', [System.Globalization.CultureInfo]::InvariantCulture)
    Add-Content -LiteralPath $errLog -Value ("$stamp $msg") -Encoding UTF8
  } catch { }
}

function Get-NowMs {
  return [System.DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
}

function Show-HabitBalloon([string]$title, [string]$body) {
  try {
    Add-Type -AssemblyName System.Windows.Forms
    Add-Type -AssemblyName System.Drawing
    $ni = New-Object System.Windows.Forms.NotifyIcon
    $ni.Icon = [System.Drawing.SystemIcons]::Information
    $ni.Visible = $true
    $ni.ShowBalloonTip(8000, $title, $body, [System.Windows.Forms.ToolTipIcon]::Info)
    Start-Sleep -Milliseconds 8500
    $ni.Visible = $false
    $ni.Dispose()
  } catch {
    Write-ErrLog ('balloon failed: ' + [string]$_.Exception.Message)
  }
}

function ConvertFrom-ClockMinutes([string]$value) {
  if ([string]::IsNullOrWhiteSpace($value)) { return -1 }
  $m = [regex]::Match($value.Trim(), '^(\d{1,2}):(\d{2})$')
  if (-not $m.Success) { return -1 }
  $hh = [int]$m.Groups[1].Value
  $mi = [int]$m.Groups[2].Value
  if ($hh -lt 0 -or $hh -gt 23 -or $mi -lt 0 -or $mi -gt 59) { return -1 }
  return ($hh * 60 + $mi)
}

function Test-ClockWindow([int]$minuteOfDay, [int]$startMin, [int]$endMin) {
  if ($startMin -lt 0 -or $endMin -lt 0 -or $startMin -eq $endMin) { return $false }
  if ($startMin -lt $endMin) { return ($minuteOfDay -ge $startMin -and $minuteOfDay -lt $endMin) }
  return ($minuteOfDay -ge $startMin -or $minuteOfDay -lt $endMin)
}

function Get-TodayActiveMinutes([int]$sampleMs) {
  try {
    $dayFile = Join-Path $rawDir ((Get-Date).ToString('yyyy-MM-dd', [System.Globalization.CultureInfo]::InvariantCulture) + '.jsonl')
    if (-not [System.IO.File]::Exists($dayFile)) { return 0 }
    $text = [System.IO.File]::ReadAllText($dayFile, [System.Text.Encoding]::UTF8)
    $count = [regex]::Matches($text, '"idle":false').Count
    return [int][Math]::Round((([double]$count * [double]$sampleMs) / 60000.0))
  } catch { return 0 }
}

# Spawns a short-lived copy of this script in -ToastFile mode, detached from the sample loop.
function Send-HabitToast([string]$title, [string]$body, [string]$kind) {
  try {
    $toastDir = Join-Path $stateDir 'toasts'
    [void][System.IO.Directory]::CreateDirectory($toastDir)
    $file = Join-Path $toastDir ('toast-' + $PID + '-' + (Get-NowMs) + '.json')
    $payloadJson = '{"title":' + (ConvertTo-HabitJson $title) + ',"text":' + (ConvertTo-HabitJson $body) + '}'
    [System.IO.File]::WriteAllText($file, $payloadJson, $utf8)
    $psExe = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
    $argLine = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $PSCommandPath + '" -ToastFile "' + $file + '"'
    $null = Start-Process -FilePath $psExe -ArgumentList $argLine -WindowStyle Hidden -PassThru
    $script:lastAttemptAt = Get-NowMs
    $script:lastKind = $kind
    $script:lastText = $body
    $script:lastError = ''
    return $true
  } catch {
    $msg = [string]$_.Exception.Message
    $script:lastAttemptAt = Get-NowMs
    $script:lastKind = $kind
    $script:lastText = $body
    $script:lastError = $msg
    Write-ErrLog ('toast spawn failed: ' + $msg)
    return $false
  }
}

function Save-ReminderState {
  try {
    $json = '{"v":1,"nightFiredOn":' + (ConvertTo-HabitJson ([string]$script:nightFiredOn)) + ',"lastAttemptAt":' + [int64]$script:lastAttemptAt + ',"lastKind":' + (ConvertTo-HabitJson ([string]$script:lastKind)) + ',"lastText":' + (ConvertTo-HabitJson ([string]$script:lastText)) + ',"lastError":' + (ConvertTo-HabitJson ([string]$script:lastError)) + '}'
    $stateFile = Join-Path $stateDir 'reminders.json'
    $tmpState = $stateFile + '.tmp'
    [System.IO.File]::WriteAllText($tmpState, $json, $utf8)
    [System.IO.File]::Copy($tmpState, $stateFile, $true)
    [System.IO.File]::Delete($tmpState)
  } catch { }
}

if (-not [string]::IsNullOrWhiteSpace($ToastFile)) {
  try {
    $payloadText = [System.IO.File]::ReadAllText($ToastFile, [System.Text.Encoding]::UTF8)
    $payload = $payloadText | ConvertFrom-Json
    $toastTitle = [string]$payload.title
    $toastBody = [string]$payload.text
    if (-not $toastTitle) { $toastTitle = 'DSH Habit' }
    Show-HabitBalloon $toastTitle $toastBody
  } catch {
    Write-ErrLog ('toast mode error: ' + [string]$_.Exception.Message)
  }
  try { if ([System.IO.File]::Exists($ToastFile)) { [System.IO.File]::Delete($ToastFile) } } catch { }
  exit 0
}

function ConvertTo-HabitJson([string]$s) {
  if ($null -eq $s) { return '""' }
  $sb = New-Object System.Text.StringBuilder
  [void]$sb.Append('"')
  foreach ($ch in $s.ToCharArray()) {
    $code = [int]$ch
    if ($code -eq 34) { [void]$sb.Append('\"') }
    elseif ($code -eq 92) { [void]$sb.Append('\\') }
    elseif ($code -eq 8) { [void]$sb.Append('\b') }
    elseif ($code -eq 12) { [void]$sb.Append('\f') }
    elseif ($code -eq 10) { [void]$sb.Append('\n') }
    elseif ($code -eq 13) { [void]$sb.Append('\r') }
    elseif ($code -eq 9) { [void]$sb.Append('\t') }
    elseif ($code -lt 32) { [void]$sb.Append(('\u{0:x4}' -f $code)) }
    else { [void]$sb.Append($ch) }
  }
  [void]$sb.Append('"')
  return $sb.ToString()
}

$nativeSource = @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class HabitNative {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)] public static extern int GetWindowTextLength(IntPtr hWnd);
  [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [StructLayout(LayoutKind.Sequential)] public struct LASTINPUTINFO { public uint cbSize; public uint dwTime; }
  [DllImport("user32.dll")] public static extern bool GetLastInputInfo(ref LASTINPUTINFO plii);
  [DllImport("kernel32.dll", SetLastError = true)] public static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)] public static extern bool QueryFullProcessImageName(IntPtr hProcess, uint flags, StringBuilder sb, ref uint size);
  [DllImport("kernel32.dll")] public static extern bool CloseHandle(IntPtr hObject);
  public static string ProcessName(uint pid) {
    IntPtr h = OpenProcess(0x1000, false, pid);
    if (h == IntPtr.Zero) return "";
    try {
      StringBuilder sb = new StringBuilder(1024);
      uint size = (uint)sb.Capacity;
      if (!QueryFullProcessImageName(h, 0, sb, ref size)) return "";
      string path = sb.ToString();
      try { return System.IO.Path.GetFileNameWithoutExtension(path); } catch { return ""; }
    } finally { CloseHandle(h); }
  }
  public static string WindowTitle(IntPtr hWnd) {
    if (hWnd == IntPtr.Zero) return "";
    int len = GetWindowTextLength(hWnd);
    if (len <= 0) return "";
    StringBuilder sb = new StringBuilder(len + 2);
    GetWindowText(hWnd, sb, sb.Capacity);
    return sb.ToString();
  }
  public static uint IdleMs() {
    LASTINPUTINFO info = new LASTINPUTINFO();
    info.cbSize = (uint)Marshal.SizeOf(typeof(LASTINPUTINFO));
    if (!GetLastInputInfo(ref info)) return 0;
    unchecked {
      return ((uint)Environment.TickCount) - info.dwTime;
    }
  }
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr hWndParent, EnumWindowsProc cb, IntPtr lParam);
  // UWP apps are drawn in a frame window owned by ApplicationFrameHost.exe; the real app owns a child window.
  public static uint UwpChildPid(IntPtr hwnd) {
    uint hostPid;
    GetWindowThreadProcessId(hwnd, out hostPid);
    uint found = 0;
    EnumChildWindows(hwnd, delegate(IntPtr child, IntPtr lp) {
      uint pid;
      GetWindowThreadProcessId(child, out pid);
      if (pid != 0 && pid != hostPid) { found = pid; return false; }
      return true;
    }, IntPtr.Zero);
    return found;
  }
  [DllImport("wtsapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)] public static extern bool WTSQuerySessionInformationW(IntPtr hServer, int sessionId, int infoClass, out IntPtr ppBuffer, out uint bytesReturned);
  [DllImport("wtsapi32.dll")] public static extern void WTSFreeMemory(IntPtr p);
  // Returns 1 = locked, 0 = unlocked, -1 = unknown.
  // WTSSessionInfoEx (25) level 1: DWORD Level at 0, union at offset 8 (8-byte alignment),
  // SessionId at 8, SessionState at 12, SessionFlags at 16. Windows 10/11: 0 = locked, 1 = unlocked.
  public static int IsSessionLocked() {
    IntPtr buf; uint bytes;
    if (!WTSQuerySessionInformationW(IntPtr.Zero, -1, 25, out buf, out bytes) || buf == IntPtr.Zero) return -1;
    try {
      if (bytes < 20) return -1;
      if (Marshal.ReadInt32(buf, 0) != 1) return -1;
      int flags = Marshal.ReadInt32(buf, 16);
      if (flags == 0) return 1;
      if (flags == 1) return 0;
      return -1;
    } finally { WTSFreeMemory(buf); }
  }
}
'@

try { Add-Type -TypeDefinition $nativeSource -Language CSharp | Out-Null } catch { }

$myPid = $PID
$mutex = New-Object System.Threading.Mutex($false, $MutexName)
$acquired = $false
try {
  try { $acquired = $mutex.WaitOne(0, $false) }
  catch [System.Threading.AbandonedMutexException] { $acquired = $true }
  if (-not $acquired) { exit 0 }

  $startedAt = Get-NowMs
  [System.IO.File]::WriteAllText($pidPath, [string]$myPid, $utf8)
  $procCache = @{}
  $sampleCount = 0
  $idleSince = $null
  $lastErr = ''
  $workStreakStart = $null

  $scriptHash = ''
  try {
    $sha = [System.Security.Cryptography.SHA256]::Create()
    $scriptBytes = [System.IO.File]::ReadAllBytes($PSCommandPath)
    $hashBytes = $sha.ComputeHash($scriptBytes)
    $scriptHash = -join ($hashBytes | ForEach-Object { $_.ToString('x2') })
    $sha.Dispose()
  } catch { $scriptHash = '' }

  $script:nightFiredOn = ''
  $script:lastAttemptAt = [int64]0
  $script:lastKind = ''
  $script:lastText = ''
  $script:lastError = ''
  try {
    $remStateFile = Join-Path $stateDir 'reminders.json'
    if ([System.IO.File]::Exists($remStateFile)) {
      $remSaved = [System.IO.File]::ReadAllText($remStateFile, $utf8) | ConvertFrom-Json
      if ($null -ne $remSaved) {
        if ($null -ne $remSaved.nightFiredOn) { $script:nightFiredOn = [string]$remSaved.nightFiredOn }
        try { $script:lastAttemptAt = [int64]$remSaved.lastAttemptAt } catch { }
        if ($null -ne $remSaved.lastKind) { $script:lastKind = [string]$remSaved.lastKind }
        if ($null -ne $remSaved.lastText) { $script:lastText = [string]$remSaved.lastText }
        if ($null -ne $remSaved.lastError) { $script:lastError = [string]$remSaved.lastError }
      }
    }
  } catch { }

  try {
    while ($true) {
      $settings = $null
      try {
        if ([System.IO.File]::Exists($settingsPath)) {
          $txt = [System.IO.File]::ReadAllText($settingsPath, [System.Text.Encoding]::UTF8)
          if (-not [string]::IsNullOrWhiteSpace($txt)) { $settings = $txt | ConvertFrom-Json }
        }
      } catch { $settings = $null }

      if ($null -ne $settings -and $settings.enabled -eq $false) { break }

      $sampleMs = 5000
      $idleSec = 300
      $excludeApps = @()
      $excludeKws = @()
      $privacyRules = @()
      if ($null -ne $settings) {
        try { $v = [int]$settings.sampleIntervalMs; if ($v -ge 1000 -and $v -le 60000) { $sampleMs = $v } } catch { }
        try { $v = [int]$settings.idleThresholdSec; if ($v -ge 30 -and $v -le 7200) { $idleSec = $v } } catch { }
        if ($null -ne $settings.excludeApps) {
          foreach ($a in @($settings.excludeApps)) {
            if ($null -ne $a) { $n = ([string]$a).Trim().ToLowerInvariant(); if ($n.EndsWith('.exe')) { $n = $n.Substring(0, $n.Length - 4) }; if ($n) { $excludeApps += $n } }
          }
        }
        if ($null -ne $settings.excludeTitleKeywords) {
          foreach ($k in @($settings.excludeTitleKeywords)) {
            if ($null -ne $k) { $n = ([string]$k).Trim().ToLowerInvariant(); if ($n) { $excludeKws += $n } }
          }
        }
        if ($null -ne $settings.privacyRules) {
          foreach ($rule in @($settings.privacyRules)) {
            if ($null -eq $rule) { continue }
            $pattern = ''
            try { $pattern = [string]$rule.pattern } catch { $pattern = '' }
            if (-not $pattern) { continue }
            $rx = $null
            try { $rx = New-Object System.Text.RegularExpressions.Regex($pattern, [System.Text.RegularExpressions.RegexOptions]::IgnoreCase, [TimeSpan]::FromMilliseconds(200)) } catch { $rx = $null }
            if ($null -eq $rx) { continue }
            $field = 'title'
            try { if ([string]$rule.field -eq 'app') { $field = 'app' } } catch { }
            $action = 'redact'
            try { if ([string]$rule.action -eq 'drop') { $action = 'drop' } } catch { }
            $replacement = $privacyDefaultReplacement
            try { if ($null -ne $rule.replacement -and ([string]$rule.replacement).Length -gt 0) { $replacement = [string]$rule.replacement } } catch { }
            $privacyRules += New-Object psobject -Property @{ regex = $rx; field = $field; action = $action; replacement = $replacement }
          }
        }
      }

      $remNightEnabled = $false
      $remNightStart = -1
      $remNightEnd = -1
      $remWorkEnabled = $false
      $remWorkMinutes = 50
      $remQuietEnabled = $false
      $remQuietStart = -1
      $remQuietEnd = -1
      $remMutedUntil = 0.0
      $remMuteApps = @()
      $remWorkTitle = ''
      $remWorkBody = ''
      $remNightTitle = ''
      $remNightBodyHours = ''
      $remNightBodyMinutes = ''
      if ($null -ne $settings -and $null -ne $settings.reminders) {
        $rem = $settings.reminders
        try { if ($rem.nightEnabled -eq $true) { $remNightEnabled = $true } } catch { }
        try { $remNightStart = ConvertFrom-ClockMinutes ([string]$rem.nightTime) } catch { $remNightStart = -1 }
        try { $remNightEnd = ConvertFrom-ClockMinutes ([string]$rem.nightEnd) } catch { $remNightEnd = -1 }
        try { if ($rem.workEnabled -eq $true) { $remWorkEnabled = $true } } catch { }
        try { $v = [int]$rem.workMinutes; if ($v -ge 20 -and $v -le 180) { $remWorkMinutes = $v } } catch { }
        try { if ($rem.quietEnabled -eq $true) { $remQuietEnabled = $true } } catch { }
        try { $remQuietStart = ConvertFrom-ClockMinutes ([string]$rem.quietStart) } catch { $remQuietStart = -1 }
        try { $remQuietEnd = ConvertFrom-ClockMinutes ([string]$rem.quietEnd) } catch { $remQuietEnd = -1 }
        try { $v = [double]$rem.mutedUntil; if ($v -gt 0) { $remMutedUntil = $v } } catch { }
        if ($null -ne $rem.muteApps) {
          foreach ($a in @($rem.muteApps)) {
            if ($null -ne $a) {
              $n = ([string]$a).Trim().ToLowerInvariant()
              if ($n.EndsWith('.exe')) { $n = $n.Substring(0, $n.Length - 4) }
              if ($n) { $remMuteApps += $n }
            }
          }
        }
        if ($null -ne $rem.messages) {
          try { $remWorkTitle = [string]$rem.messages.workTitle } catch { }
          try { $remWorkBody = [string]$rem.messages.workBody } catch { }
          try { $remNightTitle = [string]$rem.messages.nightTitle } catch { }
          try { $remNightBodyHours = [string]$rem.messages.nightBodyHours } catch { }
          try { $remNightBodyMinutes = [string]$rem.messages.nightBodyMinutes } catch { }
        }
      }

      $pauseUntil = 0.0
      if ($null -ne $settings) {
        try { $pv = [double]$settings.pauseUntil; if ($pv -gt 0) { $pauseUntil = $pv } } catch { }
      }

      $hwnd = [HabitNative]::GetForegroundWindow()
      $title = ''
      $app = ''
      $procId = 0
      if ($hwnd -ne [System.IntPtr]::Zero) {
        try { $title = [HabitNative]::WindowTitle($hwnd) } catch { $title = '' }
        if ($title.Length -gt 1000) { $title = $title.Substring(0, 1000) }
        try {
          [uint32]$wpid = 0
          [void][HabitNative]::GetWindowThreadProcessId($hwnd, [ref]$wpid)
          $procId = [int]$wpid
        } catch { $procId = 0 }
      }
      if ($procId -gt 0) {
        if ($procCache.ContainsKey($procId)) { $app = $procCache[$procId] }
        else {
          $app = ''
          try { $app = [HabitNative]::ProcessName([uint32]$procId) } catch { $app = '' }
          if (-not $app) { try { $app = (Get-Process -Id $procId -ErrorAction Stop).ProcessName } catch { $app = 'unknown' } }
          if ($procCache.Count -gt 500) { $procCache.Clear() }
          $procCache[$procId] = $app
        }
        # UWP apps are drawn in a frame window owned by ApplicationFrameHost.exe; report the hosted app instead,
        # keeping the host name if the child lookup fails (ActivityWatch aw-watcher-window windows.py/lib.py).
        if ($app -ieq 'ApplicationFrameHost' -and $hwnd -ne [System.IntPtr]::Zero) {
          $uwpPid = 0
          try { $uwpPid = [int][HabitNative]::UwpChildPid($hwnd) } catch { $uwpPid = 0 }
          if ($uwpPid -gt 0) {
            $uwpName = ''
            if ($procCache.ContainsKey($uwpPid)) { $uwpName = $procCache[$uwpPid] }
            else {
              try { $uwpName = [HabitNative]::ProcessName([uint32]$uwpPid) } catch { $uwpName = '' }
              if (-not $uwpName) { try { $uwpName = (Get-Process -Id $uwpPid -ErrorAction Stop).ProcessName } catch { $uwpName = '' } }
              if ($uwpName) { if ($procCache.Count -gt 500) { $procCache.Clear() }; $procCache[$uwpPid] = $uwpName }
            }
            if ($uwpName -and ($uwpName -ine 'ApplicationFrameHost')) { $app = $uwpName }
          }
        }
      } else { $app = '' }

      $originalAppKey = $app.Trim().ToLowerInvariant()
      if ($originalAppKey.EndsWith('.exe')) { $originalAppKey = $originalAppKey.Substring(0, $originalAppKey.Length - 4) }

      $skipped = $false
      $appKey = $app.Trim().ToLowerInvariant()
      if ($appKey.EndsWith('.exe')) { $appKey = $appKey.Substring(0, $appKey.Length - 4) }
      if ($excludeApps -contains $appKey) { $skipped = $true }
      if (-not $skipped -and $excludeKws.Count -gt 0) {
        $titleLower = $title.ToLowerInvariant()
        foreach ($kw in $excludeKws) { if ($titleLower.IndexOf($kw, [System.StringComparison]::Ordinal) -ge 0) { $skipped = $true; break } }
      }

      # Regex privacy rules (ActivityWatch-style watcher-side filter): drop the sample, or redact the matched field.
      if (-not $skipped -and $privacyRules.Count -gt 0) {
        foreach ($rule in $privacyRules) {
          $val = $title
          if ($rule.field -eq 'app') { $val = $app }
          if ($val -and $rule.regex.IsMatch($val)) {
            if ($rule.action -eq 'drop') { $skipped = $true; break }
            if ($rule.field -eq 'app') { $app = $rule.replacement } else { $title = $rule.replacement }
          }
        }
      }

      $nowMs = Get-NowMs
      $pausedNow = ($pauseUntil -gt [double]$nowMs)
      $idleMs = 0
      try { $idleMs = [double][HabitNative]::IdleMs() } catch { $idleMs = 0 }
      $lockedState = -1
      try { $lockedState = [int][HabitNative]::IsSessionLocked() } catch { $lockedState = -1 }
      $locked = ($lockedState -eq 1)
      $idleByTime = ($idleMs -ge ([double]$idleSec * 1000))

      # No foreground window on an unlocked session = secure desktop / transition (UAC, logon, desktop switch).
      # Skip the poll like AW's window watcher; when locked we still write an idle sample so AFK is recorded immediately.
      $skipNoWindow = ($hwnd -eq [System.IntPtr]::Zero -and -not $locked)

      $isIdle = $locked -or $idleByTime
      if ($isIdle) {
        if ($null -eq $idleSince) {
          # Idle-triggered AFK starts at the last input; lock-triggered AFK starts at lock detection (AW aw-watcher-afk).
          if ($locked -and -not $idleByTime) { $idleSince = [int64]$nowMs }
          else { $idleSince = [int64]($nowMs - $idleMs) }
        }
      } else {
        $idleSince = $null
      }

      # Temporary pause: keep heartbeating but write no raw sample and clear active/idle state so
      # reminders do not fire based on paused time. Resumes automatically when pauseUntil passes.
      if ($pausedNow) { $idleSince = $null }

      if (-not $pausedNow -and -not $skipped -and -not $skipNoWindow) {
        $idleText = 'false'
        if ($isIdle) { $idleText = 'true' }
        $line = '{"v":1,"t":' + $nowMs + ',"app":' + (ConvertTo-HabitJson $app) + ',"title":' + (ConvertTo-HabitJson $title) + ',"idle":' + $idleText
        if ($isIdle -and $null -ne $idleSince) { $line = $line + ',"idleSince":' + [int64]$idleSince }
        $line = $line + '}'
        $dayFile = Join-Path $rawDir ((Get-Date).ToString('yyyy-MM-dd', [System.Globalization.CultureInfo]::InvariantCulture) + '.jsonl')
        [System.IO.File]::AppendAllText($dayFile, $line + "`n", $utf8)
      }

      $sampleCount += 1
      $beat = '{"v":1,"pid":' + $myPid + ',"startedAt":' + $startedAt + ',"lastBeat":' + $nowMs + ',"samples":' + $sampleCount + ',"scriptHash":' + (ConvertTo-HabitJson $scriptHash) + '}'
      try {
        # Atomic-ish replace so the host never reads a half-written heartbeat.
        $tmpBeat = $beatPath + '.tmp.' + $PID
        [System.IO.File]::WriteAllText($tmpBeat, $beat, $utf8)
        try {
          if ([System.IO.File]::Exists($beatPath)) { [System.IO.File]::Replace($tmpBeat, $beatPath, $null) }
          else { [System.IO.File]::Move($tmpBeat, $beatPath) }
        } catch {
          [System.IO.File]::Copy($tmpBeat, $beatPath, $true)
          [System.IO.File]::Delete($tmpBeat)
        }
      } catch { }

      # Reminders and queued Windows notifications (test button / daily report ready).
      try {
        $nowLocal = Get-Date
        $minuteOfDay = [int]$nowLocal.Hour * 60 + [int]$nowLocal.Minute
        $todayStr = $nowLocal.ToString('yyyy-MM-dd', [System.Globalization.CultureInfo]::InvariantCulture)
        $yesterdayStr = $nowLocal.AddDays(-1).ToString('yyyy-MM-dd', [System.Globalization.CultureInfo]::InvariantCulture)
        $nowClock = $nowLocal.ToString('HH:mm', [System.Globalization.CultureInfo]::InvariantCulture)

        # 1) queued toast requests written by the DSH host (test reminder / report generated).
        $toastReqFile = Join-Path $stateDir 'toast-request.json'
        if ([System.IO.File]::Exists($toastReqFile)) {
          try {
            $reqText = [System.IO.File]::ReadAllText($toastReqFile, $utf8)
            [System.IO.File]::Delete($toastReqFile)
            if (-not [string]::IsNullOrWhiteSpace($reqText)) {
              $reqObj = $reqText | ConvertFrom-Json
              $reqAt = 0.0
              try { $reqAt = [double]$reqObj.at } catch { $reqAt = 0.0 }
              $ageMs = [double]$nowMs - $reqAt
              if ($ageMs -ge 0 -and $ageMs -le 120000) {
                $reqKind = [string]$reqObj.kind
                if (-not $reqKind) { $reqKind = 'test' }
                [void](Send-HabitToast ([string]$reqObj.title) ([string]$reqObj.text) $reqKind)
                Save-ReminderState
              }
            }
          } catch { Write-ErrLog ('toast request error: ' + [string]$_.Exception.Message) }
        }

        # 2) reminder gates: temp mute, quiet hours and foreground mute apps suppress both reminders.
        $muteAppHit = $false
        if ($originalAppKey -and $remMuteApps.Count -gt 0 -and ($remMuteApps -contains $originalAppKey)) { $muteAppHit = $true }
        $mutedBySetting = ($remMutedUntil -gt [double]$nowMs)
        $quietNow = ($remQuietEnabled -and (Test-ClockWindow $minuteOfDay $remQuietStart $remQuietEnd))
        $blocked = ($mutedBySetting -or $quietNow -or $muteAppHit)
        $activeNow = ((-not $pausedNow) -and (-not $isIdle) -and (-not $skipNoWindow) -and ($hwnd -ne [System.IntPtr]::Zero))

        # Continuous-activity timer: only active (non-idle, unlocked, foreground) polls count.
        if (-not $activeNow) { $workStreakStart = $null }
        elseif ($null -eq $workStreakStart) { $workStreakStart = [int64]$nowMs }

        $firedNight = $false
        if ($remNightEnabled -and $activeNow -and (-not $blocked) -and $remNightStart -ge 0 -and $remNightEnd -ge 0 -and $remNightStart -ne $remNightEnd -and (Test-ClockWindow $minuteOfDay $remNightStart $remNightEnd)) {
          $nightKey = ''
          if ($remNightStart -lt $remNightEnd) { $nightKey = $todayStr }
          elseif ($minuteOfDay -ge $remNightStart) { $nightKey = $todayStr }
          else { $nightKey = $yesterdayStr }
          if ($nightKey -and ($nightKey -ne [string]$script:nightFiredOn)) {
            $activeMinutes = Get-TodayActiveMinutes $sampleMs
            $hours = [int][Math]::Floor($activeMinutes / 60)
            $mins = $activeMinutes % 60
            $nightBody = $remNightBodyMinutes
            if ($activeMinutes -ge 60) { $nightBody = $remNightBodyHours }
            $nightBody = $nightBody.Replace('{time}', $nowClock).Replace('{hours}', [string]$hours).Replace('{minutes}', [string]$mins)
            [void](Send-HabitToast $remNightTitle $nightBody 'night')
            $script:nightFiredOn = $nightKey
            Save-ReminderState
            $firedNight = $true
            $workStreakStart = [int64]$nowMs
          }
        }

        if ((-not $firedNight) -and $remWorkEnabled -and $activeNow -and (-not $blocked) -and $null -ne $workStreakStart) {
          $limitMs = [double]$remWorkMinutes * 60000.0
          $elapsedMs = [double]$nowMs - [double]$workStreakStart
          if ($elapsedMs -ge $limitMs) {
            $workBody = $remWorkBody.Replace('{minutes}', [string]$remWorkMinutes)
            [void](Send-HabitToast $remWorkTitle $workBody 'work')
            Save-ReminderState
            $workStreakStart = [int64]$nowMs
          }
        }
      } catch { Write-ErrLog ('reminder error: ' + [string]$_.Exception.Message) }

      if ($MaxSamples -gt 0 -and $sampleCount -ge $MaxSamples) { break }
      Start-Sleep -Milliseconds $sampleMs
    }
  } catch {
    $lastErr = [string]$_.Exception.Message
    Write-ErrLog ('collector error: ' + $lastErr)
  }
} finally {
  try {
    if ([System.IO.File]::Exists($pidPath)) {
      $owner = [string][System.IO.File]::ReadAllText($pidPath, $utf8)
      if ($owner.Trim() -eq [string]$myPid) { [System.IO.File]::Delete($pidPath) }
    }
  } catch { }
  try { if ($acquired) { $mutex.ReleaseMutex() } } catch { }
}
