import json
from pathlib import Path
from typing import Any

DEFAULT_MEMORY_FILE = Path("db/interview_memory.json")


def load_interview_history(
    session_id: str,
    memory_file: Path | str = DEFAULT_MEMORY_FILE,
) -> list[dict[str, Any]]:
    memory_path = Path(memory_file)
    if not memory_path.exists():
        return []

    try:
        data = json.loads(memory_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return []
    history = data.get(session_id, [])
    if not isinstance(history, list):
        return []
    return history


def save_interview_history(
    session_id: str,
    history: list[dict[str, Any]],
    memory_file: Path | str = DEFAULT_MEMORY_FILE,
) -> None:
    memory_path = Path(memory_file)
    memory_path.parent.mkdir(parents=True, exist_ok=True)

    if memory_path.exists():
        try:
            data = json.loads(memory_path.read_text(encoding="utf-8"))
            if not isinstance(data, dict):
                data = {}
        except json.JSONDecodeError:
            data = {}
    else:
        data = {}

    data[session_id] = history
    memory_path.write_text(json.dumps(data, indent=2), encoding="utf-8")
