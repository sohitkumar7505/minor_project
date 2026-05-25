"""
Candidate Profile Scraper Service
====================================
Async scraping of GitHub, LeetCode, and Codeforces profiles.
Triggered at candidate registration, NOT during interviews.

Uses existing API clients from coding_agent.py and github_loader.py.
"""

from __future__ import annotations

import asyncio
import logging
from typing import Any

logger = logging.getLogger(__name__)


async def scrape_candidate_profiles(
    *,
    github_url: str = "",
    leetcode_username: str = "",
    codeforces_username: str = "",
) -> dict[str, Any]:
    """
    Run all profile scrapers concurrently.
    Returns aggregated profile data.
    """
    tasks = []

    if github_url:
        tasks.append(("github", _scrape_github_profile(github_url)))
    if leetcode_username:
        tasks.append(("leetcode", _scrape_leetcode(leetcode_username)))
    if codeforces_username:
        tasks.append(("codeforces", _scrape_codeforces(codeforces_username)))

    if not tasks:
        return {"github": {}, "leetcode": {}, "codeforces": {}}

    results: dict[str, Any] = {"github": {}, "leetcode": {}, "codeforces": {}}

    gathered = await asyncio.gather(
        *(t[1] for t in tasks), return_exceptions=True
    )

    for (name, _), result in zip(tasks, gathered):
        if isinstance(result, Exception):
            logger.error("[ScraperService] %s scraping failed: %s", name, result)
            results[name] = {"error": str(result)}
        else:
            results[name] = result

    logger.info(
        "[ScraperService] Scraping complete: github=%s, leetcode=%s, codeforces=%s",
        "OK" if results.get("github") and "error" not in results.get("github", {}) else "N/A",
        "OK" if results.get("leetcode") and "error" not in results.get("leetcode", {}) else "N/A",
        "OK" if results.get("codeforces") and "error" not in results.get("codeforces", {}) else "N/A",
    )
    return results


async def _scrape_github_profile(github_url: str) -> dict[str, Any]:
    """
    Scrape GitHub profile using the existing github_loader.
    Returns: repos, languages, contribution signals.
    """
    from utils.github_loader import extract_repo_details, get_repo_tree

    try:
        owner, repo = extract_repo_details(github_url)

        # Fetch user's repos (up to 30)
        import requests
        from utils.github_loader import _github_headers

        user_url = f"https://api.github.com/users/{owner}/repos?sort=updated&per_page=30"
        resp = requests.get(user_url, headers=_github_headers(), timeout=15)

        repos = []
        languages: dict[str, int] = {}

        if resp.status_code == 200:
            for r in resp.json():
                repos.append({
                    "name": r.get("name", ""),
                    "description": r.get("description", ""),
                    "language": r.get("language", ""),
                    "stars": r.get("stargazers_count", 0),
                    "forks": r.get("forks_count", 0),
                    "updated_at": r.get("updated_at", ""),
                })
                lang = r.get("language")
                if lang:
                    languages[lang] = languages.get(lang, 0) + 1

        return {
            "username": owner,
            "repo_count": len(repos),
            "repos": repos[:15],
            "languages": dict(
                sorted(languages.items(), key=lambda x: -x[1])
            ),
            "primary_language": max(languages, key=languages.get) if languages else "",
        }
    except Exception as exc:
        logger.error("[ScraperService] GitHub scrape failed: %s", exc)
        raise


async def _scrape_leetcode(username: str) -> dict[str, Any]:
    """Scrape LeetCode stats using existing coding_agent logic."""
    from agents.coding_agent import _fetch_leetcode_stats
    return _fetch_leetcode_stats(username)


async def _scrape_codeforces(username: str) -> dict[str, Any]:
    """Scrape Codeforces stats using existing coding_agent logic."""
    from agents.coding_agent import _fetch_codeforces_stats
    return _fetch_codeforces_stats(username)
