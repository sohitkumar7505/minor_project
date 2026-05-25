"""
Agent 9+10: Report Generator + Repo QA
Generates structured final interview report.
Also provides standalone repo Q&A (used in the existing flow).
"""

from __future__ import annotations

import logging
from typing import Any

from utils.gemini_client import call_llm_json, call_llm_text

logger = logging.getLogger(__name__)


def generate_final_report(
    *,
    history: list[dict[str, Any]],
    candidate_profile: dict[str, Any] | None = None,
    github_report: dict[str, Any] | None = None,
    job_profile: dict[str, Any] | None = None,
    strategy: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Generate a comprehensive final interview report.
    Returns a structured dict with scores, strengths, recommendations, and hiring decision.
    """
    if not history:
        return _empty_report()

    # Build Q&A summary
    qa_block = "\n\n".join(
        f"Round {i+1}:\n"
        f"Q: {h.get('question', 'N/A')}\n"
        f"A: {str(h.get('answer', ''))[:500]}\n"
        f"Score: {h.get('score', 'N/A')}/10 | Verdict: {h.get('verdict', 'N/A')}\n"
        f"Strengths: {', '.join(h.get('strengths', []))}\n"
        f"Weaknesses: {h.get('weakness', 'None')}"
        for i, h in enumerate(history)
    )

    avg_score = sum(int(h.get("score", 0) or 0) for h in history) / max(len(history), 1)

    candidate_ctx = ""
    if candidate_profile:
        candidate_ctx = (
            f"Candidate: {candidate_profile.get('name', 'N/A')} | "
            f"Level: {candidate_profile.get('experience_level', 'N/A')}"
        )

    job_ctx = ""
    if job_profile:
        job_ctx = f"Role: {job_profile.get('job_title', 'N/A')}"

    prompt = f"""You are a senior technical hiring manager writing a final interview assessment report.

{candidate_ctx}
{job_ctx}

Interview Transcript Summary:
{qa_block}

Average Score: {avg_score:.1f}/10

Generate a comprehensive evaluation report. Return ONLY valid JSON:
{{
  "overall_score": 7.5,
  "performance_level": "Beginner|Intermediate|Senior-Ready|Expert",
  "hiring_recommendation": "Strong Yes|Yes|Maybe|No",
  "hiring_reasoning": "2-3 sentence justification for the recommendation",
  "executive_summary": "3-4 sentence high-level summary of the candidate's performance",
  "key_strengths": [
    "specific, evidence-based strength observed across the interview"
  ],
  "critical_gaps": [
    "specific gap that must be addressed before hiring"
  ],
  "growth_areas": [
    "area with potential for growth — not a dealbreaker"
  ],
  "technical_depth_assessment": "Overall assessment of technical depth across all questions",
  "communication_assessment": "Assessment of communication clarity and structure",
  "culture_fit_signals": [
    "signal about candidate's work style, thinking approach, or attitude"
  ],
  "recommended_next_steps": [
    "specific next step for the hiring process or candidate development"
  ],
  "topics_to_revisit": [
    "topic that needs further probing in a second interview"
  ],
  "round_breakdown": [
    {{
      "round": 1,
      "score": 7,
      "verdict": "Intermediate",
      "key_insight": "brief insight from this round"
    }}
  ]
}}
"""

    data = call_llm_json(prompt, temperature=0.2, max_tokens=3000)

    if not data:
        return _empty_report(avg_score)

    return _normalize_report(data, avg_score, history)


def answer_repo_question(context: str, question: str) -> str:
    """Answer a question about the repository using retrieved context (Gemini)."""
    prompt = f"""You are an expert code reviewer answering a question about a specific repository.

Repository Context:
{context[:3000]}

Question: {question}

Provide a precise, technical answer based only on what's visible in the context above.
If the answer is not in the context, say so clearly.
Keep your answer focused and under 300 words.
"""
    return call_llm_text(prompt, temperature=0.2, max_tokens=800)


def _normalize_report(data: dict, avg_score: float, history: list) -> dict[str, Any]:
    def _list(k: str) -> list:
        v = data.get(k, [])
        return v if isinstance(v, list) else []

    return {
        "overall_score": float(data.get("overall_score", avg_score)),
        "performance_level": str(data.get("performance_level", "Intermediate")).strip(),
        "hiring_recommendation": str(data.get("hiring_recommendation", "Maybe")).strip(),
        "hiring_reasoning": str(data.get("hiring_reasoning", "")).strip(),
        "executive_summary": str(data.get("executive_summary", "")).strip(),
        "key_strengths": _list("key_strengths"),
        "critical_gaps": _list("critical_gaps"),
        "growth_areas": _list("growth_areas"),
        "technical_depth_assessment": str(data.get("technical_depth_assessment", "")).strip(),
        "communication_assessment": str(data.get("communication_assessment", "")).strip(),
        "culture_fit_signals": _list("culture_fit_signals"),
        "recommended_next_steps": _list("recommended_next_steps"),
        "topics_to_revisit": _list("topics_to_revisit"),
        "round_breakdown": _list("round_breakdown"),
        "total_rounds": len(history),
        "average_score": round(avg_score, 1),
    }


def _empty_report(avg_score: float = 0.0) -> dict[str, Any]:
    return {
        "overall_score": avg_score,
        "performance_level": "Incomplete",
        "hiring_recommendation": "Insufficient Data",
        "hiring_reasoning": "Interview had no completed rounds.",
        "executive_summary": "No interview data available.",
        "key_strengths": [], "critical_gaps": [], "growth_areas": [],
        "technical_depth_assessment": "N/A", "communication_assessment": "N/A",
        "culture_fit_signals": [], "recommended_next_steps": [],
        "topics_to_revisit": [], "round_breakdown": [],
        "total_rounds": 0, "average_score": 0.0,
    }


# ─── Enhanced Report (Memory-Integrated) ─────────────────────────────────────

async def generate_report_with_memory(
    history: list[dict[str, Any]],
    candidate_id: str,
    session_id: str,
    behavioral_observations: list[dict[str, Any]] | None = None,
    mode: str = "real",
) -> dict[str, Any]:
    """
    Generate final report enhanced with:
    - Behavioral assessment (from BehavioralTracker)
    - Growth trajectory (from CandidateMemory)
    - Automatic persistence to MongoDB
    """
    # 1. Generate base report
    report = generate_final_report(history)

    # 2. Add behavioral assessment
    if behavioral_observations:
        try:
            from memory.behavioral_tracker import BehavioralTracker
            tracker = BehavioralTracker()
            behavioral_summary = tracker.aggregate_behaviors(behavioral_observations)
            report["behavioral_assessment"] = behavioral_summary
        except Exception as exc:
            logger.warning("[ReportAgent] Behavioral assessment failed: %s", exc)
            report["behavioral_assessment"] = {}

    # 3. Add growth context
    if candidate_id:
        try:
            from memory.candidate_memory import CandidateMemoryManager
            cmem = CandidateMemoryManager()
            growth = await cmem.get_growth_timeline(candidate_id)

            if growth:
                recent_scores = [g.get("technical_score", 0) for g in growth[-5:]]
                trend = "stable"
                if len(recent_scores) >= 3:
                    if recent_scores[-1] > recent_scores[0] + 1:
                        trend = "improving"
                    elif recent_scores[-1] < recent_scores[0] - 1:
                        trend = "declining"

                report["growth_context"] = {
                    "previous_interviews": len(growth),
                    "recent_scores": recent_scores,
                    "trend": trend,
                }
        except Exception as exc:
            logger.warning("[ReportAgent] Growth context failed: %s", exc)

    # 4. Persist via memory orchestrator
    if candidate_id and session_id:
        try:
            from memory.retrieval_orchestrator import MemoryOrchestrator
            orchestrator = MemoryOrchestrator.get_instance()
            await orchestrator.init_providers()
            await orchestrator.finalize_interview(
                session_id=session_id,
                candidate_id=candidate_id,
                history=history,
                final_report=report,
                mode=mode,
            )
        except Exception as exc:
            logger.warning("[ReportAgent] Memory persistence failed: %s", exc)

    return report

