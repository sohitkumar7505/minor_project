"""
Repository Analysis Cache
============================
Prevents redundant GitHub cloning, chunking, embedding, and LLM analysis.
Uses a two-layer cache:
  L1 — Redis  (url→hash mapping, TTL 30 min, ~5 ms lookup)
  L2 — MongoDB (full github_report, TTL permanent)

Cache hit flow (same URL, second+ call):
  1. Redis lookup (5 ms) → hash found
  2. MongoDB lookup (10-50 ms) → full report
  Total: ~50 ms  vs  60-120 s for a fresh analysis
"""

from __future__ import annotations

import hashlib
import json
import logging
import os
from typing import Any

import requests
from dotenv import load_dotenv

from memory.providers.mongo_provider import MongoPersistentProvider

load_dotenv()
logger = logging.getLogger(__name__)

GITHUB_TOKEN = os.getenv("GITHUB_TOKEN", "")
REDIS_URL    = os.getenv("REDIS_URL", "redis://localhost:6379/0")
_URL_HASH_TTL = 1800   # 30 minutes — Redis key for url→hash mapping
_PREFIX_URL   = "repo_url:"
_PREFIX_RPT   = "repo_report:"
_REPORT_TTL   = 3600   # 1 hour — full report cache in Redis


def _github_headers() -> dict[str, str]:
    """Build GitHub API headers."""
    headers = {"Accept": "application/vnd.github.v3+json"}
    if GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {GITHUB_TOKEN}"
    return headers


def _extract_owner_repo(repo_url: str) -> tuple[str, str]:
    """Extract (owner, repo) from a GitHub URL."""
    url = repo_url.strip().rstrip("/")
    if url.endswith(".git"):
        url = url[:-4]
    parts = url.split("/")
    return parts[-2], parts[-1]


def _norm_url(repo_url: str) -> str:
    return repo_url.strip().rstrip("/").lower()


# ── Thin async Redis helper (no external class dependency) ────────────────────

async def _redis_get(key: str) -> str | None:
    try:
        import redis.asyncio as aioredis
        r = aioredis.from_url(REDIS_URL, decode_responses=True, socket_connect_timeout=2)
        val = await r.get(key)
        await r.aclose()
        return val
    except Exception as exc:
        logger.debug("[RepoCache-Redis] get(%s) failed: %s", key, exc)
        return None


async def _redis_set(key: str, value: str, ttl: int) -> None:
    try:
        import redis.asyncio as aioredis
        r = aioredis.from_url(REDIS_URL, decode_responses=True, socket_connect_timeout=2)
        await r.setex(key, ttl, value)
        await r.aclose()
    except Exception as exc:
        logger.debug("[RepoCache-Redis] set(%s) failed: %s", key, exc)


