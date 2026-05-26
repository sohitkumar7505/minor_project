"""
AI Interview Service — FastAPI HTTP API (v2)
==========================================
Powered by LangGraph + Google Gemini

Endpoints:
  GET  /health
  POST /api/analyze-repo         → GitHub repo analysis (GitHub Agent)
  POST /api/analyze-resume       → Resume parsing (Resume Agent)
  POST /api/analyze-coding       → Coding profile (Coding Agent)
  POST /api/analyze-jd           → Job description (JD Agent)
  POST /api/build-strategy       → Interview strategy (Strategy Agent)
  POST /api/start-interview      → Start LangGraph session
  POST /api/submit-answer        → Submit answer / interviewer control
  POST /api/interviewer-instruct → Inject live interviewer instruction
  GET  /api/interview-report/{id}→ Full report
  POST /api/repo-qa              → Ask about the repo
"""

import logging
import os
import uuid
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from langgraph.types import Command

from contextlib import asynccontextmanager

from agents.github_agent import analyze_github_repo, analyze_github_repo_cached
from agents.resume_agent import analyze_resume
from agents.coding_agent import analyze_coding_profile
from agents.jd_agent import analyze_job_description
from agents.strategy_agent import build_interview_strategy
from agents.report_agent import answer_repo_question
from agents.intelligence_agent import build_intelligence_profile
from db.vector_store import create_vector_store, create_qdrant_store, query_vector_store
from graph.interview_graph import build_graph, register_vector_db
from utils.embedder import get_embedding_model
from memory.retrieval_orchestrator import MemoryOrchestrator

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(application: FastAPI):
    """Initialize memory providers on startup, cleanup on shutdown."""
    logger.info("[Startup] Initializing memory architecture...")
    try:
        orchestrator = MemoryOrchestrator.get_instance()
        await orchestrator.init_providers()
        logger.info("[Startup] Memory architecture initialized")
    except Exception as exc:
        logger.warning("[Startup] Memory init partial failure (degraded mode): %s", exc)
    yield
    logger.info("[Shutdown] Closing memory providers...")
    try:
        orchestrator = MemoryOrchestrator.get_instance()
        await orchestrator.close()
    except Exception:
        pass


