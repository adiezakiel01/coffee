from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import settings

ALGORITHM = "HS256"
OWNER_SUBJECT = "owner"
SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}

# auto_error=False: a missing header doesn't raise inside HTTPBearer itself.
# We raise our own 401 below, and only for requests that actually need it.
_bearer = HTTPBearer(auto_error=False)


def verify_password(password: str) -> bool:
    """Check a password attempt against the bcrypt hash stored in env.

    Fails closed: no configured hash, or a malformed one, means no login.
    """
    if not settings.owner_password_hash:
        return False
    try:
        return bcrypt.checkpw(
            password.encode("utf-8"),
            settings.owner_password_hash.encode("utf-8"),
        )
    except ValueError:
        # Malformed hash in env, or a password over bcrypt's 72-byte limit.
        return False


def create_access_token() -> str:
    expires = datetime.now(timezone.utc) + timedelta(
        days=settings.access_token_expire_days
    )
    return jwt.encode(
        {"sub": OWNER_SUBJECT, "exp": expires},
        settings.jwt_secret,
        algorithm=ALGORITHM,
    )


def _is_valid_owner_token(token: str) -> bool:
    if not settings.jwt_secret:
        return False
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            # Pin the algorithm list: never let the token choose its own.
            algorithms=[ALGORITHM],
            # Reject tokens that carry no expiry or subject.
            options={"require": ["exp", "sub"]},
        )
    except jwt.PyJWTError:
        return False
    return payload.get("sub") == OWNER_SUBJECT


def _ensure_owner(credentials: HTTPAuthorizationCredentials | None) -> None:
    if credentials is None or not _is_valid_owner_token(credentials.credentials):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Owner login required",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def require_owner(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> None:
    """Always requires a valid owner token (used by GET /auth/me)."""
    _ensure_owner(credentials)


async def owner_or_read_only(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> None:
    """Reads are public; anything that changes data needs a valid owner token.

    Applied at include_router() in main.py, so every route on a router is
    protected by default, including endpoints added later. Same idea as
    Django REST Framework's IsAuthenticatedOrReadOnly.
    """
    if request.method in SAFE_METHODS:
        return
    _ensure_owner(credentials)
