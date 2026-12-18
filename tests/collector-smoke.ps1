# Windows collector smoke test: isolated temp data dir, one sample, check raw + heartbeat.
# Run from repo root: pwsh tests/collector-smoke.ps1
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$collector = Join-Path $repo 'collector\collector.ps1'
if (-not (Test-Path -LiteralPath $collector)) { Write-Error "collector not found: $collector"; exit 2 }
$tmp = Join-Path ([System.IO.Path]::GetTempPath()) ('daylens-collector-smoke-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
try {
  '{"enabled":true,"sampleIntervalMs":1000,"excludeApps":[],"excludeTitleKeywords":[],"privacyRules":[]}' | Set-Content -LiteralPath (Join-Path $tmp 'settings.json') -Encoding ASCII
  $mutex = 'Local\dsh-daylens-smoke-' + [guid]::NewGuid().ToString('N')
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = 'powershell.exe'
  $psi.Arguments = '-NoProfile -ExecutionPolicy Bypass -File "' + $collector + '" -DataDir "' + $tmp + '" -MaxSamples 1 -MutexName "' + $mutex + '"'
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $p = [System.Diagnostics.Process]::Start($psi)
  if (-not $p.WaitForExit(25000)) {
    try { $p.Kill() } catch { }
    Write-Error 'collector did not exit within 25s'
    exit 1
  }
  if ($p.ExitCode -ne 0) { Write-Error "collector exited with code $($p.ExitCode)"; exit 1 }
  $rawFiles = @(Get-ChildItem -LiteralPath (Join-Path $tmp 'raw') -Filter '*.jsonl' -File -ErrorAction SilentlyContinue)
  if ($rawFiles.Count -lt 1) { Write-Error 'collector wrote no raw jsonl file'; exit 1 }
  $first = Get-Content -LiteralPath $rawFiles[0].FullName -Encoding UTF8 | Select-Object -First 1
  if (-not $first) { Write-Error 'collector raw file is empty'; exit 1 }
  $sample = $first | ConvertFrom-Json
  if (-not $sample.app -or ($null -eq $sample.t)) { Write-Error 'collector raw sample missing app/timestamp'; exit 1 }
  $beatPath = Join-Path $tmp 'state\collector.json'
  if (-not (Test-Path -LiteralPath $beatPath)) { Write-Error 'collector heartbeat not written'; exit 1 }
  $beat = Get-Content -LiteralPath $beatPath -Raw -Encoding UTF8 | ConvertFrom-Json
  if ([int]$beat.samples -lt 1) { Write-Error 'collector heartbeat samples < 1'; exit 1 }
  Write-Host "collector smoke OK: app=$($sample.app) samples=$($beat.samples) heartbeat=$($beat.lastBeat)"
} finally {
  Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue
}
