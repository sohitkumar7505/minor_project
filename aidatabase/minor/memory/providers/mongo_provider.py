"""
MongoDB Long-Term Memory Provider
====================================
Persistent memory for candidate intelligence, interview history, and reports.
Uses Motor (async PyMongo) sharing the same MongoDB as the Node.js backend.
"""

from __future__ import annotations

import logging
import uuid
from datetime import datetime, timezone
from typing import Any

from memory.providers.base import PersistentMemoryProvider

logger = logging.getLogger(__name__)


class MongoPersistentProvider(PersistentMemoryProvider):
    """MongoDB-backed long-term memory provider."""

    def __init__(self):
        self._db = None

    async def _get_db(self):
        if self._db is None:
            from db.mongo_client import get_db
            self._db = await get_db()
        return self._db

    # ── Candidate Memory ──────────────────────────────────────────────────

    async def get_candidate_memory(
        self, candidate_id: str
    ) -> dict[str, Any] | None:
        """Retrieve long-term memory profile for a candidate."""
        try:
            db = await self._get_db()
            doc = await db.candidate_memory.find_one(
                {"candidate_id": candidate_id},
                {"_id": 0},
            )
            return doc
        except Exception as exc:
            logger.error("[MongoDB] get_candidate_memory(%s): %s", candidate_id, exc)
            return None

    async def upsert_candidate_memory(
        self, candidate_id: str, data: dict[str, Any]
    ) -> None:
        """Create or update candidate memory using $set with upsert."""
        try:
            db = await self._get_db()
            data["candidate_id"] = candidate_id
            data["updated_at"] = datetime.now(timezone.utc)
            await db.candidate_memory.update_one(
                {"candidate_id": candidate_id},
                {"$set": data},
                upsert=True,
            )
        except Exception as exc:
            logger.error("[MongoDB] upsert_candidate_memory(%s): %s", candidate_id, exc)

    async def push_to_candidate_array(
        self, candidate_id: str, field: str, values: list[Any]
    ) -> None:
        """Append values to an array field in candidate memory."""
        try:
            db = await self._get_db()
            await db.candidate_memory.update_one(
                {"candidate_id": candidate_id},
                {
                    "$push": {field: {"$each": values}},
                    "$set": {"updated_at": datetime.now(timezone.utc)},
                },
                upsert=True,
            )
        except Exception as exc:
            logger.error("[MongoDB] push_to_candidate_array(%s, %s): %s", candidate_id, field, exc)

    # ── Interview History ─────────────────────────────────────────────────

    async def get_interview_history(
        self,
        candidate_id: str,
        limit: int = 10,
        mode: str | None = None,
    ) -> list[dict[str, Any]]:
        """Retrieve recent interview records, newest first."""
        try:
            db = await self._get_db()
            query: dict[str, Any] = {"candidate_id": candidate_id}
            if mode:
                query["mode"] = mode
            cursor = (
                db.interview_history.find(query, {"_id": 0})
                .sort("created_at", -1)
                .limit(limit)
            )
            return await cursor.to_list(length=limit)
        except Exception as exc:
            logger.error("[MongoDB] get_interview_history(%s): %s", candidate_id, exc)
            return []

    async def save_interview_history(
        self, record: dict[str, Any]
    ) -> str:
        """Save a completed interview to the history collection."""
        try:
            db = await self._get_db()
            record.setdefault("interview_id", str(uuid.uuid4()))
            record.setdefault("created_at", datetime.now(timezone.utc))
            await db.interview_history.insert_one(record)
            logger.info("[MongoDB] Interview saved: %s", record["interview_id"])
            return record["interview_id"]
        except Exception as exc:
            logger.error("[MongoDB] save_interview_history: %s", exc)
            return ""

    # ── Interview Reports ─────────────────────────────────────────────────

    async def save_interview_report(self, report: dict[str, Any]) -> str:
        """Persist a complete interview report. Returns report_id."""
        try:
            db = await self._get_db()
            report_id = report.get("interview_id", str(uuid.uuid4()))
            report["interview_id"] = report_id
            report.setdefault("created_at", datetime.now(timezone.utc))

            await db.interview_reports.update_one(
                {"interview_id": report_id},
                {"$set": report},
                upsert=True,
            )
            logger.info("[MongoDB] Report saved: %s", report_id)
            return report_id
        except Exception as exc:
            logger.error("[MongoDB] save_interview_report: %s", exc)
            return ""

    async def get_interview_report(
        self, interview_id: str
    ) -> dict[str, Any] | None:
        """Retrieve a specific interview report."""
        try:
            db = await self._get_db()
            return await db.interview_reports.find_one(
                {"interview_id": interview_id}, {"_id": 0}
            )
        except Exception as exc:
            logger.error("[MongoDB] get_interview_report(%s): %s", interview_id, exc)
            return None

    # ── Repo Cache ────────────────────────────────────────────────────────

    async def get_cached_repo(
        self, repo_hash: str
    ) -> dict[str, Any] | None:
        """Retrieve cached repo analysis by hash."""
        try:
            db = await self._get_db()
            return await db.repo_cache.find_one(
                {"repo_hash": repo_hash}, {"_id": 0}
            )
        except Exception as exc:
            logger.error("[MongoDB] get_cached_repo(%s): %s", repo_hash, exc)
            return None

    async def cache_repo(
        self, repo_hash: str, data: dict[str, Any]
    ) -> None:
        """Store repo analysis in the cache."""
        try:
            db = await self._get_db()
            data["repo_hash"] = repo_hash
            data["updated_at"] = datetime.now(timezone.utc)
            data.setdefault("created_at", datetime.now(timezone.utc))
            # Expire after 30 days
            data.setdefault(
                "expires_at",
                datetime(2099, 1, 1, tzinfo=timezone.utc),  # effectively permanent
            )
            await db.repo_cache.update_one(
                {"repo_hash": repo_hash},
                {"$set": data},
                upsert=True,
            )
            logger.info("[MongoDB] Repo cached: %s", repo_hash[:16])
        except Exception as exc:
            logger.error("[MongoDB] cache_repo(%s): %s", repo_hash, exc)

    async def invalidate_repo(self, repo_hash: str) -> None:
        """Remove a cached repo analysis."""
        try:
            db = await self._get_db()
            await db.repo_cache.delete_one({"repo_hash": repo_hash})
        except Exception as exc:
            logger.error("[MongoDB] invalidate_repo(%s): %s", repo_hash, exc)

    async def get_repo_by_url(
        self, repo_url: str
    ) -> dict[str, Any] | None:
        """Find the most recent cache entry by repository URL."""
        try:
            db = await self._get_db()
            return await db.repo_cache.find_one(
                {"repo_url": repo_url},
                {"_id": 0},
                sort=[("updated_at", -1)],
            )
        except Exception as exc:
            logger.error("[MongoDB] get_repo_by_url(%s): %s", repo_url, exc)
            return None
