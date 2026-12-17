# DOPPLR architecture

## Services

| Service | Port | Responsibility |
| --- | --- | --- |
| Next.js | 3000 | Public pages, account UX, protected dashboards and API clients |
| FastAPI | 8000 | Identity, authorization, MongoDB, prediction, CRUD, metrics and pipeline operations |
| Express reports | 4000 | Authenticated export orchestration; forwards caller credentials to FastAPI |
| MongoDB | 27017 local or Atlas URI | Users, prediction logs, analyses, model versions and evaluation results |

## Request flow

```text
Browser -> Next.js -> FastAPI -> MongoDB
                   \-> active DOPPLR model artifact
Browser -> Next.js -> Express -> FastAPI
```

Express never receives MongoDB credentials or JWT signing secrets. It forwards the caller's
Authorization header and does not mint identities.

## Rendering

- `/`: static server-rendered landing page.
- `/model`: static server-rendered public model documentation.
- `/research`: incremental static regeneration with a one-hour revalidation interval.
- `/login` and `/register`: client boundaries for controlled account forms.
- `/dashboard`, `/workspace`, `/history`, `/metrics`, `/profile` and `/admin`: private
  client pages in later phases. They currently redirect to login until authentication exists.

## FastAPI lifecycle

The lifespan creates a bounded PyMongo client and closes it on shutdown. `/health` reports
process liveness without requiring MongoDB or model artifacts. `/ready` probes MongoDB with
a short server-selection timeout and reports model-artifact presence separately. A missing
MongoDB dependency returns 503 for readiness, while liveness remains available.

## AI artifact lifecycle

Model code will support reproducible gather, clean, feature, model and evaluation stages.
Artifacts will contain class order, preprocessing settings, split identity, version,
checksums and export metadata. FastAPI will load one validated active artifact at startup
and return an unavailable response until an artifact exists. The original notebook's
projection factor of 50 is never used for actual counts.

## Authentication and ownership

MongoDB stores normalized email addresses and Argon2id password hashes. JWT access
tokens contain user ID and role and expire after 20 minutes. FastAPI verifies account
existence and status on every protected request. Saved analyses and prediction history
always include an owner ObjectId and are queried with owner filters. Express never
has MongoDB or JWT secrets and only forwards caller credentials to `/history`.
