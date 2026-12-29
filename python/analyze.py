"""Optional tiny project-inspection helper. Uses only the Python standard library."""
from pathlib import Path
import sys

root = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
ignored = {"node_modules", ".git", "dist", ".venv", "__pycache__"}
files = [p for p in root.rglob("*") if p.is_file() and not any(part in ignored for part in p.parts)]
print(f"Project: {root}")
print(f"Files: {len(files)}")
for path in files[:100]:
    try:
        print(f"{path.relative_to(root)} ({path.stat().st_size} bytes)")
    except OSError:
        pass