app = FastAPI(
    title="AI Interview Service v2",
    version="2.0.0",
    description="Multi-agent AI Interview Platform — LangGraph + Gemini",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Session stores (memory + Redis backup) ──────────────────────────────────
_repo_sessions: dict[str, dict[str, Any]] = {}
_interview_sessions: dict[str, dict[str, Any]] = {}

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
_REPO_SESSION_TTL = 7200  # 2 hours


async def _save_repo_session(session_id: str, data: dict[str, Any]) -> None:
    """Persist a repo session to Redis (excluding non-serializable vector_db)."""
    try:
        import json
        import redis.asyncio as aioredis
        r = aioredis.from_url(REDIS_URL, decode_responses=True, socket_connect_timeout=2)
        safe = {k: v for k, v in data.items() if k != "vector_db"}
        await r.setex(f"repo_session:{session_id}", _REPO_SESSION_TTL, json.dumps(safe, default=str))
        await r.aclose()
        logger.info("[Session] Saved repo session %s to Redis", session_id[:8])
    except Exception as exc:
        logger.debug("[Session] Redis save failed (ok, in-memory still works): %s", exc)


async def _load_repo_session(session_id: str) -> dict[str, Any] | None:
    """Restore a repo session from Redis if not in memory."""
    try:
        import json
        import redis.asyncio as aioredis
        r = aioredis.from_url(REDIS_URL, decode_responses=True, socket_connect_timeout=2)
        raw = await r.get(f"repo_session:{session_id}")
        await r.aclose()
        if raw:
            data = json.loads(raw)
            data["vector_db"] = None  # vector_db can't be restored, set to None
            logger.info("[Session] Restored repo session %s from Redis", session_id[:8])
            return data
    except Exception as exc:
        logger.debug("[Session] Redis restore failed: %s", exc)
    return None


# ─── Request/Response Models ──────────────────────────────────────────────────

class AnalyzeRepoRequest(BaseModel):
    repo_url: str

class AnalyzeResumeRequest(BaseModel):
    resume_text: str
    candidate_id: str = ""

class AnalyzeCodingRequest(BaseModel):
    leetcode_username: str = ""
    codeforces_username: str = ""

class AnalyzeJDRequest(BaseModel):
    jd_text: str
    job_title: str = ""

class BuildStrategyRequest(BaseModel):
    repo_session_id: str = ""
    candidate_profile: dict[str, Any] | None = None
    coding_profile: dict[str, Any] | None = None
    job_profile: dict[str, Any] | None = None
    difficulty: str = "medium"
    max_turns: int = Field(default=5, ge=1, le=20)
    interviewer_notes: str = ""  # optional free-text guidance from the interviewer

class StartInterviewRequest(BaseModel):
    repo_session_id: str
    max_turns: int = Field(default=5, ge=1, le=20)
    difficulty: str = "medium"
    candidate_profile: dict[str, Any] | None = None
    job_profile: dict[str, Any] | None = None
    strategy: dict[str, Any] | None = None

class SubmitAnswerRequest(BaseModel):
    interview_session_id: str
    action: str  # select | request | answer | followup_answer | end
    index: int | None = None
    request: str | None = None
    answer: str | None = None
    instruction: str | None = None  # interviewer instruction

class RepoQARequest(BaseModel):
    repo_session_id: str
    question: str


# ─── Health ───────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {"status": "ok", "service": "ai-interview-v2", "model": "gemini"}


# ─── Agent: Analyze GitHub Repo ──────────────────────────────────────────────

@app.post("/api/analyze-repo")
async def analyze_repo_endpoint(req: AnalyzeRepoRequest):
    """Fetch and deep-analyze a GitHub repository (cache-first)."""
    try:
        logger.info("Analyzing repo: %s", req.repo_url)

        if "github.com" not in req.repo_url:
            raise HTTPException(status_code=400, detail="Please provide a valid GitHub repository URL.")

        import time
        start_time = time.time()

        # ── Cache-first flow ──────────────────────────────────────────────
        github_report, repo_hash, cache_hit = await analyze_github_repo_cached(req.repo_url)

        session_id = str(uuid.uuid4())
        embedding_model = get_embedding_model()
        qdrant_collection = f"repo_{repo_hash[:16]}"

        if cache_hit:
            # CACHE HIT: Qdrant already has the vectors, no FAISS needed
            # Create a lightweight FAISS for backward compat (repo-qa)
            logger.info("[CACHE HIT] Repo '%s' loaded from cache in %.1fs", req.repo_url, time.time() - start_time)
            vector_db = None  # No FAISS needed — Qdrant has it

            session_data = {
                "github_report": github_report,
                "summary": github_report.get("summary", ""),
                "vector_db": vector_db,
                "repo_url": req.repo_url,
                "file_count": github_report.get("file_count", 0),
                "chunk_count": github_report.get("chunk_count", 0),
                "repo_hash": repo_hash,
                "qdrant_collection": qdrant_collection,
                "cache_hit": True,
            }
            _repo_sessions[session_id] = session_data
            await _save_repo_session(session_id, session_data)

        else:
            # CACHE MISS: Full analysis was run, chunks are in github_report
            all_chunks = github_report.pop("all_chunks", [])
            readme_text = github_report.pop("readme_text", "")

            if not all_chunks:
                raise HTTPException(status_code=400, detail="Could not extract content from this repository.")

            # Build FAISS vector store for backward compat
            vector_db = create_vector_store(all_chunks, embedding_model)
            register_vector_db(session_id, vector_db)

            logger.info("[CACHE MISS] Full analysis complete in %.1fs. session=%s files=%d",
                        time.time() - start_time, session_id, github_report.get("file_count", 0))

            session_data = {
                "github_report": github_report,
                "summary": github_report.get("summary", ""),
                "vector_db": vector_db,
                "repo_url": req.repo_url,
                "file_count": github_report.get("file_count", 0),
                "chunk_count": github_report.get("chunk_count", 0),
                "repo_hash": repo_hash,
                "qdrant_collection": qdrant_collection,
                "cache_hit": False,
            }
            _repo_sessions[session_id] = session_data
            await _save_repo_session(session_id, session_data)

        elapsed = round(time.time() - start_time, 1)
        return {
            "session_id": session_id,
            "summary": github_report.get("summary", ""),
            "github_report": github_report,
            "file_count": github_report.get("file_count", 0),
            "chunk_count": github_report.get("chunk_count", 0),
            "cache_hit": cache_hit,
            "repo_hash": repo_hash,
            "elapsed_seconds": elapsed,
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Repo analysis failed")
        raise HTTPException(status_code=500, detail=f"Repository analysis failed: {str(e)}")


# ─── Agent: Analyze Resume ────────────────────────────────────────────────────

@app.post("/api/analyze-resume")
async def analyze_resume_endpoint(req: AnalyzeResumeRequest):
    """Parse resume text using Resume Analysis Agent."""
    try:
        profile = analyze_resume(req.resume_text)
        return {"success": True, "candidate_profile": profile}
    except Exception as e:
        logger.exception("Resume analysis failed")
        raise HTTPException(status_code=500, detail=f"Resume analysis failed: {str(e)}")


# ─── Agent: Analyze Coding Profile ──────────────────────────────────────────

@app.post("/api/analyze-coding")
async def analyze_coding_endpoint(req: AnalyzeCodingRequest):
    """Fetch and analyze LeetCode/Codeforces profiles."""
    try:
        profile = analyze_coding_profile(
            leetcode_username=req.leetcode_username,
            codeforces_username=req.codeforces_username,
        )
        return {"success": True, "coding_profile": profile}
    except Exception as e:
        logger.exception("Coding profile analysis failed")
        raise HTTPException(status_code=500, detail=f"Coding analysis failed: {str(e)}")


# ─── Agent: Analyze Job Description ─────────────────────────────────────────

@app.post("/api/analyze-jd")
async def analyze_jd_endpoint(req: AnalyzeJDRequest):
    """Extract structured intelligence from a job description."""
    try:
        profile = analyze_job_description(req.jd_text, req.job_title)
        return {"success": True, "job_profile": profile}
    except Exception as e:
        logger.exception("JD analysis failed")
        raise HTTPException(status_code=500, detail=f"JD analysis failed: {str(e)}")


# ─── Agent: Build Interview Strategy ────────────────────────────────────────

@app.post("/api/build-strategy")
async def build_strategy_endpoint(req: BuildStrategyRequest):
    """Synthesize all profiles into a personalized interview strategy."""
    try:
        github_report = None
        if req.repo_session_id:
            session = _repo_sessions.get(req.repo_session_id)
            if not session:
                # Try Redis restore
                session = await _load_repo_session(req.repo_session_id)
                if session:
                    _repo_sessions[req.repo_session_id] = session
            if session:
                github_report = session.get("github_report")


        strategy = build_interview_strategy(
            candidate_profile=req.candidate_profile,
            github_report=github_report,
            coding_profile=req.coding_profile,
            job_profile=req.job_profile,
            difficulty=req.difficulty,
            max_turns=req.max_turns,
            interviewer_notes=req.interviewer_notes or "",
        )
        return {"success": True, "strategy": strategy}
    except Exception as e:
        logger.exception("Strategy building failed")
        raise HTTPException(status_code=500, detail=f"Strategy failed: {str(e)}")


# ─── Live Session Helpers (Redis-backed candidate/interviewer sync) ─────────────────

_LIVE_TTL = 10800  # 3 hours


async def _create_live_session(token: str, interview_session_id: str, max_turns: int, suggestions: list) -> None:
    """Create a Redis live session for the candidate polling link."""
    try:
        import json as _json
        import redis.asyncio as aioredis
        r = aioredis.from_url(REDIS_URL, decode_responses=True, socket_connect_timeout=2)
        data = {
            "interview_session_id": interview_session_id,
            "status": "waiting",
            "current_question": "",
            "question_index": 0,
            "candidate_answer": "",
            "evaluation": {},
            "suggestions": suggestions,
            "max_turns": max_turns,
            "turns_completed": 0,
            "history": [],
        }
        await r.setex(f"live:{token}", _LIVE_TTL, _json.dumps(data, default=str))
        await r.aclose()
        logger.info("[Live] Session created for token %s", token[:8])
    except Exception as exc:
        logger.warning("[Live] Could not create live session: %s", exc)


async def _get_live_session(token: str) -> dict | None:
    try:
        import json as _json
        import redis.asyncio as aioredis
        r = aioredis.from_url(REDIS_URL, decode_responses=True, socket_connect_timeout=2)
        raw = await r.get(f"live:{token}")
        await r.aclose()
        return _json.loads(raw) if raw else None
    except Exception as exc:
        logger.warning("[Live] get_live_session failed: %s", exc)
        return None


async def _update_live_session(token: str, updates: dict) -> None:
    try:
        import json as _json
        import redis.asyncio as aioredis
        r = aioredis.from_url(REDIS_URL, decode_responses=True, socket_connect_timeout=2)
        raw = await r.get(f"live:{token}")
        if raw:
            data = _json.loads(raw)
            data.update(updates)
            await r.setex(f"live:{token}", _LIVE_TTL, _json.dumps(data, default=str))
        await r.aclose()
    except Exception as exc:
        logger.warning("[Live] update_live_session failed: %s", exc)


# ─── LangGraph: Start Interview ───────────────────────────────────────────────────────

@app.post("/api/start-interview")
async def start_interview_endpoint(req: StartInterviewRequest):
    """Start a LangGraph interview session."""
    repo_session = _repo_sessions.get(req.repo_session_id)

    # ── Redis fallback: restore session if server restarted ───────────────
    if not repo_session:
        logger.info("[Session] Not in memory, attempting Redis restore for %s", req.repo_session_id[:8])
        repo_session = await _load_repo_session(req.repo_session_id)
        if repo_session:
            _repo_sessions[req.repo_session_id] = repo_session  # warm memory cache
        else:
            raise HTTPException(
                status_code=404,
                detail="Repository session expired. Please re-analyze the repository to start the interview."
            )


    try:
        interview_id = str(uuid.uuid4())
        vector_db = repo_session["vector_db"]
        summary = repo_session["summary"]
        github_report = repo_session.get("github_report", {})

        register_vector_db(interview_id, vector_db)

        graph = build_graph()
        config = {"configurable": {"thread_id": interview_id}}

        initial_state: dict[str, Any] = {
            "session_id": interview_id,
            "summary": summary,
            "difficulty": req.difficulty,
            "interview_history": [],
            "control_request": "same_level",
            "max_turns": req.max_turns,
            "turns_completed": 0,
            "github_report": github_report,
        }

        if req.candidate_profile:
            initial_state["candidate_profile"] = req.candidate_profile
        if req.job_profile:
            initial_state["job_profile"] = req.job_profile
        if req.strategy:
            initial_state["interview_strategy"] = req.strategy

        result = graph.invoke(initial_state, config=config)

        interrupts = result.get("__interrupt__", [])
        suggestions = []
        if interrupts:
            payload = interrupts[0].value
            suggestions = payload.get("suggestions", [])

        _interview_sessions[interview_id] = {
            "graph": graph,
            "config": config,
            "repo_session_id": req.repo_session_id,
            "turns_completed": 0,
            "history": [],
            "status": "active",
        }

        # Generate candidate token and create live session in Redis
        candidate_token = str(uuid.uuid4())
        await _create_live_session(candidate_token, interview_id, req.max_turns, suggestions)

        logger.info("Interview started. id=%s suggestions=%d candidate_token=%s",
                    interview_id, len(suggestions), candidate_token[:8])

        return {
            "interview_session_id": interview_id,
            "candidate_token": candidate_token,
            "suggestions": suggestions,
            "difficulty": req.difficulty,
            "strategy_summary": req.strategy.get("strategy_summary", "") if req.strategy else "",
            "message": "Interview started. Select a question or request a different set.",
        }

    except Exception as e:
        logger.exception("Failed to start interview")
        raise HTTPException(status_code=500, detail=f"Failed to start interview: {str(e)}")


# ─── LangGraph: Submit Answer / Control ──────────────────────────────────────

@app.post("/api/submit-answer")
async def submit_answer_endpoint(req: SubmitAnswerRequest):
    """Handle interviewer control and candidate answer submission."""
    session = _interview_sessions.get(req.interview_session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")

    if session["status"] != "active":
        raise HTTPException(status_code=400, detail="Interview session has already ended.")

    try:
        graph = session["graph"]
        config = session["config"]

        # ── End ──
        if req.action == "end":
            decision = {"action": "end"}
            result = graph.invoke(Command(resume=decision), config=config)
            session["status"] = "completed"
            final_report = result.get("final_report", {})
            return {
                "status": "completed",
                "final_report": final_report,
                "turns_completed": session["turns_completed"],
                "history": session["history"],
            }

        # ── Select question ──
        if req.action == "select":
            if req.index is None:
                raise HTTPException(status_code=400, detail="index required for 'select'")

            decision = {
                "action": "select",
                "index": req.index,
                "instruction": req.instruction or "",
            }
            result = graph.invoke(Command(resume=decision), config=config)
            interrupts = result.get("__interrupt__", [])

            if interrupts:
                payload = interrupts[0].value
                if payload.get("type") in ("candidate_answer", "followup_answer"):
                    return {
                        "status": "awaiting_answer",
                        "question": payload.get("question", ""),
                        "original_question": payload.get("original_question", ""),
                        "type": payload.get("type", "candidate_answer"),
                    }

            session["status"] = "completed"
            return {"status": "completed", "turns_completed": session["turns_completed"]}

        # ── Request new questions ──
        if req.action == "request":
            decision = {
                "action": "request",
                "request": req.request or "same_level",
                "instruction": req.instruction or "",
            }
            result = graph.invoke(Command(resume=decision), config=config)
            interrupts = result.get("__interrupt__", [])
            suggestions = []
            difficulty = "medium"
            if interrupts:
                payload = interrupts[0].value
                suggestions = payload.get("suggestions", [])
                difficulty = payload.get("difficulty", "medium")

            return {
                "status": "suggestions",
                "suggestions": suggestions,
                "difficulty": difficulty,
                "turn": result.get("turns_completed", 0) + 1,
                "max_turns": result.get("max_turns", 5),
            }

        # ── Candidate answer ──
        if req.action in ("answer", "followup_answer"):
            if not req.answer or not req.answer.strip():
                raise HTTPException(status_code=400, detail="Answer text is required.")

            result = graph.invoke(
                Command(resume={"answer": req.answer.strip()}),
                config=config,
            )

            evaluation = result.get("evaluation", {})
            turns = result.get("turns_completed", session["turns_completed"])
            session["turns_completed"] = turns

            session["history"].append({
                "question": result.get("selected_question", ""),
                "answer": req.answer.strip(),
                "evaluation": evaluation,
            })

            interrupts = result.get("__interrupt__", [])

            # Follow-up question injected
            if interrupts:
                payload = interrupts[0].value
                payload_type = payload.get("type", "")

                if payload_type == "followup_answer":
                    return {
                        "status": "follow_up",
                        "evaluation": evaluation,
                        "follow_up_question": payload.get("question", ""),
                        "original_question": payload.get("original_question", ""),
                        "turns_completed": turns,
                    }

                if payload_type == "interviewer_control":
                    return {
                        "status": "next_round",
                        "evaluation": evaluation,
                        "suggestions": payload.get("suggestions", []),
                        "difficulty": payload.get("difficulty", "medium"),
                        "turns_completed": turns,
                        "max_turns": payload.get("max_turns", 5),
                    }

            # Interview completed
            session["status"] = "completed"
            final_report = result.get("final_report", {})
            return {
                "status": "completed",
                "evaluation": evaluation,
                "final_report": final_report,
                "turns_completed": turns,
                "history": session["history"],
            }

        # ── Interviewer instruction (live) ──
        if req.action == "instruct":
            decision = {
                "action": "request",
                "request": "same_level",
                "instruction": req.instruction or "",
            }
            result = graph.invoke(Command(resume=decision), config=config)
            interrupts = result.get("__interrupt__", [])
            suggestions = []
            if interrupts:
                suggestions = interrupts[0].value.get("suggestions", [])

            return {
                "status": "instruction_applied",
                "suggestions": suggestions,
                "message": f"Instruction applied: {req.instruction}",
            }

        raise HTTPException(status_code=400, detail=f"Invalid action: {req.action}")

    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Error in submit-answer")
        raise HTTPException(status_code=500, detail=f"Interview error: {str(e)}")


# ─── Live Interview: Two-Role Endpoints ───────────────────────────────────────────────

class SendQuestionRequest(BaseModel):
    candidate_token: str
    question: str
    question_index: int = 0

class CandidateAnswerRequest(BaseModel):
    candidate_token: str
    answer: str


@app.post("/api/live/send-question")
async def live_send_question(req: SendQuestionRequest):
    """Interviewer pushes a chosen question to the candidate screen."""
    session = await _get_live_session(req.candidate_token)
    if not session:
        raise HTTPException(status_code=404, detail="Live session not found or expired.")
    await _update_live_session(req.candidate_token, {
        "status": "question_sent",
        "current_question": req.question,
        "question_index": req.question_index,
        "candidate_answer": "",
        "evaluation": {},
    })
    logger.info("[Live] Question sent to candidate token %s", req.candidate_token[:8])
    return {"success": True, "question": req.question}


@app.get("/api/live/{token}")
async def live_get_state(token: str):
    """Candidate polls to get the current question."""
    session = await _get_live_session(token)
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found or expired.")
    return {
        "status": session["status"],
        "current_question": session.get("current_question", ""),
        "question_index": session.get("question_index", 0),
        "max_turns": session.get("max_turns", 5),
        "turns_completed": session.get("turns_completed", 0),
    }


@app.get("/api/live/{token}/status")
async def live_get_status(token: str):
    """Interviewer polls to get candidate answer + evaluation."""
    session = await _get_live_session(token)
    if not session:
        raise HTTPException(status_code=404, detail="Live session not found.")
    return {
        "status": session["status"],
        "candidate_answer": session.get("candidate_answer", ""),
        "evaluation": session.get("evaluation", {}),
        "suggestions": session.get("suggestions", []),
        "turns_completed": session.get("turns_completed", 0),
        "max_turns": session.get("max_turns", 5),
        "history": session.get("history", []),
    }


@app.post("/api/live/answer")
async def live_submit_answer(req: CandidateAnswerRequest):
    """Candidate submits their answer — triggers LangGraph evaluation."""
    session = await _get_live_session(req.candidate_token)
    if not session:
        raise HTTPException(status_code=404, detail="Live session not found.")

    current_question = session.get("current_question", "")
    interview_session_id = session["interview_session_id"]

    # Mark evaluating immediately so interviewer sees the answer
    await _update_live_session(req.candidate_token, {
        "status": "evaluating",
        "candidate_answer": req.answer,
    })

    try:
        graph_session = _interview_sessions.get(interview_session_id)
        evaluation: dict[str, Any] = {}
        suggestions: list = []
        turns_completed = session.get("turns_completed", 0)

        if graph_session and graph_session.get("status") == "active":
            graph = graph_session["graph"]
            config = graph_session["config"]

            result = graph.invoke(
                Command(resume={"answer": req.answer.strip()}),
                config=config,
            )
            evaluation = result.get("evaluation", {})
            turns_completed = result.get("turns_completed", turns_completed + 1)
            graph_session["turns_completed"] = turns_completed

            interrupts = result.get("__interrupt__", [])
            if interrupts:
                payload = interrupts[0].value
                suggestions = payload.get("suggestions", [])

            if result.get("final_report"):
                graph_session["status"] = "completed"

            graph_session["history"].append({
                "question": current_question,
                "answer": req.answer.strip(),
                "evaluation": evaluation,
            })

        history = session.get("history", [])
        history.append({"question": current_question, "answer": req.answer, "evaluation": evaluation})

        await _update_live_session(req.candidate_token, {
            "status": "waiting",
            "evaluation": evaluation,
            "suggestions": suggestions,
            "turns_completed": turns_completed,
            "history": history,
        })

        logger.info("[Live] Answer evaluated for token %s score=%s",
                    req.candidate_token[:8], evaluation.get("score", "?"))
        return {"success": True, "message": "Answer submitted and evaluated."}

    except Exception as e:
        logger.exception("[Live] Error evaluating candidate answer")
        await _update_live_session(req.candidate_token, {"status": "waiting"})
        raise HTTPException(status_code=500, detail=f"Evaluation failed: {str(e)}")


# ─── Get Interview Report ─────────────────────────────────────────────────────

@app.get("/api/interview-report/{session_id}")
async def get_interview_report(session_id: str):
    session = _interview_sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")

    return {
        "session_id": session_id,
        "status": session["status"],
        "turns_completed": session["turns_completed"],
        "history": session["history"],
    }


# ─── Repo Q&A ─────────────────────────────────────────────────────────────────

@app.post("/api/repo-qa")
async def repo_qa_endpoint(req: RepoQARequest):
    repo_session = _repo_sessions.get(req.repo_session_id)
    if not repo_session:
        raise HTTPException(status_code=404, detail="Repository session not found.")

    try:
        vector_db = repo_session["vector_db"]
        docs = query_vector_store(vector_db, req.question)
        context = "\n\n".join([doc.page_content for doc in docs])
        answer = answer_repo_question(context, req.question)
        return {"question": req.question, "answer": answer}
    except Exception as e:
        logger.exception("Repo Q&A failed")
        raise HTTPException(status_code=500, detail=f"Q&A failed: {str(e)}")


# ─── Memory Architecture Endpoints ──────────────────────────────────────────

class BuildIntelligenceRequest(BaseModel):
    candidate_id: str
    candidate_profile: dict[str, Any] | None = None
    github_report: dict[str, Any] | None = None
    coding_profile: dict[str, Any] | None = None


class ScrapeProfilesRequest(BaseModel):
    candidate_id: str
    github_url: str = ""
    leetcode_username: str = ""
    codeforces_username: str = ""


@app.get("/api/memory-health")
async def memory_health():
    """Check memory subsystem health."""
    orchestrator = MemoryOrchestrator.get_instance()
    redis_ok = False
    qdrant_ok = False
    mongo_ok = False

    try:
        redis_ok = await orchestrator._redis.ping() if orchestrator._redis else False
    except Exception:
        pass

    try:
        qdrant_ok = orchestrator._qdrant._available if orchestrator._qdrant else False
    except Exception:
        pass

    try:
        from db.mongo_client import get_db
        db = await get_db()
        mongo_ok = db is not None
    except Exception:
        pass

    return {
        "redis": "ok" if redis_ok else "degraded",
        "qdrant": "ok" if qdrant_ok else "degraded",
        "mongodb": "ok" if mongo_ok else "degraded",
        "overall": "ok" if all([redis_ok, qdrant_ok, mongo_ok]) else "degraded",
    }


@app.post("/api/build-intelligence")
async def build_intelligence_endpoint(req: BuildIntelligenceRequest):
    """Build a unified intelligence profile for a candidate."""
    try:
        orchestrator = MemoryOrchestrator.get_instance()
        await orchestrator.init_providers()

        # Load existing interview history
        history = await orchestrator.mongo.get_interview_history(
            req.candidate_id, limit=20
        )

        intelligence = build_intelligence_profile(
            candidate_profile=req.candidate_profile,
            github_report=req.github_report,
            coding_profile=req.coding_profile,
            interview_history=history,
        )

        # Save to candidate memory
        await orchestrator.mongo.upsert_candidate_memory(
            req.candidate_id,
            {"intelligence_profile": intelligence},
        )

        return {"success": True, "intelligence": intelligence}

    except Exception as e:
        logger.exception("Intelligence build failed")
        raise HTTPException(status_code=500, detail=f"Intelligence build failed: {str(e)}")


@app.post("/api/scrape-profiles")
async def scrape_profiles_endpoint(req: ScrapeProfilesRequest):
    """Scrape candidate profiles from GitHub, LeetCode, Codeforces."""
    try:
        from services.scraper_service import scrape_candidate_profiles

        results = await scrape_candidate_profiles(
            github_url=req.github_url,
            leetcode_username=req.leetcode_username,
            codeforces_username=req.codeforces_username,
        )

        return {"success": True, "profiles": results}

    except Exception as e:
        logger.exception("Profile scraping failed")
        raise HTTPException(status_code=500, detail=f"Scraping failed: {str(e)}")


@app.get("/api/coaching/{candidate_id}")
async def get_coaching_endpoint(candidate_id: str):
    """Get personalized coaching recommendations for a candidate."""
    try:
        orchestrator = MemoryOrchestrator.get_instance()
        await orchestrator.init_providers()

        recommendations = await orchestrator.candidate.generate_coaching_recommendations(
            candidate_id
        )
        return {"success": True, "coaching": recommendations}

    except Exception as e:
        logger.exception("Coaching generation failed")
        raise HTTPException(status_code=500, detail=f"Coaching failed: {str(e)}")


@app.get("/api/candidate-intelligence/{candidate_id}")
async def get_candidate_intelligence_endpoint(candidate_id: str):
    """Get the stored intelligence profile for a candidate."""
    try:
        orchestrator = MemoryOrchestrator.get_instance()
        await orchestrator.init_providers()

        intelligence = await orchestrator.candidate.load_candidate_intelligence(
            candidate_id
        )
        return {"success": True, "intelligence": intelligence}

    except Exception as e:
        logger.exception("Intelligence retrieval failed")
        raise HTTPException(status_code=500, detail=f"Retrieval failed: {str(e)}")


# ─── Main ─────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("AI_SERVICE_PORT", "8001"))
    logger.info("Starting AI Interview Service v2 on port %d", port)
    uvicorn.run(app, host="0.0.0.0", port=port)
