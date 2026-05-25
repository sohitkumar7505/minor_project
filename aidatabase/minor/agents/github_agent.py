"""
Agent 2: GitHub Analysis Agent
Deep analysis of a GitHub repository — tech stack, architecture,
code quality, ownership signals, and interview topic extraction.
Significantly improved over the old repo_analyzer.py.
"""

from __future__ import annotations

import logging
import time
from typing import Any

from utils.gemini_client import call_llm_json, call_llm_text
from utils.github_loader import fetch_repo, get_file_content
from utils.cleaner import filter_files
from utils.chunker import chunk_text
from utils.summarizer import prioritize_files

logger = logging.getLogger(__name__)


# ─── Deep Repository Analysis ────────────────────────────────────────────────

def analyze_github_repo(repo_url: str) -> dict[str, Any]:
    """
    Fetch and deeply analyze a GitHub repository.
    Returns a GitHubReport dict.
    """
    logger.info("[GitHubAgent] Analyzing repo: %s", repo_url)

    # 1. Fetch files
    files = fetch_repo(repo_url)
    if not files:
        return _error_report(repo_url, "Could not fetch repository files.")

    # 2. Filter and prioritize
    valid_files = filter_files(files)
    if not valid_files:
        return _error_report(repo_url, "No analyzable files found.")

    selected_files = prioritize_files(valid_files)

    # 3. Process files → chunks
    all_chunks: list[str] = []
    readme_text = ""
    package_files: list[str] = []
    file_names: list[str] = []

    for file_entry in selected_files:
        content = get_file_content(file_entry["download_url"])
        if not content:
            continue

        name = file_entry.get("name", "").lower()
        path = file_entry.get("full_path", name)
        file_names.append(path)

        if "readme" in name:
            readme_text = content
        if name in ("package.json", "requirements.txt", "pyproject.toml",
                    "pom.xml", "go.mod", "cargo.toml", "gemfile"):
            package_files.append(f"=== {name} ===\n{content[:2000]}")

        chunks = chunk_text(content)
        all_chunks.extend(chunks)

        time.sleep(0.05)  # be respectful to GitHub API

    if not all_chunks:
        return _error_report(repo_url, "Could not extract code content.")

    # 4. Build analysis context (first 12 chunks = most important code)
    code_sample = "\n\n---\n\n".join(all_chunks[:12])
    deps_context = "\n\n".join(package_files[:3]) if package_files else "Not found"

    # 5. Deep analysis with Gemini
    report = _deep_analyze(
        repo_url=repo_url,
        readme=readme_text,
        code_sample=code_sample,
        deps_context=deps_context,
        file_names=file_names,
    )

    report["file_count"] = len(valid_files)
    report["chunk_count"] = len(all_chunks)
    report["repo_url"] = repo_url
    report["all_chunks"] = all_chunks  # passed to vector store creation
    report["readme_text"] = readme_text

    logger.info(
        "[GitHubAgent] Analysis complete. files=%d chunks=%d tech=%s",
        len(valid_files), len(all_chunks),
        report.get("tech_stack", [])[:3],
    )

    return report


async def analyze_github_repo_cached(repo_url: str) -> tuple[dict[str, Any], str, bool]:
    """
    Cache-aware repo analysis.
    Returns: (github_report, repo_hash, cache_hit)

    Flow:
      1. Check RepoCache for existing analysis
      2. If HIT → return cached report (0 tokens, ~200ms)
      3. If MISS → run full analysis → cache result → return
    """
    from memory.repo_cache import RepoCache

    cache = RepoCache()
    cached, repo_hash = await cache.check_and_load(repo_url)

    if cached:
        logger.info("[GitHubAgent] CACHE HIT for %s — skipping full analysis", repo_url)
        report = cached.get("github_report", {})
        report["repo_url"] = repo_url
        report["file_count"] = cached.get("file_count", 0)
        report["chunk_count"] = cached.get("chunk_count", 0)
        report["all_chunks"] = []  # Not stored in cache; Qdrant has them
        report["readme_text"] = ""
        return report, repo_hash, True

    # Cache MISS — run full analysis
    logger.info("[GitHubAgent] CACHE MISS for %s — running full analysis", repo_url)
    report = analyze_github_repo(repo_url)

    # Store in Qdrant + cache
    all_chunks = report.get("all_chunks", [])
    if all_chunks:
        try:
            from db.vector_store import create_qdrant_store
            from utils.embedder import get_embedding_model

            collection_name = f"repo_{repo_hash[:16]}"
            embedding_model = get_embedding_model()
            await create_qdrant_store(
                chunks=all_chunks,
                embedding_model=embedding_model,
                collection_name=collection_name,
                metadata={"repo_url": repo_url, "repo_hash": repo_hash},
            )

            # Cache the analysis
            report_for_cache = {k: v for k, v in report.items() if k not in ("all_chunks", "readme_text", "vector_db")}
            await cache.cache_repo(
                repo_hash=repo_hash,
                repo_url=repo_url,
                github_report=report_for_cache,
                qdrant_collection=collection_name,
                chunk_count=len(all_chunks),
                file_count=report.get("file_count", 0),
            )
        except Exception as exc:
            logger.warning("[GitHubAgent] Cache/Qdrant store failed (non-fatal): %s", exc)

    return report, repo_hash, False


