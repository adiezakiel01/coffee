from datetime import datetime, timedelta, timezone

import jwt
import pytest

from app.auth import create_access_token
from app.config import settings

# Every route that changes data (or triggers the LLM) must reject strangers.
WRITE_ROUTES = [
    ("POST", "/beans"),
    ("PATCH", "/beans/1"),
    ("DELETE", "/beans/1"),
    ("POST", "/brews"),
    ("PATCH", "/brews/1"),
    ("DELETE", "/brews/1"),
    ("POST", "/brews/1/parameters"),
    ("DELETE", "/brews/1/parameters/1"),
    ("POST", "/bags"),
    ("PATCH", "/bags/1"),
    ("DELETE", "/bags/1"),
    ("POST", "/chat"),
]

PUBLIC_READ_ROUTES = [
    "/status",
    "/health",
    "/beans",
    "/brews",
    "/insights/rating-trend",
    "/chat/digest",
]


def _future(days: int = 1) -> datetime:
    return datetime.now(timezone.utc) + timedelta(days=days)


def _bearer(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.parametrize("path", PUBLIC_READ_ROUTES)
async def test_reads_are_public(anon_client, path):
    response = await anon_client.get(path)
    assert response.status_code == 200


@pytest.mark.parametrize("method,path", WRITE_ROUTES)
async def test_writes_require_owner_token(anon_client, method, path):
    body = {} if method in {"POST", "PATCH"} else None
    response = await anon_client.request(method, path, json=body)
    # 401, not 422: authorization is checked before the body is validated.
    assert response.status_code == 401


async def test_garbage_token_rejected(anon_client):
    response = await anon_client.delete("/beans/1", headers=_bearer("not-a-real-token"))
    assert response.status_code == 401


async def test_expired_token_rejected(anon_client):
    expired = jwt.encode(
        {"sub": "owner", "exp": _future(days=-1)},
        settings.jwt_secret,
        algorithm="HS256",
    )
    response = await anon_client.delete("/beans/1", headers=_bearer(expired))
    assert response.status_code == 401


async def test_token_signed_with_another_secret_rejected(anon_client):
    forged = jwt.encode(
        {"sub": "owner", "exp": _future()},
        "some-other-secret-that-is-long-enough-1234567890",
        algorithm="HS256",
    )
    response = await anon_client.delete("/beans/1", headers=_bearer(forged))
    assert response.status_code == 401


async def test_unsigned_alg_none_token_rejected(anon_client):
    unsigned = jwt.encode({"sub": "owner", "exp": _future()}, None, algorithm="none")
    response = await anon_client.delete("/beans/1", headers=_bearer(unsigned))
    assert response.status_code == 401


async def test_token_for_a_different_subject_rejected(anon_client):
    other = jwt.encode(
        {"sub": "someone-else", "exp": _future()},
        settings.jwt_secret,
        algorithm="HS256",
    )
    response = await anon_client.delete("/beans/1", headers=_bearer(other))
    assert response.status_code == 401


async def test_login_returns_a_working_token(anon_client, owner_password):
    login = await anon_client.post("/auth/login", json={"password": owner_password})
    assert login.status_code == 200
    headers = _bearer(login.json()["access_token"])

    me = await anon_client.get("/auth/me", headers=headers)
    assert me.status_code == 200

    # Auth passes, then the bean doesn't exist: a 404 proves it wasn't a 401.
    response = await anon_client.delete("/beans/99999", headers=headers)
    assert response.status_code == 404


async def test_me_requires_a_token(anon_client):
    response = await anon_client.get("/auth/me")
    assert response.status_code == 401


async def test_login_with_wrong_password(anon_client):
    response = await anon_client.post("/auth/login", json={"password": "nope"})
    assert response.status_code == 401
    assert "access_token" not in response.json()


async def test_login_is_rate_limited(anon_client):
    statuses = []
    for _ in range(6):
        response = await anon_client.post("/auth/login", json={"password": "nope"})
        statuses.append(response.status_code)
    assert statuses == [401] * 5 + [429]


async def test_login_unavailable_when_not_configured(anon_client, monkeypatch):
    monkeypatch.setattr(settings, "owner_password_hash", "")
    response = await anon_client.post("/auth/login", json={"password": "anything"})
    assert response.status_code == 503


async def test_writes_fail_closed_without_a_jwt_secret(anon_client, monkeypatch):
    token = create_access_token()
    monkeypatch.setattr(settings, "jwt_secret", "")
    response = await anon_client.delete("/beans/1", headers=_bearer(token))
    assert response.status_code == 401
