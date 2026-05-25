"""
Abstract Memory Provider Interfaces
=====================================
All memory providers implement these contracts.
Swappable: Redis → Valkey, MongoDB → DynamoDB, Qdrant → Pinecone, etc.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any


class SessionMemoryProvider(ABC):
    """Short-term session memory (Redis / in-memory fallback)."""

    @abstractmethod
    async def get_session(self, session_id: str) -> dict[str, Any] | None:
        """Retrieve a session by ID. Returns None if not found or expired."""

    @abstractmethod
    async def set_session(
        self, session_id: str, data: dict[str, Any], ttl: int = 21600
    ) -> None:
        """Store a session with optional TTL (default 6 hours)."""

    @abstractmethod
    async def update_session(
        self, session_id: str, updates: dict[str, Any]
    ) -> None:
        """Merge updates into an existing session. Creates if not exists."""

    @abstractmethod
    async def delete_session(self, session_id: str) -> None:
        """Delete a session."""

    @abstractmethod
    async def exists(self, session_id: str) -> bool:
        """Check if a session exists and is not expired."""


class PersistentMemoryProvider(ABC):
    """Long-term persistent memory (MongoDB / PostgreSQL)."""

    @abstractmethod
    async def get_candidate_memory(
        self, candidate_id: str
    ) -> dict[str, Any] | None:
        """Retrieve the long-term memory profile for a candidate."""

    @abstractmethod
    async def upsert_candidate_memory(
        self, candidate_id: str, data: dict[str, Any]
    ) -> None:
        """Create or update candidate memory (merge semantics)."""

    @abstractmethod
    async def get_interview_history(
        self, candidate_id: str, limit: int = 10, mode: str | None = None
    ) -> list[dict[str, Any]]:
        """Retrieve recent interview history, newest first."""

    @abstractmethod
    async def save_interview_report(
        self, report: dict[str, Any]
    ) -> str:
        """Persist a complete interview report. Returns report ID."""

    @abstractmethod
    async def get_interview_report(
        self, interview_id: str
    ) -> dict[str, Any] | None:
        """Retrieve a specific interview report."""


class VectorMemoryProvider(ABC):
    """Vector similarity search (Qdrant / FAISS / Pinecone)."""

    @abstractmethod
    async def upsert_vectors(
        self,
        collection: str,
        vectors: list[dict[str, Any]],
    ) -> None:
        """Insert or update vectors. Each dict: {id, vector, payload}."""

    @abstractmethod
    async def search(
        self,
        collection: str,
        query_vector: list[float],
        limit: int = 5,
        filters: dict[str, Any] | None = None,
    ) -> list[dict[str, Any]]:
        """Semantic similarity search with optional metadata filters."""

    @abstractmethod
    async def delete_collection(self, collection: str) -> None:
        """Drop an entire collection."""

    @abstractmethod
    async def collection_exists(self, collection: str) -> bool:
        """Check if a collection exists."""

    @abstractmethod
    async def ensure_collection(
        self, collection: str, dimension: int = 1536
    ) -> None:
        """Create collection if it doesn't exist."""


class RepoCacheProvider(ABC):
    """Repository analysis cache."""

    @abstractmethod
    async def get_cached_repo(
        self, repo_hash: str
    ) -> dict[str, Any] | None:
        """Retrieve cached repo analysis by hash."""

    @abstractmethod
    async def cache_repo(
        self, repo_hash: str, data: dict[str, Any]
    ) -> None:
        """Store repo analysis in cache."""

    @abstractmethod
    async def invalidate_repo(self, repo_hash: str) -> None:
        """Remove a cached repo analysis."""

    @abstractmethod
    async def get_repo_by_url(
        self, repo_url: str
    ) -> dict[str, Any] | None:
        """Find the latest cache entry by repository URL."""
