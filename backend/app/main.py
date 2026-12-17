from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
import hashlib
import io
import json
import threading

import uvicorn
from bson import ObjectId
from fastapi import Depends, FastAPI, Query, Request, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from fastapi.security import OAuth2PasswordRequestForm
from pymongo import ASCENDING, DESCENDING
from pymongo.errors import DuplicateKeyError, PyMongoError

from app.core.settings import get_settings
from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    normalize_email,
    password_error,
    require_admin,
    verify_password,
)
from app.db.mongo import create_mongo_client, create_test_database, get_database
from app.schemas.analyses import AnalysisCreate, AnalysisResponse, AnalysisUpdate
from app.schemas.auth import RegisterRequest, TokenResponse, UserResponse, ProfileUpdate
from app.schemas.prediction import PredictionResponse, MetricsResponse
from app.schemas.common import HealthResponse, ReadyDependency, ReadyResponse
from app.pipeline.features import rgb_bytes
from app.core.model_loader import verify_model_bundle


@asynccontextmanager
async def lifespan(application: FastAPI):
    settings = get_settings()
    if settings.mongo_uri.startswith("mongomock://"):
        application.state.mongo_db = create_test_database()
    else:
        application.state.mongo_client = create_mongo_client(
            settings.mongo_uri, settings.mongo_timeout_ms
        )
        application.state.mongo_db = get_database(
            application.state.mongo_client, settings.mongo_database
        )
    database = application.state.mongo_db
    try:
        database.users.create_index([("email", ASCENDING)], unique=True)
        database.prediction_logs.create_index([("owner_id", ASCENDING), ("created_at", DESCENDING)])
        database.prediction_logs.create_index([("created_at", DESCENDING), ("_id", DESCENDING)])
        database.analyses.create_index([("owner_id", ASCENDING), ("created_at", DESCENDING)])
        database.admin_actions.create_index([("created_at", DESCENDING)])
        database.metrics.create_index([("model_version", ASCENDING), ("timestamp", DESCENDING)])
        database.model_versions.create_index([("active", ASCENDING), ("model_version", ASCENDING)])
    except PyMongoError:
        pass
    application.state.active_model = None
    application.state.model_manifest = None
    application.state.active_metrics = None
    application.state.evaluation_status = "idle"
    application.state.evaluation_error = None
    application.state.evaluation_lock = threading.Lock()
    application.state.reload_lock = threading.Lock()
    model_path = Path(settings.model_path)
    manifest_path = model_path.with_name("active_model.json")
    try:
        if model_path.is_file() and manifest_path.is_file():
            active_model, manifest, local_metrics = verify_model_bundle(model_path)
            application.state.active_model = active_model
            application.state.model_manifest = manifest
            application.state.active_metrics = local_metrics
            try:
                database.model_versions.update_one(
                    {"model_version": manifest["model_version"]},
                    {"$set": {
                        "model_version": manifest["model_version"],
                        "architecture": manifest["architecture"],
                        "artifact_sha256": manifest["artifact_sha256"],
                        "preprocessing_version": manifest["preprocessing_version"],
                        "active": True,
                        "updated_at": datetime.now(timezone.utc),
                    }},
                    upsert=True,
                )
            except PyMongoError:
                pass
    except Exception:
        application.state.active_model = None
        application.state.model_manifest = None
    try:
        yield
    finally:
        if hasattr(application.state, "mongo_client"):
            application.state.mongo_client.close()


app = FastAPI(
    title="DOPPLR API",
    version="0.3.0",
    description="Secure acoustic gesture analysis service",
    lifespan=lifespan,
)
settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)


def database(request: Request):
    return request.app.state.mongo_db


@app.exception_handler(PyMongoError)
async def mongo_error_handler(request: Request, exc: PyMongoError) -> JSONResponse:
    return JSONResponse(status_code=503, content={"detail": "The database dependency is temporarily unavailable."})


@app.exception_handler(Exception)
async def unexpected_error_handler(request: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(status_code=500, content={"detail": "An unexpected server error occurred."})


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="alive", service=settings.app_name)


