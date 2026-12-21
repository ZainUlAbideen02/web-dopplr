# DOPPLR progress

## Planning handoff

Codex initialized the public repository and recorded the team, scope, architecture, AI pipeline and review workflow. The source notebook, report and semester requirements were inspected. The pinned dataset tree contains 1,820 gesture PNGs. The local GPU was detected. CUDA training, model recovery and application tests are pending.

The free MongoDB Atlas cluster `dopplr-cluster` is now active in AWS Mumbai. A database-scoped `dopplr_app` user was created with `readWrite` access to `dopplr`, the current workstation IP was added to the access list, and FastAPI verified the connection with a successful ping. The real URI remains in ignored `backend/.env`.

| Phase | Status |
| --- | --- |
| 1 Foundation | Complete |
| 2 Backend and security | Reviewed at 129a91f |
| 3 AI pipeline | Reviewed at acc0e8c, 351 of 364 correct on CPU |
| 4 Main frontend | Reviewed at 2d3c15b, layout corrections outstanding |
| 5 Advanced integration | Reviewed at 2d3c15b, see Phase 6 acceptance items |
| 6 Final delivery | [Ready for Antigravity](PROMPT_06.md) |
| 7 Contingency | Reserved |

For each handoff record delivered work, commands and results, failures, unresolved requirements and the next milestone. Include the pushed commit SHA in the agent's response.

## Phase 1 — Foundation handoff

**Status:** Implementation complete; pushed commit pending final verification.

### Delivered

- Added `frontend/` as a Next.js App Router, TypeScript and Tailwind application on port 3000.
- Added a polished static landing page, original DOPPLR wordmark, spectrogram hero,
  reusable feature components, responsive navigation and public model/research routes.
- Established private route redirects for dashboard, workspace, history, metrics, profile
  and admin until authentication exists.
- Added shadcn/ui initialization, Lucide icons and Recharts dependencies.
- Added `backend/` with Python 3.11, uv, FastAPI, Pydantic, PyMongo and bounded timeouts.
- Added `/health` liveness and `/ready` dependency readiness endpoints.
- Added the five pipeline module placeholders and FastAPI lifecycle cleanup.
- Added `services/reports/` as an Express TypeScript service on port 4000.
- Added safe environment templates, PowerShell setup verification and Windows run commands.
- Added GitHub Actions for frontend, backend and reports CI.
- Added `docs/REQUIREMENTS.md` and `docs/ARCHITECTURE.md`.

### Validation

| Check | Result |
| --- | --- |
| Frontend lint | Passed |
| Frontend production build | Passed; `/`, `/model`, `/research` and private foundations generated |
| Backend pytest | 2 passed |
| Reports tests | 2 passed |
| Reports TypeScript build | Passed |
| FastAPI `/health` smoke test | 200 OK |
| FastAPI `/ready` smoke test | 503 degraded as expected without local MongoDB |
| Reports `/health` smoke test | 200 OK |
| Next.js public route smoke tests | `/`, `/model` 200; `/research` 200; `/dashboard` redirect |
| Browser desktop check | 1440 px; no horizontal overflow; no console errors |
| Browser phone check | 390 px; no horizontal overflow; no console errors |
| Environment script | RTX 3060, 12 GB, NVIDIA 616.92 detected; MongoDB executables unavailable |

### Reference findings

- The pinned ISAC-Gesture revision was inspected, but no dataset was downloaded.
- The original notebook has 91 actual local `DOPPLR` audit cells extracted for later review.
- The report uses a known-participant split and explicitly limits generalization.
- No fabricated Phase 1 metrics or approval claims were added.
- A local CPU-only PyTorch 2.15 check was available; CUDA is not available in that environment.

### Remaining for Phase 2

- Configure Argon2id registration and OAuth2 password/JWT authentication.
- Implement MongoDB identity and protected-route ownership.
- Add `/analyses` CRUD and Express authenticated export forwarding.
- Add user and admin authorization tests.

