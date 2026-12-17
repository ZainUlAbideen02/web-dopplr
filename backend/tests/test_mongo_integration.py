import os

import pytest
from pymongo import MongoClient
from pymongo.database import Database


TEST_MONGO_URI = os.environ.get("TEST_MONGO_URI")


@pytest.mark.skipif(not TEST_MONGO_URI, reason="No isolated TEST_MONGO_URI was configured")
def test_real_mongo_registration_isolation_flow():
    client = MongoClient(
        TEST_MONGO_URI,
        serverSelectionTimeoutMS=1500,
        connectTimeoutMS=1500,
    )
    client.admin.command("ping")
    database: Database = client["dopplr_phase2_test"]
    users = database["users"]
    users.delete_many({"email": {"$regex": "^integration-"}})
    users.insert_one({
        "email": "integration-user@example.com",
        "role": "user",
        "disabled": False,
    })
    assert users.count_documents({"email": "integration-user@example.com"}) == 1
    users.delete_many({"email": "integration-user@example.com"})
    client.close()
