"""Publish or restore an immutable, private model bundle for ephemeral servers."""
import hashlib
import os
import sys
from pathlib import Path

from pymongo import MongoClient

from app.core.settings import get_settings


FILES = ("active_model.ts", "active_model.json", "preprocessing.json", "metrics.json")


def checksum(files):
    digest = hashlib.sha256()
    for name in FILES:
        digest.update(hashlib.sha256(files[name]).digest())
    return digest.hexdigest()


def main(action):
    settings = get_settings()
    root = Path(settings.model_path).parent
    with MongoClient(settings.mongo_uri, serverSelectionTimeoutMS=10000) as client:
        collection = client[settings.mongo_database].model_bundles
        if action == "publish":
            from app.core.model_loader import verify_model_bundle

            verify_model_bundle(Path(settings.model_path))
            files = {name: (root / name).read_bytes() for name in FILES}
            key = checksum(files)
            collection.update_one({"_id": key}, {"$setOnInsert": {"files": files}}, upsert=True)
            print(key)
        elif action == "restore":
            # Pin the entire bundle outside Atlas before deserializing TorchScript.
            key = os.environ["MODEL_BUNDLE_SHA256"]
            document = collection.find_one({"_id": key})
            if not document or checksum(document["files"]) != key:
                raise RuntimeError("Missing or corrupt model bundle")
            root.mkdir(parents=True, exist_ok=True)
            for name in FILES:
                (root / name).write_bytes(document["files"][name])
        else:
            raise ValueError("Expected publish or restore")


if __name__ == "__main__":
    main(sys.argv[1])