### Commands

```powershell
scripts\verify-environment.ps1
cd frontend
npm run lint
npm run build

cd ..\backend
uv run pytest -q

cd ..\services\reports
npm test
npm run build
```

## Phase 2 — Backend, security and particle direction

**Pushed implementation:** `129a91ff0e5f8fbe877a9d46231841017d6fd85e`

### Delivered

- Replaced the static landing visual with the supplied DOPPLR particle poster and
  one-size-at-a-time MP4 playback.
- Added an accessible mobile navigation disclosure with Escape and route handling.
- Added MongoDB settings, bounded clients, unique-email indexes and owner/time indexes.
- Added Argon2id password hashing, OAuth2 form login, 20-minute signed JWTs and
  generic login failures.
- Added current-user and administrator dependencies, account disablement, role
  changes and last-active-admin protection.
- Added owner-scoped history and saved-analysis CRUD.
- Protected prediction and metrics routes with honest 503 unavailable responses.
- Replaced the Express export stub with bearer-forwarded CSV history exports.
- Sanitized and published only the approved notebook and PDF copies.

### Validation

| Check | Result |
| --- | --- |
| Backend pytest | 10 passed; 1 real-Mongo test skipped because TEST_MONGO_URI is absent |
| Frontend lint | Passed |
| Frontend production build | Passed |
| Reports tests | 3 passed, including CSV injection escaping |
| Reports TypeScript build | Passed |
| Desktop and phone visual smoke | Passed at 360, 390, 768 and 1440 px |
| Particle playback | Passed: 480 MP4 at narrow widths, 768 MP4 at desktop, readyState 4 |
| Mobile menu | Passed: keyboard Escape closes menu and focus returns |
| Live API registration/login | Passed with isolated mongomock service |
| Live authenticated CSV export | Passed |
| Real MongoDB Atlas integration | Passed: restricted dopplr_app user ping and application smoke verified |

### Blockers

- MongoDB Atlas `dopplr-cluster` in AWS Mumbai is available through the ignored local backend/.env.
- Automated destructive tests use mongomock or an explicitly isolated URI; they do not target production collections.

## Phase 3 — Real AI pipeline

**Status:** Implementation and full CUDA training complete; final commit and review pending.

### Dataset and split

- Pinned source revision: `c55df38586e887ba409e1fa24868566710bce938`
- Actual valid PNGs: 1,820
- Per-class counts: 260 in each numeric class 0 through 6
- Rejected unreadable or unsupported files: 0
- Exact decoded-pixel duplicates: 0
- Participant/repetition groups: 260
- Group leakage: 0
- Seed: 335
- Split: 1,183 train, 273 validation, 364 test
- Class coverage: classes 0–6 in train, validation and test

### Training

- Device: NVIDIA GeForce RTX 3060, 12 GB
- CUDA build: torch 2.11.0+cu128
- Tensor operation: passed
- Custom CNN: validation macro F1 selected the best checkpoint
- EfficientNet-B0: two-channel stem adaptation completed
- Full run result:
  - Accuracy: 96.428571%
  - Macro precision: 96.753187%
  - Macro recall: 96.428571%
  - Macro F1: 96.428624%
  - Macro one-vs-rest ROC-AUC: 99.902261%
- Active model: `custom_cnn-1.0`
- Artifact SHA-256: `d9f325d74187ec450f0c95c4dbeec9544ad1051238b2202e2821b93bcd279717`
- Historical 96.60% and 97.96% notebook values were not used as current metrics.

### Atlas and endpoints

- MongoDB Atlas `dopplr-cluster` ping: successful
- `/ready`: both MongoDB and verified model ready
- `/model`: returns active safe metadata
- `/predict`: live smoke returned class 0 with 80.7822% confidence
- `/metrics`: returned the full held-out metrics document
- Prediction and metrics persistence: verified through the application

### Validation

