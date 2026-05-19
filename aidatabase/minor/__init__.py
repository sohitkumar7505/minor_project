"""
AI Interview Platform — Complete LangGraph Multi-Agent System
=============================================================
Python 3.11+ | FastAPI | LangGraph | Google Gemini

Architecture:
  10 specialized agents connected through a LangGraph StateGraph.
  Each agent is a pure node function operating on shared InterviewState.

Agents:
  1. resume_analysis_agent      — parse resume, extract skills/experience
  2. github_analysis_agent      — deep repo analysis: stack, quality, ownership
  3. coding_profile_agent       — LeetCode/CP profile analysis
  4. jd_analysis_agent          — job description intelligence
  5. strategy_agent             — interview roadmap + question plan
  6. question_generator_agent   — adaptive question generation
  7. followup_agent             — dynamic follow-up based on answers
  8. evaluation_agent           — real-time scoring + weakness detection
  9. memory_agent               — conversation memory + repetition prevention
  10. orchestrator_agent        — routes between all agents, manages flow

Flow:
  Pre-interview: Resume → GitHub → Coding → JD → Strategy
  Live-interview: orchestrator ↔ question_generator ↔ evaluator ↔ followup ↔ memory
  Human-in-loop: interviewer instructions update state mid-graph
"""