@app.get("/ready", response_model=ReadyResponse)
def ready(request: Request) -> Any:
    mongo_status = "ready"
    mongo_detail = "reachable"
    try:
        if hasattr(request.app.state, "mongo_client"):
            request.app.state.mongo_client.admin.command(
                "ping", maxTimeMS=settings.mongo_timeout_ms
            )
        else:
            request.app.state.mongo_db.command("ping")
    except PyMongoError:
        mongo_status = "unavailable"
        mongo_detail = "not reachable"

    model_status = "missing"
    model_detail = "no verified active model"
    if getattr(request.app.state, "active_model", None) is not None:
        model_status = "ready"
        model_detail = "verified active model loaded"

    response = ReadyResponse(
        status="ready" if mongo_status == "ready" and model_status == "ready" else "degraded",
        dependencies={
            "mongo": ReadyDependency(status=mongo_status, detail=mongo_detail),
            "model": ReadyDependency(status=model_status, detail=model_detail),
        },
    )
    if mongo_status != "ready" or model_status != "ready":
        return JSONResponse(status_code=503, content=response.model_dump())
    return response


@app.post("/register", response_model=UserResponse, status_code=201)
def register(payload: RegisterRequest, request: Request):
    if len(settings.jwt_secret) < 32:
        return JSONResponse(status_code=500, content={"detail": "Authentication is not configured."})
    message = password_error(payload.password)
    if message:
        return JSONResponse(status_code=422, content={"detail": message})
    email = normalize_email(str(payload.email))
    database_state = database(request)
    now = datetime.now(timezone.utc)
    document = {
        "email": email,
        "password_hash": hash_password(payload.password),
        "role": "user",
        "disabled": False,
        "created_at": now,
        "updated_at": now,
    }
    try:
        result = database_state.users.insert_one(document)
    except DuplicateKeyError:
        return JSONResponse(status_code=409, content={"detail": "An account with that email already exists."})
    return UserResponse(id=str(result.inserted_id), email=email, role="user", disabled=False)


@app.post("/token", response_model=TokenResponse)
def login(form: OAuth2PasswordRequestForm = Depends(), request: Request = None):
    if len(settings.jwt_secret) < 32:
        return JSONResponse(status_code=500, content={"detail": "Authentication is not configured."})
    database_state = database(request)
    email = normalize_email(form.username)
    document = database_state.users.find_one({"email": email})
    if (
        not document
        or document.get("disabled", False)
        or not verify_password(form.password, document["password_hash"])
    ):
        return JSONResponse(status_code=401, content={"detail": "Invalid email or password."})
    token = create_access_token(str(document["_id"]), document["role"])
    return TokenResponse(access_token=token, expires_in=settings.access_token_minutes * 60)


@app.get("/users/me", response_model=UserResponse)
def users_me(user: dict[str, Any] = Depends(get_current_user)):
    return UserResponse(
        id=str(user["_id"]),
        email=user["email"],
        role=user["role"],
        disabled=user["disabled"],
        display_name=user.get("display_name", ""),
    )


@app.put("/users/me")
def update_profile(
    payload: ProfileUpdate,
    request: Request,
    user: dict[str, Any] = Depends(get_current_user),
):
    database(request).users.update_one(
        {"_id": user["_id"]},
        {"$set": {"display_name": payload.display_name, "updated_at": datetime.now(timezone.utc)}},
    )
    updated = database(request).users.find_one({"_id": user["_id"]})
    return {
        "id": str(updated["_id"]),
        "email": updated["email"],
        "role": updated["role"],
        "disabled": updated.get("disabled", False),
        "display_name": updated.get("display_name", ""),
    }


def analysis_response(document: dict[str, Any]) -> AnalysisResponse:
    return AnalysisResponse(
        id=str(document["_id"]),
        title=document["title"],
        notes=document.get("notes", ""),
        owner_id=str(document["owner_id"]),
        prediction_id=document.get("prediction_id"),
        created_at=document["created_at"],
        updated_at=document["updated_at"],
    )


@app.get("/history")
def history(
    request: Request,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    user: dict[str, Any] = Depends(get_current_user),
):
    cursor = database(request).prediction_logs.find(
        {"owner_id": user["_id"]}
    ).sort([("created_at", DESCENDING), ("_id", DESCENDING)]).skip((page - 1) * page_size).limit(page_size)
    items = []
    for document in cursor:
        items.append({
            "id": str(document["_id"]),
            "owner_id": str(document["owner_id"]),
            "input_reference": document.get("input_reference"),
            "input_hash": document.get("input_hash"),
            "class_id": document["class_id"],
            "confidence": document["confidence"],
            "scores": document["scores"],
            "model_version": document["model_version"],
            "created_at": document["created_at"].isoformat(),
        })
    total = database(request).prediction_logs.count_documents({"owner_id": user["_id"]})
    return {"items": items, "page": page, "page_size": page_size, "total": total}


