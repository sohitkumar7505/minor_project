"""
Repository Analysis Cache
============================
Prevents redundant GitHub cloning, chunking, embedding, and LLM analysis.
Uses repo URL + latest commit SHA as a fingerprint.

Token savings: ~5,000 tokens + ~$0.10 embedding cost per cache hit.
"""

from __future__ import annotations

import hashlib
import logging
import os
from typing import Any

import requests
from dotenv import load_dotenv

from memory.providers.mongo_provider import MongoPersistentProvider

load_dotenv()
logger = logging.getLogger(__name__)

GITHUB_TOKEN = os.getenv("GITHUB_TOKEN", "")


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


class RepoCache:
    """Repository analysis cache backed by MongoDB."""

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
        """Retrieve cached repo analysis by fingerprint hash."""
        return await self._mongo.get_cached_repo(repo_hash)

    async def get_cached_repo_by_url(
        self, repo_url: str
    ) -> dict[str, Any] | None:
        """Find the most recent cache for a given repo URL."""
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
        """Store a complete repo analysis in the cache."""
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
        logger.info(
            "[RepoCache] Cached repo %s (hash=%s, chunks=%d)",
            repo_url,
            repo_hash[:16],
            chunk_count,
        )

    async def invalidate_repo(self, repo_hash: str) -> None:
        """Remove a cached repo analysis."""
        await self._mongo.invalidate_repo(repo_hash)

    async def check_and_load(
        self, repo_url: str, branch: str = "main"
    ) -> tuple[dict[str, Any] | None, str]:
        """
        Full cache-check flow:
        1. Get latest commit from GitHub
        2. Compute hash
        3. Check cache
        4. Return (cached_data_or_None, repo_hash)
        """
        latest_commit = await self.get_latest_commit(repo_url, branch)
        repo_hash = self.compute_repo_hash(repo_url, latest_commit)

        cached = await self.get_cached_repo(repo_hash)
        if cached:
            logger.info(
                "[RepoCache] HIT for %s (commit=%s)",
                repo_url,
                latest_commit[:8] if latest_commit else "unknown",
            )
            return cached, repo_hash

        logger.info(
            "[RepoCache] MISS for %s (commit=%s) — full analysis required",
            repo_url,
            latest_commit[:8] if latest_commit else "unknown",
        )
        return None, repo_hash
