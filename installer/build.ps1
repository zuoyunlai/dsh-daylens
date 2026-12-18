param(
  [string]$Version = (Get-Content (Join-Path $PSScriptRoot '..\package.json') -Raw -Encoding UTF8 | ConvertFrom-Json).version,
  [string]$OutDir = (Join-Path (Resolve-Path (Join-Path $PSScriptRoot '..')).Path 'dist')
)
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$stage = Join-Path $env:TEMP ("daylens-payload-" + [guid]::NewGuid().ToString('N'))
$outDir = $OutDir
New-Item -ItemType Directory -Force -Path $stage, $outDir | Out-Null
$items = @('index.js', 'client.js', 'lib', 'collector', 'cordis.patch.yml', 'icon.svg', 'locale', 'README.md', 'README.en.md', 'PRIVACY.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'LICENSE', 'package.json')
foreach ($item in $items) {
  Copy-Item -LiteralPath (Join-Path $repo $item) -Destination (Join-Path $stage $item) -Recurse -Force
}
$zip = Join-Path $env:TEMP ("daylens-payload-" + [guid]::NewGuid().ToString('N') + '.zip')
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($stage, $zip, [System.IO.Compression.CompressionLevel]::Optimal, $false)
# Keep only DayLensSetup.cs in the staging dir before compiling.
Get-ChildItem -LiteralPath $stage -Force | Where-Object { $_.Name -ne 'DayLensSetup.cs' } | Remove-Item -Recurse -Force
$src = Join-Path $stage 'DayLensSetup.cs'
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'DayLensSetup.cs') -Destination $src -Force
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $csc)) { $csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
$exe = Join-Path $outDir ("dsh-daylens-$Version-setup.exe")
& $csc /nologo /target:winexe /optimize+ /out:$exe /resource:"$zip,payload.zip" /reference:System.dll /reference:System.Core.dll /reference:System.Windows.Forms.dll /reference:System.IO.Compression.dll /reference:System.IO.Compression.FileSystem.dll $src
if ($LASTEXITCODE -ne 0 -or -not (Test-Path $exe)) { throw "csc failed with exit code $LASTEXITCODE" }
Remove-Item -Recurse -Force $stage
$hash = (Get-FileHash -Algorithm SHA256 $exe).Hash.ToLowerInvariant()
Write-Host "Built: $exe"
Write-Host "SHA256: $hash"
Write-Host "Size: $((Get-Item $exe).Length) bytes"