@app.get("/analyses")
def list_analyses(
    request: Request,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    user: dict[str, Any] = Depends(get_current_user),
):
    cursor = database(request).analyses.find({"owner_id": user["_id"]}).sort(
        "created_at", DESCENDING
    ).skip((page - 1) * page_size).limit(page_size)
    items = [analysis_response(document) for document in cursor]
    total = database(request).analyses.count_documents({"owner_id": user["_id"]})
    return {"items": items, "page": page, "page_size": page_size, "total": total}


@app.post("/analyses", response_model=AnalysisResponse, status_code=201)
def create_analysis(
    payload: AnalysisCreate,
    request: Request,
    user: dict[str, Any] = Depends(get_current_user),
):
    if payload.prediction_id:
        try:
            prediction_id = ObjectId(payload.prediction_id)
        except Exception:
            return JSONResponse(status_code=422, content={"detail": "Invalid prediction ID."})
        prediction = database(request).prediction_logs.find_one({
            "_id": prediction_id,
            "owner_id": user["_id"],
        })
        if not prediction:
            return JSONResponse(status_code=400, content={"detail": "Prediction reference is unavailable."})
    now = datetime.now(timezone.utc)
    document = {
        "title": payload.title,
        "notes": payload.notes,
        "owner_id": user["_id"],
        "prediction_id": payload.prediction_id,
        "created_at": now,
        "updated_at": now,
    }
    result = database(request).analyses.insert_one(document)
    document["_id"] = result.inserted_id
    return analysis_response(document)


def owned_analysis(request: Request, analysis_id: str, user: dict[str, Any]):
    try:
        object_id = ObjectId(analysis_id)
    except Exception:
        return None
    return database(request).analyses.find_one({"_id": object_id, "owner_id": user["_id"]})


@app.get("/analyses/{analysis_id}", response_model=AnalysisResponse)
def get_analysis(analysis_id: str, request: Request, user: dict[str, Any] = Depends(get_current_user)):
    document = owned_analysis(request, analysis_id, user)
    if document is None:
        return JSONResponse(status_code=404, content={"detail": "Analysis not found."})
    return analysis_response(document)


@app.put("/analyses/{analysis_id}", response_model=AnalysisResponse)
def update_analysis(
    analysis_id: str,
    payload: AnalysisUpdate,
    request: Request,
    user: dict[str, Any] = Depends(get_current_user),
):
    document = owned_analysis(request, analysis_id, user)
    if document is None:
        return JSONResponse(status_code=404, content={"detail": "Analysis not found."})
    changes = {}
    if payload.title is not None:
        changes["title"] = payload.title
    if payload.notes is not None:
        changes["notes"] = payload.notes
    if payload.prediction_id is not None:
        try:
            prediction_id = ObjectId(payload.prediction_id)
        except Exception:
            return JSONResponse(status_code=422, content={"detail": "Invalid prediction ID."})
        prediction = database(request).prediction_logs.find_one({
            "_id": prediction_id,
            "owner_id": user["_id"],
        })
        if not prediction:
            return JSONResponse(status_code=400, content={"detail": "Prediction reference is unavailable."})
        changes["prediction_id"] = payload.prediction_id
    changes["updated_at"] = datetime.now(timezone.utc)
    database(request).analyses.update_one({"_id": document["_id"]}, {"$set": changes})
    document.update(changes)
    return analysis_response(document)


@app.delete("/analyses/{analysis_id}", status_code=204)
def delete_analysis(analysis_id: str, request: Request, user: dict[str, Any] = Depends(get_current_user)):
    document = owned_analysis(request, analysis_id, user)
    if document is None:
        return JSONResponse(status_code=404, content={"detail": "Analysis not found."})
    database(request).analyses.delete_one({"_id": document["_id"]})
    return Response(status_code=204)


