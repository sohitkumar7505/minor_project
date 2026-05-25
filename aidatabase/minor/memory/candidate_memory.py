"""
Candidate Memory Manager
===========================
Cross-session candidate intelligence: tracks strengths, weaknesses,
growth, behavioral patterns, and coaching recommendations across
both real and mock interview sessions.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any

from memory.providers.mongo_provider import MongoPersistentProvider

logger = logging.getLogger(__name__)


class CandidateMemoryManager:
    """Manages persistent cross-session candidate intelligence."""

    def __init__(self):
        self._mongo = MongoPersistentProvider()

    async def load_candidate_intelligence(
        self, candidate_id: str
    ) -> dict[str, Any]:
        """
        Load full candidate intelligence profile from MongoDB.
        Returns a structured dict even if the candidate is new.
        """
        memory = await self._mongo.get_candidate_memory(candidate_id)
        if memory:
            return memory

        # New candidate — return empty profile
        return {
            "candidate_id": candidate_id,
            "strengths": [],
            "weaknesses": [],
            "communication_avg": 0,
            "technical_avg": 0,
            "confidence_avg": 0,
            "interview_count": 0,
            "growth_timeline": [],
            "behavior_patterns": [],
            "topic_mastery": {},
            "weak_topics_history": [],
            "last_interview_summary": "",
            "coaching_recommendations": [],
            "intelligence_profile": {},
        }

    async def update_after_interview(
        self,
        candidate_id: str,
        interview_result: dict[str, Any],
    ) -> None:
        """
        Update candidate memory after a completed interview.

        interview_result should contain:
          - history: list of {question, answer, score, weakness, strengths, topic}
          - final_report: dict with overall scores
          - mode: "real" | "mock"
        """
        memory = await self.load_candidate_intelligence(candidate_id)
        history = interview_result.get("history", [])
        report = interview_result.get("final_report", {})
        mode = interview_result.get("mode", "real")

        # Extract new strengths and weaknesses
        new_strengths = set(memory.get("strengths", []))
        new_weaknesses = set(memory.get("weaknesses", []))
        new_weak_topics: list[str] = list(memory.get("weak_topics_history", []))
        topic_mastery: dict[str, Any] = dict(memory.get("topic_mastery", {}))

        for entry in history:
            score = int(entry.get("score", 0) or 0)
            topic = entry.get("topic", "")

            for s in entry.get("strengths", []):
                new_strengths.add(s)
            if entry.get("weakness"):
                new_weaknesses.add(entry["weakness"])

            if topic:
                # Update topic mastery with latest score
                prev = topic_mastery.get(topic, {"score": 0, "count": 0})
                if isinstance(prev, (int, float)):
                    prev = {"score": prev, "count": 1}
                count = prev.get("count", 0) + 1
                avg = (prev.get("score", 0) * (count - 1) + score) / count
                topic_mastery[topic] = {"score": round(avg, 1), "count": count}

                if score < 5:
                    new_weak_topics.append(topic)

        # Compute rolling averages
        interview_count = memory.get("interview_count", 0) + 1
        prev_tech = memory.get("technical_avg", 0)
        prev_comm = memory.get("communication_avg", 0)
        prev_conf = memory.get("confidence_avg", 0)

        overall = report.get("overall_score", 0)
        tech_score = overall  # Best approximation from report
        comm_score = 6  # Default if not tracked
        conf_score = 6

        tech_avg = round((prev_tech * (interview_count - 1) + tech_score) / interview_count, 2)
        comm_avg = round((prev_comm * (interview_count - 1) + comm_score) / interview_count, 2)
        conf_avg = round((prev_conf * (interview_count - 1) + conf_score) / interview_count, 2)

        # Growth timeline entry
        growth_entry = {
            "date": datetime.now(timezone.utc).isoformat(),
            "technical_score": tech_score,
            "communication_score": comm_score,
            "confidence_score": conf_score,
            "mode": mode,
            "rounds": len(history),
        }

        update_data = {
            "strengths": list(new_strengths)[:20],
            "weaknesses": list(new_weaknesses)[:20],
            "technical_avg": tech_avg,
            "communication_avg": comm_avg,
            "confidence_avg": conf_avg,
            "interview_count": interview_count,
            "topic_mastery": topic_mastery,
            "weak_topics_history": list(dict.fromkeys(new_weak_topics))[:15],
            "last_interview_summary": report.get("executive_summary", ""),
        }
        await self._mongo.upsert_candidate_memory(candidate_id, update_data)
        await self._mongo.push_to_candidate_array(
            candidate_id, "growth_timeline", [growth_entry]
        )

        logger.info(
            "[CandidateMemory] Updated intelligence for %s (count=%d, tech=%.1f)",
            candidate_id,
            interview_count,
            tech_avg,
        )

    async def get_growth_timeline(
        self, candidate_id: str
    ) -> list[dict[str, Any]]:
        """Return the candidate's score progression over time."""
        memory = await self._mongo.get_candidate_memory(candidate_id)
        if not memory:
            return []
        return memory.get("growth_timeline", [])

    async def generate_coaching_recommendations(
        self, candidate_id: str
    ) -> dict[str, Any]:
        """
        Analyze interview history and generate personalized coaching.
        No LLM call — pure algorithmic analysis.
        """
        memory = await self.load_candidate_intelligence(candidate_id)
        history = await self._mongo.get_interview_history(candidate_id, limit=20)

        weak_topics = memory.get("weak_topics_history", [])
        topic_mastery = memory.get("topic_mastery", {})
        growth = memory.get("growth_timeline", [])

        # Find repeated weaknesses
        weakness_counts: dict[str, int] = {}
        for w in memory.get("weaknesses", []):
            weakness_counts[w] = weakness_counts.get(w, 0) + 1
        repeated_mistakes = [
            w for w, c in sorted(weakness_counts.items(), key=lambda x: -x[1])
            if c >= 2
        ][:5]

        # Find lowest-scoring topics
        struggling_topics = sorted(
            [
                (topic, data.get("score", 0) if isinstance(data, dict) else data)
                for topic, data in topic_mastery.items()
            ],
            key=lambda x: x[1],
        )[:5]

        # Growth trend
        trend = "stable"
        if len(growth) >= 3:
            recent = [g.get("technical_score", 0) for g in growth[-3:]]
            older = [g.get("technical_score", 0) for g in growth[-6:-3]] if len(growth) >= 6 else [0]
            if sum(recent) / len(recent) > sum(older) / max(len(older), 1) + 0.5:
                trend = "improving"
            elif sum(recent) / len(recent) < sum(older) / max(len(older), 1) - 0.5:
                trend = "declining"

        # Improvement areas
        improvement_areas = [t[0] for t in struggling_topics if t[1] < 6]

        # Focus recommendation
        next_focus = ""
        if improvement_areas:
            next_focus = f"Focus on {improvement_areas[0]} — you've scored below average in this area"
        elif repeated_mistakes:
            next_focus = f"Address repeated issue: {repeated_mistakes[0]}"

        return {
            "candidate_id": candidate_id,
            "repeated_mistakes": repeated_mistakes,
            "improvement_areas": improvement_areas,
            "struggling_topics": struggling_topics,
            "confidence_trend": trend,
            "interview_count": memory.get("interview_count", 0),
            "next_focus": next_focus,
            "strengths": memory.get("strengths", [])[:5],
            "growth_chart": growth[-10:],  # last 10 entries
        }
