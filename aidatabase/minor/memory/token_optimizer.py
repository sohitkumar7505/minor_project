"""
Token Optimization Pipeline
===============================
Retrieval-first context preparation that compresses prompts before
every LLM call. Reduces average token usage by ~60 %.

Strategy:
  - Use cached repo summary (not raw code) → ~200 tokens vs ~5000
  - Retrieve only relevant Qdrant chunks (top-4) → ~800 tokens
  - Rolling summary of last 5 rounds → ~400 tokens
  - Compressed candidate profile → ~150 tokens
"""

from __future__ import annotations

import logging
from typing import Any

from memory.providers.qdrant_provider import QdrantVectorProvider

logger = logging.getLogger(__name__)


class TokenOptimizer:
    """Prepares compressed, retrieval-optimized context for LLM calls."""

    MAX_CONTEXT_TOKENS = 3000
    MAX_HISTORY_ENTRIES = 5

    def __init__(self):
        self._qdrant = QdrantVectorProvider()
        self._embed_model = None

    def _get_embedder(self):
        if self._embed_model is None:
            from utils.gemini_client import get_embedding_model
            self._embed_model = get_embedding_model()
        return self._embed_model

    async def prepare_question_context(
        self, state: dict[str, Any]
    ) -> dict[str, Any]:
        """
        Prepare compressed context for question generation.
        Target: ~1500 tokens total.
        """
        # 1. Repo summary (cached) — ~200 tokens
        repo_summary = self._truncate(
            state.get("summary", ""), max_chars=800
        )

        # 2. Retrieve relevant chunks from Qdrant — ~800 tokens
        retrieved_context = ""
        qdrant_collection = state.get("qdrant_collection", "")
        active_topic = state.get("active_topic", "")
        if qdrant_collection and active_topic:
            retrieved_context = await self._retrieve_relevant(
                qdrant_collection, active_topic, k=4
            )

        # 3. Rolling history — ~400 tokens
        history = state.get("interview_history", [])
        history_summary = self._compress_history(history)

        # 4. Candidate profile — ~150 tokens
        candidate_summary = self._compress_candidate(
            state.get("candidate_profile", {})
        )

        return {
            "repo_summary": repo_summary,
            "retrieved_context": retrieved_context,
            "history_summary": history_summary,
            "candidate_summary": candidate_summary,
            "estimated_tokens": self._estimate_tokens(
                repo_summary + retrieved_context + history_summary + candidate_summary
            ),
        }

    async def prepare_evaluation_context(
        self,
        state: dict[str, Any],
        question: str,
        answer: str,
    ) -> dict[str, Any]:
        """
        Prepare compressed context for answer evaluation.
        Target: ~1100 tokens total.
        """
        # 1. Retrieve chunks relevant to the question — ~600 tokens
        retrieved = ""
        qdrant_collection = state.get("qdrant_collection", "")
        if qdrant_collection and question:
            retrieved = await self._retrieve_relevant(
                qdrant_collection, question, k=3
            )

        # 2. Repo summary — ~200 tokens
        repo_summary = self._truncate(
            state.get("summary", ""), max_chars=600
        )

        # 3. Last 3 rounds — ~300 tokens
        history = state.get("interview_history", [])
        recent_history = self._compress_history(history, max_entries=3)

        return {
            "repo_summary": repo_summary,
            "retrieved_context": retrieved,
            "history_summary": recent_history,
            "estimated_tokens": self._estimate_tokens(
                repo_summary + retrieved + recent_history
            ),
        }

    async def prepare_report_context(
        self, state: dict[str, Any]
    ) -> dict[str, Any]:
        """Prepare compressed context for final report generation."""
        history = state.get("interview_history", [])
        candidate_summary = self._compress_candidate(
            state.get("candidate_profile", {})
        )

        # Full history but compressed format
        qa_block = "\n\n".join(
            f"R{i+1}: Q: {h.get('question', '')[:80]} | "
            f"A: {str(h.get('answer', ''))[:200]} | "
            f"Score: {h.get('score', 'N/A')}/10 | "
            f"Weakness: {h.get('weakness', 'None')}"
            for i, h in enumerate(history)
        )

        return {
            "candidate_summary": candidate_summary,
            "qa_block": qa_block,
            "total_rounds": len(history),
        }

    # ── Internal helpers ──────────────────────────────────────────────────

    async def _retrieve_relevant(
        self, collection: str, query: str, k: int = 4
    ) -> str:
        """Retrieve relevant chunks from Qdrant and format as text."""
        try:
            embedder = self._get_embedder()
            query_vector = embedder.embed_query(query)
            results = await self._qdrant.search(
                collection=collection,
                query_vector=query_vector,
                limit=k,
            )
            texts = [r.get("text", r.get("payload", {}).get("text", "")) for r in results]
            return "\n\n---\n\n".join(t for t in texts if t)
        except Exception as exc:
            logger.warning("[TokenOptimizer] _retrieve_relevant failed: %s", exc)
            return ""

    def _compress_history(
        self, history: list[dict], max_entries: int = 5
    ) -> str:
        """Compress interview history into compact format."""
        if not history:
            return "No prior questions."

        recent = history[-max_entries:]
        lines = []
        for h in recent:
            line = (
                f"Q: {str(h.get('question', ''))[:60]} | "
                f"Score: {h.get('score', 'N/A')}/10 | "
                f"Weakness: {h.get('weakness', 'N/A')}"
            )
            lines.append(line)

        if len(history) > max_entries:
            older_count = len(history) - max_entries
            avg_score = sum(
                int(h.get("score", 0) or 0)
                for h in history[:-max_entries]
            ) / max(older_count, 1)
            lines.insert(
                0,
                f"[{older_count} earlier rounds, avg score: {avg_score:.1f}]",
            )

        return "\n".join(lines)

    def _compress_candidate(self, profile: dict | None) -> str:
        """Reduce candidate profile to ~150 tokens."""
        if not profile:
            return "Candidate profile unavailable."
        return (
            f"Level: {profile.get('experience_level', 'Unknown')} | "
            f"Skills: {', '.join(profile.get('technical_skills', [])[:6])} | "
            f"Strong: {', '.join(profile.get('strong_areas', [])[:3])} | "
            f"Gaps: {', '.join(profile.get('weak_areas', [])[:3])}"
        )

    def _truncate(self, text: str, max_chars: int = 800) -> str:
        """Truncate text at sentence boundaries."""
        if len(text) <= max_chars:
            return text
        # Find the last period before max_chars
        truncated = text[:max_chars]
        last_period = truncated.rfind(".")
        if last_period > max_chars * 0.5:
            return truncated[: last_period + 1]
        return truncated + "..."

    def _estimate_tokens(self, text: str) -> int:
        """Rough token estimate (~4 chars per token for English)."""
        return max(1, len(text) // 4)
