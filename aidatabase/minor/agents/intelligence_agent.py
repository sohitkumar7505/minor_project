"""
Candidate Intelligence Agent
================================
Synthesizes all scraped data + interview history into a structured
Candidate Intelligence Profile used by question generation,
evaluation, and strategy agents.
"""

from __future__ import annotations

import logging
from typing import Any

from utils.gemini_client import call_llm_json

logger = logging.getLogger(__name__)


def build_intelligence_profile(
    *,
    candidate_profile: dict[str, Any] | None = None,
    github_report: dict[str, Any] | None = None,
    coding_profile: dict[str, Any] | None = None,
    interview_history: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """
    Synthesize all available signals into a unified intelligence profile.
    Returns a structured dict for downstream agent consumption.
    """
    ctx_parts: list[str] = []

    if candidate_profile:
        ctx_parts.append(
            f"RESUME:\n"
            f"Name: {candidate_profile.get('name', 'Unknown')}\n"
            f"Level: {candidate_profile.get('experience_level', 'Unknown')}\n"
            f"Skills: {', '.join(candidate_profile.get('technical_skills', [])[:10])}\n"
            f"Strong: {', '.join(candidate_profile.get('strong_areas', [])[:5])}\n"
            f"Weak: {', '.join(candidate_profile.get('weak_areas', [])[:5])}\n"
            f"YoE: {candidate_profile.get('years_of_experience', 0)}"
        )

    if github_report:
        ctx_parts.append(
            f"GITHUB:\n"
            f"Tech: {', '.join(github_report.get('tech_stack', [])[:8])}\n"
            f"Architecture: {github_report.get('architecture_style', 'Unknown')}\n"
            f"Complexity: {github_report.get('complexity_level', 'medium')}\n"
            f"Skill Level: {github_report.get('estimated_skill_level', 'Unknown')}\n"
            f"Strong: {', '.join(github_report.get('strong_points', [])[:3])}\n"
            f"Weak: {', '.join(github_report.get('weak_points', [])[:3])}"
        )

    if coding_profile:
        ctx_parts.append(
            f"CODING PROFILE:\n"
            f"DSA Level: {coding_profile.get('dsa_level', 'unknown')}\n"
            f"Problems Solved: {coding_profile.get('problem_count', 0)}\n"
            f"Strong: {', '.join(coding_profile.get('strong_topics', [])[:4])}\n"
            f"Weak: {', '.join(coding_profile.get('weak_topics', [])[:4])}"
        )

    if interview_history:
        scores = [int(h.get("score", 0) or 0) for h in interview_history]
        avg = sum(scores) / max(len(scores), 1)
        topics = list(dict.fromkeys(h.get("topic", "") for h in interview_history if h.get("topic")))
        ctx_parts.append(
            f"INTERVIEW HISTORY ({len(interview_history)} sessions):\n"
            f"Avg Score: {avg:.1f}/10\n"
            f"Topics Covered: {', '.join(topics[:6])}"
        )

    if not ctx_parts:
        return _empty_intelligence()

    context = "\n\n".join(ctx_parts)

    prompt = f"""You are a senior technical hiring analyst building a comprehensive candidate intelligence profile.

Available Data:
{context}

Synthesize ALL available signals into a unified intelligence assessment. Return ONLY valid JSON:
{{
  "strong_topics": ["topic where candidate excels"],
  "weak_topics": ["topic where candidate struggles"],
  "architecture_level": "beginner|intermediate|advanced|expert",
  "dsa_level": "beginner|intermediate|advanced|expert",
  "backend_strength": 7,
  "frontend_strength": 6,
  "deployment_knowledge": 4,
  "consistency_score": 6.5,
  "confidence_score": 7.0,
  "growth_velocity": "improving|stable|declining|new",
  "coaching_priorities": ["specific actionable recommendation"],
  "key_observations": ["important observation for interviewer"],
  "estimated_seniority": "Fresher|Junior|Mid|Senior",
  "interview_approach": "recommended approach for interviewing this candidate"
}}

Rules:
- Scores are 0-10 scale
- Base everything on ACTUAL DATA — don't guess
- coaching_priorities: 3-5 specific, actionable items
- Be conservative with scores — round down on ambiguity
"""

    data = call_llm_json(prompt, temperature=0.1, max_tokens=1500)

    if not data:
        return _empty_intelligence()

    return _normalize(data)


def _normalize(data: dict[str, Any]) -> dict[str, Any]:
    """Validate and normalize the intelligence profile."""
    def _clamp(val: Any, low: float = 0, high: float = 10) -> float:
        try:
            return max(low, min(high, float(val)))
        except (ValueError, TypeError):
            return 5.0

    def _as_list(key: str) -> list[str]:
        val = data.get(key, [])
        if isinstance(val, list):
            return [str(x).strip() for x in val if str(x).strip()]
        return []

    return {
        "strong_topics": _as_list("strong_topics"),
        "weak_topics": _as_list("weak_topics"),
        "architecture_level": str(data.get("architecture_level", "intermediate")).strip(),
        "dsa_level": str(data.get("dsa_level", "intermediate")).strip(),
        "backend_strength": _clamp(data.get("backend_strength", 5)),
        "frontend_strength": _clamp(data.get("frontend_strength", 5)),
        "deployment_knowledge": _clamp(data.get("deployment_knowledge", 3)),
        "consistency_score": _clamp(data.get("consistency_score", 5)),
        "confidence_score": _clamp(data.get("confidence_score", 5)),
        "growth_velocity": str(data.get("growth_velocity", "new")).strip(),
        "coaching_priorities": _as_list("coaching_priorities"),
        "key_observations": _as_list("key_observations"),
        "estimated_seniority": str(data.get("estimated_seniority", "Junior")).strip(),
        "interview_approach": str(data.get("interview_approach", "Standard technical interview")).strip(),
    }


def _empty_intelligence() -> dict[str, Any]:
    return {
        "strong_topics": [],
        "weak_topics": [],
        "architecture_level": "intermediate",
        "dsa_level": "intermediate",
        "backend_strength": 5.0,
        "frontend_strength": 5.0,
        "deployment_knowledge": 3.0,
        "consistency_score": 5.0,
        "confidence_score": 5.0,
        "growth_velocity": "new",
        "coaching_priorities": [],
        "key_observations": [],
        "estimated_seniority": "Junior",
        "interview_approach": "Standard technical interview — insufficient data for personalization.",
    }
