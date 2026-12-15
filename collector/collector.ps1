# dsh-habit foreground-window collector (Windows PowerShell 5.1+, ASCII source only).
# It samples the foreground window every few seconds and appends one JSON line per sample.
# No keystrokes, clipboard or screenshots are ever read. Excluded apps/titles are skipped
# before anything is written. The dsh-habit plugin copies this file into its data dir.
param(
  [string]$DataDir = "",
  [int]$MaxSamples = 0
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($DataDir)) {
  if ($env:DSH_HABIT_DIR) { $DataDir = $env:DSH_HABIT_DIR }
  else { $DataDir = Join-Path $env:USERPROFILE '.dsh\dsh-habit' }
}
$rawDir = Join-Path $DataDir 'raw'
$stateDir = Join-Path $DataDir 'state'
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
}
'@

try { Add-Type -TypeDefinition $nativeSource -Language CSharp | Out-Null } catch { }

$myPid = $PID
$mutex = New-Object System.Threading.Mutex($false, 'Local\dsh-habit-collector')
$acquired = $false
try {
  try { $acquired = $mutex.WaitOne(0, $false) }
  catch [System.Threading.AbandonedMutexException] { $acquired = $true }
  if (-not $acquired) { exit 0 }

  $startedAt = Get-NowMs
  [System.IO.File]::WriteAllText($pidPath, [string]$myPid, $utf8)
  $procCache = @{}
  $sampleCount = 0
  $lastErr = ''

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
      }

      $hwnd = [HabitNative]::GetForegroundWindow()
      $title = ''
      $app = ''
      $procId = 0
      if ($hwnd -ne [System.IntPtr]::Zero) {
        try { $title = [HabitNative]::WindowTitle($hwnd) } catch { $title = '' }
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
      } else { $app = 'Desktop' }

      $skipped = $false
      $appKey = $app.Trim().ToLowerInvariant()
      if ($appKey.EndsWith('.exe')) { $appKey = $appKey.Substring(0, $appKey.Length - 4) }
      if ($excludeApps -contains $appKey) { $skipped = $true }
      if (-not $skipped -and $excludeKws.Count -gt 0) {
        $titleLower = $title.ToLowerInvariant()
        foreach ($kw in $excludeKws) { if ($titleLower.IndexOf($kw, [System.StringComparison]::Ordinal) -ge 0) { $skipped = $true; break } }
      }

      $nowMs = Get-NowMs
      if (-not $skipped) {
        $isIdle = $false
        try { $isIdle = ([HabitNative]::IdleMs() -ge ($idleSec * 1000)) } catch { $isIdle = $false }
        $idleText = 'false'
        if ($isIdle) { $idleText = 'true' }
        $line = '{"v":1,"t":' + $nowMs + ',"app":' + (ConvertTo-HabitJson $app) + ',"title":' + (ConvertTo-HabitJson $title) + ',"idle":' + $idleText + '}'
        $dayFile = Join-Path $rawDir ((Get-Date).ToString('yyyy-MM-dd', [System.Globalization.CultureInfo]::InvariantCulture) + '.jsonl')
        [System.IO.File]::AppendAllText($dayFile, $line + "`n", $utf8)
      }

      $sampleCount += 1
      $beat = '{"v":1,"pid":' + $myPid + ',"startedAt":' + $startedAt + ',"lastBeat":' + $nowMs + ',"samples":' + $sampleCount + '}'
      try {
        $tmpBeat = $beatPath + '.tmp'
        [System.IO.File]::WriteAllText($tmpBeat, $beat, $utf8)
        [System.IO.File]::Copy($tmpBeat, $beatPath, $true)
        [System.IO.File]::Delete($tmpBeat)
      } catch { }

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
