"""
Async MongoDB Client (Motor)
==============================
Singleton async MongoDB connection for the Python AI service.
Shares the same MongoDB instance as the Node.js backend.
"""

from __future__ import annotations

import logging
import os
from typing import Any

from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)

MONGODB_URL = os.getenv(
    "MONGODB_URL",
    os.getenv("MONGO_URI", "mongodb://myuser:mypassword@localhost:27017/mydb?authSource=admin"),
)
DB_NAME = os.getenv("MONGODB_DB_NAME", "mydb")

_client: Any = None
_db: Any = None


async def get_db():
    """Return the async MongoDB database instance (lazy-connect)."""
    global _client, _db
    if _db is not None:
        return _db

    try:
        from motor.motor_asyncio import AsyncIOMotorClient

        _client = AsyncIOMotorClient(
            MONGODB_URL,
            maxPoolSize=20,
            minPoolSize=2,
            serverSelectionTimeoutMS=5000,
            connectTimeoutMS=5000,
        )
        # Verify connection
        await _client.admin.command("ping")
        _db = _client[DB_NAME]
        logger.info("[MongoDB-Async] Connected to %s / %s", MONGODB_URL.split("@")[-1], DB_NAME)

        # Create indexes
        await _ensure_indexes(_db)
        return _db

    except Exception as exc:
        logger.error("[MongoDB-Async] Connection failed: %s", exc)
        raise


async def get_collection(name: str):
    """Get a named collection from the database."""
    db = await get_db()
    return db[name]


async def _ensure_indexes(db) -> None:
    """Create indexes for memory collections."""
    try:
        # candidate_memory
        await db.candidate_memory.create_index("candidate_id", unique=True)
        await db.candidate_memory.create_index("updated_at")

        # interview_history
        await db.interview_history.create_index(
            [("candidate_id", 1), ("created_at", -1)]
        )
        await db.interview_history.create_index("mode")

        # interview_reports
        await db.interview_reports.create_index("interview_id", unique=True)
        await db.interview_reports.create_index(
            [("candidate_id", 1), ("created_at", -1)]
        )

        # repo_cache
        await db.repo_cache.create_index("repo_hash", unique=True)
        await db.repo_cache.create_index("repo_url")
        await db.repo_cache.create_index(
            "expires_at", expireAfterSeconds=0
        )

        logger.info("[MongoDB-Async] Indexes ensured")
    except Exception as exc:
        logger.warning("[MongoDB-Async] Index creation warning: %s", exc)


async def close() -> None:
    """Close the MongoDB connection."""
    global _client, _db
    if _client:
        _client.close()
        _client = None
        _db = None
        logger.info("[MongoDB-Async] Connection closed")
