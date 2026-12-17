import argparse
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.pipeline.gather import REVISION, write_manifest


def run(root: Path) -> dict:
    destination = root / "ISAC-Gesture"
    root.mkdir(parents=True, exist_ok=True)
    if not (destination / ".git").exists():
        subprocess.run([
            "git", "clone", "--filter=blob:none", "--sparse",
            "https://github.com/ISAC-GROUP/ISAC-Gesture.git",
            str(destination),
        ], check=True)
    subprocess.run([
        "git", "-C", str(destination), "fetch", "--depth", "1",
        "origin", REVISION,
    ], check=True)
    subprocess.run([
        "git", "-C", str(destination), "sparse-checkout", "set",
        "gestures/0", "gestures/1", "gestures/2", "gestures/3",
        "gestures/4", "gestures/5", "gestures/6",
    ], check=True)
    subprocess.run([
        "git", "-C", str(destination), "checkout", "--detach", REVISION,
    ], check=True)
    gesture_root = destination / "gestures"
    summary = write_manifest(
        gesture_root,
        root / "manifest.jsonl",
        root / "rejected.jsonl",
    )
    (root / "acquisition.json").write_text(
        __import__("json").dumps(summary, indent=2),
        encoding="utf-8",
    )
    return summary


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--root",
        default="backend/data/raw",
        help="Ignored dataset destination",
    )
    arguments = parser.parse_args()
    print(run(Path(arguments.root)))
