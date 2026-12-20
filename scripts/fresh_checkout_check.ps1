$ErrorActionPreference = "Stop"

Write-Host "Fresh DOPPLR checkout verification"

function Invoke-Checked {
    param([string]$Program, [string[]]$Arguments)
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "$Program $Arguments failed with exit code $LASTEXITCODE"
    }
}

$repoRoot = Split-Path $PSScriptRoot -Parent
Push-Location (Join-Path $repoRoot 'frontend')
try {
    Invoke-Checked npm @('ci')
    Invoke-Checked npm @('run', 'lint')
    Invoke-Checked npm @('run', 'build')
} finally { Pop-Location }

Push-Location (Join-Path $repoRoot 'backend')
try {
    Invoke-Checked uv @('sync', '--locked')
    Invoke-Checked uv @('run', 'pytest', '-q')
} finally { Pop-Location }

Push-Location (Join-Path $repoRoot 'services/reports')
try {
    Invoke-Checked npm @('ci')
    Invoke-Checked npm @('test')
    Invoke-Checked npm @('run', 'build')
} finally { Pop-Location }

Write-Host "Fresh checkout checks complete."
