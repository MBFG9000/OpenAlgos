"""Build lessons/index.json, the lesson list the catalog uses when there is no backend.

Usage:
    python scripts/build_index.py          # rewrite lessons/index.json
    python scripts/build_index.py --check  # only check it is up to date (for CI)
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LESSONS_DIR = ROOT / "lessons"
INDEX_PATH = LESSONS_DIR / "index.json"
FIELDS = ("id", "title", "description", "topic", "difficulty", "locale")


def build_index(lessons_dir: Path = LESSONS_DIR) -> list[dict]:
    entries = []
    for path in sorted(lessons_dir.glob("*.json")):
        if path.name == "index.json":
            continue
        with path.open(encoding="utf-8-sig") as f:
            lesson = json.load(f)
        entries.append({field: lesson.get(field) for field in FIELDS})
    return sorted(entries, key=lambda e: str(e["id"]))


def render(entries: list[dict]) -> str:
    return json.dumps(entries, ensure_ascii=False, indent=2) + "\n"


def main(argv: list[str]) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    entries = build_index()
    expected = render(entries)
    if "--check" in argv:
        current = INDEX_PATH.read_text(encoding="utf-8") if INDEX_PATH.exists() else ""
        if current != expected:
            print("lessons/index.json устарел: запустите python scripts/build_index.py и закоммитьте результат")
            return 1
        print("OK: lessons/index.json актуален")
        return 0
    INDEX_PATH.write_text(expected, encoding="utf-8", newline="\n")
    print(f"Записан lessons/index.json: уроков {len(entries)}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
