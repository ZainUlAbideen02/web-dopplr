from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

import uvicorn
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError

from app.core.settings import get_settings
from app.db.mongo import create_mongo_client
from app.schemas.common import HealthResponse, ReadyDependency, ReadyResponse


@asynccontextmanager
async def lifespan(application: FastAPI):
    settings = get_settings()
    application.state.mongo_client = create_mongo_client(settings.mongo_uri, settings.mongo_timeout_ms)
    try:
        yield
    finally:
        application.state.mongo_client.close()


app = FastAPI(title="DOPPLR API", version="0.1.0",
              description="Secure acoustic gesture analysis service", lifespan=lifespan)
settings = get_settings()
app.add_middleware(CORSMiddleware, allow_origins=[settings.frontend_origin],
                   allow_credentials=True, allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
                   allow_headers=["Authorization", "Content-Type", "Accept"])


@app.exception_handler(PyMongoError)
async def mongo_error_handler(request: Request, exc: PyMongoError) -> JSONResponse:
    return JSONResponse(status_code=503, content={"detail": "The database dependency is temporarily unavailable."})


@app.exception_handler(Exception)
async def unexpected_error_handler(request: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(status_code=500, content={"detail": "An unexpected server error occurred."})


@app.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(status="alive", service=settings.app_name)


@app.get("/ready", response_model=ReadyResponse)
async def ready() -> Any:
    mongo_status = "ready"
    mongo_detail = "reachable"
    try:
        app.state.mongo_client.admin.command("ping", maxTimeMS=settings.mongo_timeout_ms)
    except PyMongoError:
        mongo_status = "unavailable"
        mongo_detail = "not reachable"

    model_status = "missing"
    model_detail = "not configured for Phase 1"
    if Path(settings.model_path).is_file():
        model_status = "ready"
        model_detail = "artifact present"

    response = ReadyResponse(status="ready" if mongo_status == "ready" else "degraded",
                             dependencies={"mongo": ReadyDependency(status=mongo_status, detail=mongo_detail),
                                           "model": ReadyDependency(status=model_status, detail=model_detail)})
    if mongo_status != "ready":
        return JSONResponse(status_code=503, content=response.model_dump())
    return response


def main() -> None:
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
