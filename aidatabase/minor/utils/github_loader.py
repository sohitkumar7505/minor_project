import logging
import os
import time

import requests
from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)

GITHUB_TOKEN = os.getenv("GITHUB_TOKEN", "")
MAX_FILE_SIZE_BYTES = 500_000  # 500 KB — skip large files
REQUEST_TIMEOUT = 15  # seconds


def _github_headers() -> dict[str, str]:
    headers = {"Accept": "application/vnd.github.v3+json"}
    if GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {GITHUB_TOKEN}"
    return headers


def extract_repo_details(repo_url: str) -> tuple[str, str]:
    """Extract (owner, repo) from a GitHub URL."""
    url = repo_url.strip().rstrip("/")
    # Handle .git suffix
    if url.endswith(".git"):
        url = url[:-4]
    parts = url.split("/")
    if len(parts) < 2:
        raise ValueError(f"Invalid GitHub URL: {repo_url}")
    owner = parts[-2]
    repo = parts[-1]
    return owner, repo


def get_repo_tree(owner: str, repo: str, path: str = "") -> list[dict]:
    """Recursively fetch all files from a GitHub repo via Contents API."""
    url = f"https://api.github.com/repos/{owner}/{repo}/contents/{path}"

    try:
        response = requests.get(url, headers=_github_headers(), timeout=REQUEST_TIMEOUT)
    except requests.RequestException as e:
        logger.warning("GitHub API request failed for %s/%s/%s: %s", owner, repo, path, e)
        return []

    if response.status_code == 403:
        # Rate limited
        reset_time = response.headers.get("X-RateLimit-Reset")
        logger.error(
            "GitHub API rate limited. Reset at: %s. Use GITHUB_TOKEN for higher limits.",
            reset_time,
        )
        return []

    if response.status_code != 200:
        logger.warning(
            "GitHub API returned %s for %s/%s/%s", response.status_code, owner, repo, path
        )
        return []

    items = response.json()
    if not isinstance(items, list):
        return []

    all_files = []
    for item in items:
        if item.get("type") == "file":
            # Skip files that are too large
            size = item.get("size", 0)
            if size > MAX_FILE_SIZE_BYTES:
                logger.debug("Skipping large file: %s (%d bytes)", item.get("path"), size)
                continue
            # Attach full path for downstream filtering
            item["full_path"] = item.get("path", item.get("name", ""))
            all_files.append(item)
        elif item.get("type") == "dir":
            # Small delay to respect rate limits
            time.sleep(0.1)
            all_files.extend(get_repo_tree(owner, repo, item["path"]))

    return all_files


def fetch_repo(repo_url: str) -> list[dict]:
    """Fetch all files from a GitHub repository."""
    owner, repo = extract_repo_details(repo_url)
    logger.info("Fetching repository: %s/%s", owner, repo)
    files = get_repo_tree(owner, repo)
    logger.info("Found %d files in %s/%s", len(files), owner, repo)
    return files


def get_file_content(download_url: str) -> str:
    """Download raw file content from GitHub."""
    try:
        response = requests.get(
            download_url,
            headers=_github_headers(),
            timeout=REQUEST_TIMEOUT,
        )
        response.raise_for_status()
        return response.text
    except requests.RequestException as e:
        logger.warning("Failed to download file %s: %s", download_url, e)
        return ""