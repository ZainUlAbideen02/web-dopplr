# DOPPLR

Acoustic gesture recognition from spectrogram images. This semester project brings the team's PyTorch experiments into a Next.js application with a FastAPI inference service, MongoDB storage and Express report exports.

**Status** — Phase 1 foundation complete. Authentication, inference and database-backed features arrive in later phases.

| Team member | Roll number |
| --- | --- |
| Muhammad Usman | 241373 |
| Azka Ateeq Abbasi | 241439 |
| M. Zain ul Abidien | 241475 |

## Phase 1 architecture

- `frontend/`: Next.js App Router, TypeScript, Tailwind CSS, Lucide and Recharts on port 3000.
- `backend/`: FastAPI, Pydantic and PyMongo on port 8000.
- `services/reports/`: Express TypeScript service on port 4000.
- `data/` and `artifacts/` are intentionally ignored and remain outside Git.

## Windows PowerShell setup

Requirements: Node.js 22+, npm 10+, Python 3.11, uv and either local MongoDB or an Atlas URI.

```powershell
Set-Location .
scripts\verify-environment.ps1

Copy-Item frontend\.env.example frontend\.env.local
Copy-Item backend\.env.example backend\.env
Copy-Item services\reports\.env.example services\reports\.env
```

For a local MongoDB instance, leave `MONGO_URI=mongodb://127.0.0.1:27017`. Atlas users replace
it with their own URI and database name. Never commit `.env`, credentials or private datasets.

### Run the services

Open three terminals:

```powershell
cd frontend
npm install
npm run dev
```

```powershell
cd backend
uv sync
uv run uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

```powershell
cd services\reports
npm install
npm run dev
```

Service checks:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health
Invoke-RestMethod http://127.0.0.1:8000/ready
Invoke-RestMethod http://127.0.0.1:4000/health
```

Set `JWT_SECRET` to at least 32 random characters before authentication. Use an isolated
MongoDB database for tests and never production data.

Create an administrator through the interactive command (no default password):

```powershell
cd backend
$env:JWT_SECRET="replace-with-a-long-random-secret"
uv run dopplr-admin bootstrap-admin --email admin@example.com
```

## Local checks

```powershell
cd frontend
npm run lint
npm run build

cd ..\backend
uv run pytest -q

cd ..\services\reports
npm test
npm run build
```

## Dataset and GPU status

The original references are kept outside Git. The pinned ISAC-Gesture revision is
`c55df38586e887ba409e1fa24868566710bce938`. This foundation does not download the dataset or
train a model. A local RTX 3060 (12 GB) and NVIDIA driver 616.92 were detected. Phase 3 requires
a CUDA-enabled PyTorch build; the Python 3.11 CPU environment currently reports CUDA unavailable.
There is no instructor approval evidence in the repository, so no approval is asserted.

## Reviewed research references

Sanitized copies of [DOPPLR.ipynb](docs/research/DOPPLR.ipynb) and
[DOPPLR.pdf](docs/research/DOPPLR.pdf) are documented in
[docs/research/README.md](docs/research/README.md). Notebook outputs and local paths
were removed. The original notebook's 50x presentation factor is not a real inventory;
the pinned gesture inventory is 1,820 actual images. Historical notebook accuracy
numbers are not current model results.

## Reference

Start with the [project plan](PROJECT_PLAN.md), [collaboration instructions](AGENTS.md),
[architecture](docs/ARCHITECTURE.md), [requirements](docs/REQUIREMENTS.md),
[progress](docs/PROGRESS.md) and [first implementation prompt](docs/PROMPT_01.md).

The [ISAC-GROUP gesture dataset](https://github.com/ISAC-GROUP/ISAC-Gesture) is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The planned pipeline converts spectrograms to normalized, background-corrected feature maps. The team will acknowledge dataset authors, libraries and assistance from Codex and Antigravity in the final report.

Database setup is documented in [MongoDB Atlas setup](docs/ATLAS_SETUP.md). The public repository contains only safe placeholders. Never commit a real Atlas URI, password, JWT secret or uploaded input.
