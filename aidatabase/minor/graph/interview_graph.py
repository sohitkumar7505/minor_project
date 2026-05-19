"""
Main LangGraph Interview Orchestrator
======================================
10-agent multi-step stateful graph with:
  - Human-in-the-loop control at each question selection
  - Adaptive routing based on evaluation scores
  - Follow-up question injection
  - Memory persistence via MemorySaver checkpointing
  - Interviewer instruction handling

Graph Flow:
  ┌─────────────────────────────────────────────────────────────────┐
  │                         ENTRY                                    │
  │                    repo_init_node                                │
  │                         │                                        │
  │                  question_generator_node                         │
  │                         │                                        │
  │               [INTERRUPT] interviewer_control_node               │
  │                    ┌────┴─────┐                                  │
  │              select        request/end                           │
  │                │                │                                │
  │      [INTERRUPT] answer_evaluator_node                           │
  │                │                                                 │
  │         followup_decision_node                                   │
  │           ┌────┴──────────┐                                      │
  │       follow_up       next_round                                 │
  │           │               │                                      │
  │    [INTERRUPT]      question_generator_node ──→ END              │
  │  followup_evaluator_node                                         │
  │           │                                                      │
  │    report_node ──→ END                                           │
  └─────────────────────────────────────────────────────────────────┘
"""

from __future__ import annotations

import logging
from typing import Any

from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, StateGraph
from langgraph.types import interrupt

from agents.evaluator import evaluate_answer
from agents.followup_generator import (
    control_request_from_score,
    extract_focus_areas,
    generate_followup_question,
    next_difficulty_from_score,
)
from agents.question_generator import generate_questions
from agents.report_agent import generate_final_report
from graph.state import InterviewState
from utils.interview_memory import load_interview_history, save_interview_history
from utils.retriever import retrieve_context

logger = logging.getLogger(__name__)

# ─── Global Vector DB Registry ────────────────────────────────────────────────
# Maps session_id → FAISS vector_db (not serializable, lives in-process)
_VECTOR_DB_REGISTRY: dict[str, Any] = {}


def register_vector_db(session_id: str, vector_db: Any) -> None:
    _VECTOR_DB_REGISTRY[session_id] = vector_db


def _get_vector_db(session_id: str) -> Any | None:
    return _VECTOR_DB_REGISTRY.get(session_id)


def _get_cached_context(state: InterviewState, query: str, k: int = 4) -> str:
    """Retrieve context with caching to avoid redundant vector DB queries."""
    cache = state.get("context_cache") or {}
    if query in cache:
        return cache[query]

    session_id = state.get("session_id", "default")
    vector_db = _get_vector_db(session_id)

    if vector_db is None:
        return state.get("summary", "")

    context = retrieve_context(vector_db, query, k=k)
    cache[query] = context
    state["context_cache"] = cache
    return context


# ─── Node 1: Initialization ───────────────────────────────────────────────────

def repo_init_node(state: InterviewState) -> InterviewState:
    """Initialize session: load memory, set defaults."""
    logger.info("[Orchestrator] repo_init_node — session=%s", state.get("session_id"))

    # Set defaults
    state.setdefault("difficulty", "medium")
    state.setdefault("focus_areas", [])
    state.setdefault("context_cache", {})
    state.setdefault("turns_completed", 0)
    state.setdefault("max_turns", 5)
    state.setdefault("stop_interview", False)
    state.setdefault("control_request", "same_level")
    state.setdefault("interviewer_instruction", "")
    state.setdefault("instruction_history", [])
    state.setdefault("detected_weaknesses", [])
    state.setdefault("detected_strengths", [])
    state.setdefault("conversation_history", [])
    state.setdefault("asked_question_ids", [])

    # Load persistent memory
    session_id = state.get("session_id", "default")
    if not state.get("interview_history"):
        state["interview_history"] = load_interview_history(session_id)

    logger.info(
        "[Orchestrator] Initialized. history=%d turns=%d/%d",
        len(state.get("interview_history", [])),
        state.get("turns_completed", 0),
        state.get("max_turns", 5),
    )
    return state


# ─── Node 2: Question Generator ──────────────────────────────────────────────

