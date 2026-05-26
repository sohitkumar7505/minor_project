"""
Agent 5: Interview Strategy Agent
Synthesizes resume, GitHub, coding profile, and JD analysis
into a comprehensive interview strategy and roadmap.
"""

from __future__ import annotations

import logging
from typing import Any

from utils.gemini_client import call_llm_json

logger = logging.getLogger(__name__)


def build_interview_strategy(
    *,
    candidate_profile: dict[str, Any] | None = None,
    github_report: dict[str, Any] | None = None,
    coding_profile: dict[str, Any] | None = None,
    job_profile: dict[str, Any] | None = None,
    difficulty: str = "medium",
    max_turns: int = 5,
    interviewer_notes: str = "",
) -> dict[str, Any]:
    """
    Build a comprehensive interview strategy by combining all available signals.
    Returns an InterviewStrategy dict.
    """

    # Build context strings from each source
    candidate_ctx = _format_candidate(candidate_profile)
    github_ctx = _format_github(github_report)
    coding_ctx = _format_coding(coding_profile)
    job_ctx = _format_job(job_profile)
    notes_ctx = f"\n\nINTERVIEWER INSTRUCTIONS (HIGHEST PRIORITY — override defaults):\n{interviewer_notes.strip()}" if interviewer_notes and interviewer_notes.strip() else ""

    prompt = f"""You are a senior technical hiring manager building an interview strategy.

You have the following intelligence about the candidate and the job:

CANDIDATE PROFILE:
{candidate_ctx}

GITHUB ANALYSIS:
{github_ctx}

CODING PROFILE:
{coding_ctx}

JOB REQUIREMENTS:
{job_ctx}{notes_ctx}

Interview Configuration:
- Target difficulty: {difficulty}
- Number of rounds: {max_turns}

Create a comprehensive interview strategy. Return ONLY valid JSON:
{{
  "roadmap": [
    {{
      "phase": 1,
      "name": "Warmup / Introduction",
      "duration_mins": 5,
      "focus": "brief description of what to cover",
      "question_type": "behavioral|technical|project|system_design|coding"
    }}
  ],
  "topic_priority": [
    "highest priority topic to probe first"
  ],
  "difficulty_plan": [
    "easy", "medium", "medium", "hard", "hard"
  ],
  "skill_focus": [
    "specific skill to deeply probe"
  ],
  "technical_topics": [
    "technical topic tailored to this candidate's background and the job"
  ],
  "behavioral_topics": [
    "behavioral theme to explore"
  ],
  "avoid_topics": [
    "topic where candidate already shows strong mastery — go deeper or skip"
  ],
  "candidate_strengths_to_probe": [
    "strength to validate with specific questions"
  ],
  "candidate_gaps_to_explore": [
    "gap to gently probe and assess depth"
  ],
  "estimated_duration_mins": 45,
  "strategy_summary": "2-3 sentence overview of the interview approach"
}}

Rules:
- roadmap should have exactly {max_turns} phases
- difficulty_plan should have exactly {max_turns} items
- Tailor every field to what's ACTUALLY known about this candidate
- technical_topics: 5-8 specific topics based on their GitHub + resume + coding profile
- gaps should be explored gently, not attacked
"""

    data = call_llm_json(prompt, temperature=0.2, max_tokens=3000)

    if not data:
        return _default_strategy(difficulty, max_turns)

    return _normalize_strategy(data, difficulty, max_turns)


