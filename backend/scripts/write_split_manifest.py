import json
import hashlib
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app.pipeline.gather import gather_dataset
from app.pipeline.clean import clean_records, split_records

gesture_root = ROOT / "data" / "raw" / "ISAC-Gesture" / "gestures"
records, _, _ = gather_dataset(gesture_root)
cleaned, _ = clean_records(records)
split_items, summary = split_records(cleaned)
payload = "".join(
    f"{item['participant']}:{item['repetition']}:{item['class_id']}:{item['split']}\n"
    for item in sorted(split_items, key=lambda item: (item["participant"], item["repetition"], item["class_id"], item["filename"]))
)
split_hash = hashlib.sha256(payload.encode()).hexdigest()
output = ROOT / "data" / "split-manifest.json"
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(json.dumps({
    "seed": 335,
    "split_hash": split_hash,
    "relative_root": "data/raw/ISAC-Gesture/gestures",
    "summary": summary,
    "items": [
        {
            "relative_path": str(Path(item["path"]).relative_to(ROOT)),
            "class_id": item["class_id"],
            "participant": item["participant"],
            "repetition": item["repetition"],
            "split": item["split"],
        }
        for item in sorted(split_items, key=lambda item: (item["participant"], item["repetition"], item["class_id"], item["filename"]))
    ],
}, indent=2), encoding="utf-8")
print(json.dumps({"split_hash": split_hash, "counts": summary["split_counts"]}))
