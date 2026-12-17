# DOPPLR semester requirements checklist

## Team and academic scope

| Requirement | Evidence | Status |
| --- | --- | --- |
| Project title and three-member team | README and source report metadata | Planned |
| Public GitHub repository | https://github.com/ZainUlAbideen02/web-dopplr | Complete |
| Original dataset and sources acknowledged | README, plan and report | Planned |
| Individual viva explanation | Team handoff and code ownership | Pending |
| Instructor dataset approval | No approval evidence is claimed | Pending evidence |

## Tier A — Next.js frontend

| Requirement | Evidence | Status |
| --- | --- | --- |
| Next.js App Router and TypeScript | frontend/src/app | Complete |
| Tailwind CSS | frontend/src/app/globals.css | Complete |
| Reusable functional components | 7 components under frontend/src/components | Complete |
| Custom hook | frontend/src/hooks/use-service-health.ts | Complete |
| useState and useEffect | login/register/workspace and particle playback | Complete |
| Controlled form and validation | /login and /register | Complete |
| Loading, empty, success and error states | Shared auth/API pages and workspace states | Complete |
| Keyed lists | History and dashboard keyed lists | Complete |
| Responsive phone and desktop layout | CSS breakpoints and browser validation | Complete foundation |
| Landing page SSG | / static route | Complete |
| Model documentation SSG/SSR | /model static route | Complete |
| Public research ISR | /research revalidate 3600 | Complete |
| Private route redirect | dashboard, workspace, history, metrics, profile and admin redirect to /login | Complete foundation |
| 3 live model charts | Macro bars, per-class ROC and confusion matrix | Complete |
| Confusion matrix, ROC curve and summary chart | `/metrics` reads matching stored API evaluation | Complete |

## Tier B — FastAPI and AI pipeline

| Requirement | Evidence | Status |
| --- | --- | --- |
| Python 3.11 and uv | backend/.python-version and uv.lock | Complete |
| FastAPI Pydantic and PyMongo | backend/pyproject.toml | Complete |
| Gather stage module | app/pipeline/gather.py | Scaffold only |
| Clean stage module | app/pipeline/clean.py | Scaffold only |
| Feature stage module | app/pipeline/features.py | Scaffold only |
| Model stage module | app/pipeline/model.py | Scaffold only |
| Evaluate stage module | app/pipeline/evaluate.py | Scaffold only |
| Pinned ISAC-Gesture inventory | Planned revision c55df38586e887ba409e1fa24868566710bce938 | Pending |
| 1,820 actual PNG minimum check | 260 PNG per gesture, 1820 valid, 0 rejected | Complete |
| 80/20 held-out partition | Seed 335 grouped protocol: 1183/273/364 | Complete |
| Feature and model parity tests | Phase 3 CPU/GPU test suite | Complete |
| POST /predict protected | Size-checked upload, real model, prediction persistence | Complete |
| Mongo prediction logs | Owner, hash, filename, output and timestamp | Complete |
| GET /metrics secure API | Active held-out metrics document in MongoDB/fastAPI | Complete |
| Full CRUD collection | Owner-scoped `/analyses` CRUD | Complete |
| Custom errors and path/query validation | Pydantic and owner filters | Complete |

## Tier C — security and Express

| Requirement | Evidence | Status |
| --- | --- | --- |
| Argon2id passwords | Argon2id PasswordHasher in FastAPI | Complete |
| OAuth2 password flow and JWT | POST /token and Bearer dependencies | Complete |
| 20-minute access token | JWT setting, default 20 minutes | Complete |
| Protected dependencies and 401/403 behavior | FastAPI current-user and admin dependencies | Complete |
| User and admin roles | Server-assigned registration role and admin routes | Complete |
| Frontend-only CORS origin | FastAPI and Express configuration | Complete foundation |
| Safe environment templates | root services .env.example | Complete |
| Express TypeScript reports | services/reports | Complete foundation |
| Express exports authenticated | /exports forwards bearer credentials to FastAPI /history | Complete |
| Express has no Mongo or JWT secrets | Architecture boundary | Complete |

## Final submission evidence

| Evidence | Status |
| --- | --- |
| README setup and team details | In progress |
| Three real screenshots | Captured, replace clipped views after layout fixes |
| Measured model metrics | Verified custom CNN accuracy 351/364, refresh final chart evidence |
| Report and viva guide | Pending |
| Clean checkout and full test suite | Foundation checks pending |
