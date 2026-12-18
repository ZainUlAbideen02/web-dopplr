from pymongo import MongoClient
from pymongo.database import Database


def create_mongo_client(uri: str, timeout_ms: int) -> MongoClient:
    return MongoClient(uri, serverSelectionTimeoutMS=timeout_ms, connectTimeoutMS=timeout_ms,
                       socketTimeoutMS=timeout_ms, maxPoolSize=20)


def get_database(client: MongoClient, name: str) -> Database:
    return client[name]


def create_test_database() -> Database:
    import mongomock

    return mongomock.MongoClient()["dopplr_test"]
