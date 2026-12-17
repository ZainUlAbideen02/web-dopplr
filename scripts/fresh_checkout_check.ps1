$ErrorActionPreference = "Stop"

Write-Host "Fresh DOPPLR checkout verification"

Push-Location frontend
npm ci
npm run lint
npm run build
Pop-Location

Push-Location backend
uv sync --locked
uv run pytest -q
Pop-Location

Push-Location services/reports
npm ci
npm test
npm run build
Pop-Location

Write-Host "Fresh checkout checks complete."
