"""
Agent 8: Real-Time Evaluation Agent (Enhanced)
Evaluates candidate answers with structured, repository-grounded feedback.
Now uses Gemini instead of OpenAI.
Tracks confidence, technical depth, communication quality.
"""

from __future__ import annotations

import logging
from typing import Any

from utils.gemini_client import call_llm_json

logger = logging.getLogger(__name__)

_VERDICTS = {"Beginner", "Intermediate", "Strong"}
_DEPTH_LEVELS = {"surface", "adequate", "deep", "expert"}
_CONFIDENCE_LEVELS = {"low", "medium", "high"}


def evaluate_answer(
    *,
    question: str,
    answer: str,
    context: str,
    repo_summary: str,
    history: list[dict[str, Any]],
    candidate_profile: dict[str, Any] | None = None,
    job_profile: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Evaluate a candidate's answer against the actual repository context and job requirements.
    Returns an EvaluationResult dict.
    """
    if not answer or not answer.strip():
        return _fallback_evaluation("Empty answer provided.")

    history_ctx = "\n".join(
        f"- Q: {h.get('question', '')[:60]} | Score: {h.get('score', 'N/A')} | Weakness: {h.get('weakness', 'N/A')}"
        for h in history[-5:]
    ) or "None"

    candidate_level = ""
    if candidate_profile:
        candidate_level = f"Candidate Level: {candidate_profile.get('experience_level', 'Unknown')}"

    job_ctx = ""
    if job_profile:
        req = ", ".join(job_profile.get("required_skills", [])[:5])
        job_ctx = f"Job Required Skills: {req}"

    prompt = f"""You are a strict but fair senior technical interviewer evaluating a candidate answer.

Repository/Project Summary:
{repo_summary[:1000]}

Retrieved Code Context:
{context[:2000]}

{candidate_level}
{job_ctx}

Prior Interview History:
{history_ctx}

Question Asked:
{question}

Candidate's Answer:
{answer[:2500]}

Evaluate this answer comprehensively. Return ONLY valid JSON:
{{
  "score": 7,
  "strengths": [
    "specific strength referencing actual code/concept from the repository"
  ],
  "weaknesses": [
    "specific gap referencing actual code/concept from the repository"
  ],
  "missing_concepts": [
    "concept or feature from the codebase the candidate didn't address"
  ],
  "follow_up_topics": [
    "specific topic to probe in the next question"
  ],
  "communication_feedback": "brief assessment of clarity and structure of the answer",
  "technical_depth": "surface|adequate|deep|expert",
  "confidence_level": "low|medium|high",
  "follow_up_needed": true,
  "final_verdict": "Beginner|Intermediate|Strong"
}}

CRITICAL RULES:
1. Score 0-10: 0-3=wrong/vague, 4-6=partial, 7-8=good, 9-10=excellent
2. Every strength and weakness must reference something SPECIFIC from the repository context or question
3. Do NOT give credit for generic answers not tied to this specific codebase
4. If answer mentions something NOT in context, flag it as "unverifiable"
5. technical_depth: surface=buzzwords only, adequate=explains how, deep=explains why+tradeoffs, expert=references internals+edge cases
6. confidence_level: infer from language certainty and specificity
7. follow_up_topics: 1-3 specific concepts to deepen in the next question
"""

    data = call_llm_json(prompt, temperature=0.0, max_tokens=2000)

    if not data:
        return _fallback_evaluation("Evaluation service unavailable.")

    return _normalize_evaluation(data)


def _normalize_evaluation(data: dict[str, Any]) -> dict[str, Any]:
    """Validate and normalize evaluation output."""
    score = data.get("score", 0)
    try:
        score = int(score)
    except (ValueError, TypeError):
        score = 0
    score = max(0, min(10, score))

    verdict = str(data.get("final_verdict", "")).strip()
    if verdict not in _VERDICTS:
        verdict = "Strong" if score >= 8 else "Intermediate" if score >= 5 else "Beginner"

    depth = str(data.get("technical_depth", "adequate")).strip()
    if depth not in _DEPTH_LEVELS:
        depth = "adequate"

    confidence = str(data.get("confidence_level", "medium")).strip()
    if confidence not in _CONFIDENCE_LEVELS:
        confidence = "medium"

    def _list(key: str) -> list[str]:
        val = data.get(key, [])
        if not isinstance(val, list):
            return []
        return [str(x).strip() for x in val if str(x).strip()]

    return {
        "score": score,
        "strengths": _list("strengths"),
        "weaknesses": _list("weaknesses"),
        "missing_concepts": _list("missing_concepts"),
        "follow_up_topics": _list("follow_up_topics"),
        "communication_feedback": str(data.get("communication_feedback", "")).strip(),
        "technical_depth": depth,
        "confidence_level": confidence,
        "follow_up_needed": bool(data.get("follow_up_needed", score < 8)),
        "final_verdict": verdict,
    }


def _fallback_evaluation(reason: str) -> dict[str, Any]:
    logger.warning("[EvalAgent] Using fallback evaluation: %s", reason)
    return {
        "score": 0,
        "strengths": [],
        "weaknesses": [reason],
        "missing_concepts": [],
        "follow_up_topics": [],
        "communication_feedback": "Could not evaluate answer at this time.",
        "technical_depth": "surface",
        "confidence_level": "low",
        "follow_up_needed": True,
        "final_verdict": "Beginner",
    }
