from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from pymongo.database import Database

from app.core.settings import get_settings


password_hasher = PasswordHasher(
    time_cost=3,
    memory_cost=65536,
    parallelism=4,
    hash_len=32,
    salt_len=16,
)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/token")


def normalize_email(email: str) -> str:
    return email.strip().lower()


def password_error(password: str) -> str | None:
    if len(password) < 12:
        return "Password must contain at least 12 characters."
    if not any(character.isupper() for character in password):
        return "Password must contain an uppercase letter."
    if not any(character.islower() for character in password):
        return "Password must contain a lowercase letter."
    if not any(character.isdigit() for character in password):
        return "Password must contain a number."
    return None


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return password_hasher.verify(password_hash, password)
    except (VerifyMismatchError, ValueError):
        return False


def create_access_token(user_id: str, role: str) -> str:
    settings = get_settings()
    if len(settings.jwt_secret) < 32:
        raise HTTPException(status_code=500, detail="Authentication is not configured.")
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "role": role,
        "iat": now,
        "exp": now + timedelta(minutes=settings.access_token_minutes),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def get_database(request: Request) -> Database:
    return request.app.state.mongo_db


def get_current_user(
    token: str = Depends(oauth2_scheme),
    database: Database = Depends(get_database),
) -> dict[str, Any]:
    settings = get_settings()
    if len(settings.jwt_secret) < 32:
        raise HTTPException(status_code=500, detail="Authentication is not configured.")
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
        )
        user_id = payload["sub"]
        role = payload["role"]
    except jwt.PyJWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials.")

    from bson import ObjectId
    try:
        document = database.users.find_one({"_id": ObjectId(user_id)})
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials.")
    if not document or document.get("disabled", False):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials.")
    if document.get("role") != role:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials.")
    return {
        "_id": document["_id"],
        "email": document["email"],
        "role": document["role"],
        "disabled": document.get("disabled", False),
        "display_name": document.get("display_name", ""),
    }


def require_admin(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    if user["role"] != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Administrator access required.")
    return user
