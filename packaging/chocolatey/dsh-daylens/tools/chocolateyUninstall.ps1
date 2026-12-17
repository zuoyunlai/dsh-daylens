$ErrorActionPreference = 'Stop'

$installDir = Join-Path $env:LOCALAPPDATA 'Programs\DayLens'
$uninstaller = Join-Path $installDir 'uninstall.exe'
if (Test-Path -LiteralPath $uninstaller) {
  Start-Process -FilePath $uninstaller -ArgumentList '/uninstall', '/S' -Wait -NoNewWindow
  Start-Sleep -Seconds 3
} else {
  $key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\DayLens'
  if (Test-Path -LiteralPath $key) { Remove-Item -LiteralPath $key -Recurse -Force }
  if (Test-Path -LiteralPath $installDir) { Remove-Item -LiteralPath $installDir -Recurse -Force }
}
