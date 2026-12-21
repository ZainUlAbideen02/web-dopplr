# DOPPLR

Acoustic gesture recognition from spectrogram images. This semester project brings the team's PyTorch experiments into a Next.js application with a FastAPI inference service, MongoDB storage and Express report exports.

**Setup note:** a fresh clone does not contain credentials, trained weights or raw data. For a full demonstration, obtain the matching trained bundle privately from the team or retrain it, and use your own MongoDB database. The public pages work independently; sign-in needs MongoDB, predictions need a verified model, and metrics need a stored evaluation.

| Team member | Roll number |
| --- | --- |
| Muhammad Usman | 241373 |
| Azka Ateeq Abbasi | 241439 |
| M. Zain ul Abidien | 241475 |

## Architecture

- `frontend/`: Next.js App Router, TypeScript, Tailwind CSS, Lucide and Recharts on port 3000.
- `backend/`: FastAPI, Pydantic and PyMongo on port 8000.
- `services/reports/`: Express TypeScript service on port 4000.
- `data/` and `artifacts/` are intentionally ignored and remain outside Git.

```text
Browser -> Next.js frontend
Browser -> FastAPI -> PyTorch model (CPU inference)
                   -> MongoDB (users, predictions, analyses, metrics)
Browser -> Express reports -> FastAPI /history -> CSV download
```

Reports forwards the user's bearer token to FastAPI; it does not need database credentials. Inputs are spectrogram images, not microphone recordings or audio files. The browser does not run or train the model.

## Windows PowerShell setup

Requirements: Git, Node.js 22+, npm 10+, Python 3.11, uv and either a running local MongoDB server or your own Atlas database. A GPU is optional. Commands use Windows PowerShell and start in the repository root unless stated otherwise. Linux/macOS users need to adapt shell syntax and virtual-environment paths.

```powershell
git clone https://github.com/ZainUlAbideen02/web-dopplr.git
Set-Location web-dopplr
uv python install 3.11
scripts\verify-environment.ps1

Copy-Item frontend\.env.example frontend\.env.local
Copy-Item backend\.env.example backend\.env
Copy-Item services\reports\.env.example services\reports\.env
```

For an existing checkout, use its folder instead of cloning again. Copy templates only on initial setup; do not overwrite existing environment files.

| File | Local configuration |
| --- | --- |
| `frontend/.env.local` | `NEXT_PUBLIC_API_URL=http://127.0.0.1:8000`, `NEXT_PUBLIC_REPORTS_URL=http://127.0.0.1:4000`, `NEXT_PUBLIC_DEMO_ONLY=false` |
| `backend/.env` | `MONGO_URI=mongodb://127.0.0.1:27017`, `MONGO_DATABASE=dopplr`, `FRONTEND_ORIGIN=http://localhost:3000`, `MODEL_PATH=artifacts/active_model.ts`, a private random `JWT_SECRET` of at least 32 characters |
| `services/reports/.env` | `PORT=4000`, `FRONTEND_ORIGIN=http://localhost:3000`, `FASTAPI_URL=http://127.0.0.1:8000`, `EXPORT_TIMEOUT_MS=5000` |

Generate and save a signing secret without printing it, once during initial setup:

```powershell
Push-Location backend
uv run python -c "from pathlib import Path; import secrets, re; p=Path('.env'); p.write_text(re.sub(r'(?m)^JWT_SECRET=.*$', 'JWT_SECRET='+secrets.token_urlsafe(48), p.read_text()), encoding='utf-8')"
Pop-Location
```

Changing this secret invalidates existing sessions. Use the same backend `.env` for the API and administrator commands. Shell environment variables override `.env`. Never put secrets in `NEXT_PUBLIC_*` variables: those values are public browser configuration.

For a local MongoDB instance, leave `MONGO_URI=mongodb://127.0.0.1:27017`. Atlas users replace
it with their own URI and database name. Never commit `.env`, credentials or private datasets.

For Atlas, create a database user, allow your current IP in Network Access, and replace the URI password placeholder with your correctly URL-encoded database-user password. Your Atlas website login is not that credential. See [Atlas setup](docs/ATLAS_SETUP.md). For local MongoDB, installing PyMongo does not install or start the database server.

The application creates collections/indexes through startup and writes. No manual empty collection creation is required. New databases contain no accounts, history or evaluated metrics.

### Install dependencies and prepare the model

```powershell
Push-Location frontend
npm ci
Pop-Location
Push-Location backend
uv sync --locked
Pop-Location
Push-Location services/reports
npm ci
Pop-Location
```