def _deep_analyze(
    *,
    repo_url: str,
    readme: str,
    code_sample: str,
    deps_context: str,
    file_names: list[str],
) -> dict[str, Any]:
    """Call Gemini for deep structured repo analysis."""

    file_tree_sample = "\n".join(file_names[:40])

    prompt = f"""You are a principal software engineer performing a deep technical analysis of a GitHub repository for interview preparation.

Repository URL: {repo_url}

README:
{readme[:2000] or "Not available"}

Dependency Files:
{deps_context}

File Tree (sample):
{file_tree_sample}

Code Sample (key files):
{code_sample[:5000]}

Analyze this repository deeply and return ONLY valid JSON (no markdown):
{{
  "repo_name": "repository name extracted from URL",
  "tech_stack": ["technology1", "technology2", "..."],
  "architecture_style": "e.g. MVC | Microservices | Monolith | Serverless | Event-driven",
  "key_modules": ["module/component 1", "module/component 2"],
  "readme_quality": "poor|average|good|excellent",
  "complexity_level": "low|medium|high",
  "code_quality_signals": [
    "positive or negative signal about code quality"
  ],
  "project_ownership_signals": [
    "signal indicating whether this is original work vs tutorial copy"
  ],
  "notable_patterns": [
    "e.g. uses JWT auth", "has rate limiting", "implements caching"
  ],
  "estimated_skill_level": "Beginner|Junior|Mid|Senior",
  "interview_topics": [
    "specific technical topic to probe based on this codebase"
  ],
  "weak_points": [
    "technical weakness or missing best practice in this codebase"
  ],
  "strong_points": [
    "technical strength observed in this codebase"
  ],
  "summary": "3-4 sentence technical summary of this project for an interviewer"
}}

Rules:
- tech_stack: list actual technologies found, not guesses
- interview_topics: 5-8 specific, probing topics tied to what's ACTUALLY in the code
- project_ownership_signals: evidence of original thinking vs copy-paste
- code_quality_signals: e.g. error handling presence, test coverage, env variable usage
- Be specific — reference actual file names, module names, and code patterns you see
"""

    data = call_llm_json(prompt, temperature=0.1, max_tokens=3000)

    if not data:
        return _fallback_report(repo_url)

    return {
        "repo_name": str(data.get("repo_name", repo_url.split("/")[-1])).strip(),
        "tech_stack": _as_list(data, "tech_stack"),
        "architecture_style": str(data.get("architecture_style", "Unknown")).strip(),
        "key_modules": _as_list(data, "key_modules"),
        "readme_quality": str(data.get("readme_quality", "average")).strip(),
        "complexity_level": str(data.get("complexity_level", "medium")).strip(),
        "code_quality_signals": _as_list(data, "code_quality_signals"),
        "project_ownership_signals": _as_list(data, "project_ownership_signals"),
        "notable_patterns": _as_list(data, "notable_patterns"),
        "estimated_skill_level": str(data.get("estimated_skill_level", "Junior")).strip(),
        "interview_topics": _as_list(data, "interview_topics"),
        "weak_points": _as_list(data, "weak_points"),
        "strong_points": _as_list(data, "strong_points"),
        "summary": str(data.get("summary", "Repository analysis unavailable.")).strip(),
        "context_cache": {},
    }


def _as_list(data: dict, key: str) -> list[str]:
    val = data.get(key, [])
    if isinstance(val, list):
        return [str(x).strip() for x in val if str(x).strip()]
    return []


def _error_report(repo_url: str, reason: str) -> dict[str, Any]:
    logger.error("[GitHubAgent] %s — %s", repo_url, reason)
    return {
        "repo_url": repo_url, "repo_name": repo_url.split("/")[-1],
        "tech_stack": [], "architecture_style": "Unknown",
        "key_modules": [], "readme_quality": "poor",
        "complexity_level": "low", "code_quality_signals": [],
        "project_ownership_signals": [], "notable_patterns": [],
        "estimated_skill_level": "Unknown", "interview_topics": [],
        "weak_points": [], "strong_points": [],
        "summary": f"Analysis failed: {reason}",
        "file_count": 0, "chunk_count": 0,
        "all_chunks": [], "readme_text": "",
        "context_cache": {},
    }


def _fallback_report(repo_url: str) -> dict[str, Any]:
    return {
        "repo_name": repo_url.split("/")[-1],
        "tech_stack": [], "architecture_style": "Unknown",
        "key_modules": [], "readme_quality": "average",
        "complexity_level": "medium", "code_quality_signals": [],
        "project_ownership_signals": [], "notable_patterns": [],
        "estimated_skill_level": "Junior", "interview_topics": [],
        "weak_points": [], "strong_points": [],
        "summary": "Detailed analysis unavailable. Using repository content directly.",
        "context_cache": {},
    }
