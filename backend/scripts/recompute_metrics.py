import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import torch
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app.core.model_loader import verify_model_bundle
from app.pipeline.gather import gather_dataset
from app.pipeline.clean import clean_records, split_records
from app.pipeline.evaluate import evaluate_predictions


def recompute_current_metrics() -> dict:
    artifact = ROOT / "artifacts" / "active_model.ts"
    model, manifest, _ = verify_model_bundle(artifact)
    gesture_root = ROOT / "data" / "raw" / "ISAC-Gesture" / "gestures"
    records, _, _ = gather_dataset(gesture_root)
    cleaned, _ = clean_records(records)
    split_items, split_summary = split_records(cleaned)
    test_items = [item for item in split_items if item["split"] == "test"]
    truth = np.asarray([item["class_id"] for item in test_items], dtype=np.int64)
    rgb_batches = []
    for item in test_items:
        with Image.open(item["path"]) as image:
            resized = image.convert("RGB").resize((112, 112), Image.Resampling.BILINEAR)
            array = np.asarray(resized, dtype=np.float32) / 255.0
        rgb_batches.append(torch.from_numpy(array).permute(2, 0, 1))
    rgb = torch.stack(rgb_batches)
    with torch.inference_mode():
        probabilities = model(rgb).softmax(dim=1).cpu().numpy()
    payload = "".join(
        f"{item['participant']}:{item['repetition']}:{item['class_id']}:{item['split']}\n"
        for item in sorted(test_items, key=lambda item: item["path"])
    )
    split_hash = hashlib.sha256(payload.encode()).hexdigest()
    metrics = evaluate_predictions(
        truth,
        probabilities,
        [0, 1, 2, 3, 4, 5, 6],
        manifest["model_version"],
        split_hash,
    )
    metrics["artifact_sha256"] = manifest["artifact_sha256"]
    metrics["test_support"] = len(test_items)
    metrics["training"] = {
        "architecture": manifest["architecture"],
        "seed": 335,
        "source_revision": "c55df38586e887ba409e1fa24868566710bce938",
        "split": split_summary,
    }
    artifact.with_name("metrics.json").write_text(
        json.dumps(metrics, default=str, indent=2),
        encoding="utf-8",
    )
    return metrics


if __name__ == "__main__":
    print(json.dumps(recompute_current_metrics(), default=str, indent=2))
