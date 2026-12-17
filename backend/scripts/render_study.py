"""Render public teaching figures from the pinned study. No training or database writes."""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import torch
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from app.pipeline.features import motion_features, resize_normalize_rgb
from app.pipeline.gather import gather_dataset
from app.pipeline.model import CustomCNN

DATA = ROOT / "data/raw/ISAC-Gesture/gestures"
OUT = ROOT.parent / "frontend/public/study"
MODEL = ROOT / "artifacts/active_model.ts"


def plot(name, values, limits):
    """Map absolute response to the site's three-color scale."""
    level = np.clip((values - limits[0]) / (limits[1] - limits[0]), 0, 1)
    palette = np.array([[3, 18, 17], [0, 174, 187], [232, 228, 211]])
    pixels = np.stack([np.interp(level, [0, .62, 1], channel)
                       for channel in palette.T], axis=-1)
    Image.fromarray(pixels.astype(np.uint8)).save(OUT / f"{name}.png")


@torch.inference_mode()
def render():
    torch.set_num_threads(1)
    metadata = json.loads(MODEL.with_suffix(".json").read_text())
    if (metadata["model_version"] != "custom_cnn-1.0" or
            hashlib.sha256(MODEL.read_bytes()).hexdigest() != metadata["artifact_sha256"]):
        raise ValueError("Expected the verified custom_cnn-1.0 model")
    records, rejected, summary = gather_dataset(DATA)
    if rejected or any(n != 260 for n in summary["class_counts"].values()):
        raise ValueError("Expected seven complete classes of 260 images")

    # Reuse the same public example as the walkthrough. Average across feature channels.
    exported = torch.jit.load(str(MODEL), map_location="cpu").eval()
    cnn = CustomCNN().eval()
    cnn.load_state_dict(exported.classifier.state_dict())
    rgb = resize_normalize_rgb(DATA / "0/P1-sss-0-1-lab-none-new-1.png")
    tensor = motion_features(rgb)[None]
    stages = []
    for layer in cnn.features:
        tensor = layer(tensor)
        if isinstance(layer, torch.nn.MaxPool2d):
            stages.append(tensor[0].abs().mean(0).numpy())
    scores = cnn.classifier(tensor)
    torch.testing.assert_close(scores, exported(rgb[None]))
    print("Example probabilities", scores.softmax(1).tolist())

    # Dataset illustrations use all classes and partitions. They never feed the model.
    sums = torch.zeros(7, 112, 112)
    for item in records:
        sums[item.class_id] += motion_features(resize_normalize_rgb(item.path))[0].abs()
    averages = (sums / 260).numpy()
    OUT.mkdir(parents=True, exist_ok=True)
    for index, stage in enumerate(stages):
        plot(f"block-{index + 1}", stage, np.percentile(stage, [5, 99.8]))
    limits = np.percentile(averages, [5, 99.8])
    for index, average in enumerate(averages):
        plot(f"class-{index}", average, limits)


if __name__ == "__main__":
    render()