@app.post("/predict", response_model=PredictionResponse)
def predict(
    request: Request,
    file: UploadFile = File(...),
    user: dict[str, Any] = Depends(get_current_user),
):
    model = getattr(request.app.state, "active_model", None)
    manifest = getattr(request.app.state, "model_manifest", None)
    if model is None or manifest is None:
        return JSONResponse(
            status_code=503,
            content={"detail": "Prediction is unavailable because no verified active model is loaded."},
        )
    if file.content_type not in {"image/png", "image/jpeg", "image/webp"}:
        return JSONResponse(status_code=415, content={"detail": "Upload a PNG, JPEG or WebP spectrogram."})
    contents = file.file.read(5 * 1024 * 1024 + 1)
    if len(contents) > 5 * 1024 * 1024:
        return JSONResponse(status_code=413, content={"detail": "The spectrogram exceeds the 5 MB size limit."})
    try:
        rgb = rgb_bytes(contents)
    except Exception:
        return JSONResponse(status_code=422, content={"detail": "The uploaded image could not be decoded."})
    import torch
    with torch.inference_mode():
        logits = model(rgb.unsqueeze(0).float())
        probabilities = logits.softmax(dim=1)[0].cpu().numpy()
    class_id = int(probabilities.argmax())
    confidence = float(probabilities[class_id])
    scores = [float(value) for value in probabilities]
    input_hash = hashlib.sha256(contents).hexdigest()
    now = datetime.now(timezone.utc)
    document = {
        "owner_id": user["_id"],
        "input_reference": file.filename,
        "input_hash": input_hash,
        "class_id": class_id,
        "confidence": confidence,
        "scores": scores,
        "model_version": manifest["model_version"],
        "created_at": now,
    }
    result = database(request).prediction_logs.insert_one(document)
    return {
        "id": str(result.inserted_id),
        "class_id": class_id,
        "confidence": confidence,
        "scores": scores,
        "model_version": manifest["model_version"],
        "timestamp": now.isoformat(),
    }


@app.get("/metrics", response_model=MetricsResponse)
def metrics(request: Request, user: dict[str, Any] = Depends(get_current_user)):
    manifest = getattr(request.app.state, "model_manifest", None)
    if manifest is None:
        return JSONResponse(
            status_code=503,
            content={"detail": "Held-out metrics are unavailable until a verified model is evaluated."},
        )
    active = database(request).metrics.find_one(
        {
            "model_version": manifest["model_version"],
            "artifact_sha256": manifest["artifact_sha256"],
            "split_hash": manifest.get("split_hash"),
        },
        sort=[("timestamp", DESCENDING)],
    )
    if active is None:
        return JSONResponse(status_code=503, content={"detail": "No matching stored evaluation is available."})
    if active.get("model_version") != manifest["model_version"]:
        return JSONResponse(status_code=409, content={"detail": "Stored metrics do not match the active model."})
    active.pop("_id", None)
    return active


@app.get("/model")
def model_metadata(request: Request, user: dict[str, Any] = Depends(get_current_user)):
    manifest = getattr(request.app.state, "model_manifest", None)
    if manifest is None:
        return JSONResponse(
            status_code=503,
            content={"detail": "No verified active model is available."},
        )
    return {
        "model_version": manifest["model_version"],
        "architecture": manifest["architecture"],
        "class_order": manifest["class_order"],
        "preprocessing_version": manifest["preprocessing_version"],
        "artifact_sha256": manifest["artifact_sha256"],
    }


@app.get("/admin/users")
def list_users(
    request: Request,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    admin: dict[str, Any] = Depends(require_admin),
):
    cursor = database(request).users.find({}, {"password_hash": 0}).sort(
        "created_at", DESCENDING
    ).skip((page - 1) * page_size).limit(page_size)
    users = [{
        "id": str(document["_id"]),
        "email": document["email"],
        "role": document["role"],
        "disabled": document.get("disabled", False),
        "created_at": document["created_at"].isoformat(),
    } for document in cursor]
    total = database(request).users.count_documents({})
    return {"items": users, "page": page, "page_size": page_size, "total": total}


