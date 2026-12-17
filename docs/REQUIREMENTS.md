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
| useState and useEffect | login and service hook | Complete |
| Controlled form and validation | /login | Complete foundation |
| Loading, empty, success and error states | UI pattern required in future API integrations | Planned |
| Keyed lists | Future history and chart views | Planned |
| Responsive phone and desktop layout | CSS breakpoints and browser validation | Complete foundation |
| Landing page SSG | / static route | Complete |
| Model documentation SSG/SSR | /model static route | Complete |
| Public research ISR | /research revalidate 3600 | Complete |
| Private route redirect | dashboard, workspace, history, metrics, profile and admin redirect to /login | Complete foundation |
| 3 live model charts | Classification workspace uses Recharts in later phase | Planned |
| Confusion matrix, ROC curve and summary chart | /metrics API integration | Planned |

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
| 1,820 actual PNG minimum check | 260 PNG per gesture in source inventory | Pending acquisition verification |
| 80/20 held-out partition | Seed 335 grouped protocol | Planned |
| Feature and model parity tests | Phase 3 CPU/GPU test suite | Planned |
| POST /predict protected | Phase 2–3 | Planned |
| Mongo prediction logs | Phase 2–3 | Planned |
| GET /metrics secure API | Phase 3–5 | Planned |
| Full CRUD collection | /analyses Phase 2 | Planned |
| Custom errors and path/query validation | Phase 2 | Planned |

## Tier C — security and Express

| Requirement | Evidence | Status |
| --- | --- | --- |
| Argon2id passwords | Phase 2 implementation | Planned |
| OAuth2 password flow and JWT | Phase 2 implementation | Planned |
| 20-minute access token | Project plan | Planned |
| Protected dependencies and 401/403 behavior | Phase 2 implementation | Planned |
| User and admin roles | Phase 2 implementation | Planned |
| Frontend-only CORS origin | FastAPI and Express configuration | Complete foundation |
| Safe environment templates | root services .env.example | Complete |
| Express TypeScript reports | services/reports | Complete foundation |
| Express exports authenticated | /exports reserved 501 | Phase 2 |
| Express has no Mongo or JWT secrets | Architecture boundary | Complete |

## Final submission evidence

| Evidence | Status |
| --- | --- |
| README setup and team details | In progress |
| Three real screenshots | Pending after UI verification |
| Measured model metrics | Pending real training |
| Report and viva guide | Pending |
| Clean checkout and full test suite | Foundation checks pending |