| Check | Result |
| --- | --- |
| Backend pytest | 15 passed, 1 skipped; real-Mongo test requires TEST_MONGO_URI |
| Frontend lint | Passed |
| Frontend production build | Passed |
| Reports tests | 3 passed |
| Reports TypeScript build | Passed |
| Dataset manifest | 1,820 valid, 260 per class |
| Feature shape | 2 × 112 × 112 passed |
| Custom CNN / EfficientNet forward | 7 probabilities passed |
| CUDA tensor operation | Passed on RTX 3060 |
| Full 30-epoch training | Passed |

### Remaining blockers

- A production cross-user workflow should be tested after the next account/RBAC prompt.
- Instructor dataset approval is still not evidenced.

## Phase 4 and 5 — Complete experience and integration

**Status:** Combined implementation complete; final commit and review pending.

### Delivered

- Added an authenticated dashboard with actual prediction and saved-analysis totals.
- Completed profile display-name editing and protected account details.
- Completed history pagination, saved-analysis CRUD and confirmation-before-delete.
- Completed workspace upload, preview, replace, validation, real prediction, retry/error
  states and save-analysis action.
- Completed live metrics with confusion matrix, macro bars and genuine one-vs-rest
  ROC points plus per-class AUC.
- Completed admin users, role/status changes, all-user logs, prediction logs,
  model reload and evaluation status operations.
- Added stable history ordering with an ID tie-breaker.
- Added complete Express CSV pagination beyond 100 rows.
- Added verified startup/reload model loading and finite 1×7 shape validation.
- Added a portable relative split manifest and genuine ROC recomputation support.
- Preserved the particle landing identity and interactive walkthrough.
- Added a prominent "How it works" hero link and the model training pipeline diagram.

### Validation

| Check | Result |
| --- | --- |
| Backend pytest | 16 passed, 1 skipped |
| Frontend lint | Passed with only 2 effect-dependency warnings |
| Frontend production build | Passed |
| Reports tests | 4 passed |
| Reports build | Passed |
| Live `/ready` | MongoDB and verified model ready |
| Live `/predict` | Returned gesture 0 and seven real probabilities |
| Live `/metrics` | Accuracy 96.428571%; macro F1 96.428624%; ROC has classes 0–6 |
| CSV pagination | 101-row test passed |
| Browser widths | 360, 390, 768 and 1440 px passed with no overflow |
| Walkthrough | Five chapters, recorded label, controls and fallback present |

### Remaining blockers

- Real-Mongo-only integration test is skipped unless `TEST_MONGO_URI` is configured.
- Instructor approval remains pending.

## Codex review of 2d3c15b

GitHub Actions run 50093037724 passed. From backend, the existing environment's python -m pytest -q returned 16 passed, one isolated MongoDB test skipped and seven warnings. From frontend, npm run lint produced two hook dependency warnings and npm run build passed. From services/reports, npm test passed four tests and npm run build passed.

Inspection of the committed screenshots shows clipped dashboard content on mobile and an incomplete summary bar chart on desktop. The generic admin pipeline route only acknowledges requests. Browser automation, clean installation, and the final submission materials still need verification. See [Phase 6](PROMPT_06.md).
- Full Playwright browser automation package was not added; responsive browser smoke
  checks were run directly and recorded.

## Phase 6 — Final correction and submission

**Status:** Implementation and verification complete; instructor approval remains pending.

### Delivered in this phase

- Fixed mobile heading and chart sizing issues.
- Added visible 7×7 confusion-matrix labels and four complete metric bars.
- Removed frontend lint warnings from admin and history effects.
- Added real admin pipeline operations for gather, clean, features and model.
- Added evaluation status polling and reload/evaluation concurrency locks.
- Published and verified matching stored metrics in MongoDB Atlas.
- Added Playwright desktop/mobile browser tests.
- Added complete DOCX/PDF report, viva guide and demo script.
- Added fresh-checkout verification script and submission screenshots.

### Final verification evidence

