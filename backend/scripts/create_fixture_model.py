import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

import torch
from torch import nn

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "artifacts"
OUTPUT.mkdir(parents=True, exist_ok=True)


class FixturePredictor(nn.Module):
    def forward(self, rgb: torch.Tensor) -> torch.Tensor:
        batch = rgb[:, 0:1]
        pooled = torch.nn.functional.adaptive_avg_pool2d(batch, (1, 1)).flatten(1)
        logits = torch.cat([
            pooled[:, 0:1] * (1.0 + index * 0.01) for index in range(7)
        ], dim=1)
        return logits


model = torch.jit.trace(FixturePredictor().eval(), torch.zeros(1, 3, 112, 112))
artifact = OUTPUT / "active_model.ts"
model.save(str(artifact))
artifact_sha256 = hashlib.sha256(artifact.read_bytes()).hexdigest()

manifest = {
    "model_version": "fixture-smoke-1.0",
    "architecture": "fixture-cnn",
    "artifact": artifact.name,
    "artifact_sha256": artifact_sha256,
    "class_order": [0, 1, 2, 3, 4, 5, 6],
    "preprocessing_version": "dopplr-motion-v1",
    "image_size": [112, 112],
    "feature_scale": 4.0,
    "edge_rows": 20,
    "split_hash": "fixture-only-no-held-out-training",
    "created_at": datetime.now(timezone.utc).isoformat(),
}
(OUTPUT / "active_model.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
(OUTPUT / "preprocessing.json").write_text(json.dumps({
    "preprocessing_version": "dopplr-motion-v1",
    "fixture": True,
    "class_order": [0, 1, 2, 3, 4, 5, 6],
}, indent=2), encoding="utf-8")
(OUTPUT / "metrics.json").write_text(json.dumps({
    "model_version": "fixture-smoke-1.0",
    "fixture": True,
    "accuracy": 0.0,
    "macro_precision": 0.0,
    "macro_recall": 0.0,
    "macro_f1": 0.0,
    "roc_auc_ovr_macro": 0.0,
    "confusion_matrix": [[0] * 7 for _ in range(7)],
    "support": [0] * 7,
    "class_order": [0, 1, 2, 3, 4, 5, 6],
    "per_class": [
        {"class_id": index, "precision": 0.0, "recall": 0.0, "f1": 0.0, "support": 0}
        for index in range(7)
    ],
}, indent=2), encoding="utf-8")
print(json.dumps({"artifact": str(artifact), "model_version": manifest["model_version"], "fixture": True}))
