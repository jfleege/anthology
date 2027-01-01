"""Regenerate static collection manifests. Run after adding JSON files by hand."""
from pathlib import Path
import json
import re
import tempfile
import os

ROOT = Path(__file__).resolve().parents[1]
CATEGORIES = ("books", "movies", "music", "games", "art")
SAFE_ID = re.compile(r"^[a-zA-Z0-9_-]{1,100}$")

def atomic_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, suffix=".tmp", delete=False) as f:
        tmp = Path(f.name)
        json.dump(value, f, ensure_ascii=False, indent=2)
        f.write("\n")
    try:
        os.replace(tmp, path)
    finally:
        tmp.unlink(missing_ok=True)

def update_indexes(root=ROOT):
    counts = {}
    for category in CATEGORIES:
        folder = root / "content" / category
        folder.mkdir(parents=True, exist_ok=True)
        names = []
        for p in sorted(folder.glob("*.json")):
            if p.name == "index.json" or not SAFE_ID.fullmatch(p.stem) or p.is_symlink():
                continue
            try:
                data = json.loads(p.read_text(encoding="utf-8"))
                if isinstance(data, dict) and isinstance(data.get("title"), str) and data["title"].strip():
                    names.append(p.name)
                else:
                    print(f"Skipping invalid entry: {p.relative_to(root)}")
            except (ValueError, OSError):
                print(f"Skipping invalid JSON: {p.relative_to(root)}")
        index = folder / "index.json"
        try:
            previous = json.loads(index.read_text())
        except (ValueError, OSError):
            previous = None
        if previous != names:
            atomic_json(index, names)
        counts[category] = len(names)
    return counts

if __name__ == "__main__":
    print(update_indexes())