class RepoCache:
    """Repository analysis cache — Redis L1 + MongoDB L2."""

    def __init__(self):
        self._mongo = MongoPersistentProvider()

    def compute_repo_hash(
        self, repo_url: str, commit_sha: str = ""
    ) -> str:
        """
        Generate a deterministic fingerprint for a repo state.
        Uses SHA256(repo_url + latest_commit_sha).
        """
        raw = f"{repo_url.strip().rstrip('/')}:{commit_sha}"
        return hashlib.sha256(raw.encode()).hexdigest()

    async def get_latest_commit(
        self, repo_url: str, branch: str = "main"
    ) -> str:
        """
        Fetch the latest commit SHA from GitHub API.
        Returns empty string on failure.
        """
        try:
            owner, repo = _extract_owner_repo(repo_url)
            url = (
                f"https://api.github.com/repos/{owner}/{repo}"
                f"/commits?sha={branch}&per_page=1"
            )
            resp = requests.get(url, headers=_github_headers(), timeout=10)

            if resp.status_code == 200:
                commits = resp.json()
                if commits and isinstance(commits, list):
                    return commits[0].get("sha", "")

            # Try 'master' as fallback branch
            if branch == "main":
                return await self.get_latest_commit(repo_url, branch="master")

            return ""
        except Exception as exc:
            logger.warning("[RepoCache] get_latest_commit(%s): %s", repo_url, exc)
            return ""

    async def get_cached_repo(
        self, repo_hash: str
    ) -> dict[str, Any] | None:
        """Retrieve cached repo analysis by fingerprint hash (MongoDB)."""
        return await self._mongo.get_cached_repo(repo_hash)

    async def get_cached_repo_by_url(
        self, repo_url: str
    ) -> dict[str, Any] | None:
        """Find the most recent cache for a given repo URL (MongoDB)."""
        return await self._mongo.get_repo_by_url(repo_url)

    async def cache_repo(
        self,
        repo_hash: str,
        repo_url: str,
        github_report: dict[str, Any],
        qdrant_collection: str,
        chunk_count: int,
        file_count: int,
        latest_commit: str = "",
        branch: str = "main",
    ) -> None:
        """Store a complete repo analysis in MongoDB + write Redis L1 entries."""
        data = {
            "repo_url": repo_url,
            "latest_commit": latest_commit,
            "branch": branch,
            "architecture_summary": github_report.get("summary", ""),
            "tech_stack": github_report.get("tech_stack", []),
            "interview_topics": github_report.get("interview_topics", []),
            "important_files": github_report.get("key_modules", []),
            "qdrant_collection": qdrant_collection,
            "chunk_count": chunk_count,
            "file_count": file_count,
            "github_report": github_report,
        }
        await self._mongo.cache_repo(repo_hash, data)

        # Write Redis L1: url → hash  (so next lookup skips GitHub API)
        norm = _norm_url(repo_url)
        await _redis_set(f"{_PREFIX_URL}{norm}", repo_hash, _URL_HASH_TTL)

        # Write Redis L1: hash → compact report summary (for ultra-fast response)
        compact = {
            "repo_hash": repo_hash,
            "repo_url": repo_url,
            "file_count": file_count,
            "chunk_count": chunk_count,
            "github_report": github_report,
        }
        try:
            await _redis_set(f"{_PREFIX_RPT}{repo_hash}", json.dumps(compact, default=str), _REPORT_TTL)
        except Exception:
            pass

        logger.info(
            "[RepoCache] Cached repo %s (hash=%s, chunks=%d) → Redis+MongoDB",
            repo_url, repo_hash[:16], chunk_count,
        )

    async def invalidate_repo(self, repo_hash: str) -> None:
        """Remove a cached repo analysis."""
        await self._mongo.invalidate_repo(repo_hash)

    async def check_and_load(
        self, repo_url: str, branch: str = "main"
    ) -> tuple[dict[str, Any] | None, str]:
        """
        Two-layer cache-check (FAST PATH first):

        FAST PATH — Redis L1 (~10 ms total):
          1. Normalize URL → Redis key
          2. Redis GET url→hash  (skip GitHub API entirely)
          3. Redis GET hash→report OR MongoDB GET (if Redis report missing)

        SLOW PATH — only on Redis miss (~1-2 s due to GitHub API):
          1. GitHub API: get latest commit SHA
          2. Compute hash
          3. MongoDB lookup
          4. Write-back to Redis for next time

        Returns (cached_data_or_None, repo_hash)
        """
        norm = _norm_url(repo_url)

        # ── L1: Redis fast path ───────────────────────────────────────────
        cached_hash = await _redis_get(f"{_PREFIX_URL}{norm}")

        if cached_hash:
            logger.info("[RepoCache] Redis L1 HIT (url→hash) for %s → %s", repo_url, cached_hash[:12])

            # Try Redis report first (even faster)
            raw_report = await _redis_get(f"{_PREFIX_RPT}{cached_hash}")
            if raw_report:
                try:
                    data = json.loads(raw_report)
                    logger.info("[RepoCache] Redis L1 HIT (report) for %s", repo_url)
                    return data, cached_hash
                except Exception:
                    pass

            # Fall back to MongoDB
            cached = await self._mongo.get_cached_repo(cached_hash)
            if cached:
                logger.info("[RepoCache] Redis URL hit → MongoDB report hit for %s", repo_url)
                # Refresh Redis report cache
                try:
                    await _redis_set(f"{_PREFIX_RPT}{cached_hash}", json.dumps(cached, default=str), _REPORT_TTL)
                except Exception:
                    pass
                return cached, cached_hash

            # Redis had stale hash — fall through to slow path
            logger.warning("[RepoCache] Redis hash stale for %s, running full lookup", repo_url)

        # ── L2: Slow path — GitHub API + MongoDB ─────────────────────────
        latest_commit = await self.get_latest_commit(repo_url, branch)
        repo_hash = self.compute_repo_hash(repo_url, latest_commit)

        cached = await self._mongo.get_cached_repo(repo_hash)
        if cached:
            logger.info(
                "[RepoCache] MongoDB HIT for %s (commit=%s) — writing Redis L1",
                repo_url, latest_commit[:8] if latest_commit else "unknown",
            )
            # Write Redis L1 for next time
            await _redis_set(f"{_PREFIX_URL}{norm}", repo_hash, _URL_HASH_TTL)
            try:
                await _redis_set(f"{_PREFIX_RPT}{repo_hash}", json.dumps(cached, default=str), _REPORT_TTL)
            except Exception:
                pass
            return cached, repo_hash

        logger.info(
            "[RepoCache] MISS for %s (commit=%s) — full analysis required",
            repo_url, latest_commit[:8] if latest_commit else "unknown",
        )
        return None, repo_hash