Keep backend development dependencies enabled: they currently include PyTorch, Torchvision and test/evaluation tools. Do not use `uv sync --no-dev` for this local setup.

**Quickest option:** obtain these four matching files privately from the team and place them under `backend/artifacts/`:

```text
active_model.ts
active_model.json
preprocessing.json
metrics.json
```

Use a trusted bundle from one training run; do not mix manifests and weights. No public weights download is provided. The notebook alone is not the deployable model. Alternatively, follow the dataset and training commands below.

Verify the bundle from the repository root:

```powershell
Push-Location backend
uv run python -c "from pathlib import Path; from app.core.model_loader import verify_model_bundle; _, m, _ = verify_model_bundle(Path('artifacts/active_model.ts')); print('Verified:', m['model_version'])"
Pop-Location
```

The loader checks the checksum, preprocessing version, class order and model output shape.

### Run the services

Open three terminals, each initially in the repository root, and leave them running:

```powershell
cd frontend
npm run dev
```

```powershell
cd backend
uv run uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

```powershell
cd services\reports
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use `localhost` for the frontend consistently because CORS checks the exact origin. Restart services after changing environment files; rebuild a production frontend after changing its public URLs.

Service checks in a fourth terminal:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health
Invoke-RestMethod http://127.0.0.1:8000/ready
Invoke-RestMethod http://127.0.0.1:4000/health
```

`/health` confirms the API process is alive. `/ready` must also confirm MongoDB and the model are available; 503 means a dependency is missing. Reports health alone does not prove authenticated exports work.

Register through the frontend. Passwords need at least 12 characters, an uppercase letter, a lowercase letter and a digit. New accounts are ordinary users. There are no shared default credentials. Use an isolated database for manual tests, never production data.

Create an administrator through the interactive command (no default password):

```powershell
Push-Location backend
uv run dopplr-admin bootstrap-admin --email admin@example.com
Pop-Location
```

Run from the repository root and replace the example email with your own. Enter the password interactively. This command updates an existing matching account in the configured database; do not use someone else's address. Sign in again after changing roles or passwords.

### Populate the metrics page on a new database

Copying `metrics.json` does **not** insert it into MongoDB. Recompute and persist the real held-out evaluation using the existing administrator endpoint:

1. Acquire the dataset using the command below, even if you already received a trained bundle. Retain the default `backend/artifacts/` and `backend/data/raw/` locations: the evaluation script currently uses these paths.
2. Start the API from `backend` and open [the API documentation](http://127.0.0.1:8000/docs).
3. Click **Authorize** and enter your administrator email as the username and its password. Leave optional client fields empty.
4. Execute `POST /admin/pipeline/evaluate` once. A `running` response means the background job has started, not finished.
5. Execute `GET /admin/pipeline/evaluate/status` until `completed`. If it returns `failed`, inspect its error and fix the dataset/model setup before retrying.
6. Execute `GET /metrics` or refresh the signed-in frontend metrics page. The stored results must match the active model version, artifact checksum and split hash.

This evaluates the existing model; it does not retrain it.

### Verify the complete user journey

- Sign in and upload a spectrogram PNG from `backend/data/raw/ISAC-Gesture/gestures/` in the workspace. The input must be a decodable image within the 5 MB limit; arbitrary photographs are not meaningful gesture tests.
- Confirm a class, confidence and scores appear, and the prediction appears in history.
- Save an analysis, edit it and delete a disposable analysis to check persistence and CRUD.
- View evaluated metrics and download the CSV export. Reports must be running; CSV exports contain authenticated prediction history.
- Sign out and back in to confirm account persistence. Tokens expire after 20 minutes by default; sign in again when required.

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

First stop manually running frontend/API instances on ports 3000 and 8000. Playwright reuses existing servers; otherwise test registrations could reach your normal database. Its own API server uses an in-memory test database.

```powershell
cd frontend
npm run build
npx playwright install chromium
npm run test:e2e
```

For the full fresh-checkout sequence:

```powershell
scripts\fresh_checkout_check.ps1
```

Run that script from the repository root. It checks dependency installation, frontend lint/build, backend tests, and report tests/build. It does not acquire the real dataset, provision MongoDB, train a model or verify a live deployment. Review skipped tests and their prerequisites. Browser tests complement the real-model walkthrough; they do not establish model accuracy.

## Dataset acquisition and optional retraining

The pinned ISAC-Gesture revision is
`c55df38586e887ba409e1fa24868566710bce938`. Phase 3 verified 1,820 actual PNG images:
260 per numeric class 0 through 6. The data remains ignored under
`backend/data/raw/`.

The original RTX 3060 run completed a CUDA tensor check and 30-epoch training with
PyTorch 2.11.0+cu128 and Torchvision 0.26.0+cu128. The active selected model
is `custom_cnn-1.0`. Its held-out accuracy was 96.428571%, macro precision
96.753187%, macro recall 96.428571%, macro F1 96.428624%, and macro
one-vs-rest ROC-AUC 99.902261%.

From the repository root, acquire the data (Git and internet required). This is also needed for evaluation on a fresh database:

```powershell
.\backend\.venv\Scripts\python.exe scripts\acquire_dataset.py --root backend/data/raw
```

If you do not have the trained bundle, train it:

```powershell
Push-Location backend
uv run python scripts/train_phase3.py --epochs 30 --output backend/artifacts
Pop-Location
```

The output argument is resolved against the repository root by this script, even when launched inside `backend`. It compares a custom CNN and EfficientNet-B0 using validation results, writes the selected bundle, and evaluates held-out data. Pretrained EfficientNet weights require internet on the first run. It selects CUDA if available, otherwise CPU; CPU training can take substantial time. The split is 1,183 training, 273 validation and 364 test images. A new training run must report its own measured results; identical metrics across hardware are not guaranteed. Restart the API after replacing its bundle.

`backend/training-requirements.txt` records an older CUDA environment whose versions differ from the current lockfile. Do not install it over the normal environment and then use `uv run`, which may restore the project versions. GPU retraining needs a separate compatible environment and is not required for CPU inference.

Do not run `scripts/create_fixture_model.py` over the real bundle: it writes a synthetic test model, not the trained classifier.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Public pages work but sign-in fails | API running, MongoDB URI/user/password/IP access, private JWT secret configured |
| `/ready` is 503 | Response identifies model or database dependency; check bundle files and API working directory |
| Metrics unavailable | Run administrator evaluation above; local `metrics.json` alone is insufficient |
| CORS/network error | Use `http://localhost:3000`; match both servers' `FRONTEND_ORIGIN` and frontend API/report URLs |
| Export fails | Reports running on 4000, correct `FASTAPI_URL`, prediction history exists, session not expired |
| Missing torch/import errors | Run `uv sync --locked` inside `backend`, with Python 3.11 and dev dependencies enabled |
| Dataset/evaluation path error | Acquire into `backend/data/raw`, retain default model location, launch API from `backend` |
| Port in use | Stop the earlier service instance; changing ports also requires updating callers/origins |
| CUDA unavailable | CPU inference is supported; a GPU is optional |

