"""
Interview Memory (MongoDB-backed with sync compatibility)
============================================================
Provides BOTH sync (file-based) and async (MongoDB-backed) interfaces.
The LangGraph nodes use sync calls; the FastAPI endpoints use async.
"""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)

# ── File-based storage (sync — used by LangGraph nodes) ──────────────────────

DEFAULT_MEMORY_FILE = Path("db/interview_memory.json")


def load_interview_history(
    session_id: str,
    memory_file: Path | str = DEFAULT_MEMORY_FILE,
) -> list[dict[str, Any]]:
    """Load interview history from local JSON file (sync, LangGraph-safe)."""
    memory_path = Path(memory_file)
    if not memory_path.exists():
        return []
    try:
        data = json.loads(memory_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return []
    history = data.get(session_id, [])
    if not isinstance(history, list):
        return []
    return history


def save_interview_history(
    session_id: str,
    history: list[dict[str, Any]],
    memory_file: Path | str = DEFAULT_MEMORY_FILE,
) -> None:
    """Save interview history to local JSON file (sync, LangGraph-safe)."""
    memory_path = Path(memory_file)
    memory_path.parent.mkdir(parents=True, exist_ok=True)

    if memory_path.exists():
        try:
            data = json.loads(memory_path.read_text(encoding="utf-8"))
            if not isinstance(data, dict):
                data = {}
        except json.JSONDecodeError:
            data = {}
    else:
        data = {}

    data[session_id] = history
    memory_path.write_text(json.dumps(data, indent=2), encoding="utf-8")


# ── Async MongoDB-backed (used by FastAPI endpoints) ─────────────────────────

async def load_interview_history_async(
    session_id: str,
) -> list[dict[str, Any]]:
    """Load interview history from MongoDB (async)."""
    try:
        from memory.providers.mongo_provider import MongoPersistentProvider
        mongo = MongoPersistentProvider()
        return await mongo.get_interview_history(session_id, limit=50)
    except Exception as exc:
        logger.warning(
            "[InterviewMemory] MongoDB load failed, falling back to file: %s", exc
        )
        return load_interview_history(session_id)


async def save_interview_history_async(
    session_id: str,
    history: list[dict[str, Any]],
    candidate_id: str = "",
    mode: str = "real",
) -> None:
    """Save interview history to MongoDB + file backup (async)."""
    # Always save to file as backup
    save_interview_history(session_id, history)

    try:
        from memory.providers.mongo_provider import MongoPersistentProvider
        mongo = MongoPersistentProvider()
        await mongo.save_interview_history({
            "interview_id": session_id,
            "candidate_id": candidate_id,
            "mode": mode,
            "rounds": history,
        })
    except Exception as exc:
        logger.error("[InterviewMemory] MongoDB save failed: %s", exc)
