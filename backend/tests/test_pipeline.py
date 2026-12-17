import json
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
import torch
from PIL import Image
import numpy as np

from app.pipeline.gather import gather_dataset
from app.pipeline.clean import clean_records, split_records
from app.pipeline.features import motion_features, preprocess_image
from app.pipeline.model import CustomCNN, make_efficientnet
from app.pipeline.evaluate import evaluate_predictions
from app.pipeline.features import rgb_bytes


def test_real_dataset_manifest_counts():
    root = Path("data/raw/ISAC-Gesture/gestures")
    records, rejected, summary = gather_dataset(root)
    if root.exists():
        assert summary["valid_records"] == 1820
        assert all(summary["class_counts"][str(index)] == 260 for index in range(7))
        assert rejected == []


def test_feature_shape_and_determinism():
    image = np.full((112, 112, 3), 128, dtype=np.uint8)
    with TemporaryDirectory() as directory:
        path = Path(directory) / "fixture.png"
        Image.fromarray(image).save(path)
        first = preprocess_image(str(path))
        second = preprocess_image(str(path))
    assert first.shape == (2, 112, 112)
    assert torch.isfinite(first).all()
    assert torch.allclose(first, second)


def test_custom_and_efficientnet_shapes():
    rgb_features = torch.zeros(2, 2, 112, 112)
    custom = CustomCNN()
    efficientnet = make_efficientnet(pretrained=False)
    assert custom(rgb_features).shape == (2, 7)
    assert efficientnet(rgb_features).shape == (2, 7)


def test_duplicate_and_group_separation():
    root = Path("data/raw/ISAC-Gesture/gestures")
    records, _, _ = gather_dataset(root)
    if not records:
        assert True
        return
    cleaned, duplicate_summary = clean_records(records)
    split, summary = split_records(cleaned)
    assert duplicate_summary["after"] == len(cleaned)
    assert summary["group_leaked_groups"] == 0
    assert set(summary["class_coverage"]["test"]) == set(range(7))


def test_rgb_upload_bytes_shape():
    image = np.full((224, 224, 3), 128, dtype=np.uint8)
    from io import BytesIO
    buffer = BytesIO()
    Image.fromarray(image).save(buffer, format="PNG")
    rgb = rgb_bytes(buffer.getvalue())
    assert rgb.shape == (3, 112, 112)
    assert float(rgb.min()) >= 0.0
    assert float(rgb.max()) <= 1.0


def test_genuine_roc_points_are_present():
    truth = np.asarray([0, 0, 1, 1], dtype=np.int64)
    probabilities = np.asarray([
        [0.9, 0.1],
        [0.8, 0.2],
        [0.3, 0.7],
        [0.2, 0.8],
    ], dtype=np.float64)
    probabilities = np.pad(probabilities, ((0, 0), (0, 5)), mode="constant")
    metrics = evaluate_predictions(
        truth,
        probabilities,
        [0, 1, 2, 3, 4, 5, 6],
        "fixture",
        "fixture-split",
    )
    assert "0" in metrics["roc"]
    assert "1" in metrics["roc"]
    assert len(metrics["roc"]["0"]["fpr"]) == len(metrics["roc"]["0"]["tpr"])
