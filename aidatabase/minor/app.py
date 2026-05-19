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

from agents.github_agent import analyze_github_repo
from agents.resume_agent import analyze_resume
from agents.coding_agent import analyze_coding_profile
from agents.jd_agent import analyze_job_description
from agents.strategy_agent import build_interview_strategy
from agents.report_agent import answer_repo_question
from db.vector_store import create_vector_store, query_vector_store
from graph.interview_graph import build_graph, register_vector_db
from utils.embedder import get_embedding_model

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="AI Interview Service v2",
    version="2.0.0",
    description="Multi-agent AI Interview Platform — LangGraph + Gemini",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── In-memory session stores ─────────────────────────────────────────────────
_repo_sessions: dict[str, dict[str, Any]] = {}
_interview_sessions: dict[str, dict[str, Any]] = {}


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
    """Fetch and deep-analyze a GitHub repository."""
    try:
        logger.info("Analyzing repo: %s", req.repo_url)

        if "github.com" not in req.repo_url:
            raise HTTPException(status_code=400, detail="Please provide a valid GitHub repository URL.")

        # Run GitHub Agent (fetches + analyzes + summarizes)
        github_report = analyze_github_repo(req.repo_url)

        all_chunks = github_report.pop("all_chunks", [])
        readme_text = github_report.pop("readme_text", "")

        if not all_chunks:
            raise HTTPException(status_code=400, detail="Could not extract content from this repository.")

        # Build vector store (Gemini embeddings)
        embedding_model = get_embedding_model()
        vector_db = create_vector_store(all_chunks, embedding_model)

        session_id = str(uuid.uuid4())
        register_vector_db(session_id, vector_db)

        _repo_sessions[session_id] = {
            "github_report": github_report,
            "summary": github_report.get("summary", ""),
            "vector_db": vector_db,
            "repo_url": req.repo_url,
            "file_count": github_report.get("file_count", 0),
            "chunk_count": github_report.get("chunk_count", 0),
        }

        logger.info("Repo analysis complete. session=%s files=%d", session_id, github_report.get("file_count", 0))

        return {
            "session_id": session_id,
            "summary": github_report.get("summary", ""),
            "github_report": github_report,
            "file_count": github_report.get("file_count", 0),
            "chunk_count": github_report.get("chunk_count", 0),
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
            if session:
                github_report = session.get("github_report")

        strategy = build_interview_strategy(
            candidate_profile=req.candidate_profile,
            github_report=github_report,
            coding_profile=req.coding_profile,
            job_profile=req.job_profile,
            difficulty=req.difficulty,
            max_turns=req.max_turns,
        )
        return {"success": True, "strategy": strategy}
    except Exception as e:
        logger.exception("Strategy building failed")
        raise HTTPException(status_code=500, detail=f"Strategy failed: {str(e)}")


# ─── LangGraph: Start Interview ──────────────────────────────────────────────

@app.post("/api/start-interview")
async def start_interview_endpoint(req: StartInterviewRequest):
    """Start a LangGraph interview session."""
    repo_session = _repo_sessions.get(req.repo_session_id)
    if not repo_session:
        raise HTTPException(status_code=404, detail="Repository session not found. Analyze a repo first.")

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

        logger.info("Interview started. id=%s suggestions=%d", interview_id, len(suggestions))

        return {
            "interview_session_id": interview_id,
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


# ─── Main ─────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("AI_SERVICE_PORT", "8001"))
    logger.info("Starting AI Interview Service v2 on port %d", port)
    uvicorn.run(app, host="0.0.0.0", port=port)
