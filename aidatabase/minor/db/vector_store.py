"""
Vector Store (Qdrant-first, FAISS fallback)
=============================================
Stores code chunks in Qdrant for persistent retrieval.
Falls back to in-memory FAISS if Qdrant is unavailable.
"""

from __future__ import annotations

import logging
import uuid
from typing import Any

from langchain_community.vectorstores import FAISS

logger = logging.getLogger(__name__)


# ── Legacy FAISS (fallback) ──────────────────────────────────────────────────

def create_vector_store(chunks: list[str], embedding_model) -> Any:
    """Create an in-memory FAISS store (legacy fallback)."""
    return FAISS.from_texts(chunks, embedding_model)


def query_vector_store(vector_db: Any, query: str, k: int = 5) -> list:
    """Query an in-memory FAISS store (legacy fallback)."""
    return vector_db.similarity_search(query, k=k)


# ── Qdrant-backed persistent store ──────────────────────────────────────────

async def create_qdrant_store(
    chunks: list[str],
    embedding_model,
    collection_name: str,
    metadata: dict[str, str] | None = None,
) -> str:
    """
    Embed chunks and store in Qdrant. Returns the collection name.

    Args:
        chunks: list of text chunks to embed
        embedding_model: OpenAI embeddings model
        collection_name: Qdrant collection name
        metadata: optional metadata to attach to every vector
    """
    from memory.providers.qdrant_provider import QdrantVectorProvider

    qdrant = QdrantVectorProvider()
    await qdrant.ensure_collection(collection_name)

    batch_size = 50
    for i in range(0, len(chunks), batch_size):
        batch = chunks[i : i + batch_size]
        try:
            embeddings = embedding_model.embed_documents(batch)
        except Exception as exc:
            logger.error("[VectorStore] Embedding batch %d failed: %s", i, exc)
            continue

        vectors = [
            {
                "id": str(uuid.uuid4()),
                "vector": emb,
                "payload": {
                    "text": chunk,
                    "chunk_index": i + j,
                    **(metadata or {}),
                },
            }
            for j, (chunk, emb) in enumerate(zip(batch, embeddings))
        ]

        await qdrant.upsert_vectors(collection_name, vectors)

    count = await qdrant.count(collection_name)
    logger.info(
        "[VectorStore] Stored %d vectors in Qdrant collection '%s'",
        count,
        collection_name,
    )
    return collection_name


async def query_qdrant_store(
    collection_name: str,
    query: str,
    embedding_model,
    k: int = 5,
    filters: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    """
    Query Qdrant for relevant chunks.
    Returns list of {text, score, metadata}.
    """
    from memory.providers.qdrant_provider import QdrantVectorProvider

    qdrant = QdrantVectorProvider()
    try:
        query_vector = embedding_model.embed_query(query)
        results = await qdrant.search(
            collection=collection_name,
            query_vector=query_vector,
            limit=k,
            filters=filters,
        )
        return results
    except Exception as exc:
        logger.error("[VectorStore] Qdrant query failed: %s", exc)
        return []