$ErrorActionPreference = "Stop"

Write-Host "DOPPLR environment verification"
node --version
npm --version
uv --version
& uv python find 3.11

& nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader

$mongoCommands = @("mongod", "mongosh")
foreach ($command in $mongoCommands) {
    if (Get-Command $command -ErrorAction SilentlyContinue) {
        Write-Host "$command available"
    } else {
        Write-Host "$command unavailable"
    }
}

Write-Host "Local MongoDB or a valid MONGO_URI/Atlas URI is required for backend readiness."