def question_generator_node(state: InterviewState) -> InterviewState:
    """Generate adaptive question suggestions using all available context."""
    logger.info(
        "[Orchestrator] question_generator_node — turn=%d/%d difficulty=%s",
        state.get("turns_completed", 0) + 1,
        state.get("max_turns", 5),
        state.get("difficulty", "medium"),
    )

    control_request = state.get("control_request", "same_level")
    focus_areas = state.get("focus_areas", [])
    interviewer_instruction = state.get("interviewer_instruction", "")

    # Build context query
    query_parts = ["key repository logic and implementation patterns"]
    if control_request in {"system_design", "debugging"}:
        query_parts.append(control_request)
    if focus_areas:
        query_parts.append(" ".join(focus_areas[:2]))
    if interviewer_instruction:
        query_parts.append(interviewer_instruction[:100])

    context = _get_cached_context(state, " | ".join(query_parts))

    suggestions = generate_questions(
        summary=state.get("summary", ""),
        context=context,
        difficulty=state.get("difficulty", "medium"),
        history=state.get("interview_history", []),
        control_request=control_request,
        focus_areas=focus_areas,
        interviewer_instruction=interviewer_instruction,
        candidate_profile=state.get("candidate_profile"),
        job_profile=state.get("job_profile"),
        github_report=state.get("github_report"),
        strategy=state.get("interview_strategy"),
        turn_number=state.get("turns_completed", 0) + 1,
        max_turns=state.get("max_turns", 5),
    )

    # Attach context to each suggestion
    for s in suggestions:
        s["context"] = context

    state["question_suggestions"] = suggestions
    state["control_action"] = "awaiting_selection"

    # Reset instruction after it's been consumed
    if interviewer_instruction:
        history = state.get("instruction_history", [])
        history.append(interviewer_instruction)
        state["instruction_history"] = history
        state["interviewer_instruction"] = ""

    return state


# ─── Node 3: Interviewer Control (Human-in-the-Loop) ─────────────────────────

def interviewer_control_node(state: InterviewState) -> InterviewState:
    """
    INTERRUPT — waits for human interviewer to:
      (a) select a question by index
      (b) request different questions (easier/harder/system_design/etc.)
      (c) give a custom instruction
      (d) end the interview
    """
    logger.info("[Orchestrator] interviewer_control_node — INTERRUPT")

    decision = interrupt(
        {
            "type": "interviewer_control",
            "difficulty": state.get("difficulty", "medium"),
            "turn": state.get("turns_completed", 0) + 1,
            "max_turns": state.get("max_turns", 5),
            "suggestions": [
                {
                    "id": q.get("id", ""),
                    "question": q.get("question", ""),
                    "category": q.get("category", "technical"),
                    "difficulty": q.get("difficulty", state.get("difficulty", "medium")),
                    "focus_concepts": q.get("focus_concepts", []),
                    "source": q.get("source", "ai_generated"),
                }
                for q in state.get("question_suggestions", [])
            ],
            "strategy_summary": state.get("interview_strategy", {}).get("strategy_summary", "") if state.get("interview_strategy") else "",
        }
    )

    action = str(decision.get("action", "request")).strip().lower()

    # ── End interview ──
    if action == "end":
        state["control_action"] = "end"
        state["stop_interview"] = True
        return state

    # ── Handle custom interviewer instruction ──
    custom_instruction = str(decision.get("instruction", "")).strip()
    if custom_instruction:
        state["interviewer_instruction"] = custom_instruction
        logger.info("[Orchestrator] Interviewer instruction received: %s", custom_instruction)

    # ── Select a question ──
    if action == "select":
        try:
            idx = int(decision.get("index", -1))
        except (TypeError, ValueError):
            idx = -1

        suggestions = state.get("question_suggestions", [])
        if 0 <= idx < len(suggestions):
            selected = suggestions[idx]
            state["selected_question"] = selected.get("question", "")
            state["selected_context"] = selected.get("context", "")
            state["control_action"] = "select"

            # Track asked question
            asked = state.get("asked_question_ids", [])
            qid = selected.get("id", "")
            if qid:
                asked.append(qid)
            state["asked_question_ids"] = asked

            logger.info("[Orchestrator] Question selected: %s", state["selected_question"][:60])
            return state

        # Invalid index — regenerate
        state["control_action"] = "regenerate"
        state["control_request"] = "same_level"
        return state

    # ── Request different questions ──
    request = str(decision.get("request", "same_level")).strip().lower().replace(" ", "_")
    allowed = {"harder", "easier", "system_design", "debugging", "behavioral", "same_level"}
    state["control_request"] = request if request in allowed else "same_level"
    state["control_action"] = "regenerate"

    logger.info("[Orchestrator] New question set requested: %s", state["control_request"])
    return state


# ─── Node 4: Answer Evaluator ─────────────────────────────────────────────────

