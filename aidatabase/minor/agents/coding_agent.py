"""
Agent 3: Coding Profile Analyzer
Fetches and analyzes candidate's competitive programming / LeetCode profile.
Uses public APIs — no authentication required.
"""

from __future__ import annotations

import logging
from typing import Any

import requests

from utils.gemini_client import call_llm_json

logger = logging.getLogger(__name__)

REQUEST_TIMEOUT = 10


# ─── LeetCode Public API ─────────────────────────────────────────────────────

def _fetch_leetcode_stats(username: str) -> dict[str, Any]:
    """Fetch LeetCode stats via unofficial GraphQL API."""
    if not username:
        return {}
    try:
        query = """
        query getUserProfile($username: String!) {
          matchedUser(username: $username) {
            submitStats {
              acSubmissionNum {
                difficulty
                count
              }
            }
            profile { ranking }
          }
        }
        """
        resp = requests.post(
            "https://leetcode.com/graphql",
            json={"query": query, "variables": {"username": username}},
            headers={"Content-Type": "application/json", "Referer": "https://leetcode.com"},
            timeout=REQUEST_TIMEOUT,
        )
        if resp.status_code != 200:
            return {}

        data = resp.json().get("data", {}).get("matchedUser", {})
        if not data:
            return {}

        stats_raw = data.get("submitStats", {}).get("acSubmissionNum", [])
        stats = {item["difficulty"]: item["count"] for item in stats_raw}

        return {
            "easy_solved": stats.get("Easy", 0),
            "medium_solved": stats.get("Medium", 0),
            "hard_solved": stats.get("Hard", 0),
            "total_solved": stats.get("All", 0),
            "ranking": data.get("profile", {}).get("ranking", 0),
        }
    except Exception as e:
        logger.warning("[CodingAgent] LeetCode fetch failed for %s: %s", username, e)
        return {}


# ─── Codeforces Public API ───────────────────────────────────────────────────

def _fetch_codeforces_stats(username: str) -> dict[str, Any]:
    """Fetch Codeforces user rating and stats."""
    if not username:
        return {}
    try:
        resp = requests.get(
            f"https://codeforces.com/api/user.info?handles={username}",
            timeout=REQUEST_TIMEOUT,
        )
        if resp.status_code != 200:
            return {}

        result = resp.json().get("result", [])
        if not result:
            return {}

        user = result[0]
        return {
            "rating": user.get("rating", 0),
            "max_rating": user.get("maxRating", 0),
            "rank": user.get("rank", "unrated"),
            "max_rank": user.get("maxRank", "unrated"),
            "contribution": user.get("contribution", 0),
        }
    except Exception as e:
        logger.warning("[CodingAgent] Codeforces fetch failed for %s: %s", username, e)
        return {}


# ─── Main Analysis Function ──────────────────────────────────────────────────

def analyze_coding_profile(
    *,
    leetcode_username: str = "",
    codeforces_username: str = "",
) -> dict[str, Any]:
    """
    Fetch and analyze competitive programming profiles.
    Returns a CodingProfile dict.
    """
    lc_stats = _fetch_leetcode_stats(leetcode_username) if leetcode_username else {}
    cf_stats = _fetch_codeforces_stats(codeforces_username) if codeforces_username else {}

    if not lc_stats and not cf_stats:
        return _empty_coding_profile(leetcode_username, codeforces_username)

    # Build context for Gemini analysis
    context_parts = []

    if lc_stats:
        context_parts.append(
            f"LeetCode ({leetcode_username}): "
            f"Easy={lc_stats.get('easy_solved', 0)}, "
            f"Medium={lc_stats.get('medium_solved', 0)}, "
            f"Hard={lc_stats.get('hard_solved', 0)}, "
            f"Total={lc_stats.get('total_solved', 0)}, "
            f"Ranking={lc_stats.get('ranking', 'N/A')}"
        )

    if cf_stats:
        context_parts.append(
            f"Codeforces ({codeforces_username}): "
            f"Rating={cf_stats.get('rating', 0)}, "
            f"Rank={cf_stats.get('rank', 'unrated')}, "
            f"Max Rating={cf_stats.get('max_rating', 0)}"
        )

    stats_summary = "\n".join(context_parts)

    prompt = f"""You are an expert competitive programming evaluator.

Candidate's competitive programming statistics:
{stats_summary}

Analyze this data and return ONLY valid JSON:
{{
  "dsa_level": "beginner|intermediate|advanced|expert",
  "strong_topics": ["e.g. Dynamic Programming", "Graph Algorithms"],
  "weak_topics": ["e.g. Segment Trees", "Advanced DP"],
  "problem_count": 0,
  "problem_solving_profile": "2-3 sentence assessment of their competitive programming ability",
  "interview_readiness": "not_ready|partially_ready|ready|highly_ready",
  "summary": "Brief overall assessment for interview context"
}}

DSA Level guide:
- beginner: < 50 LC problems OR CF rating < 1000
- intermediate: 50-200 LC OR CF 1000-1500
- advanced: 200-400 LC OR CF 1500-2000
- expert: 400+ LC hard, OR CF 2000+
"""

    data = call_llm_json(prompt, temperature=0.0, max_tokens=1024)

    if not data:
        return _empty_coding_profile(leetcode_username, codeforces_username)

    return {
        "leetcode_username": leetcode_username,
        "leetcode_stats": lc_stats,
        "codeforces_username": codeforces_username,
        "codeforces_stats": cf_stats,
        "dsa_level": str(data.get("dsa_level", "intermediate")).strip(),
        "strong_topics": data.get("strong_topics", []) if isinstance(data.get("strong_topics"), list) else [],
        "weak_topics": data.get("weak_topics", []) if isinstance(data.get("weak_topics"), list) else [],
        "problem_count": int(lc_stats.get("total_solved", 0) or 0),
        "interview_readiness": str(data.get("interview_readiness", "partially_ready")).strip(),
        "summary": str(data.get("summary", "")).strip(),
    }


def _empty_coding_profile(lc: str, cf: str) -> dict[str, Any]:
    return {
        "leetcode_username": lc,
        "leetcode_stats": {},
        "codeforces_username": cf,
        "codeforces_stats": {},
        "dsa_level": "intermediate",
        "strong_topics": [],
        "weak_topics": [],
        "problem_count": 0,
        "interview_readiness": "partially_ready",
        "summary": "Coding profile data not available.",
    }
