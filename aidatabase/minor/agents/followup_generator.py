"""
Agent 7: Follow-Up Question Agent
Dynamically generates intelligent follow-up questions based on candidate answers.
Example: Candidate mentions Redis → probe cache invalidation, persistence, scaling, failure.
"""

from __future__ import annotations

import logging
import uuid
from typing import Any, Literal

from utils.gemini_client import call_llm_json

logger = logging.getLogger(__name__)

Difficulty = Literal["easy", "medium", "hard"]


def generate_followup_question(
    *,
    question: str,
    answer: str,
    evaluation: dict[str, Any],
    summary: str,
    context: str,
    history: list[dict[str, Any]],
) -> dict[str, Any] | None:
    """
    Generate a single intelligent follow-up question based on the candidate's answer.
    Returns None if no follow-up is warranted.
    """
    score = int(evaluation.get("score", 5))
    missing = evaluation.get("missing_concepts", [])
    weaknesses = evaluation.get("weaknesses", [])

    # Only generate follow-ups when there's something to probe
    if score >= 9 and not missing:
        return None  # Strong answer, move on

    missing_str = ", ".join(missing[:3]) if missing else "none"
    weakness_str = "; ".join(weaknesses[:2]) if weaknesses else "none"

    prompt = f"""You are a senior technical interviewer who just received a candidate's answer. 
Generate ONE intelligent follow-up question to deepen your assessment.

Original Question: {question}

Candidate's Answer (summarized):
{answer[:1500]}

Evaluation Result:
- Score: {score}/10
- Missing Concepts: {missing_str}
- Weaknesses Identified: {weakness_str}

Repository Context:
{context[:1500]}

Project Summary: {summary[:500]}

Generate a follow-up question that:
1. Probes the specific missing concepts or weaknesses identified
2. References the actual code/project if relevant
3. Goes deeper on something the candidate touched on but didn't fully explain
4. Tests understanding of edge cases or failure scenarios

Return ONLY valid JSON:
{{
  "should_follow_up": true,
  "question": "the follow-up question text",
  "category": "technical|system_design|debugging|behavioral",
  "difficulty": "easy|medium|hard",
  "focus_concepts": ["concept being probed"],
  "rationale": "why this follow-up is valuable"
}}

If the answer was comprehensive and no meaningful follow-up exists, return:
{{"should_follow_up": false, "question": "", "category": "technical", "difficulty": "medium", "focus_concepts": [], "rationale": ""}}
"""

    data = call_llm_json(prompt, temperature=0.3, max_tokens=800)

    if not data or not data.get("should_follow_up", False):
        return None

    question_text = str(data.get("question", "")).strip()
    if not question_text or len(question_text) < 10:
        return None

    return {
        "id": str(uuid.uuid4())[:8],
        "question": question_text,
        "category": str(data.get("category", "technical")).strip(),
        "difficulty": str(data.get("difficulty", "medium")).strip(),
        "focus_concepts": [
            str(x).strip() for x in data.get("focus_concepts", []) if str(x).strip()
        ],
        "rationale": str(data.get("rationale", "")).strip(),
        "source": "follow_up",
        "parent_question": question,
    }


def next_difficulty_from_score(score: int, current: Difficulty) -> Difficulty:
    """Adaptively adjust difficulty based on score."""
    if score < 4:
        return "easy"
    if score <= 6:
        return "easy" if current == "easy" else "medium"
    if score <= 8:
        return current  # maintain
    return "hard"  # score 9-10: go harder


def control_request_from_score(score: int) -> str:
    """Suggest next control request based on evaluation score."""
    if score < 4:
        return "easier"
    if score <= 6:
        return "same_level"
    if score <= 8:
        return "same_level"
    return "harder"


def extract_focus_areas(evaluation: dict[str, Any]) -> list[str]:
    """Extract focus areas from evaluation for next question generation."""
    missing = evaluation.get("missing_concepts", [])
    weaknesses = evaluation.get("weaknesses", [])
    follow_up_topics = evaluation.get("follow_up_topics", [])

    # Combine and deduplicate
    all_areas = list(dict.fromkeys(follow_up_topics + missing[:3] + weaknesses[:2]))
    return [str(a).strip() for a in all_areas if str(a).strip()][:4]
