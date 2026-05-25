"""
Memory Retrieval Orchestrator
================================
Unified entry point for all memory operations.
Every graph node calls the orchestrator instead of individual providers.
"""

from __future__ import annotations

import logging
from typing import Any

from memory.providers.redis_provider import RedisSessionProvider
from memory.providers.mongo_provider import MongoPersistentProvider
from memory.providers.qdrant_provider import QdrantVectorProvider
from memory.session_manager import SessionManager
from memory.repo_cache import RepoCache
from memory.question_memory import QuestionMemory
from memory.candidate_memory import CandidateMemoryManager
from memory.behavioral_tracker import BehavioralTracker
from memory.token_optimizer import TokenOptimizer

logger = logging.getLogger(__name__)


class MemoryOrchestrator:
    """
    Singleton orchestrator for all memory operations.
    Lazily initializes providers on first use.
    """

    _instance: MemoryOrchestrator | None = None

    def __init__(self):
        self._redis: RedisSessionProvider | None = None
        self._mongo: MongoPersistentProvider | None = None
        self._qdrant: QdrantVectorProvider | None = None
        self._session_mgr: SessionManager | None = None
        self._repo_cache: RepoCache | None = None
        self._question_mem: QuestionMemory | None = None
        self._candidate_mem: CandidateMemoryManager | None = None
        self._behavioral: BehavioralTracker | None = None
        self._token_opt: TokenOptimizer | None = None
        self._initialized = False

    @classmethod
    def get_instance(cls) -> MemoryOrchestrator:
        """Return the singleton MemoryOrchestrator."""
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    async def init_providers(self) -> None:
        """Initialize all memory providers (idempotent)."""
        if self._initialized:
            return

        self._redis = RedisSessionProvider()
        self._mongo = MongoPersistentProvider()
        self._qdrant = QdrantVectorProvider()
        self._session_mgr = SessionManager()
        self._repo_cache = RepoCache()
        self._question_mem = QuestionMemory()
        self._candidate_mem = CandidateMemoryManager()
        self._behavioral = BehavioralTracker()
        self._token_opt = TokenOptimizer()

        # Ensure Qdrant collections exist
        for coll in ["repo_vectors", "question_vectors", "answer_vectors", "interview_vectors"]:
            await self._qdrant.ensure_collection(coll)

        # Test Redis connectivity
        redis_ok = await self._redis.ping()
        logger.info(
            "[MemoryOrchestrator] Initialized. Redis=%s, Qdrant=%s",
            "OK" if redis_ok else "DEGRADED",
            "OK" if self._qdrant._available else "DEGRADED",
        )
        self._initialized = True

    # ── Property accessors ────────────────────────────────────────────────

    @property
    def session(self) -> SessionManager:
        assert self._session_mgr is not None, "Call init_providers() first"
        return self._session_mgr

    @property
    def repo_cache(self) -> RepoCache:
        assert self._repo_cache is not None, "Call init_providers() first"
        return self._repo_cache

    @property
    def questions(self) -> QuestionMemory:
        assert self._question_mem is not None, "Call init_providers() first"
        return self._question_mem

    @property
    def candidate(self) -> CandidateMemoryManager:
        assert self._candidate_mem is not None, "Call init_providers() first"
        return self._candidate_mem

    @property
    def behavioral(self) -> BehavioralTracker:
        assert self._behavioral is not None, "Call init_providers() first"
        return self._behavioral

    @property
    def token_optimizer(self) -> TokenOptimizer:
        assert self._token_opt is not None, "Call init_providers() first"
        return self._token_opt

    @property
    def qdrant(self) -> QdrantVectorProvider:
        assert self._qdrant is not None, "Call init_providers() first"
        return self._qdrant

    @property
    def mongo(self) -> MongoPersistentProvider:
        assert self._mongo is not None, "Call init_providers() first"
        return self._mongo

    # ── High-level orchestration methods ──────────────────────────────────

    async def retrieve_for_question_generation(
        self,
        session_id: str,
        candidate_id: str,
        repo_hash: str = "",
    ) -> dict[str, Any]:
        """
        Orchestrate all memory retrieval needed for question generation.
        Returns a ready-to-use context dict.
        """
        await self.init_providers()

        # 1. Session state from Redis
        session = await self._session_mgr.restore_session(session_id) or {}

        # 2. Candidate intelligence from MongoDB
        intelligence = await self._candidate_mem.load_candidate_intelligence(candidate_id)

        # 3. Token-optimized context
        state = dict(session)
        state["candidate_profile"] = intelligence
        if repo_hash:
            cached = await self._repo_cache.get_cached_repo(repo_hash)
            if cached:
                state["summary"] = cached.get("architecture_summary", "")
                state["qdrant_collection"] = cached.get("qdrant_collection", "")

        optimized = await self._token_opt.prepare_question_context(state)

        return {
            "session": session,
            "intelligence": intelligence,
            "context": optimized,
        }

    async def retrieve_for_evaluation(
        self,
        session_id: str,
        question: str,
        candidate_id: str,
    ) -> dict[str, Any]:
        """
        Orchestrate memory retrieval for answer evaluation.
        """
        await self.init_providers()

        session = await self._session_mgr.restore_session(session_id) or {}
        state = dict(session)

        optimized = await self._token_opt.prepare_evaluation_context(
            state, question, ""
        )

        return {
            "session": session,
            "context": optimized,
        }

    async def save_interview_turn(
        self,
        session_id: str,
        candidate_id: str,
        question: str,
        answer: str,
        evaluation: dict[str, Any],
        topic: str = "",
    ) -> None:
        """
        Save a completed interview turn across all memory layers.
        """
        await self.init_providers()

        # 1. Update Redis session
        await self._session_mgr.update_after_evaluation(
            session_id, question, answer, evaluation
        )

        # 2. Store question in Qdrant (for future dedup)
        await self._question_mem.store_question(
            question_text=question,
            candidate_id=candidate_id,
            interview_id=session_id,
            topic=topic,
            difficulty=evaluation.get("difficulty", "medium"),
        )

        # 3. Track behavioral signals
        behavior = self._behavioral.analyze_answer_behavior(answer)
        await self._session_mgr.update_session(
            session_id,
            {"last_behavior": behavior},
        )

    async def finalize_interview(
        self,
        session_id: str,
        candidate_id: str,
        history: list[dict[str, Any]],
        final_report: dict[str, Any],
        mode: str = "real",
    ) -> None:
        """
        Finalize an interview: persist report, update candidate memory,
        clean up session.
        """
        await self.init_providers()

        # 1. End session (persists to MongoDB + cleans Redis)
        await self._session_mgr.end_session(session_id, final_report)

        # 2. Update candidate long-term memory
        await self._candidate_mem.update_after_interview(
            candidate_id,
            {
                "history": history,
                "final_report": final_report,
                "mode": mode,
            },
        )

        logger.info(
            "[MemoryOrchestrator] Interview finalized: session=%s candidate=%s rounds=%d",
            session_id,
            candidate_id,
            len(history),
        )

    async def close(self) -> None:
        """Gracefully close all providers."""
        if self._redis:
            await self._redis.close()
        if self._qdrant:
            await self._qdrant.close()
        from db import mongo_client
        await mongo_client.close()
        self._initialized = False
        logger.info("[MemoryOrchestrator] All providers closed")
