$ErrorActionPreference = 'Stop'

$packageArgs = @{
  packageName    = 'dsh-daylens'
  fileType       = 'exe'
  url            = 'https://github.com/zuoyunlai/dsh-daylens/releases/download/v0.2.1/dsh-daylens-0.2.1-setup.exe'
  url64bit       = 'https://github.com/zuoyunlai/dsh-daylens/releases/download/v0.2.1/dsh-daylens-0.2.1-setup.exe'
  checksum       = '166175810c019d2a7dff42c8865627b7ebe8bd178cd299d12d0613cebf960199'
  checksumType   = 'sha256'
  checksum64     = '166175810c019d2a7dff42c8865627b7ebe8bd178cd299d12d0613cebf960199'
  checksumType64 = 'sha256'
  silentArgs     = '/S'
  validExitCodes = @(0)
  softwareName   = 'DayLens*'
}

Install-ChocolateyPackage @packageArgs
