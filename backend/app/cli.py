import argparse
import os
from datetime import datetime, timezone
import getpass

from app.core.security import hash_password, normalize_email, password_error
from app.core.settings import get_settings
from app.db.mongo import create_mongo_client, get_database


def main() -> None:
    parser = argparse.ArgumentParser(description="DOPPLR administrator utilities")
    parser.add_argument("command", choices=["bootstrap-admin"])
    parser.add_argument("--email", required=True)
    args = parser.parse_args()

    settings = get_settings()
    email = normalize_email(args.email)
    password = os.environ.get("DOPPLR_ADMIN_PASSWORD")
    if not password:
        password = getpass.getpass("New administrator password: ")
    message = password_error(password)
    if message:
        raise SystemExit(message)
    if len(settings.jwt_secret) < 32:
        raise SystemExit("JWT_SECRET must contain at least 32 characters.")
    client = create_mongo_client(settings.mongo_uri, settings.mongo_timeout_ms)
    database = get_database(client, settings.mongo_database)
    now = datetime.now(timezone.utc)
    database.users.update_one(
        {"email": email},
        {"$set": {
            "email": email,
            "password_hash": hash_password(password),
            "role": "admin",
            "disabled": False,
            "updated_at": now,
            "created_at": now,
        }},
        upsert=True,
    )
    client.close()
    print("Administrator account is ready.")
