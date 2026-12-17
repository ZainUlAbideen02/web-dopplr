# MongoDB Atlas setup

The DOPPLR development database is hosted in MongoDB Atlas.

## Current development deployment

- Project: `Project 0`
- Cluster: `dopplr-cluster`
- Tier: Free M0
- Provider and region: AWS Mumbai (`ap-south-1`)
- MongoDB version: 8.0.40
- Database used by the application: `dopplr`
- Current workstation IP: added to the Atlas IP access list by the Atlas quick setup

The application user is `dopplr_app`. It has the `readWrite` role scoped to the `dopplr` database. The original Atlas Admin user is not used by the application.

## Local configuration

Copy `backend/.env.example` to `backend/.env`. Set `MONGO_URI` to the Atlas SRV connection string from the cluster's Connect dialog. URL-encode special characters in the password. Set `MONGO_DATABASE=dopplr`.

The real `backend/.env` is ignored by Git and must never be committed. If the application password is rotated in Atlas, update the local file. Do not paste the URI into an issue, README, screenshot or chat message.

## What the application creates

FastAPI creates the application indexes during startup. The collections remain empty until users register, make predictions or save analyses.

- `users`, with a unique normalized email index
- `prediction_logs`, with owner and newest-first timestamp index
- `analyses`, with owner and newest-first timestamp index
- `metrics`, with model version and timestamp data
- `model_versions`, with active artifact metadata
- `admin_actions`, with newest-first timestamp index

Model weights, raw datasets, JWT secrets and source documents stay outside Atlas. Uploaded image storage remains an application-artifact decision. MongoDB stores the prediction metadata and input hash used for ownership and auditability.

## Connection verification

From `backend/`, run `uv run pytest -q`. The application also pings Atlas through the `/ready` dependency check. A successful ping confirms network access and credentials. It does not prove that a trained model artifact is available.

The free cluster is appropriate for development and demonstration. Monitor the Atlas dashboard for storage and connection limits before the final demo.