def answer_evaluator_node(state: InterviewState) -> InterviewState:
    """
    INTERRUPT — waits for candidate's answer, then evaluates it.
    """
    logger.info("[Orchestrator] answer_evaluator_node — INTERRUPT")

    answer_payload = interrupt(
        {
            "type": "candidate_answer",
            "question": state.get("selected_question", ""),
            "context_hint": "Submit the candidate's answer.",
        }
    )

    answer = str(answer_payload.get("answer", "")).strip()
    state["current_answer"] = answer

    # Add to conversation history
    conv = state.get("conversation_history", [])
    conv.append({"role": "interviewer", "content": state.get("selected_question", "")})
    conv.append({"role": "candidate", "content": answer})
    state["conversation_history"] = conv

    # Evaluate
    evaluation = evaluate_answer(
        question=state.get("selected_question", ""),
        answer=answer,
        context=state.get("selected_context", ""),
        repo_summary=state.get("summary", ""),
        history=state.get("interview_history", []),
        candidate_profile=state.get("candidate_profile"),
        job_profile=state.get("job_profile"),
    )

    state["evaluation"] = evaluation
    logger.info(
        "[Orchestrator] Evaluation: score=%s verdict=%s depth=%s",
        evaluation.get("score"),
        evaluation.get("final_verdict"),
        evaluation.get("technical_depth"),
    )

    return state


# ─── Node 5: Follow-Up Decision ──────────────────────────────────────────────

def followup_decision_node(state: InterviewState) -> InterviewState:
    """
    Decide whether to inject a follow-up question or proceed to next round.
    Updates interview history, difficulty, and focus areas.
    """
    logger.info("[Orchestrator] followup_decision_node")

    evaluation = state.get("evaluation", {})
    score = int(evaluation.get("score", 5))
    current_difficulty = state.get("difficulty", "medium")

    # Adaptive difficulty and control request
    state["difficulty"] = next_difficulty_from_score(score, current_difficulty)
    state["control_request"] = control_request_from_score(score)
    state["focus_areas"] = extract_focus_areas(evaluation)

    # Track weaknesses and strengths
    weaknesses = state.get("detected_weaknesses", [])
    weaknesses.extend(evaluation.get("weaknesses", [])[:2])
    state["detected_weaknesses"] = list(dict.fromkeys(weaknesses))[:10]

    strengths = state.get("detected_strengths", [])
    strengths.extend(evaluation.get("strengths", [])[:2])
    state["detected_strengths"] = list(dict.fromkeys(strengths))[:10]

    # Save to interview history
    history_entry = {
        "question": state.get("selected_question", ""),
        "answer": state.get("current_answer", ""),
        "score": score,
        "weakness": evaluation.get("weaknesses", [""])[0] if evaluation.get("weaknesses") else "",
        "strengths": evaluation.get("strengths", []),
        "verdict": evaluation.get("final_verdict", ""),
        "technical_depth": evaluation.get("technical_depth", ""),
    }
    history = state.get("interview_history", [])
    history.append(history_entry)
    state["interview_history"] = history

    # Persist to disk
    save_interview_history(state.get("session_id", "default"), history)

    # Increment turns
    turns = int(state.get("turns_completed", 0)) + 1
    state["turns_completed"] = turns
    state["stop_interview"] = turns >= int(state.get("max_turns", 5))

    # Decide follow-up injection
    should_followup = (
        evaluation.get("follow_up_needed", False)
        and score < 9
        and evaluation.get("missing_concepts")
        and not state.get("stop_interview", False)
    )

    if should_followup:
        followup = generate_followup_question(
            question=state.get("selected_question", ""),
            answer=state.get("current_answer", ""),
            evaluation=evaluation,
            summary=state.get("summary", ""),
            context=state.get("selected_context", ""),
            history=state.get("interview_history", []),
        )
        if followup:
            state["question_suggestions"] = [followup]
            state["control_action"] = "follow_up"
            logger.info("[Orchestrator] Follow-up injected: %s", followup.get("question", "")[:60])
            return state

    state["control_action"] = "next_round"
    logger.info(
        "[Orchestrator] Round %d complete. stop=%s next_difficulty=%s",
        turns, state.get("stop_interview"), state.get("difficulty"),
    )
    return state


# ─── Node 6: Follow-Up Evaluator ─────────────────────────────────────────────