| Check | Result |
| --- | --- |
| Frontend lint | Zero warnings |
| Frontend production build | Passed |
| Backend pytest | 18 passed, 1 isolated real-Mongo test skipped |
| Reports tests | 4 passed |
| Reports build | Passed |
| Playwright desktop/mobile | 6 passed |
| Atlas metrics | Matching custom_cnn-1.0 evaluation available |
| Live prediction | 351/364 test accuracy preserved; no retraining |
| Browser widths | 360, 390, 768 and 1440 px checked |
| Instructor approval | Pending evidence |

## Homepage and navigation update

Visitors can switch between a gesture illustration with animated ripples and the existing sound video. Playback respects reduced motion and data saving. The five recorded chapters use image transitions and retain their image fallbacks. The public results graphic summarizes the documented custom CNN test split (351 of 364 correct). Authenticated metrics still come from the API. The FAQ covers image formats, class numbers, confidence and saved results.

The shared footer links to application pages, research and source material. [Desktop preview](homepage.png). The visual direction draws on the image-led navigation in [Ottografie](https://www.exoape.com/work/ottografie) and the chapter structure in [Moves](https://www.basicagency.com/case-studies/moves-architecture-website-design-branding).

From `frontend`, run `npm run lint`, `npm run build` and `npx playwright test -g "switching the artwork|walkthrough|guest redirects"`. Lint and the production build passed. All eight selected desktop and phone checks passed after fixing desktop playback when Chromium skips the smaller video source. Visual checks included 360, 390, 768, 1366, 1440 and 1920 px. This pass covered the public frontend only.

### Gesture illustration

The built-in image generator produced the artwork for `frontend/public/motion/gesture.webp`. It is decorative and independent of model training. The generation prompt follows.

> A striking premium digital artwork for an acoustic gesture research website. Landscape 5:4 crop. On absolutely pure black, one monumental, anatomically perfect human hand, composed entirely of many thousands of crisp, luminous electric teal micro-particles and very fine flowing dotted contour lines that map its volumetric form like a LiDAR point cloud. Beautifully silhouetted 3/4 side angle, a hand reaching in from the lower right, index finger extended gracefully toward upper left touching a tiny bright point at about 24% from left and 29% down, other fingers loosely bent in an elegant natural pinch pose, slight spaces between fingers, thumb visible. A delicate set of concentric thin teal acoustic ripple rings radiates outward from that fingertip, like touching sound. Fine particles scatter off the wrist trailing off toward bottom right like stardust. Luxurious and tactile precision with deep shadows and very bright almost ivory edge highlights. The hand fills nearly the whole frame without cropping fingers. Wrist tapers away into particles to the right. All negative space solid black at edges. Restricted colors: black background, vivid electric teal #00AEBB dots, tiny warm ivory highlights. No blue, no green, no purple. No skin, no robot, no solid surfaces. No typography, no logo, no labels, no other graphics, no grids, no watermark.

## Model documentation and research

The model page follows one recorded image through preprocessing, three CNN blocks and seven class probabilities. The research page lets visitors compare all seven classes and explains the split, the 351 correct predictions out of 364 tests, and the seven class 3 images predicted as class 2. These results cover known participants. Physical gesture names remain unverified.

Both pages include animated illustrations, keyboard controls and reduced-motion styles. [Figure sources, reproduction steps and artwork prompts](design/STUDY.md) distinguish the measured plots from the decorative artwork.

From `frontend`, `npm run lint`, `npm run build` and `npx playwright test tests/study.spec.ts tests/home.spec.ts` passed. All eight desktop and mobile checks passed. The build prerendered /model and reported hourly revalidation for /research. Layout checks at 360, 390, 768 and 1440 px found no horizontal overflow.

From `backend`, `python scripts/render_study.py` in the project environment reproduced the figures and matched the exported logits. Class 0 received 80.8% on the recorded example. PyTorch warned about future TorchScript deprecation. This update used the existing artifact and left training and the database unchanged. The authenticated end-to-end suite was outside this public-page check.

## Scroll-driven particle introduction

The [GetLayers New Era preview](https://www.getlayers.ai/templates?layer=new-era) inspired the sequence of shapes and the text transitions. The project uses an original WebGL 2 renderer in `frontend/src/components/signal-field.ts` with the DOPPLR palette. No template code, video frames or external media are embedded. [Desktop preview](homepage.png).

Four native scroll sections introduce the signal, dataset, network and prediction. A shader projects one set of particles into a ring, helix, wave, tunnel and spiral. These graphics are illustrative. The dataset counts and recorded example match the documented study. The bottom-left link advances a chapter. The main action links still open the workspace and walkthrough directly. The hand and sound video switcher moved to the FAQ. The public account pages share the ring illustration, and the model and research pages use matching buttons and staggered text.

Pause and reduced-motion mode show stills. With WebGL unavailable, a CSS fallback uses the same images. Drawing stops offscreen or in hidden tabs. After installing frontend dependencies and Playwright Chromium, run `node scripts/render-field.mjs` in `frontend` to regenerate all eight desktop and phone backgrounds. The files are included for normal startup.

In `frontend`, `npm run lint`, `npm run build` and `npx playwright test --grep-invert "registration login profile and logout"` passed. The build generated 14 static pages. All 16 selected desktop and mobile checks passed. Set `UPDATE_HOME_PREVIEW=1` during the desktop scroll test to refresh the README image. Checks covered widths of 360, 390, 768 and 1440 pixels. Browser inspection caught a zero-duration animation that hid the dataset cards. An explicit scroll duration and a regression assertion fixed it. The account test initially matched the route announcer and a cached form. It now queries the visible main region. The account-creating test was excluded to avoid writes to the configured local service's database.

## Walkthrough and FAQ corrections

The negative margin on the sticky particle layers let them cover the next screen. At the start of the walkthrough, the canvas still extended 720 px below the top of the viewport. Both layers now share the four-row grid with the story. The canvas ends at the walkthrough boundary. Browser checks verify the canvas and sticky link have left the viewport.

The [desktop](walkthrough-desktop.png) and [phone](walkthrough-mobile.png) layouts pair a 25-second silent example with five synchronized explanations. Playback starts when the clip comes into view, stops offscreen and respects manual pause, reduced motion and data saving. The scrubber, chapter buttons and still diagrams let visitors inspect each step. The FAQ now contains just the questions and answers. The hand illustrates a separate workspace invitation. The old decorative carousel was removed.

From the root with the study data, model, Arial fonts and FFmpeg available, run `python scripts/render_walkthrough.py ffmpeg` in the backend environment. The renderer and player share the chapter durations in `frontend/src/components/flow.json`. The original RGB example stays in color. The two maps use the new palette and the network animation is schematic. The verified model returned 80.8% for class 0. FFmpeg decoded all 750 frames at 30 fps. PyTorch issued the existing TorchScript deprecation warning.

In `frontend`, `npm run lint`, `npm run build` and `npx playwright test --grep-invert "registration login profile and logout"` passed. The first blocked-video check failed when the metadata request failed before hydration. The component now checks for that earlier error and uses the stills. All 20 selected tests passed on rerun. Set `UPDATE_WALKTHROUGH_PREVIEW=1` for fresh walkthrough screenshots. The account creation test was excluded to avoid database writes.

## Public frontend deployment

[DOPPLR on Vercel](https://web-dopplr.vercel.app) serves the Next.js frontend only. The CLI deployment uses a clean export of the tracked frontend files. It has no Git integration configured by this deployment. The API, reports service, Atlas connection and trained weights remain separate. The demo flag replaces the login and registration forms with a link to the recorded walkthrough. Keep that flag unset for local full-stack development.

To repeat, export the committed frontend with `git archive --format=zip --output=site.zip HEAD:frontend`, extract into an empty directory and link that directory to the existing web-dopplr project with `npx vercel link --project web-dopplr`. From there run `npx vercel deploy --prod --build-env NEXT_PUBLIC_DEMO_ONLY=true --build-env NEXT_PUBLIC_API_URL=/api --build-env NEXT_PUBLIC_REPORTS_URL=/reports`. The relative service paths avoid sending requests to a visitor's localhost.

Frontend lint and both local desktop and mobile account tests passed with `npm run lint` and `npx playwright test tests/home.spec.ts -g "account pages"`. The hosted build compiled successfully. Public checks returned HTTP 200 for the homepage, model documentation, research and walkthrough video.

## AI Studio palette

Applied near-black, violet and cool white to the interface, particle shader and presentation media. Original media and model inputs are unchanged. In frontend, `npm run lint` and `npx playwright test tests/home.spec.ts` passed (12 desktop and mobile checks). The frontend-only Vercel build passed. Verified the local desktop poster and hosted mobile hero visually, checked computed colors on /, /model, /research and /login, and confirmed the public demo notice.

## Graphite, blue and amber palette

Replaced the violet treatment with a graphite surface, silver type, white primary actions and a cool-to-warm signal. Regenerated eight responsive fallback backgrounds from the WebGL shader. Removed hue filters from the walkthrough and scientific figures. The contrast legend follows the underlying class image palette.

In `frontend`, ran `node scripts/render-field.mjs`, `npm run lint` and `npx playwright test tests/home.spec.ts tests/study.spec.ts` (16 passed). Checked desktop and phone posters, model, research, walkthrough and footer visually. An early development screenshot during hydration produced a caret-color warning that did not recur on normal navigation. The frontend-only Vercel build passed. Verified HTTP 200 and palette on /, /model, /research and /login, plus the live WebGL hero and public demo notice.

## Render backend deployment

Both services use free instances with manual deploys. FastAPI builds from backend with Python 3.11.14 and `pip install -r requirements-render.txt`. Run `python -m scripts.cloud_bundle publish` locally against the intended private database after verifying the trained files. Set the returned MODEL_BUNDLE_SHA256 in Render alongside MONGO_URI, MONGO_DATABASE, JWT_SECRET, FRONTEND_ORIGIN and MONGO_TIMEOUT_MS=10000. Startup runs `python -m scripts.cloud_bundle restore && uvicorn app.main:app --host 0.0.0.0 --port $PORT`. The server has no raw training data. Express builds in services/reports with `npm ci --include=dev && npm run build` then `npm start`. Set FASTAPI_URL and FRONTEND_ORIGIN.

Local private restore matched the original checksum. Backend pytest had 18 passes and one skip. Express build and four tests passed. Render built both services from 364065a. Reports health passed and unauthenticated exports returned 401 with the Vercel origin allowed. API readiness and Vercel cutover pending Atlas network verification.

## Render and Vercel production verification

The initial API deploy timed out connecting to Atlas. Added the two shared Render Oregon outbound ranges to the Atlas project and verified both active. Redeployed FastAPI from c3fec33. GET https://dopplr-api-zua.onrender.com/ready reported MongoDB reachable and model verified. Express at https://dopplr-reports-zua.onrender.com passed health and authenticated export. For repeat frontend CLI deployments use the clean export procedure above with `--build-env NEXT_PUBLIC_DEMO_ONLY=false --build-env NEXT_PUBLIC_API_URL=https://dopplr-api-zua.onrender.com --build-env NEXT_PUBLIC_REPORTS_URL=https://dopplr-reports-zua.onrender.com`.

Verified registration, login, profile, metrics, prediction with seven normalized scores, history, saved analysis retrieval and CSV export using a disposable account. Repeated registration, login and upload in Chromium on the live Vercel site with /motion/flow-0.webp and saw Gesture 0. Removed both test accounts and associated records. Confirmed no CLI tokens remain on Render. Free services may sleep and share workspace usage. Raw-data admin jobs still require local data.

## Web Engineering and AI report

Replaced the short submission report with an editable 19-page Word file and its Word-exported PDF. Includes three architecture and workflow diagrams, class results and confusion matrix from the active evaluation, deployment evidence, screenshots, source excerpts and AI acknowledgments. Checked both outputs for local paths and secrets and reviewed all PDF pages rendered with PDFium. The original source documents remain private. Edit the DOCX directly and export as PDF from Word. The older create_submission.py generates the short draft and would overwrite these files.

## README reproducibility review

Expanded README with clone/prerequisites, per-service environment settings, private signing-secret generation, own local/Atlas database setup, locked installs, trained-bundle handoff or dataset acquisition/retraining, three-terminal startup, readiness, accounts, admin evaluation into MongoDB, end-to-end manual checks and troubleshooting. Corrected the training output path (resolved against repository root), removed the conflicting CUDA-install sequence and default fixture creation, and documented private weights/data as external prerequisites. Metrics require an evaluation document in MongoDB; copying metrics.json is insufficient.

Tracked the previously ignored frontend .env.example with API/report URLs and full-app mode. Made NVIDIA detection optional. Updated fresh_checkout_check.ps1 to stop on native command failure and restore working directories with finally blocks.

Validation: documented model verification command passed for custom_cnn-1.0; `uv sync --locked --dry-run --directory backend` reported no changes; backend `uv run pytest -q` passed 18 tests with one skip. Environment verification ran successfully. PowerShell parser and mocked command success/failure paths verified the check script's command sequence and fail-fast behavior; those mocks are not frontend/report build evidence. Full npm reinstalls/builds, browser tests, fresh-machine provisioning and 30-epoch retraining were not repeated for this documentation change. No production database or deployment was changed.

## Laptop particle-renderer optimization

Replaced 32 FPS idle/unbounded scroll drawing with a consistent 60 FPS target and remainder-preserving pacing. Reduced initial framebuffer budget from 1.9M to 1.2M pixels and device-pixel-ratio ceiling from 2 to 1.5; reduced particle ceiling from 96K to 64K and minimum from 36K to 18K. Sustained visible callback intervals above 24 ms now lower the pixel budget by 25%, down to 400K, instead of waiting for five consecutive intervals over 80 ms. Quality selection survives pause/resume. Stops pending frames and resets timing when offscreen/hidden, skips unchanged framebuffer reallocations, and requests the browser's high-performance graphics preference (a hint, not a guarantee of discrete GPU selection). Existing shapes, shaders, glow, controls and still-image fallbacks remain.

Validation: frontend lint and production build passed. Local Chromium checks at 1440x900 / DPR 2 exercised all four scroll scenes, pause/resume, offscreen stopping and reduced motion without page errors. Observed initial buffer 1386x866 with 60,014 particles. Injected 35 ms drawing delay verified adaptation to a 900,000-pixel buffer. Mobile 390x844 / DPR 3 rendered at 585x1266 with no horizontal overflow. WebGL-unavailable fallback passed. Desktop/mobile screenshots visually reviewed. These are functional and workload checks, not an FPS benchmark on the reported RTX 4060 laptop; that hardware remains untested. Reproduce with `cd frontend`, `npm run lint`, `npm run build`, and `npm run dev -- --port 3100`, then test scrolling/play/pause with browser reduced-motion and graphics settings. No Vercel deployment performed in this change.

## Viva production deployment and verification

Deployed frontend source c33f0be from a clean Git export to https://web-dopplr.vercel.app (Vercel deployment dpl_4XfNtNWKpyqZtL5LRr3Cqw9c8AWU). Full-app mode remains enabled with the existing Render API and reports HTTPS URLs. Vercel reported READY and assigned the production alias.

Local verification: frontend `npm run lint` and `npm run build` passed; `npm run test:e2e` passed all 22 desktop/mobile cases; reports `npm test` passed all four cases and `npm run build` passed. GitHub Actions run 50729752228 for c33f0be completed successfully across frontend, browser, backend and reports: 19 backend tests passed including real MongoDB integration, 22 browser tests passed, four report tests passed. No failing test was disabled or weakened. Local test-generated documentation screenshots were restored rather than replacing submission evidence.

Live checks: API /ready returned 200 with MongoDB reachable and the verified model loaded; reports /health returned 200. Disposable-account checks passed registration, login, matching stored metrics, actual dataset-image inference with seven normalized scores, owner history, saved-analysis create/update/delete, authenticated CSV export and unauthenticated history rejection. Removed the disposable account and all its prediction/analysis records. Anonymous Chromium verified production HTTP 200, the live optimized renderer (1,200,276 drawing pixels, 60,014 particles at a 1440x900 DPR-2 viewport), accessible login inputs and no page errors. Render free-service cold starts remain a presentation limitation; open the backend-dependent pages shortly before demonstrating. The friend's specific laptop has not been benchmarked.

## Evidence-based class explanations

Investigated the original dataset tree/README, public issues and source paper. Found no verified physical-name mapping for folders 0–6; the paper describes eight G1–G8 categories, and pushing/pulling is combined. Removed the unpublished draft demo movement assignments at the user's request. Added class-average spectrogram descriptions to workspace results/scores, new saved-analysis titles, history, dashboard and research gallery. Physical names remain explicitly unverified. Added source-linked reasoning to the research page, README and docs/CLASS_LABEL_EVIDENCE.md. No model or backend changes.

Visually inspected all seven existing class-average images to substantiate the descriptive labels. Extended research gallery tests to check those descriptions without changing original class IDs.

Validation initially passed lint/build and four targeted desktop/mobile research tests. A full run passed 21/22 and exposed an existing profile-loading race: the arriving profile response overwrote a name typed before loading finished, leaving the validation error for an empty name. Disabled profile editing/submission until a successful initial profile load, with a visible loading state. This fixes the application rather than hiding the failing assertion. An earlier unpublished demo-label draft also encountered an account-navigation timeout; it was discarded when the user requested evidence-based names.

The next run exposed the separate mobile-navigation failure: the trace showed a successful /users/me request followed by a failed/cancelled one and a redirect to login. Navbar had cleared the session on every API failure. Removed that unconditional clearing (the API helper still clears on 401) and ignored callbacks after unmount. No test assertion was weakened or removed.

Final validation after both fixes: frontend lint/build passed and all 22 desktop/mobile browser tests passed in 57.4 seconds. Production deployment follows from this tested source; the physical gesture mapping remains unresolved and is not claimed.

Deployed source 8b43d46 to the production Vercel alias, deployment dpl_2gjbkuXwbdaHfTHUPoczapYneazP (READY). Live mobile Chromium verified class 0/6 pattern descriptions, the expanded source explanation, no horizontal overflow, and workspace labels using a mocked prediction response. That final display check made no production database writes and is not a new model-accuracy measurement.

## Demo actions beside predicted classes

Added Push, Pull, Move left, Move right, Move up, Move down and Circle for classes 0–6 in order. The workspace shows the predicted ID, assigned demo action, class confidence and original average pattern. History, dashboard, saved titles and admin logs share the display helper. The research gallery identifies the assignments. Physical names remain unverified. No model or API changes.

Frontend npm run lint, npm run build and npm run test:e2e passed (24 desktop/mobile tests). The new upload checks simulate all seven API outputs to verify the display mapping independently of classifier accuracy.

## Class and action wording

The upload panel identifies the predicted class and assigned action separately, with labels such as Class 0 → Push. Removed the demo suffix from the shared formatter and gallery wording. Original movement names remain unverified. Frontend npm run lint, npm run build and npm run test:e2e -- study.spec.ts passed (six desktop/mobile checks with simulated predictions for all seven IDs).
