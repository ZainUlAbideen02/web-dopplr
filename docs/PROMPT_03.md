# Antigravity prompt 3 of 6 — Build the real DOPPLR AI pipeline

Work on `main` in https://github.com/ZainUlAbideen02/web-dopplr. Pull with `git pull --ff-only` and read AGENTS.md, PROJECT_PLAN.md, docs/PROGRESS.md, docs/ATLAS_SETUP.md, docs/research/README.md and this file. Codex reviewed the Phase 2 handoff. Frontend lint/build, reports tests/build and backend pytest passed. The current Atlas cluster is active and its database-scoped application user is configured locally in ignored `backend/.env`. Never print or commit the URI or password.

## Phase 2 review corrections

1. The Phase 2 progress text incorrectly says an Atlas URI is unavailable. Update it to state that the free `dopplr-cluster` in AWS Mumbai is available for development and that a successful ping was verified. Keep the isolated test URI separate from the application URI. Do not point automated destructive tests at the production `dopplr` collections.
2. Replace the five placeholder modules in `backend/app/pipeline/` with the actual pipeline below. Keep each stage independently importable and testable. Keep the notebook and PDF as research references, not runtime dependencies.
3. Preserve the particle landing page and Next.js App Router. Only wire actual workspace, history and metrics data where needed. Keep the image-led UI and simple accessible controls. Do not add a heavy UI or particle runtime library.

## Dataset and reproducibility

Create `scripts/acquire_dataset.py` or an equivalent documented command. Download or clone only the pinned `gestures/0` through `gestures/6` tree from `c55df38586e887ba409e1fa24868566710bce938` at https://github.com/ISAC-GROUP/ISAC-Gesture. Store it under ignored `backend/data/raw/`. Count actual files and record a manifest with source revision, SHA-256, class, participant and repetition fields. The verified upstream inventory is 260 PNGs per class, 1,820 actual images. Never multiply by 50 and never commit raw images.

Use Pydantic records for the manifest. Reject unreadable images, missing numeric labels and invalid extensions with a structured log. Preserve a `manifest.jsonl` or equivalent generated locally and an example schema without data in Git.

In `clean.py`, normalize and audit RGB dimensions, remove exact decoded-pixel duplicates, report nulls and before/after counts, and use a documented IQR quality rule on training-only image statistics. Do not let the quality rule inspect test labels to tune thresholds. Parse participant prefixes and repetition suffixes from filenames when available. Keep every participant/repetition group in exactly one split. Use seed 335, approximately 80/20 development/test, and validation inside development. Check class coverage, duplicate leakage and group leakage. If the public filenames do not contain a usable group field, stop with an explicit report and use a deterministic stratified fallback only after documenting the limitation.

## Features and model

In `features.py`, reproduce the notebook exactly and add unit tests for shapes, ranges and deterministic output:

- RGB conversion and bilinear resize to 112 by 112
- float normalization to [0, 1]
- R minus B contrast plus luminance `0.299R + 0.587G + 0.114B`
- 3 by 3 average smoothing with padding excluded from the mean
- row-median background subtraction
- outer 20-row column-median subtraction
- feature scale 4
- output tensor shape `[2, 112, 112]`

Apply training augmentation only after the split. Save a versioned preprocessing manifest with the artifacts. Inference must call the same preprocessing code and must not fit transforms on validation or test data.

In `model.py`, implement the notebook's Custom CNN and two-channel EfficientNet-B0. Adapt the EfficientNet first convolution deliberately and test the forward shape. Use class order `0,1,2,3,4,5,6`. Train with CUDA when `torch.cuda.is_available()` is true. Record GPU name, driver-visible CUDA version, seed, package versions, split hash, epoch history, selected model and training time. Use early stopping on validation macro F1 and save the best checkpoint. A CPU-only machine must still load the exported artifact for inference.

Use the official PyTorch installation selector for the workstation's Windows/CUDA combination and document the exact command actually used. Keep GPU packages in a separate training requirements or documented uv command so CI stays CPU-safe. Do not claim CUDA is available until `torch.cuda.is_available()` and a small tensor operation both pass. The install reference is https://docs.pytorch.org/get-started/locally/.

Export a verified, ignored model artifact and a small committed metadata example. Test save/load parity on fixed images and checksum the artifact. Do not commit `.pt`, `.pth`, `.ts`, `.onnx` or raw data. The artifact path must come from `MODEL_PATH` and an active model manifest, never from a client request.

## Evaluation and MongoDB Atlas

In `evaluate.py`, compute held-out accuracy, macro precision, macro recall, macro F1, confusion matrix, one-vs-rest ROC points and AUC from probabilities. Include support, class order, split hash, model version, timestamp and training configuration. Store a versioned metrics document in the Atlas `dopplr` database through FastAPI. Historical notebook values 96.60% and 97.96% are references and must never be inserted as current metrics.

At startup, load and verify the active model and preprocessing manifest once into application state. `/ready` must report MongoDB ready and model ready only when both dependencies pass. Missing or checksum-invalid artifacts must return 503 readiness and 503 prediction with a safe explanation. Do not load a model on every request.

Implement these protected endpoints with Pydantic schemas:

- `POST /predict` with a size-limited `UploadFile`, image decoding, content validation, prediction, seven scores, confidence, model version and UTC timestamp. Persist owner, input hash, original filename, output and model version to `prediction_logs`.
- `GET /metrics` returning the active stored metrics for charts.
- `GET /model` returning safe active model metadata and preprocessing version.
- Admin-only `POST /admin/model/reload` to reload a verified artifact and `POST /admin/pipeline/evaluate` to persist an evaluation result. Do not expose arbitrary filesystem paths or start long training in a web request.

Use the existing Atlas database indexes and keep production records separate from tests. Add one real Atlas smoke command using a unique temporary test database or a read-only readiness check. The test suite must continue to pass without Atlas using mongomock. Never delete or alter existing user accounts or production collections during tests.

## Frontend integration

Wire `/workspace` to the real upload endpoint with a controlled file picker, image preview, file type/size validation, loading, success and error states. Show the predicted numeric gesture label, confidence, seven class scores and model version. Wire `/metrics` to live `/metrics` data and render the required confusion matrix, ROC curve and metric bar chart. Wire `/history` to real authenticated data. Preserve the current clean particle identity, keyboard accessibility, responsive layout and reduced-motion behavior. Do not hardcode evaluation numbers.

## Acceptance tests

Add tests for manifest counts, corrupt files, duplicate removal, group separation, feature tensor shape and deterministic values, model save/load parity, probability shape, invalid uploads, unauthenticated 401, missing model 503, authenticated prediction persistence, metrics response, admin-only reload, Atlas readiness and cross-user history isolation. Add an end-to-end smoke flow with a tiny fixture model that does not require GPU. Run backend pytest, frontend lint/build, reports tests/build and the fixture flow. If full CUDA training cannot finish in the environment, run a small documented smoke training and report the blocker. A previous 10-test suite and one skipped real-Mongo test must not be the only evidence for this phase.

Update docs/PROGRESS.md, docs/REQUIREMENTS.md, docs/ARCHITECTURE.md and the README with actual dataset counts, commands, model version, measured metrics, artifact acquisition and Atlas requirements. Record any instructor approval still missing. Inspect the staged diff for secrets, private paths, raw images and model weights. Commit, push to origin/main and verify the full remote SHA. Return the SHA, actual training/evaluation results, Atlas smoke result, endpoints, tests, screenshots and blockers. Stop for Codex review before Phase 4.
