"""
Context Compression Utility
===============================
Compresses interview history and repo context for prompt optimization.
No LLM calls — pure formatting transformations.
"""

from __future__ import annotations


def summarize_history_rolling(
    history: list[dict], max_verbatim: int = 5
) -> str:
    """
    Compress interview history:
    - Last `max_verbatim` entries: kept as concise one-liners
    - Older entries: collapsed into a single summary line
    """
    if not history:
        return "No prior interview rounds."

    lines: list[str] = []

    # Collapse older entries
    if len(history) > max_verbatim:
        older = history[:-max_verbatim]
        avg_score = sum(int(h.get("score", 0) or 0) for h in older) / max(
            len(older), 1
        )
        topics = list(
            dict.fromkeys(h.get("topic", "general") for h in older if h.get("topic"))
        )
        lines.append(
            f"[{len(older)} earlier rounds: avg score {avg_score:.1f}/10, "
            f"topics: {', '.join(topics[:4]) or 'general'}]"
        )

    # Recent entries verbatim (compressed format)
    recent = history[-max_verbatim:]
    for i, h in enumerate(recent):
        lines.append(
            compact_format_qa(
                question=h.get("question", ""),
                answer=str(h.get("answer", ""))[:120],
                score=int(h.get("score", 0) or 0),
                weakness=h.get("weakness", ""),
            )
        )

    return "\n".join(lines)


def compress_repo_context(summary: str, max_chars: int = 800) -> str:
    """Truncate repo summary at sentence boundaries."""
    if not summary:
        return ""
    if len(summary) <= max_chars:
        return summary

    truncated = summary[:max_chars]
    last_period = truncated.rfind(".")
    if last_period > max_chars * 0.5:
        return truncated[: last_period + 1]
    return truncated.rstrip() + "..."


def compact_format_qa(
    question: str, answer: str = "", score: int = 0, weakness: str = ""
) -> str:
    """Format a Q&A round as a single compact line."""
    parts = [f"Q: {question[:80]}"]
    if score:
        parts.append(f"Score: {score}/10")
    if weakness:
        parts.append(f"Gap: {weakness[:40]}")
    return " | ".join(parts)


def truncate_at_boundary(text: str, max_chars: int = 1000) -> str:
    """Truncate text at the nearest sentence or paragraph boundary."""
    if len(text) <= max_chars:
        return text

    # Try paragraph boundary first
    truncated = text[:max_chars]
    last_para = truncated.rfind("\n\n")
    if last_para > max_chars * 0.6:
        return truncated[:last_para]

    # Try sentence boundary
    last_period = truncated.rfind(". ")
    if last_period > max_chars * 0.5:
        return truncated[: last_period + 1]

    return truncated.rstrip() + "..."
