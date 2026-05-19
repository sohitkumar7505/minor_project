"""
Agent 4: Job Description (JD) Analyzer
Extracts structured intelligence from a job description:
required skills, experience level, hiring priorities, interview themes.
"""

from __future__ import annotations

import logging
from typing import Any

from utils.gemini_client import call_llm_json

logger = logging.getLogger(__name__)


def analyze_job_description(jd_text: str, job_title: str = "") -> dict[str, Any]:
    """
    Parse a job description into a structured JobProfile.
    Returns a dict matching the JobProfile TypedDict schema.
    """
    if not jd_text or not jd_text.strip():
        logger.warning("[JDAgent] Empty JD text provided.")
        return _empty_jd_profile(job_title)

    prompt = f"""You are an expert technical recruiter analyzing a job description to prepare for a technical interview.

Job Title (if provided): {job_title or "Not specified"}

Job Description:
{jd_text[:4000]}

Extract structured intelligence and return ONLY valid JSON:
{{
  "job_title": "exact or inferred job title",
  "required_skills": ["skill that is explicitly required"],
  "preferred_skills": ["skill that is nice-to-have"],
  "experience_required": "e.g. 2-4 years | Fresher | 5+ years",
  "focus_areas": [
    "key technical area to focus interview on"
  ],
  "hiring_priorities": [
    "what this company values most in a candidate"
  ],
  "interview_themes": [
    "likely interview theme, e.g. system design, data structures, cloud"
  ],
  "difficulty_recommendation": "easy|medium|hard",
  "red_flags_for_candidates": [
    "common mistake candidates make for this type of role"
  ],
  "summary": "2-3 sentence summary of what this role needs and how to crack the interview"
}}

Rules:
- required_skills: only skills explicitly mentioned as required/must-have
- preferred_skills: mentioned as nice-to-have or bonus
- difficulty_recommendation: based on role seniority and required skills depth
- interview_themes: 3-5 specific themes likely to appear in the interview
"""

    data = call_llm_json(prompt, temperature=0.0, max_tokens=1500)

    if not data:
        return _empty_jd_profile(job_title)

    return _normalize_jd(data, job_title)


def _normalize_jd(data: dict[str, Any], fallback_title: str) -> dict[str, Any]:
    def _as_list(key: str) -> list[str]:
        val = data.get(key, [])
        if isinstance(val, list):
            return [str(x).strip() for x in val if str(x).strip()]
        return []

    return {
        "job_title": str(data.get("job_title", fallback_title or "Software Engineer")).strip(),
        "required_skills": _as_list("required_skills"),
        "preferred_skills": _as_list("preferred_skills"),
        "experience_required": str(data.get("experience_required", "Not specified")).strip(),
        "focus_areas": _as_list("focus_areas"),
        "hiring_priorities": _as_list("hiring_priorities"),
        "interview_themes": _as_list("interview_themes"),
        "difficulty_recommendation": str(data.get("difficulty_recommendation", "medium")).strip(),
        "red_flags_for_candidates": _as_list("red_flags_for_candidates"),
        "summary": str(data.get("summary", "")).strip(),
    }


def _empty_jd_profile(job_title: str) -> dict[str, Any]:
    return {
        "job_title": job_title or "Software Engineer",
        "required_skills": [],
        "preferred_skills": [],
        "experience_required": "Not specified",
        "focus_areas": [],
        "hiring_priorities": [],
        "interview_themes": [],
        "difficulty_recommendation": "medium",
        "red_flags_for_candidates": [],
        "summary": "Job description not available.",
    }
