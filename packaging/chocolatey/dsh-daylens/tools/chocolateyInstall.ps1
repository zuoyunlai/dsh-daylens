$ErrorActionPreference = 'Stop'

$packageArgs = @{
  packageName    = 'dsh-daylens'
  fileType       = 'exe'
  url            = 'https://github.com/zuoyunlai/dsh-daylens/releases/download/v0.2.0/dsh-daylens-0.2.0-setup.exe'
  url64bit       = 'https://github.com/zuoyunlai/dsh-daylens/releases/download/v0.2.0/dsh-daylens-0.2.0-setup.exe'
  checksum       = '1b4f447c32d811b40ca1440c11234e34a43fae086faa0d344a5b27a595a48314'
  checksumType   = 'sha256'
  checksum64     = '1b4f447c32d811b40ca1440c11234e34a43fae086faa0d344a5b27a595a48314'
  checksumType64 = 'sha256'
  silentArgs     = '/S'
  validExitCodes = @(0)
  softwareName   = 'DayLens*'
}

Install-ChocolateyPackage @packageArgs
