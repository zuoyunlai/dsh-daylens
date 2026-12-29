$ErrorActionPreference = 'Stop'

$packageArgs = @{
  packageName    = 'dsh-daylens'
  fileType       = 'exe'
  url            = 'https://github.com/zuoyunlai/dsh-daylens/releases/download/v0.2.2/dsh-daylens-0.2.2-setup.exe'
  url64bit       = 'https://github.com/zuoyunlai/dsh-daylens/releases/download/v0.2.2/dsh-daylens-0.2.2-setup.exe'
  checksum       = '83c90da92591e0278d4876c51177cfc3ff9a5c5f46a3c087671d8eac2df1fb80'
  checksumType   = 'sha256'
  checksum64     = '83c90da92591e0278d4876c51177cfc3ff9a5c5f46a3c087671d8eac2df1fb80'
  checksumType64 = 'sha256'
  silentArgs     = '/S'
  validExitCodes = @(0)
  softwareName   = 'DayLens*'
}

Install-ChocolateyPackage @packageArgs
