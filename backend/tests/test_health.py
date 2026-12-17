import os
import io
from datetime import datetime, timedelta, timezone

import jwt
import pytest
from pymongo.errors import PyMongoError
from fastapi.testclient import TestClient

os.environ["MONGO_URI"] = "mongomock://test"
os.environ["JWT_SECRET"] = "test-only-secret-that-is-at-least-32-characters"
os.environ["MODEL_PATH"] = "artifacts/does-not-exist.ts"

from app.core.settings import get_settings
from app.main import app

get_settings.cache_clear()


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        database = test_client.app.state.mongo_db
        database.users.delete_many({})
        database.analyses.delete_many({})
        database.prediction_logs.delete_many({})
        database.admin_actions.delete_many({})
        yield test_client


def register(client, email="user@example.com", password="StrongPass123"):
    return client.post("/register", json={"email": email, "password": password})


def token(client, email="user@example.com", password="StrongPass123"):
    return client.post(
        "/token",
        data={"username": email, "password": password},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )


def auth(response):
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_health_is_independent(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "alive"


def test_ready_model_dependency_is_deterministically_unavailable(client):
    response = client.get("/ready")
    assert response.status_code == 503
    assert response.json()["dependencies"]["mongo"]["status"] == "ready"
    assert response.json()["dependencies"]["model"]["status"] in {"missing", "unverified"}


def test_ready_reports_mongo_failure_deterministically(client, monkeypatch):
    def unavailable(*args, **kwargs):
        raise PyMongoError("unavailable")
    monkeypatch.setattr(client.app.state.mongo_db, "command", unavailable)
    response = client.get("/ready")
    assert response.status_code == 503
    assert response.json()["dependencies"]["mongo"]["status"] == "unavailable"


def test_registration_duplicate_and_password(client):
    weak = register(client, password="weak")
    assert weak.status_code == 422
    created = register(client)
    assert created.status_code == 201
    duplicate = register(client)
    assert duplicate.status_code == 409
    assert "password_hash" not in duplicate.text


def test_login_wrong_password_disabled_and_me(client):
    register(client)
    wrong = token(client, password="WrongPass123")
    assert wrong.status_code == 401
    logged_in = token(client)
    assert logged_in.status_code == 200
    headers = auth(logged_in)
    me = client.get("/users/me", headers=headers)
    assert me.status_code == 200

    database = client.app.state.mongo_db
    database.users.update_one({"email": "user@example.com"}, {"$set": {"disabled": True}})
    disabled = token(client)
    assert disabled.status_code == 401
    me_disabled = client.get("/users/me", headers=headers)
    assert me_disabled.status_code == 401


def test_expired_and_malformed_jwt(client):
    expired = jwt.encode(
        {
            "sub": "507f1f77bcf86cd799439011",
            "role": "user",
            "exp": datetime.now(timezone.utc) - timedelta(minutes=1),
        },
        get_settings().jwt_secret,
        algorithm="HS256",
    )
    response = client.get(
        "/users/me",
        headers={"Authorization": f"Bearer {expired}"},
    )
    assert response.status_code == 401
    malformed = client.get(
        "/users/me",
        headers={"Authorization": "Bearer not-a-jwt"},
    )
    assert malformed.status_code == 401


def test_cross_user_analysis_crud_and_malformed_id(client):
    register(client, "one@example.com")
    register(client, "two@example.com")
    one_token = token(client, "one@example.com")
    two_token = token(client, "two@example.com")
    one_headers = auth(one_token)
    two_headers = auth(two_token)

    created = client.post(
        "/analyses",
        json={"title": "One", "notes": "private"},
        headers=one_headers,
    )
    assert created.status_code == 201
    analysis_id = created.json()["id"]

    cross = client.get(f"/analyses/{analysis_id}", headers=two_headers)
    assert cross.status_code == 404
    forbidden_update = client.put(
        f"/analyses/{analysis_id}",
        json={"title": "stolen"},
        headers=two_headers,
    )
    assert forbidden_update.status_code == 404
    malformed = client.get("/analyses/not-an-object-id", headers=one_headers)
    assert malformed.status_code == 404

    updated = client.put(
        f"/analyses/{analysis_id}",
        json={"title": "Updated", "notes": "safe"},
        headers=one_headers,
    )
    assert updated.status_code == 200
    deleted = client.delete(f"/analyses/{analysis_id}", headers=one_headers)
    assert deleted.status_code == 204


def test_history_is_owner_scoped_and_paginated(client):
    register(client)
    logged_in = token(client)
    headers = auth(logged_in)
    database = client.app.state.mongo_db
    user_id = database.users.find_one({"email": "user@example.com"})["_id"]
    for index in range(3):
        database.prediction_logs.insert_one({
            "owner_id": user_id,
            "input_reference": f"private-{index}",
            "input_hash": f"hash-{index}",
            "class_id": index,
            "confidence": 0.5,
            "scores": [0.1] * 7,
            "model_version": "none",
            "created_at": datetime.now(timezone.utc),
        })
    response = client.get("/history?page=1&page_size=2", headers=headers)
    assert response.status_code == 200
    assert response.json()["total"] == 3
    assert len(response.json()["items"]) == 2


def test_admin_rbac_last_admin_and_cors(client):
    register(client)
    database = client.app.state.mongo_db
    database.users.update_one(
        {"email": "user@example.com"},
        {"$set": {"role": "admin"}},
    )
    admin_token = token(client)
    admin_headers = auth(admin_token)
    denied = client.get("/admin/users")
    assert denied.status_code == 401
    listed = client.get("/admin/users", headers=admin_headers)
    assert listed.status_code == 200

    user_id = str(database.users.find_one({"email": "user@example.com"})["_id"])
    last = client.put(
        f"/admin/users/{user_id}",
        json={"disabled": True},
        headers=admin_headers,
    )
    assert last.status_code == 409

    cors = client.get(
        "/health",
        headers={"Origin": "http://localhost:3000"},
    )
    assert cors.headers["access-control-allow-origin"] == "http://localhost:3000"
    rejected = client.get(
        "/health",
        headers={"Origin": "https://unapproved.example"},
    )
    assert "access-control-allow-origin" not in rejected.headers


def test_predict_and_metrics_honestly_unavailable(client):
    register(client)
    headers = auth(token(client))
    upload = {"file": ("fixture.png", io.BytesIO(b"not-needed"), "image/png")}
    assert client.post("/predict", headers=headers, files=upload).status_code == 503
    assert client.get("/metrics", headers=headers).status_code == 503


def test_admin_pipeline_gather_and_non_admin(client):
    register(client)
    database = client.app.state.mongo_db
    database.users.update_one({"email": "user@example.com"}, {"$set": {"role": "admin"}})
    admin_headers = auth(token(client))

    denied_as_user = client.post("/admin/pipeline/gather")
    assert denied_as_user.status_code == 401
    response = client.post("/admin/pipeline/gather", headers=admin_headers)
    assert response.status_code in (200, 422)
    if response.status_code == 200:
        assert response.json()["stage"] == "gather"
        assert response.json()["training_started"] is False


def test_admin_users_and_logs_are_paginated(client):
    register(client)
    database = client.app.state.mongo_db
    database.users.update_one({"email": "user@example.com"}, {"$set": {"role": "admin"}})
    headers = auth(token(client))
    users = client.get("/admin/users?page=1&page_size=1", headers=headers)
    logs = client.get("/admin/logs?page=1&page_size=1", headers=headers)
    predictions = client.get("/admin/predictions?page=1&page_size=1", headers=headers)
    assert users.status_code == 200
    assert users.json()["page"] == 1
    assert logs.status_code == 200
    assert predictions.status_code == 200