@app.put("/admin/users/{user_id}")
def update_user(
    user_id: str,
    payload: dict[str, Any],
    request: Request,
    admin: dict[str, Any] = Depends(require_admin),
):
    try:
        object_id = ObjectId(user_id)
    except Exception:
        return JSONResponse(status_code=422, content={"detail": "Invalid user ID."})
    target = database(request).users.find_one({"_id": object_id})
    if not target:
        return JSONResponse(status_code=404, content={"detail": "User not found."})
    changes = {}
    if "disabled" in payload:
        if not isinstance(payload["disabled"], bool):
            return JSONResponse(status_code=422, content={"detail": "disabled must be boolean."})
        changes["disabled"] = payload["disabled"]
    if "role" in payload:
        if payload["role"] not in {"user", "admin"}:
            return JSONResponse(status_code=422, content={"detail": "Invalid role."})
        changes["role"] = payload["role"]
    if changes.get("role") == "user" or changes.get("disabled") is True:
        active_admins = database(request).users.count_documents({
            "role": "admin",
            "disabled": False,
        })
        if target["role"] == "admin" and not target.get("disabled", False) and active_admins <= 1:
            return JSONResponse(status_code=409, content={"detail": "The last active administrator cannot be changed."})
    changes["updated_at"] = datetime.now(timezone.utc)
    database(request).users.update_one({"_id": object_id}, {"$set": changes})
    database(request).admin_actions.insert_one({
        "actor_id": admin["_id"],
        "action": "update_user",
        "target_id": object_id,
        "changes": changes,
        "created_at": datetime.now(timezone.utc),
    })
    target.update(changes)
    return {"id": str(target["_id"]), "email": target["email"], "role": target["role"], "disabled": target["disabled"]}


@app.get("/admin/logs")
def admin_logs(
    request: Request,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    admin: dict[str, Any] = Depends(require_admin),
):
    cursor = database(request).admin_actions.find().sort(
        "created_at", DESCENDING
    ).skip((page - 1) * page_size).limit(page_size)
    items = [{
        "id": str(document["_id"]),
        "actor_id": str(document["actor_id"]),
        "action": document["action"],
        "target_id": str(document["target_id"]),
        "created_at": document["created_at"].isoformat(),
    } for document in cursor]
    total = database(request).admin_actions.count_documents({})
    return {"items": items, "page": page, "page_size": page_size, "total": total}


def load_verified_model(application: FastAPI) -> dict[str, Any] | None:
    settings = get_settings()
    model_path = Path(settings.model_path)
    try:
        candidate_model, manifest, metrics = verify_model_bundle(model_path)
    except Exception:
        return None
    application.state.active_model = candidate_model
    application.state.model_manifest = manifest
    application.state.active_metrics = metrics
    return manifest


@app.post("/admin/model/reload")
def reload_model(request: Request, admin: dict[str, Any] = Depends(require_admin)):
    reload_lock = getattr(request.app.state, "reload_lock", threading.Lock())
    if not reload_lock.acquire(blocking=False):
        return JSONResponse(status_code=409, content={"detail": "A model reload is already in progress."})
    try:
        manifest = load_verified_model(request.app)
    finally:
        reload_lock.release()
    if manifest is None:
        return JSONResponse(
            status_code=503,
            content={"detail": "The configured active model or manifest is missing or invalid."},
        )
    database(request).admin_actions.insert_one({
        "actor_id": admin["_id"],
        "action": "reload_model",
        "target_id": None,
        "created_at": datetime.now(timezone.utc),
    })
    return {"model_version": manifest["model_version"], "reloaded": True}


@app.post("/admin/pipeline/evaluate")
def persist_evaluation(request: Request, admin: dict[str, Any] = Depends(require_admin)):
    manifest = getattr(request.app.state, "model_manifest", None)
    if manifest is None:
        return JSONResponse(status_code=503, content={"detail": "No verified active model is available."})
    evaluation_lock = getattr(request.app.state, "evaluation_lock", threading.Lock())
    if not evaluation_lock.acquire(blocking=False):
        return JSONResponse(status_code=409, content={"detail": "An evaluation job is already running."})
    request.app.state.evaluation_status = "running"
    def run_evaluation() -> None:
        try:
            import sys
            sys.path.insert(0, str(Path.cwd().parent if Path.cwd().name == "backend" else Path.cwd()))
            from scripts.recompute_metrics import recompute_current_metrics
            metrics = recompute_current_metrics()
            if len(metrics["confusion_matrix"]) != 7 or sum(metrics["support"]) != 364:
                raise RuntimeError("invalid confusion matrix support")
            document = dict(metrics)
            document["timestamp"] = datetime.now(timezone.utc)
            database(request).metrics.insert_one(document)
            request.app.state.active_metrics = metrics
            request.app.state.evaluation_status = "completed"
        except Exception as exc:
            request.app.state.evaluation_status = "failed"
            request.app.state.evaluation_error = str(exc)
        finally:
            evaluation_lock.release()
    threading.Thread(target=run_evaluation, daemon=True).start()
    database(request).admin_actions.insert_one({
        "actor_id": admin["_id"],
        "action": "start_evaluation",
        "target_id": manifest["model_version"],
        "created_at": datetime.now(timezone.utc),
    })
    return {"model_version": manifest["model_version"], "status": "running"}


