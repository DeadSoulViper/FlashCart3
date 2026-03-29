param(
  [Parameter(Mandatory = $true)]
  [string]$ZipPath
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path $ZipPath)) {
  throw "Zip file not found: $ZipPath"
}

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path | Split-Path -Parent
$tempDir = Join-Path $env:TEMP ("flashcart-barcode-import-" + [guid]::NewGuid().ToString())
New-Item -ItemType Directory -Force -Path $tempDir | Out-Null

try {
  Expand-Archive -LiteralPath $ZipPath -DestinationPath $tempDir -Force
  node (Join-Path $projectRoot 'scripts\import-barcode-image-dataset.mjs') $tempDir
}
finally {
  Remove-Item -LiteralPath $tempDir -Force -Recurse -ErrorAction SilentlyContinue
}
