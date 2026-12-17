from fastapi.testclient import TestClient
from app.main import app


def test_health_is_always_available_without_mongo() -> None:
    with TestClient(app) as client:
        response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "alive"


def test_ready_shape_without_mongo(monkeypatch) -> None:
    with TestClient(app) as client:
        response = client.get("/ready")
    assert response.status_code in (200, 503)
    assert "mongo" in response.json()["dependencies"]
    assert "model" in response.json()["dependencies"]