@app.get("/admin/predictions")
def admin_predictions(
    request: Request,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    admin: dict[str, Any] = Depends(require_admin),
):
    cursor = database(request).prediction_logs.find().sort(
        [("created_at", DESCENDING), ("_id", DESCENDING)]
    ).skip((page - 1) * page_size).limit(page_size)
    items = [{
        "id": str(document["_id"]),
        "owner_id": str(document["owner_id"]),
        "class_id": document["class_id"],
        "confidence": document["confidence"],
        "model_version": document["model_version"],
        "created_at": document["created_at"].isoformat(),
    } for document in cursor]
    return {
        "items": items,
        "page": page,
        "page_size": page_size,
        "total": database(request).prediction_logs.count_documents({}),
    }


@app.post("/admin/pipeline/{stage}")
def pipeline_stage(
    stage: str,
    request: Request,
    admin: dict[str, Any] = Depends(require_admin),
):
    if stage not in {"gather", "clean", "features", "model", "evaluate"}:
        return JSONResponse(status_code=404, content={"detail": "Unknown pipeline stage."})
    summary: dict[str, Any]
    try:
        if stage == "gather":
            from app.pipeline.gather import gather_dataset
            gesture_root = Path(settings.model_path).parent.parent / "data" / "raw" / "ISAC-Gesture" / "gestures"
            _, rejected, summary = gather_dataset(gesture_root)
        elif stage == "clean":
            from app.pipeline.gather import gather_dataset
            from app.pipeline.clean import clean_records, split_records
            gesture_root = Path(settings.model_path).parent.parent / "data" / "raw" / "ISAC-Gesture" / "gestures"
            records, _, _ = gather_dataset(gesture_root)
            cleaned, duplicate_summary = clean_records(records)
            _, split_summary = split_records(cleaned)
            summary = {"cleaned": len(cleaned), "duplicates": duplicate_summary, "split": split_summary}
        elif stage == "features":
            from app.pipeline.gather import gather_dataset
            from app.pipeline.features import preprocess_image
            gesture_root = Path(settings.model_path).parent.parent / "data" / "raw" / "ISAC-Gesture" / "gestures"
            records, _, _ = gather_dataset(gesture_root)
            sample = records[0].path if records else None
            if sample is None:
                raise RuntimeError("no dataset image is available")
            tensor = preprocess_image(sample)
            summary = {"shape": list(tensor.shape), "finite": bool(tensor.isfinite().all()), "sample": Path(sample).name}
        elif stage == "model":
            manifest = load_verified_model(request.app)
            if manifest is None:
                return JSONResponse(status_code=503, content={"detail": "The active model bundle failed verification."})
            summary = {"model_version": manifest["model_version"], "verified": True}
        else:
            manifest = getattr(request.app.state, "model_manifest", None)
            if manifest is None:
                return JSONResponse(status_code=503, content={"detail": "No verified active model is available."})
            summary = {"status": "use /admin/pipeline/evaluate for recomputation", "model_version": manifest["model_version"]}
    except Exception as exc:
        database(request).admin_actions.insert_one({
            "actor_id": admin["_id"],
            "action": f"pipeline_{stage}_failed",
            "target_id": None,
            "created_at": datetime.now(timezone.utc),
        })
        return JSONResponse(status_code=422, content={"detail": f"Pipeline stage failed: {type(exc).__name__}"})
    database(request).admin_actions.insert_one({
        "actor_id": admin["_id"],
        "action": f"pipeline_{stage}",
        "target_id": None,
        "created_at": datetime.now(timezone.utc),
    })
    return {
        "stage": stage,
        "status": "completed",
        "summary": summary,
        "training_started": False,
    }


@app.get("/admin/pipeline/evaluate/status")
def evaluation_status(request: Request, admin: dict[str, Any] = Depends(require_admin)):
    return {
        "status": getattr(request.app.state, "evaluation_status", "idle"),
        "error": getattr(request.app.state, "evaluation_error", None),
    }


def main() -> None:
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
