"""
Shared LangGraph state schema.

InterviewState is the single TypedDict that flows through every node.
All agents read from and write to this object.
LangGraph's MemorySaver checkpoints it between interrupts automatically.
"""

from __future__ import annotations

from typing import Any, TypedDict


class CandidateProfile(TypedDict, total=False):
    """Structured output from the Resume Analysis Agent."""
    name: str
    email: str
    phone: str
    location: str
    technical_skills: list[str]
    soft_skills: list[str]
    experience_level: str          # Fresher | Junior | Mid | Senior
    years_of_experience: float
    education: list[dict[str, Any]]
    work_experience: list[dict[str, Any]]
    projects: list[dict[str, Any]]
    weak_areas: list[str]
    strong_areas: list[str]
    raw_text: str
    summary: str                   # AI-generated candidate summary


class GitHubReport(TypedDict, total=False):
    """Structured output from the GitHub Analysis Agent."""
    repo_url: str
    repo_name: str
    tech_stack: list[str]
    architecture_style: str
    key_modules: list[str]
    readme_quality: str            # poor | average | good | excellent
    complexity_level: str          # low | medium | high
    code_quality_signals: list[str]
    project_ownership_signals: list[str]
    notable_patterns: list[str]
    estimated_skill_level: str
    interview_topics: list[str]    # specific topics to probe
    summary: str
    file_count: int
    chunk_count: int
    vector_db: Any                 # FAISS vector store (not serialized)
    context_cache: dict[str, str]  # query → retrieved context cache


class CodingProfile(TypedDict, total=False):
    """Structured output from the Coding Profile Agent."""
    leetcode_username: str
    leetcode_stats: dict[str, Any]
    codeforces_username: str
    codeforces_stats: dict[str, Any]
    dsa_level: str                 # beginner | intermediate | advanced | expert
    strong_topics: list[str]
    weak_topics: list[str]
    problem_count: int
    summary: str


class JobProfile(TypedDict, total=False):
    """Structured output from the JD Analysis Agent."""
    job_title: str
    required_skills: list[str]
    preferred_skills: list[str]
    experience_required: str
    focus_areas: list[str]
    hiring_priorities: list[str]
    interview_themes: list[str]
    difficulty_recommendation: str
    summary: str


class InterviewStrategy(TypedDict, total=False):
    """Structured output from the Strategy Agent."""
    roadmap: list[dict[str, Any]]  # ordered interview phases
    topic_priority: list[str]
    difficulty_plan: list[str]     # easy → medium → hard progression
    skill_focus: list[str]
    behavioral_topics: list[str]
    technical_topics: list[str]
    estimated_duration_mins: int


class QuestionItem(TypedDict, total=False):
    """A single interview question with metadata."""
    id: str
    question: str
    category: str      # technical | behavioral | system_design | debugging | coding | project
    difficulty: str    # easy | medium | hard
    focus_concepts: list[str]
    source: str        # github | resume | jd | coding_profile | strategy | follow_up
    context: str       # retrieved code context if applicable


class EvaluationResult(TypedDict, total=False):
    """Structured output from the Evaluation Agent."""
    score: int                     # 0-10
    strengths: list[str]
    weaknesses: list[str]
    missing_concepts: list[str]
    communication_feedback: str
    technical_depth: str           # surface | adequate | deep | expert
    confidence_level: str          # low | medium | high
    follow_up_needed: bool
    follow_up_topics: list[str]
    final_verdict: str             # Beginner | Intermediate | Strong


class InterviewState(TypedDict, total=False):
    """
    The single shared state flowing through the entire LangGraph.
    Every agent reads and writes to this dict.
    """

    # ── Session identity ──────────────────────────────────────────
    session_id: str
    candidate_id: str
    job_id: str
    mode: str                      # github | resume | full | quick

    # ── Pre-interview context (populated by analysis agents) ──────
    candidate_profile: CandidateProfile
    github_report: GitHubReport
    coding_profile: CodingProfile
    job_profile: JobProfile
    interview_strategy: InterviewStrategy

    # ── Core context passed to question/evaluation agents ─────────
    summary: str                   # repo/resume summary used for grounding
    difficulty: str                # easy | medium | hard
    max_turns: int
    turns_completed: int
    stop_interview: bool

    # ── Live question state ───────────────────────────────────────
    question_suggestions: list[QuestionItem]
    selected_question: str
    selected_context: str
    current_answer: str
    evaluation: EvaluationResult

    # ── Memory & history ─────────────────────────────────────────
    interview_history: list[dict[str, Any]]
    asked_question_ids: list[str]
    conversation_history: list[dict[str, str]]  # [{role, content}]
    detected_weaknesses: list[str]
    detected_strengths: list[str]

    # ── Interviewer control (human-in-the-loop) ──────────────────
    interviewer_instruction: str   # latest instruction from human interviewer
    instruction_history: list[str]
    focus_topic: str               # forced topic change
    focus_areas: list[str]         # weakness-derived focus areas

    # ── Flow control ─────────────────────────────────────────────
    control_action: str            # select | regenerate | end | follow_up
    control_request: str           # easier | harder | system_design | debugging | same_level
    next_node: str                 # explicit routing hint

    # ── Report ───────────────────────────────────────────────────
    final_report: dict[str, Any]

    # ── Internal caches ──────────────────────────────────────────
    context_cache: dict[str, str]
    errors: list[str]

    # ── Memory Architecture (NEW) ────────────────────────────────
    # Multi-layer memory references
    short_term_memory: dict[str, Any]   # Redis session snapshot
    long_term_memory: dict[str, Any]    # Candidate intelligence from MongoDB
    candidate_intelligence: dict[str, Any]  # Synthesized intelligence profile

    # Repository context (cached)
    repo_cache_hit: bool               # Whether repo was loaded from cache
    repo_hash: str                     # For Qdrant collection lookup
    qdrant_collection: str             # Qdrant collection name for this repo

    # Candidate behavior tracking
    candidate_behavior: dict[str, Any]      # Behavioral observations
    communication_metrics: dict[str, Any]   # Communication tracking
    behavioral_observations: list[dict[str, Any]]  # Per-turn observations
    confidence_score: float            # Running confidence estimate (0-10)
    interview_depth_score: float       # How deep we've probed (0-1)

    # Adaptive interview flow (replaces fixed max_turns)
    end_interview: bool                # Dynamic end signal
    end_reason: str                    # Why interview ended
    signal_strength: float             # 0-1: how much useful signal collected
    active_topic: str                  # Current focus topic

    # Interview mode
    interview_mode: str                # "real" | "mock"
