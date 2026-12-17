# DOPPLR

Acoustic gesture recognition from spectrogram images. This semester project brings the team's PyTorch experiments into a Next.js application with a FastAPI inference service, MongoDB storage and Express report exports.

**Status** — Phase 6 final verification and submission preparation.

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

## Playwright browser checks

```powershell
cd frontend
npx playwright install chromium
npm run test:e2e
```

For the full fresh-checkout sequence:

```powershell
scripts\fresh_checkout_check.ps1
```

## Dataset and GPU status

The pinned ISAC-Gesture revision is
`c55df38586e887ba409e1fa24868566710bce938`. Phase 3 verified 1,820 actual PNG images:
260 per numeric class 0 through 6. The data remains ignored under
`backend/data/raw/`.

The RTX 3060 completed a CUDA tensor check and 30-epoch training with
PyTorch 2.11.0+cu128 and Torchvision 0.26.0+cu128. The active selected model
is `custom_cnn-1.0`. Its held-out accuracy was 96.428571%, macro precision
96.753187%, macro recall 96.428571%, macro F1 96.428624%, and macro
one-vs-rest ROC-AUC 99.902261%.

For a fresh CUDA workstation:

```powershell
uv pip install --python backend/.venv/Scripts/python.exe -r backend/training-requirements.txt
cd backend
uv run python scripts/train_phase3.py --epochs 30 --output artifacts
```

For CPU or fixture validation:

```powershell
cd backend
uv run python scripts/create_fixture_model.py
uv run pytest -q
```

There is no instructor approval evidence in the repository, so no approval is asserted.

## Reviewed research references

Sanitized copies of [DOPPLR.ipynb](docs/research/DOPPLR.ipynb) and
[DOPPLR.pdf](docs/research/DOPPLR.pdf) are documented in
[docs/research/README.md](docs/research/README.md). Notebook outputs and local paths
were removed. The original notebook's 50x presentation factor is not a real inventory;
the pinned gesture inventory is 1,820 actual images. Historical notebook accuracy
numbers are not current model results.

## Phase 3 screenshots

- [Workspace desktop](docs/screenshots-phase3-workspace-desktop.png)
- [Workspace mobile](docs/screenshots-phase3-workspace-mobile.png)
- [Live metrics mobile](docs/screenshots-phase3-metrics-mobile.png)

## Phase 4 and 5 screenshots

- [Homepage desktop](docs/screenshots-phase45-home-desktop.png)
- [Homepage mobile](docs/screenshots-phase45-home-mobile.png)
- [Dashboard desktop](docs/screenshots-phase45-dashboard-desktop.png)
- [Dashboard mobile](docs/screenshots-phase45-dashboard-mobile.png)
- [Workspace mobile](docs/screenshots-phase45-workspace-mobile.png)
- [Metrics desktop](docs/screenshots-phase45-metrics-desktop.png)

## Final Phase 6 screenshots

- [Final metrics desktop](docs/screenshots-phase6-metrics-desktop.png)
- [Final dashboard mobile](docs/screenshots-phase6-dashboard-mobile.png)
- [Final metrics mobile](docs/screenshots-phase6-metrics-mobile.png)

### Real application views

![DOPPLR metrics](docs/screenshots-phase6-metrics-desktop.png)

![DOPPLR workspace](docs/screenshots-phase45-workspace-mobile.png)

![DOPPLR landing page with the animated acoustic ring](docs/homepage.png)

The homepage uses a WebGL particle field to illustrate the journey from sound to prediction. Scroll or use the bottom-left arrow to advance. Pause switches the particle scenes to stills.

**How it works** jumps to a 25-second, silent walkthrough. Each chapter explains the diagram alongside it. The video starts in view and pauses offscreen. Reduced motion and data saving default to manual playback. You can pause to study a diagram or choose a chapter directly. The results and FAQ follow, with a link to try the workspace.

View the walkthrough on [desktop](docs/walkthrough-desktop.png) or [mobile](docs/walkthrough-mobile.png).

## Final submission files

- [Editable semester report](docs/submission/DOPPLR_Semester_Report.docx)
- [PDF semester report](docs/submission/DOPPLR_Semester_Report.pdf)
- [Viva guide](docs/submission/VIVA_GUIDE.md)
- [Demonstration script](docs/submission/DEMO_SCRIPT.md)

## Reference

Start with the [project plan](PROJECT_PLAN.md), [collaboration instructions](AGENTS.md),
[architecture](docs/ARCHITECTURE.md), [requirements](docs/REQUIREMENTS.md),
[progress](docs/PROGRESS.md) and [first implementation prompt](docs/PROMPT_01.md).

The [ISAC-GROUP gesture dataset](https://github.com/ISAC-GROUP/ISAC-Gesture) is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The planned pipeline converts spectrograms to normalized, background-corrected feature maps. The team will acknowledge dataset authors, libraries and assistance from Codex and Antigravity in the final report.

Database setup is documented in [MongoDB Atlas setup](docs/ATLAS_SETUP.md). The public repository contains only safe placeholders. Never commit a real Atlas URI, password, JWT secret or uploaded input.
