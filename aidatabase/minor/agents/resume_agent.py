"""
Agent 1: Resume Analysis Agent
Parses resume text and extracts a structured candidate profile.
"""

from __future__ import annotations

import logging
from typing import Any

from utils.gemini_client import call_llm_json, call_llm_text

logger = logging.getLogger(__name__)


def analyze_resume(resume_text: str) -> dict[str, Any]:
    """
    Parse raw resume text into a structured CandidateProfile.
    Returns a dict matching the CandidateProfile TypedDict schema.
    """
    if not resume_text or not resume_text.strip():
        logger.warning("[ResumeAgent] Empty resume text provided.")
        return _empty_profile()

    prompt = f"""You are an expert technical recruiter and resume parser.

Parse the following resume and extract structured information.

Resume Text:
{resume_text[:6000]}

Return ONLY valid JSON with this exact structure (no markdown, no extra text):
{{
  "name": "candidate full name",
  "email": "email address or empty string",
  "phone": "phone number or empty string",
  "location": "city, country or empty string",
  "technical_skills": ["skill1", "skill2", "..."],
  "soft_skills": ["skill1", "skill2"],
  "experience_level": "Fresher|Junior|Mid|Senior",
  "years_of_experience": 0.0,
  "education": [
    {{
      "degree": "degree name",
      "branch": "field of study",
      "institute": "institution name",
      "year": 2024
    }}
  ],
  "work_experience": [
    {{
      "title": "job title",
      "company": "company name",
      "duration": "e.g. 2 years",
      "description": "brief role description"
    }}
  ],
  "projects": [
    {{
      "name": "project name",
      "description": "what it does",
      "technologies": ["tech1", "tech2"]
    }}
  ],
  "strong_areas": ["area where they excel"],
  "weak_areas": ["area that seems missing or underdeveloped"],
  "summary": "2-3 sentence professional summary of this candidate"
}}

Rules:
- Be precise. Use empty strings/arrays for missing data.
- strong_areas and weak_areas should be inferred from the resume content.
- years_of_experience: 0 for Freshers, estimate from work history otherwise.
- experience_level: Fresher (0 yrs), Junior (0-2 yrs), Mid (2-5 yrs), Senior (5+ yrs).
"""

    data = call_llm_json(prompt, temperature=0.0, max_tokens=2048)

    if not data:
        logger.error("[ResumeAgent] Gemini returned empty/invalid JSON.")
        return _empty_profile()

    return _normalize_profile(data)


def generate_candidate_summary(profile: dict[str, Any]) -> str:
    """Generate a concise AI summary of the candidate for use in prompts."""
    skills = ", ".join(profile.get("technical_skills", [])[:10])
    level = profile.get("experience_level", "Fresher")
    strong = ", ".join(profile.get("strong_areas", [])[:3])
    weak = ", ".join(profile.get("weak_areas", [])[:3])

    return (
        f"Candidate: {profile.get('name', 'Unknown')} | "
        f"Level: {level} | "
        f"Skills: {skills or 'Not specified'} | "
        f"Strong: {strong or 'N/A'} | "
        f"Gaps: {weak or 'N/A'}"
    )


def _normalize_profile(data: dict[str, Any]) -> dict[str, Any]:
    """Normalize and validate the parsed profile data."""
    def _as_list(key: str) -> list:
        val = data.get(key, [])
        if isinstance(val, list):
            return [str(x).strip() for x in val if str(x).strip()]
        return []

    def _as_float(key: str, default: float = 0.0) -> float:
        try:
            return float(data.get(key, default))
        except (ValueError, TypeError):
            return default

    return {
        "name": str(data.get("name", "")).strip(),
        "email": str(data.get("email", "")).strip(),
        "phone": str(data.get("phone", "")).strip(),
        "location": str(data.get("location", "")).strip(),
        "technical_skills": _as_list("technical_skills"),
        "soft_skills": _as_list("soft_skills"),
        "experience_level": str(data.get("experience_level", "Fresher")).strip(),
        "years_of_experience": _as_float("years_of_experience"),
        "education": data.get("education", []) if isinstance(data.get("education"), list) else [],
        "work_experience": data.get("work_experience", []) if isinstance(data.get("work_experience"), list) else [],
        "projects": data.get("projects", []) if isinstance(data.get("projects"), list) else [],
        "strong_areas": _as_list("strong_areas"),
        "weak_areas": _as_list("weak_areas"),
        "summary": str(data.get("summary", "")).strip(),
        "raw_text": "",
    }


def _empty_profile() -> dict[str, Any]:
    return {
        "name": "", "email": "", "phone": "", "location": "",
        "technical_skills": [], "soft_skills": [],
        "experience_level": "Fresher", "years_of_experience": 0.0,
        "education": [], "work_experience": [], "projects": [],
        "strong_areas": [], "weak_areas": [],
        "summary": "Resume data unavailable.", "raw_text": "",
    }
