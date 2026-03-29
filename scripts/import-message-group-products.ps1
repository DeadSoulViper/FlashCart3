param(
  [Parameter(Mandatory = $true)]
  [string]$ZipPath
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path $ZipPath)) {
  throw "Zip file not found: $ZipPath"
}

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path | Split-Path -Parent
$tempDir = Join-Path $env:TEMP ("flashcart-import-" + [guid]::NewGuid().ToString())
New-Item -ItemType Directory -Force -Path $tempDir | Out-Null

try {
  Expand-Archive -LiteralPath $ZipPath -DestinationPath $tempDir -Force
  $csv = Get-ChildItem -Path $tempDir -Recurse -Filter *.csv | Select-Object -First 1

  if (-not $csv) {
    throw 'No CSV file found in the provided ZIP archive.'
  }

  Write-Host "Importing $($csv.FullName) ..."
  node (Join-Path $projectRoot 'scripts\import-message-group-products.mjs') $csv.FullName
}
finally {
  Remove-Item -LiteralPath $tempDir -Force -Recurse -ErrorAction SilentlyContinue
}
