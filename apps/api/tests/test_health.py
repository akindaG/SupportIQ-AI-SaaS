from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_liveness_endpoint() -> None:
    response = client.get("/health/live")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "supportiq-api"


def test_root_identifies_saas_api() -> None:
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["service"] == "SupportIQ AI SaaS API"
