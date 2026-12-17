$ErrorActionPreference = 'Stop'

$packageArgs = @{
  packageName    = 'dsh-daylens'
  fileType       = 'exe'
  url            = 'https://github.com/zuoyunlai/dsh-daylens/releases/download/v0.1.1/dsh-daylens-0.1.1-setup.exe'
  url64bit       = 'https://github.com/zuoyunlai/dsh-daylens/releases/download/v0.1.1/dsh-daylens-0.1.1-setup.exe'
  checksum       = '8382f03639ca9eef05fb67083caba7a44e1355eaa6750c4ca0e90d0b24b15539'
  checksumType   = 'sha256'
  checksum64     = '8382f03639ca9eef05fb67083caba7a44e1355eaa6750c4ca0e90d0b24b15539'
  checksumType64 = 'sha256'
  silentArgs     = '/S'
  validExitCodes = @(0)
  softwareName   = 'DayLens*'
}

Install-ChocolateyPackage @packageArgs
