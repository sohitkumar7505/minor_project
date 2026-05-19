import logging

logger = logging.getLogger(__name__)

# Directories to always skip (checked against full path)
_IGNORE_DIRS = {
    "node_modules", ".git", "dist", "build", ".next", "__pycache__",
    "venv", ".venv", "env", ".env", "coverage", ".nyc_output",
    ".cache", ".parcel-cache", "vendor", "bower_components",
}

# File patterns to skip
_IGNORE_EXTENSIONS = {
    ".lock", ".min.js", ".min.css", ".map", ".ico", ".png", ".jpg",
    ".jpeg", ".gif", ".svg", ".woff", ".woff2", ".ttf", ".eot",
    ".mp4", ".mp3", ".zip", ".tar", ".gz", ".exe", ".dll", ".so",
    ".pyc", ".pyo", ".class", ".jar", ".war",
}

# Extensions we care about for code analysis
_VALID_EXTENSIONS = {
    ".py", ".js", ".ts", ".jsx", ".tsx", ".json", ".md",
    ".yaml", ".yml", ".toml", ".cfg", ".ini", ".env.example",
    ".html", ".css", ".scss", ".sql", ".sh", ".dockerfile",
    ".go", ".rs", ".java", ".kt", ".rb", ".php", ".c", ".cpp", ".h",
}


def is_valid_file(file_entry: dict) -> bool:
    """Check if a file should be included in analysis using its full path."""
    # Use full_path if available (set by github_loader), fallback to path then name
    path = file_entry.get("full_path") or file_entry.get("path") or file_entry.get("name", "")
    path_lower = path.lower()

    # Check if any ignored directory is in the path
    path_parts = set(path_lower.replace("\\", "/").split("/"))
    if path_parts & _IGNORE_DIRS:
        return False

    # Check for ignored extensions
    for ext in _IGNORE_EXTENSIONS:
        if path_lower.endswith(ext):
            return False

    # Check for valid extensions
    for ext in _VALID_EXTENSIONS:
        if path_lower.endswith(ext):
            return True

    return False


def filter_files(files: list[dict]) -> list[dict]:
    """Filter a list of GitHub file entries to only include analyzable code files."""
    valid = [f for f in files if is_valid_file(f)]
    logger.info("Filtered %d → %d valid files", len(files), len(valid))
    return valid