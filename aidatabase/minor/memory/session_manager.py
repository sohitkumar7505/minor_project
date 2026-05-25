"""
Session Lifecycle Manager
===========================
High-level orchestrator for interview session state.
Combines Redis (short-term) and MongoDB (long-term) memory layers.
"""

from __future__ import annotations

import logging
import time
import uuid
from datetime import datetime, timezone
from typing import Any

from memory.providers.redis_provider import RedisSessionProvider
from memory.providers.mongo_provider import MongoPersistentProvider

logger = logging.getLogger(__name__)


class SessionManager:
    """Manages interview session lifecycle across Redis and MongoDB."""

    def __init__(self):
        self._redis = RedisSessionProvider()
        self._mongo = MongoPersistentProvider()

    async def create_session(
        self,
        session_id: str,
        candidate_id: str,
        mode: str = "real",
        initial_state: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """
        Initialize a new interview session.

        1. Load candidate long-term memory from MongoDB
        2. Create Redis session with initial state + candidate context
        3. Return the hydrated session state
        """
        # Load long-term candidate memory
        long_term = await self._mongo.get_candidate_memory(candidate_id) or {}
        recent_history = await self._mongo.get_interview_history(
            candidate_id, limit=5
        )

        session = {
            "session_id": session_id,
            "candidate_id": candidate_id,
            "mode": mode,
            "created_at": time.time(),
            "last_activity": time.time(),
            "turns_completed": 0,
            "difficulty": "medium",
            "active_topic": "",
            "current_question": "",
            "interviewer_instructions": [],
            "follow_up_chain": [],
            "temp_evaluation": {},
            "confidence_score": 0.0,
            "signal_strength": 0.0,
            # Candidate intelligence (from long-term memory)
            "candidate_strengths": long_term.get("strengths", []),
            "candidate_weaknesses": long_term.get("weaknesses", []),
            "candidate_technical_avg": long_term.get("technical_avg", 0),
            "candidate_interview_count": long_term.get("interview_count", 0),
            "previous_weak_topics": long_term.get("weak_topics_history", []),
            "previous_interview_count": len(recent_history),
        }

        # Merge any caller-provided initial state
        if initial_state:
            session.update(initial_state)

        await self._redis.set_session(session_id, session)
        logger.info(
            "[SessionManager] Created session %s for candidate %s (mode=%s, prior_interviews=%d)",
            session_id,
            candidate_id,
            mode,
            len(recent_history),
        )
        return session

    async def restore_session(
        self, session_id: str
    ) -> dict[str, Any] | None:
        """Restore session from Redis. Returns None if expired or missing."""
        session = await self._redis.get_session(session_id)
        if session:
            logger.debug("[SessionManager] Restored session %s", session_id)
        return session

    async def get_or_create_session(
        self,
        session_id: str,
        candidate_id: str = "",
        mode: str = "real",
        initial_state: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Restore if exists, otherwise create new."""
        existing = await self.restore_session(session_id)
        if existing:
            return existing
        return await self.create_session(
            session_id, candidate_id, mode, initial_state
        )

    async def update_session(
        self, session_id: str, updates: dict[str, Any]
    ) -> None:
        """Merge updates into the active session."""
        await self._redis.update_session(session_id, updates)

    async def update_after_evaluation(
        self,
        session_id: str,
        question: str,
        answer: str,
        evaluation: dict[str, Any],
    ) -> None:
        """
        Atomically update session after an answer evaluation.
        Updates turn count, scores, active topic, and stores the evaluation.
        """
        session = await self._redis.get_session(session_id) or {}
        turns = session.get("turns_completed", 0) + 1
        score = evaluation.get("score", 0)

        # Running confidence average
        prev_confidence = session.get("confidence_score", 0.0)
        new_confidence = (prev_confidence * (turns - 1) + score) / turns

        # Signal strength calculation
        signal = min(1.0, turns / 8 * 0.5 + (new_confidence / 10) * 0.5)

        updates = {
            "turns_completed": turns,
            "current_question": question,
            "temp_evaluation": evaluation,
            "confidence_score": round(new_confidence, 2),
            "signal_strength": round(signal, 3),
            "active_topic": evaluation.get("follow_up_topics", [""])[0]
            if evaluation.get("follow_up_topics")
            else "",
        }
        await self._redis.update_session(session_id, updates)

    async def end_session(
        self, session_id: str, final_report: dict[str, Any] | None = None
    ) -> dict[str, Any]:
        """
        End an interview session:
        1. Read final state from Redis
        2. Save interview record to MongoDB interview_history
        3. Save report to MongoDB interview_reports
        4. Update candidate long-term memory
        5. Clean up Redis
        """
        session = await self._redis.get_session(session_id) or {}
        candidate_id = session.get("candidate_id", "")

        # Save interview history record
        history_record = {
            "interview_id": session_id,
            "candidate_id": candidate_id,
            "mode": session.get("mode", "real"),
            "turns_completed": session.get("turns_completed", 0),
            "difficulty": session.get("difficulty", "medium"),
            "confidence_score": session.get("confidence_score", 0),
            "signal_strength": session.get("signal_strength", 0),
            "duration_secs": time.time() - session.get("created_at", time.time()),
        }
        await self._mongo.save_interview_history(history_record)

        # Save report if provided
        if final_report and candidate_id:
            final_report["interview_id"] = session_id
            final_report["candidate_id"] = candidate_id
            final_report["mode"] = session.get("mode", "real")
            await self._mongo.save_interview_report(final_report)

        # Update long-term candidate memory with latest scores
        if candidate_id:
            memory = await self._mongo.get_candidate_memory(candidate_id) or {}
            interview_count = memory.get("interview_count", 0) + 1
            prev_tech = memory.get("technical_avg", 0)
            current_score = session.get("confidence_score", 0)

            await self._mongo.upsert_candidate_memory(
                candidate_id,
                {
                    "interview_count": interview_count,
                    "technical_avg": round(
                        (prev_tech * (interview_count - 1) + current_score)
                        / interview_count,
                        2,
                    ),
                    "last_interview_summary": f"Session {session_id}: "
                    f"{session.get('turns_completed', 0)} rounds, "
                    f"score {current_score:.1f}/10",
                },
            )

            # Append to growth timeline
            await self._mongo.push_to_candidate_array(
                candidate_id,
                "growth_timeline",
                [
                    {
                        "date": datetime.now(timezone.utc).isoformat(),
                        "technical_score": current_score,
                        "mode": session.get("mode", "real"),
                        "turns": session.get("turns_completed", 0),
                    }
                ],
            )

        # Clean up Redis
        await self._redis.delete_session(session_id)

        logger.info(
            "[SessionManager] Session %s ended. turns=%d, score=%.1f",
            session_id,
            session.get("turns_completed", 0),
            session.get("confidence_score", 0),
        )
        return session
