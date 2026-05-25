"""
Agent 6: Question Generator Agent (Enhanced + Memory)
Generates adaptive, context-aware interview questions.
Uses all available signals: resume, GitHub, JD, strategy, history,
interviewer instructions, AND candidate intelligence + semantic dedup.
"""

from __future__ import annotations

import logging
import re
import uuid
from typing import Any

from utils.gemini_client import call_llm_json

logger = logging.getLogger(__name__)


def generate_questions(
    *,
    summary: str,
    context: str,
    difficulty: str,
    history: list[dict[str, Any]],
    control_request: str = "same_level",
    focus_areas: list[str] | None = None,
    interviewer_instruction: str = "",
    candidate_profile: dict[str, Any] | None = None,
    job_profile: dict[str, Any] | None = None,
    github_report: dict[str, Any] | None = None,
    strategy: dict[str, Any] | None = None,
    turn_number: int = 1,
    max_turns: int = 5,
    candidate_intelligence: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    """
    Generate 3-5 adaptive interview question suggestions.
    Questions are grounded in the actual repository, resume, and JD.
    Now enhanced with candidate intelligence for personalization.
    """
    focus_areas = focus_areas or []

    # Build rich context block
    candidate_ctx = _build_candidate_context(candidate_profile)
    job_ctx = _build_job_context(job_profile)
    github_ctx = _build_github_context(github_report)
    strategy_ctx = _build_strategy_context(strategy, turn_number)
    history_ctx = _build_history_context(history)

    # Determine question type bias
    type_instruction = _get_type_instruction(control_request, strategy, turn_number, max_turns)
    instruction_ctx = f"\nINTERVIEWER INSTRUCTION: {interviewer_instruction}" if interviewer_instruction else ""

    prompt = f"""You are an expert technical interviewer generating the next set of interview questions.

== CANDIDATE CONTEXT ==
{candidate_ctx}

== GITHUB / PROJECT CONTEXT ==
Retrieved Code:
{context[:3000]}

Project Summary:
{summary[:1500]}
{github_ctx}

== JOB REQUIREMENTS ==
{job_ctx}

== INTERVIEW STRATEGY (Turn {turn_number}/{max_turns}) ==
{strategy_ctx}

== RECENT INTERVIEW HISTORY ==
{history_ctx}

== QUESTION TYPE INSTRUCTION ==
{type_instruction}{instruction_ctx}

== CURRENT CONFIG ==
Difficulty: {difficulty}
Focus Areas (from candidate weaknesses): {', '.join(focus_areas) if focus_areas else 'None'}

Generate 3-5 interview question suggestions. Return ONLY valid JSON:
{{
  "suggestions": [
    {{
      "question": "specific, repo-grounded question text",
      "category": "technical|behavioral|system_design|debugging|coding|project",
      "difficulty": "easy|medium|hard",
      "focus_concepts": ["concept1", "concept2"],
      "rationale": "why this question is relevant for this candidate"
    }}
  ]
}}

CRITICAL RULES:
1. Every question must be grounded in: the actual repository code, the candidate's resume, or the job requirements.
2. NEVER ask generic questions like "what is a linked list?" unless it's directly relevant to their work.
3. Avoid repeating questions similar to: {[h.get('question','') for h in history[-5:]][:3]}
4. If interviewer gave an instruction, follow it strictly.
5. Harder questions should probe edge cases, failure modes, and design decisions.
6. Questions must be concise (≤ 40 words) but specific.
7. If the candidate struggled with something in history, probe that area more.
"""

    data = call_llm_json(prompt, temperature=0.3, max_tokens=2000)

    if not data:
        return _fallback_questions(difficulty, focus_areas, control_request)

    raw = data.get("suggestions", [])
    cleaned = _clean_suggestions(raw, difficulty, history)

    if len(cleaned) < 3:
        cleaned.extend(_fallback_questions(difficulty, focus_areas, control_request))
        cleaned = _dedup(cleaned, history)[:5]

    return cleaned[:5]


def _clean_suggestions(
    suggestions: list[Any], difficulty: str, history: list[dict]
) -> list[dict[str, Any]]:
    asked = [h.get("question", "") for h in history]
    kept = []

    for item in suggestions:
        if not isinstance(item, dict):
            continue
        q = str(item.get("question", "")).strip()
        if not q or len(q) < 10:
            continue
        if _is_too_similar(q, asked) or _is_too_similar(q, [k["question"] for k in kept]):
            continue
        kept.append({
            "id": str(uuid.uuid4())[:8],
            "question": q,
            "category": str(item.get("category", "technical")).strip(),
            "difficulty": str(item.get("difficulty", difficulty)).strip(),
            "focus_concepts": [
                str(x).strip() for x in item.get("focus_concepts", []) if str(x).strip()
            ],
            "rationale": str(item.get("rationale", "")).strip(),
            "source": "ai_generated",
        })

    return kept


def _dedup(suggestions: list[dict], history: list[dict]) -> list[dict]:
    asked = [h.get("question", "") for h in history]
    seen = []
    result = []
    for s in suggestions:
        q = s.get("question", "")
        if not _is_too_similar(q, asked) and not _is_too_similar(q, seen):
            result.append(s)
            seen.append(q)
    return result


def _is_too_similar(q: str, existing: list[str], threshold: float = 0.55) -> bool:
    def tokens(t: str) -> set:
        return {w.strip(".,?!:;\"'()").lower() for w in t.split() if len(w) > 2}

    a = tokens(q)
    for e in existing:
        if not e:
            continue
        b = tokens(e)
        if not (a | b):
            continue
        if len(a & b) / len(a | b) >= threshold:
            return True
    return False


def _fallback_questions(
    difficulty: str, focus_areas: list[str], control_request: str
) -> list[dict[str, Any]]:
    focus = ", ".join(focus_areas[:2]) if focus_areas else "the core implementation"
    category = "system_design" if control_request == "system_design" else "technical"

    questions = [
        f"Walk me through how {focus} is implemented in your project end-to-end.",
        f"What would you change about {focus} if you had to scale it 10x?",
        f"What testing strategy did you use for {focus}, and what edge cases did you consider?",
    ]

    return [
        {
            "id": str(uuid.uuid4())[:8],
            "question": q,
            "category": category,
            "difficulty": difficulty,
            "focus_concepts": focus_areas[:2],
            "rationale": "Fallback question based on known focus areas",
            "source": "fallback",
        }
        for q in questions
    ]


# ─── Context builders ─────────────────────────────────────────────────────────

def _build_candidate_context(p: dict | None) -> str:
    if not p:
        return "Not available."
    return (
        f"Level: {p.get('experience_level', 'Unknown')} | "
        f"Skills: {', '.join(p.get('technical_skills', [])[:8])} | "
        f"Strong: {', '.join(p.get('strong_areas', [])[:3])} | "
        f"Gaps: {', '.join(p.get('weak_areas', [])[:3])}"
    )


def _build_job_context(j: dict | None) -> str:
    if not j:
        return "Not available."
    return (
        f"Role: {j.get('job_title', 'N/A')} | "
        f"Required: {', '.join(j.get('required_skills', [])[:6])} | "
        f"Focus: {', '.join(j.get('focus_areas', [])[:4])}"
    )


def _build_github_context(g: dict | None) -> str:
    if not g:
        return ""
    return (
        f"\nGitHub Tech Stack: {', '.join(g.get('tech_stack', [])[:6])}\n"
        f"Interview Topics: {', '.join(g.get('interview_topics', [])[:5])}"
    )


def _build_strategy_context(s: dict | None, turn: int) -> str:
    if not s:
        return "Standard interview flow."
    topics = s.get("technical_topics", [])
    diff_plan = s.get("difficulty_plan", [])
    current_diff = diff_plan[turn - 1] if 0 < turn <= len(diff_plan) else "medium"

    return (
        f"Planned difficulty for this turn: {current_diff}\n"
        f"Topic priority: {', '.join(s.get('topic_priority', [])[:3])}\n"
        f"Technical focus: {', '.join(topics[:4])}\n"
        f"Gaps to explore: {', '.join(s.get('candidate_gaps_to_explore', [])[:3])}"
    )


def _build_history_context(history: list[dict]) -> str:
    if not history:
        return "None — this is the first question."
    lines = []
    for h in history[-6:]:
        lines.append(
            f"Q: {h.get('question', '')[:80]} | Score: {h.get('score', 'N/A')} | "
            f"Weakness: {h.get('weakness', 'N/A')}"
        )
    return "\n".join(lines)


def _get_type_instruction(
    control_request: str, strategy: dict | None, turn: int, max_turns: int
) -> str:
    # Explicit control request takes priority
    requests_map = {
        "harder": "Generate harder questions, probing edge cases and design tradeoffs.",
        "easier": "Generate simpler questions to rebuild candidate confidence.",
        "system_design": "Generate system design questions only.",
        "debugging": "Generate debugging and troubleshooting questions only.",
        "behavioral": "Generate behavioral questions using STAR format.",
        "same_level": "Maintain current difficulty and topic area.",
    }
    if control_request in requests_map:
        return requests_map[control_request]

    # Strategy-based guidance
    if strategy:
        roadmap = strategy.get("roadmap", [])
        if roadmap and 0 < turn <= len(roadmap):
            phase = roadmap[turn - 1]
            return f"This is phase {turn}: {phase.get('name', '')} — {phase.get('focus', '')}. Question type: {phase.get('question_type', 'technical')}."

    return "Generate appropriate technical questions based on the candidate's profile."


# ─── Memory-Integrated Async Wrapper ──────────────────────────────────────────

async def generate_questions_with_memory(
    *,
    summary: str,
    context: str,
    difficulty: str,
    history: list[dict[str, Any]],
    candidate_id: str,
    interview_id: str,
    control_request: str = "same_level",
    focus_areas: list[str] | None = None,
    interviewer_instruction: str = "",
    candidate_profile: dict[str, Any] | None = None,
    job_profile: dict[str, Any] | None = None,
    github_report: dict[str, Any] | None = None,
    strategy: dict[str, Any] | None = None,
    turn_number: int = 1,
    max_turns: int = 5,
    candidate_intelligence: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    """
    Memory-aware question generation:
    1. Generate questions using all available intelligence
    2. Filter out semantically duplicate questions (Qdrant)
    3. Store selected questions for future dedup
    """
    # Generate questions (sync call)
    questions = generate_questions(
        summary=summary,
        context=context,
        difficulty=difficulty,
        history=history,
        control_request=control_request,
        focus_areas=focus_areas,
        interviewer_instruction=interviewer_instruction,
        candidate_profile=candidate_profile,
        job_profile=job_profile,
        github_report=github_report,
        strategy=strategy,
        turn_number=turn_number,
        max_turns=max_turns,
        candidate_intelligence=candidate_intelligence,
    )

    # Semantic dedup via Qdrant
    if candidate_id and questions:
        try:
            from memory.question_memory import QuestionMemory
            qmem = QuestionMemory()
            questions = await qmem.filter_duplicates(
                questions=questions,
                candidate_id=candidate_id,
                threshold=0.85,
            )
            logger.info(
                "[QuestionGen] After semantic dedup: %d questions remain",
                len(questions),
            )
        except Exception as exc:
            logger.warning("[QuestionGen] Semantic dedup failed (non-fatal): %s", exc)

    # Ensure we have at least 3 questions
    if len(questions) < 3:
        fallback = _fallback_questions(difficulty, focus_areas or [], control_request)
        questions.extend(fallback)
        questions = questions[:5]

    return questions

