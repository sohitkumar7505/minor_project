"""
Semantic Question Deduplication Engine
========================================
Prevents repeated questions using embedding-based cosine similarity.
Replaces the word-overlap Jaccard approach with true semantic matching.

Similarity threshold: 0.85 (cosine) — catches paraphrased duplicates.
"""

from __future__ import annotations

import logging
import uuid
from typing import Any

from memory.providers.qdrant_provider import QdrantVectorProvider

logger = logging.getLogger(__name__)

QUESTION_COLLECTION = "question_vectors"
SIMILARITY_THRESHOLD = 0.85


class QuestionMemory:
    """Semantic question deduplication and history tracking."""

    def __init__(self):
        self._qdrant = QdrantVectorProvider()
        self._embed_model = None

    def _get_embedder(self):
        """Lazy-load embedding model."""
        if self._embed_model is None:
            from utils.gemini_client import get_embedding_model
            self._embed_model = get_embedding_model()
        return self._embed_model

    def _embed_text(self, text: str) -> list[float]:
        """Generate embedding for a single text."""
        embedder = self._get_embedder()
        return embedder.embed_query(text)

    async def store_question(
        self,
        question_text: str,
        candidate_id: str,
        interview_id: str,
        topic: str = "",
        difficulty: str = "medium",
    ) -> None:
        """Embed and store a question in Qdrant for future dedup."""
        try:
            vector = self._embed_text(question_text)
            point_id = str(uuid.uuid4())

            await self._qdrant.upsert_vectors(
                QUESTION_COLLECTION,
                [
                    {
                        "id": point_id,
                        "vector": vector,
                        "payload": {
                            "text": question_text,
                            "candidate_id": candidate_id,
                            "interview_id": interview_id,
                            "topic": topic,
                            "difficulty": difficulty,
                        },
                    }
                ],
            )
        except Exception as exc:
            logger.warning("[QuestionMemory] store_question failed: %s", exc)

    async def is_duplicate(
        self,
        question_text: str,
        candidate_id: str,
        threshold: float = SIMILARITY_THRESHOLD,
    ) -> bool:
        """
        Check if a semantically similar question has been asked to this candidate.
        Returns True if similarity >= threshold.
        """
        try:
            vector = self._embed_text(question_text)
            results = await self._qdrant.search(
                collection=QUESTION_COLLECTION,
                query_vector=vector,
                limit=3,
                filters={"candidate_id": candidate_id},
            )

            for r in results:
                if r.get("score", 0) >= threshold:
                    logger.debug(
                        "[QuestionMemory] Duplicate found (score=%.3f): %s",
                        r["score"],
                        r.get("text", "")[:60],
                    )
                    return True

            return False
        except Exception as exc:
            logger.warning("[QuestionMemory] is_duplicate failed: %s", exc)
            return False  # fail-open: allow question if dedup unavailable

    async def filter_duplicates(
        self,
        questions: list[dict[str, Any]],
        candidate_id: str,
        threshold: float = SIMILARITY_THRESHOLD,
    ) -> list[dict[str, Any]]:
        """
        Filter out questions that are semantically too similar to
        previously asked questions for this candidate.
        """
        filtered: list[dict[str, Any]] = []
        for q in questions:
            q_text = q.get("question", "")
            if not q_text:
                continue
            is_dup = await self.is_duplicate(q_text, candidate_id, threshold)
            if not is_dup:
                filtered.append(q)
            else:
                logger.info(
                    "[QuestionMemory] Filtered duplicate: %s", q_text[:60]
                )
        return filtered

    async def get_asked_questions(
        self, candidate_id: str, limit: int = 50
    ) -> list[dict[str, Any]]:
        """Retrieve all previously asked questions for a candidate."""
        try:
            # Use a zero-vector search with filter to retrieve by metadata
            zero_vector = [0.0] * 1536
            results = await self._qdrant.search(
                collection=QUESTION_COLLECTION,
                query_vector=zero_vector,
                limit=limit,
                filters={"candidate_id": candidate_id},
            )
            return [
                {
                    "question": r.get("payload", {}).get("text", ""),
                    "topic": r.get("payload", {}).get("topic", ""),
                    "difficulty": r.get("payload", {}).get("difficulty", ""),
                    "interview_id": r.get("payload", {}).get("interview_id", ""),
                }
                for r in results
            ]
        except Exception as exc:
            logger.warning("[QuestionMemory] get_asked_questions failed: %s", exc)
            return []