def followup_evaluator_node(state: InterviewState) -> InterviewState:
    """
    INTERRUPT — waits for candidate's follow-up answer, then evaluates it.
    After evaluation, routes to next round (no nested follow-ups).
    """
    logger.info("[Orchestrator] followup_evaluator_node — INTERRUPT")

    followup_q = state.get("question_suggestions", [{}])[0].get("question", "")

    answer_payload = interrupt(
        {
            "type": "followup_answer",
            "question": followup_q,
            "original_question": state.get("selected_question", ""),
        }
    )

    followup_answer = str(answer_payload.get("answer", "")).strip()

    # Evaluate follow-up (counts toward history but not as a full turn)
    followup_eval = evaluate_answer(
        question=followup_q,
        answer=followup_answer,
        context=state.get("selected_context", ""),
        repo_summary=state.get("summary", ""),
        history=state.get("interview_history", []),
        candidate_profile=state.get("candidate_profile"),
    )

    # Append to history as sub-entry
    history = state.get("interview_history", [])
    history.append({
        "question": f"[Follow-up] {followup_q}",
        "answer": followup_answer,
        "score": followup_eval.get("score", 0),
        "weakness": followup_eval.get("weaknesses", [""])[0] if followup_eval.get("weaknesses") else "",
        "verdict": followup_eval.get("final_verdict", ""),
        "technical_depth": followup_eval.get("technical_depth", ""),
        "is_followup": True,
    })
    state["interview_history"] = history
    save_interview_history(state.get("session_id", "default"), history)

    state["control_action"] = "next_round"
    return state


# ─── Node 7: Report Generator ────────────────────────────────────────────────

def report_node(state: InterviewState) -> InterviewState:
    """Generate the final comprehensive interview report."""
    logger.info("[Orchestrator] report_node — generating final report")

    report = generate_final_report(
        history=state.get("interview_history", []),
        candidate_profile=state.get("candidate_profile"),
        github_report=state.get("github_report"),
        job_profile=state.get("job_profile"),
        strategy=state.get("interview_strategy"),
    )

    state["final_report"] = report
    state["status"] = "completed"
    logger.info(
        "[Orchestrator] Report generated. Score=%.1f Recommendation=%s",
        report.get("overall_score", 0),
        report.get("hiring_recommendation", "N/A"),
    )
    return state


# ─── Routing Functions ────────────────────────────────────────────────────────

def _route_after_control(state: InterviewState) -> str:
    action = state.get("control_action", "regenerate")
    if action == "end":
        return "report_node"
    if action == "select" or action == "follow_up":
        return "answer_evaluator_node"
    return "question_generator_node"  # regenerate


def _route_after_followup(state: InterviewState) -> str:
    action = state.get("control_action", "next_round")
    if action == "follow_up":
        return "followup_evaluator_node"
    if state.get("stop_interview", False):
        return "report_node"
    return "question_generator_node"


def _route_after_followup_eval(state: InterviewState) -> str:
    if state.get("stop_interview", False):
        return "report_node"
    return "question_generator_node"


# ─── Graph Builder ────────────────────────────────────────────────────────────

def build_graph():
    """Build and compile the LangGraph interview orchestration graph."""
    graph = StateGraph(InterviewState)

    # Register all nodes
    graph.add_node("repo_init_node", repo_init_node)
    graph.add_node("question_generator_node", question_generator_node)
    graph.add_node("interviewer_control_node", interviewer_control_node)
    graph.add_node("answer_evaluator_node", answer_evaluator_node)
    graph.add_node("followup_decision_node", followup_decision_node)
    graph.add_node("followup_evaluator_node", followup_evaluator_node)
    graph.add_node("report_node", report_node)

    # Entry
    graph.set_entry_point("repo_init_node")

    # Edges
    graph.add_edge("repo_init_node", "question_generator_node")
    graph.add_edge("question_generator_node", "interviewer_control_node")

    # Conditional routing after interviewer control
    graph.add_conditional_edges(
        "interviewer_control_node",
        _route_after_control,
        {
            "answer_evaluator_node": "answer_evaluator_node",
            "question_generator_node": "question_generator_node",
            "report_node": "report_node",
        },
    )

    graph.add_edge("answer_evaluator_node", "followup_decision_node")

    # Conditional routing after followup decision
    graph.add_conditional_edges(
        "followup_decision_node",
        _route_after_followup,
        {
            "followup_evaluator_node": "followup_evaluator_node",
            "question_generator_node": "question_generator_node",
            "report_node": "report_node",
        },
    )

    # Conditional routing after followup evaluation
    graph.add_conditional_edges(
        "followup_evaluator_node",
        _route_after_followup_eval,
        {
            "question_generator_node": "question_generator_node",
            "report_node": "report_node",
        },
    )

    graph.add_edge("report_node", END)

    # Compile with MemorySaver checkpointing (persists between interrupts)
    return graph.compile(checkpointer=MemorySaver())
