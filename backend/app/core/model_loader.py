import hashlib
import json
from pathlib import Path
from typing import Any

import torch


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def verify_model_bundle(model_path: Path) -> tuple[Any, dict[str, Any], dict[str, Any] | None]:
    manifest_path = model_path.with_name("active_model.json")
    preprocessing_path = model_path.with_name("preprocessing.json")
    metrics_path = model_path.with_name("metrics.json")
    if not model_path.is_file() or not manifest_path.is_file():
        raise RuntimeError("active model or manifest is missing")
    if not preprocessing_path.is_file():
        raise RuntimeError("preprocessing manifest is missing")

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    preprocessing = json.loads(preprocessing_path.read_text(encoding="utf-8"))
    if manifest.get("artifact_sha256") != sha256(model_path):
        raise RuntimeError("active model checksum mismatch")
    if manifest.get("class_order") != [0, 1, 2, 3, 4, 5, 6]:
        raise RuntimeError("unexpected class order")
    if manifest.get("preprocessing_version") != preprocessing.get("preprocessing_version"):
        raise RuntimeError("preprocessing version mismatch")

    model = torch.jit.load(str(model_path), map_location="cpu").eval()
    with torch.inference_mode():
        scores = model(torch.zeros(1, 3, 112, 112)).softmax(dim=1)
    if tuple(scores.shape) != (1, 7):
        raise RuntimeError("model output shape is not 1x7")
    if not bool(torch.isfinite(scores).all()):
        raise RuntimeError("model returned non-finite scores")

    metrics = json.loads(metrics_path.read_text(encoding="utf-8")) if metrics_path.is_file() else None
    return model, manifest, metrics