## Deployment and limitations

The workspace pairs each prediction with an assigned demo action. Classes 0–6 map to Push, Pull, Move left, Move right, Move up, Move down and Circle in that order. The frontend looks up the action after inference. Confidence and accuracy refer to the numeric dataset classes. The original physical movements remain unverified.

Predictions retain class IDs 0–6 and add observable class-average spectrogram descriptions, such as “Upper then lower lobes.” These are **signal-pattern descriptions, not verified hand-movement names**. The source paper describes eight gestures, while the pinned repository has seven numeric gesture folders without a name mapping. Do not infer Push/Pull/Swipe labels from folder order or interpret the 96.43% class accuracy as accuracy on newly assigned movements. See [class-label evidence](docs/CLASS_LABEL_EVIDENCE.md).

The deployment architecture uses Vercel for the frontend and separate Render services for FastAPI and Express reports. Configure the frontend's public API/report URLs with their HTTPS service addresses, both servers' allowed origin with the frontend origin, and reports' `FASTAPI_URL` with the backend address. Keep database credentials and the signing secret private on the backend. A frontend-only deployment cannot provide accounts, predictions or exports.

`backend/scripts/cloud_bundle.py` supports private model publication/restoration: an operator publishes a trusted bundle to their own database, pins its checksum as `MODEL_BUNDLE_SHA256`, and restores it before API startup. This is separate from local setup and does not automatically populate evaluated metrics. Never share production credentials for someone else's local installation.

Not provided: browser-side inference/training, live microphone capture, automatic public weight downloads or a web-based training service. The administrator model stage does not replace the training script.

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

The [ISAC-GROUP gesture dataset](https://github.com/ISAC-GROUP/ISAC-Gesture) is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The pipeline converts spectrograms to normalized, background-corrected feature maps. Acknowledge dataset authors, libraries and assistance from Codex and Antigravity in submission materials as required.

Database setup is documented in [MongoDB Atlas setup](docs/ATLAS_SETUP.md). The public repository contains only safe placeholders. Never commit a real Atlas URI, password, JWT secret or uploaded input.
