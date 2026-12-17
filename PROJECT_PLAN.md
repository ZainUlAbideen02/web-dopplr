# DOPPLR project plan

## Goal

Build a semester demo that lets a signed-in user upload an acoustic spectrogram, inspect the predicted gesture and class probabilities, save an analysis, revisit history and explore real held-out evaluation results. Administrators manage users, logs and deployed models. Input is a saved image. Live audio, webcam input and physical velocity measurements are outside this project.

## Architecture and experience

- Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, Lucide and Recharts on port 3000. Use npm lockfiles. Use server components by default and client boundaries for interactive features.
- FastAPI on port 8000 owns validation, identity, authorization, persistence and inference. Use Python 3.11, uv, Pydantic, PyMongo, PyTorch, Torchvision, Pillow, NumPy, Pandas and scikit-learn.
- MongoDB stores users, prediction logs, saved analyses, model versions, evaluation results and admin activity. Support local and Atlas connection strings via environment settings.
- Express with TypeScript on port 4000 generates authenticated exports. Forward the caller's credentials to FastAPI for authorized data. Keep MongoDB access and JWT signing in FastAPI.
- Design for desktop and phone. Use charcoal surfaces, cyan accents, restrained blue and violet details, an original wordmark and spectrogram graphics. Show keyboard focus, readable contrast and reduced-motion alternatives. Avoid fabricated statistics.

| Route | Rendering | Purpose |
| --- | --- | --- |
| / | SSG | Explain the problem and introduce the workflow |
| /model | SSG | Architecture, preprocessing and versioned public evaluation documentation |
| /research | ISR | Refresh public dataset and research information with revalidate |
| /login, /register | CSR | Controlled account forms |
| /dashboard | CSR | Personal activity summary |
| /workspace | CSR | Upload, preview, inference, confidence and class distribution |
| /history | CSR | Review predictions and manage saved analyses |
| /metrics | CSR | Load protected charts from the API |
| /profile | CSR | Account management |
| /admin | CSR | User, log and model administration |

Redirect unauthenticated visitors on private pages to login. Enforce permissions independently on the server. Use functional components, lifted state, keyed lists, a custom hook, useState and useEffect. Provide loading, empty, success and error states.

## API and security

- POST /register validates unique email and password strength. Hash using salted Argon2id. Never accept self-assigned admin roles. POST /token accepts OAuth2PasswordRequestForm and returns a signed 20-minute JWT containing user ID, role and expiry. Keep secrets in environment variables. Use generic login errors.
- Use Depends and get_current_user to validate identity and current permissions. GET /users/me returns safe profile data. Protect prediction, history, metrics, exports and all pipeline operations. Reject missing, invalid and expired credentials with 401 and insufficient roles with 403. Allow only the configured frontend origin for CORS.
- POST /predict accepts a size-limited, decoded and validated spectrogram upload. Validate metadata and response with Pydantic. Return class ID, confidence, seven scores and model version. Persist owner, input reference and hash, output and UTC timestamp. GET /history is scoped to the caller. Keep stored inputs private.
- Provide GET and POST /analyses plus GET, PUT and DELETE /analyses/{id} with owner checks, pagination and path validation. Keep prediction logs distinct from editable analyses. Use meaningful HTTP errors and custom handlers.
- GET /metrics reads versioned test results from MongoDB. Admin-only operations cover all-user logs, user management, pipeline stages, retraining and reloading validated artifacts. Never accept arbitrary model paths from clients.

## AI implementation

Adapt the original DOPPLR notebook. The reference computer has an RTX 3060 with 12 GB VRAM. Check CUDA availability before training. The notebook refers to external weights. Recover and verify compatible exports if available, otherwise retrain. Use CPU-compatible inference and document reproducible artifact acquisition for a fresh checkout.

1. **gather.py** — Pin [ISAC-Gesture](https://github.com/ISAC-GROUP/ISAC-Gesture/tree/c55df38586e887ba409e1fa24868566710bce938/gestures) at the linked revision. Use only gestures/0 through gestures/6. Validate metadata with Pydantic, log rejected records and create a versioned manifest with checksums. The upstream inventory has 260 PNGs per class, 1,820 total. Count actual files at every stage. Never apply the notebook's projection factor of 50.
2. **clean.py** — Normalize filenames and types, reject missing labels or unreadable files, deduplicate decoded RGB pixels, and log before/after counts. Use a documented IQR quality rule on training image statistics, record exclusions and preserve evaluation integrity. Group by participant and repetition together, keeping all images in each group on one side of a split. Seed 335. Reserve about 20% for final testing and take validation from the remaining 80%. Check class coverage, group separation and duplicate leakage.
3. **features.py** — Convert to RGB, bilinear resize to 112 by 112, normalize to [0,1] and use channels-first tensors. Compute R minus B contrast and luminance (0.299 R + 0.587 G + 0.114 B), 3 by 3 mean smoothing excluding padding, row median subtraction and column median subtraction using the top and bottom 20 rows of residuals. Scale by 4. Save preprocessing configuration with artifacts. Fit learned transforms only on training data. Apply shifts and gain augmentation only during training.
4. **model.py** — Reproduce the Custom CNN and two-channel EfficientNet-B0. Use validation macro F1 for selection, then evaluate frozen models. Save class order, preprocessing, split identity, versions and checksums. Test export parity. Load the active model once in FastAPI lifespan, avoid double preprocessing and return a clear unavailable response if missing. Use numeric labels 0–6 until physical mappings are verified.
5. **evaluate.py** — Compute accuracy, macro precision, recall and F1, confusion matrix, one-vs-rest ROC points and AUC from held-out probabilities. Store version, timestamp, support and results. The old notebook reported 96.60% and 97.96% accuracy on a different split. Do not use those numbers as current results. Explain limits of testing on repetitions from known participants.

Each stage needs a documented module, an admin-protected API operation and a reproducible command. Charts must read actual secure API data.

## Delivery and review

| Prompt | Antigravity delivers | Codex checks |
| --- | --- | --- |
| 1 | Scaffolding, design foundation, landing page, environment and CI | Clean builds, service health, responsive layout and checklist |
| 2 | Auth, database, ownership, CRUD, admin permissions and Express exports | Password safety, expired tokens, cross-user access, validation and role tests |
| 3 | Dataset, GPU training, exports, inference, evaluation and pipeline routes | Counts, leakage, preprocessing parity, real predictions, database records and CPU reload |
| 4 | Complete public pages, auth screens, dashboard, upload and history | Rendering, redirects, API integration, mobile and error states |
| 5 | Live charts, admin, reports, profile and remaining integration | Chart values, permissions, model operations and Playwright flows |
| 6 | Corrections, clean install, documentation, screenshots, report and viva guide | Fresh checkout, automated tests, semester evidence and demo |
| 7 | Only if needed for unresolved defects | Final regression review |

The final README must include team details, setup, model acquisition, run commands, measured metrics and at least three real screenshots. Document rendering choices, dataset approval status, attribution, dependencies and AI assistance. Each member should be able to explain every stage. Never assert instructor approval without evidence.