def _normalize_strategy(data: dict[str, Any], difficulty: str, max_turns: int) -> dict[str, Any]:
    def _as_list(key: str) -> list:
        val = data.get(key, [])
        return val if isinstance(val, list) else []

    roadmap = _as_list("roadmap")
    diff_plan = _as_list("difficulty_plan")

    # Ensure correct lengths
    if len(diff_plan) < max_turns:
        diff_plan.extend([difficulty] * (max_turns - len(diff_plan)))

    return {
        "roadmap": roadmap,
        "topic_priority": _as_list("topic_priority"),
        "difficulty_plan": diff_plan[:max_turns],
        "skill_focus": _as_list("skill_focus"),
        "technical_topics": _as_list("technical_topics"),
        "behavioral_topics": _as_list("behavioral_topics"),
        "avoid_topics": _as_list("avoid_topics"),
        "candidate_strengths_to_probe": _as_list("candidate_strengths_to_probe"),
        "candidate_gaps_to_explore": _as_list("candidate_gaps_to_explore"),
        "estimated_duration_mins": int(data.get("estimated_duration_mins", 45) or 45),
        "strategy_summary": str(data.get("strategy_summary", "")).strip(),
    }


def _default_strategy(difficulty: str, max_turns: int) -> dict[str, Any]:
    diff_plan = ["easy"] + [difficulty] * (max_turns - 2) + ["hard"] if max_turns > 1 else [difficulty]
    return {
        "roadmap": [
            {"phase": i + 1, "name": f"Round {i + 1}", "duration_mins": 8,
             "focus": "Technical assessment", "question_type": "technical"}
            for i in range(max_turns)
        ],
        "topic_priority": ["Core programming", "Problem solving", "System design"],
        "difficulty_plan": diff_plan[:max_turns],
        "skill_focus": [],
        "technical_topics": ["Data structures", "Algorithms", "System design"],
        "behavioral_topics": ["Teamwork", "Problem solving approach"],
        "avoid_topics": [],
        "candidate_strengths_to_probe": [],
        "candidate_gaps_to_explore": [],
        "estimated_duration_mins": max_turns * 8,
        "strategy_summary": "Standard technical interview with adaptive difficulty.",
    }


# ─── Context Formatters ───────────────────────────────────────────────────────

def _format_candidate(p: dict | None) -> str:
    if not p:
        return "Not available."
    return (
        f"Name: {p.get('name', 'Unknown')} | Level: {p.get('experience_level', 'Unknown')}\n"
        f"Skills: {', '.join(p.get('technical_skills', [])[:10]) or 'N/A'}\n"
        f"Strong: {', '.join(p.get('strong_areas', [])[:3]) or 'N/A'}\n"
        f"Weak: {', '.join(p.get('weak_areas', [])[:3]) or 'N/A'}\n"
        f"Summary: {p.get('summary', '')}"
    )


def _format_github(g: dict | None) -> str:
    if not g:
        return "Not available."
    return (
        f"Tech Stack: {', '.join(g.get('tech_stack', [])[:8]) or 'N/A'}\n"
        f"Architecture: {g.get('architecture_style', 'Unknown')}\n"
        f"Complexity: {g.get('complexity_level', 'medium')}\n"
        f"Interview Topics: {', '.join(g.get('interview_topics', [])[:6]) or 'N/A'}\n"
        f"Strong Points: {', '.join(g.get('strong_points', [])[:3]) or 'N/A'}\n"
        f"Weak Points: {', '.join(g.get('weak_points', [])[:3]) or 'N/A'}"
    )


def _format_coding(c: dict | None) -> str:
    if not c:
        return "Not available."
    return (
        f"DSA Level: {c.get('dsa_level', 'unknown')}\n"
        f"Problems Solved: {c.get('problem_count', 0)}\n"
        f"Strong Topics: {', '.join(c.get('strong_topics', [])[:4]) or 'N/A'}\n"
        f"Weak Topics: {', '.join(c.get('weak_topics', [])[:4]) or 'N/A'}"
    )


def _format_job(j: dict | None) -> str:
    if not j:
        return "Not available."
    return (
        f"Role: {j.get('job_title', 'Software Engineer')}\n"
        f"Required: {', '.join(j.get('required_skills', [])[:8]) or 'N/A'}\n"
        f"Focus Areas: {', '.join(j.get('focus_areas', [])[:5]) or 'N/A'}\n"
        f"Themes: {', '.join(j.get('interview_themes', [])[:5]) or 'N/A'}"
    )
