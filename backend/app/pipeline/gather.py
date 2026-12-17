"""Stage 1 gathering module reserved for the pinned ISAC-Gesture inventory."""
import hashlib
import re
from pathlib import Path
from typing import Iterable

from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, ConfigDict, Field


REVISION = "c55df38586e887ba409e1fa24868566710bce938"
SUPPORTED_EXTENSIONS = {".png"}


class ManifestRecord(BaseModel):
    model_config = ConfigDict(extra="forbid")

    path: str
    sha256: str
    class_id: int = Field(ge=0, le=6)
    filename: str
    participant: str
    repetition: str
    width: int
    height: int
    mode: str


def parse_filename(filename: str) -> tuple[str, str] | None:
    match = re.match(r"^([^_-]+)[_-].*-(\d+)\.png$", filename, re.I)
    if not match:
        return None
    return match.group(1).lower(), match.group(2)


def gather_dataset(root: Path) -> tuple[list[ManifestRecord], list[dict], dict]:
    records: list[ManifestRecord] = []
    rejected: list[dict] = []
    total = 0

    for class_id in range(7):
        class_dir = root / str(class_id)
        if not class_dir.is_dir():
            rejected.append({"path": str(class_dir), "reason": "missing class directory"})
            continue
        for path in sorted(class_dir.iterdir()):
            if not path.is_file():
                continue
            total += 1
            if path.suffix.lower() not in SUPPORTED_EXTENSIONS:
                rejected.append({"path": str(path), "reason": "unsupported extension"})
                continue
            parsed = parse_filename(path.name)
            if parsed is None:
                rejected.append({"path": str(path), "reason": "missing participant or repetition"})
                continue
            try:
                with Image.open(path) as image:
                    image.verify()
                with Image.open(path) as image:
                    rgb = image.convert("RGB")
                    digest = hashlib.sha256(rgb.tobytes()).hexdigest()
                    records.append(ManifestRecord(
                        path=str(path),
                        sha256=digest,
                        class_id=class_id,
                        filename=path.name,
                        participant=parsed[0],
                        repetition=parsed[1],
                        width=rgb.width,
                        height=rgb.height,
                        mode=rgb.mode,
                    ))
            except (UnidentifiedImageError, OSError, ValueError) as exc:
                rejected.append({"path": str(path), "reason": f"unreadable: {exc}"})

    summary = {
        "source_revision": REVISION,
        "total_candidates": total,
        "valid_records": len(records),
        "rejected_records": len(rejected),
        "class_counts": {
            str(class_id): sum(record.class_id == class_id for record in records)
            for class_id in range(7)
        },
    }
    return records, rejected, summary


def write_manifest(
    root: Path,
    manifest_path: Path,
    reject_log_path: Path,
) -> dict:
    records, rejected, summary = gather_dataset(root)
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest_path.write_text(
        "".join(record.model_dump_json() + "\n" for record in records),
        encoding="utf-8",
    )
    reject_log_path.write_text(
        "".join(__import__("json").dumps(item) + "\n" for item in rejected),
        encoding="utf-8",
    )
    return summary
