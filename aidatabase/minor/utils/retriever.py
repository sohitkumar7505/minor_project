"""
Context Retriever (Qdrant-first, FAISS fallback)
====================================================
Retrieves relevant code context for question generation and evaluation.
"""

from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger(__name__)


def retrieve_context(vector_db: Any, query: str, k: int = 4) -> str:
    """Legacy FAISS retriever (synchronous, in-memory)."""
    docs = vector_db.similarity_search(query, k=k)
    return "\n\n".join([doc.page_content for doc in docs])


async def retrieve_context_qdrant(
    collection_name: str,
    query: str,
    k: int = 4,
    filters: dict[str, Any] | None = None,
) -> str:
    """
    Retrieve relevant context from Qdrant collection.
    Returns concatenated text of top-k matches.
    Falls back to empty string if Qdrant is unavailable.
    """
    try:
        from utils.gemini_client import get_embedding_model
        from db.vector_store import query_qdrant_store

        embedding_model = get_embedding_model()
        results = await query_qdrant_store(
            collection_name=collection_name,
            query=query,
            embedding_model=embedding_model,
            k=k,
            filters=filters,
        )

        texts = []
        for r in results:
            text = r.get("text", "")
            if not text and "payload" in r:
                text = r["payload"].get("text", "")
            if text:
                texts.append(text)

        return "\n\n".join(texts)

    except Exception as exc:
        logger.error("[Retriever] Qdrant retrieval failed: %s", exc)
        return ""


async def retrieve_or_fallback(
    qdrant_collection: str | None,
    faiss_db: Any | None,
    query: str,
    k: int = 4,
) -> str:
    """
    Try Qdrant first, fall back to FAISS if unavailable.
    Used during the transition period.
    """
    if qdrant_collection:
        result = await retrieve_context_qdrant(qdrant_collection, query, k=k)
        if result:
            return result

    if faiss_db is not None:
        return retrieve_context(faiss_db, query, k=k)

    return ""