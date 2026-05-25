"""
Qdrant Vector Memory Provider
================================
Persistent vector similarity search replacing in-memory FAISS.
Supports namespace isolation, metadata filtering, and batch operations.
"""

from __future__ import annotations

import logging
import os
import uuid
from typing import Any

from dotenv import load_dotenv

from memory.providers.base import VectorMemoryProvider

load_dotenv()
logger = logging.getLogger(__name__)

QDRANT_URL = os.getenv("QDRANT_URL", "http://localhost:6333")
EMBEDDING_DIM = 1536  # text-embedding-3-small


class QdrantVectorProvider(VectorMemoryProvider):
    """Qdrant-backed vector memory with metadata filtering."""

    def __init__(self, url: str = QDRANT_URL):
        self._url = url
        self._client: Any = None
        self._available = True

    async def _get_client(self):
        """Lazy-connect to Qdrant."""
        if self._client is not None:
            return self._client
        if not self._available:
            return None
        try:
            from qdrant_client import AsyncQdrantClient
            self._client = AsyncQdrantClient(url=self._url, timeout=10)
            # Health check
            await self._client.get_collections()
            logger.info("[Qdrant] Connected to %s", self._url)
            return self._client
        except Exception as exc:
            logger.warning("[Qdrant] Connection failed: %s — vector features degraded", exc)
            self._available = False
            return None

    async def ensure_collection(
        self, collection: str, dimension: int = EMBEDDING_DIM
    ) -> None:
        """Create collection with HNSW index if it doesn't exist."""
        client = await self._get_client()
        if client is None:
            return
        try:
            exists = await self.collection_exists(collection)
            if exists:
                return

            from qdrant_client.models import (
                Distance,
                HnswConfigDiff,
                VectorParams,
            )

            await client.create_collection(
                collection_name=collection,
                vectors_config=VectorParams(
                    size=dimension,
                    distance=Distance.COSINE,
                    hnsw_config=HnswConfigDiff(m=16, ef_construct=100),
                ),
            )
            logger.info("[Qdrant] Created collection: %s (dim=%d)", collection, dimension)
        except Exception as exc:
            logger.error("[Qdrant] ensure_collection(%s): %s", collection, exc)

    async def collection_exists(self, collection: str) -> bool:
        """Check if a collection exists."""
        client = await self._get_client()
        if client is None:
            return False
        try:
            collections = await client.get_collections()
            return any(c.name == collection for c in collections.collections)
        except Exception:
            return False

    async def upsert_vectors(
        self,
        collection: str,
        vectors: list[dict[str, Any]],
    ) -> None:
        """
        Insert or update vectors.
        Each dict: {id: str, vector: list[float], payload: dict}
        """
        client = await self._get_client()
        if client is None:
            return
        try:
            await self.ensure_collection(collection)

            from qdrant_client.models import PointStruct

            points = [
                PointStruct(
                    id=v.get("id", str(uuid.uuid4())),
                    vector=v["vector"],
                    payload=v.get("payload", {}),
                )
                for v in vectors
            ]

            # Batch in chunks of 100
            batch_size = 100
            for i in range(0, len(points), batch_size):
                batch = points[i : i + batch_size]
                await client.upsert(collection_name=collection, points=batch)

            logger.debug(
                "[Qdrant] Upserted %d vectors into %s", len(vectors), collection
            )
        except Exception as exc:
            logger.error("[Qdrant] upsert_vectors(%s): %s", collection, exc)

    async def search(
        self,
        collection: str,
        query_vector: list[float],
        limit: int = 5,
        filters: dict[str, Any] | None = None,
    ) -> list[dict[str, Any]]:
        """
        Semantic similarity search with optional metadata filters.

        filters format: {"field_name": "value"} → translated to Qdrant Filter.
        """
        client = await self._get_client()
        if client is None:
            return []
        try:
            if not await self.collection_exists(collection):
                return []

            query_filter = None
            if filters:
                from qdrant_client.models import FieldCondition, Filter, MatchValue
                conditions = [
                    FieldCondition(key=k, match=MatchValue(value=v))
                    for k, v in filters.items()
                ]
                query_filter = Filter(must=conditions)

            results = await client.search(
                collection_name=collection,
                query_vector=query_vector,
                limit=limit,
                query_filter=query_filter,
                score_threshold=0.3,  # minimum relevance
            )

            return [
                {
                    "id": str(r.id),
                    "score": r.score,
                    "payload": r.payload or {},
                    "text": r.payload.get("text", "") if r.payload else "",
                }
                for r in results
            ]
        except Exception as exc:
            logger.error("[Qdrant] search(%s): %s", collection, exc)
            return []

    async def delete_collection(self, collection: str) -> None:
        """Drop an entire collection."""
        client = await self._get_client()
        if client is None:
            return
        try:
            await client.delete_collection(collection_name=collection)
            logger.info("[Qdrant] Deleted collection: %s", collection)
        except Exception as exc:
            logger.error("[Qdrant] delete_collection(%s): %s", collection, exc)

    async def count(self, collection: str) -> int:
        """Return the number of points in a collection."""
        client = await self._get_client()
        if client is None:
            return 0
        try:
            info = await client.get_collection(collection_name=collection)
            return info.points_count or 0
        except Exception:
            return 0

    async def close(self) -> None:
        """Close Qdrant connection."""
        if self._client:
            await self._client.close()
            self._client = None
