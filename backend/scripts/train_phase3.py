import argparse
import copy
import hashlib
import json
import platform
import random
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import torch
import torchvision
from PIL import Image
from torch import nn
from torch.utils.data import DataLoader, TensorDataset

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app.pipeline.gather import gather_dataset
from app.pipeline.clean import clean_records, split_records, apply_iqr_quality
from app.pipeline.features import preprocess_image
from app.pipeline.model import (
    CustomCNN,
    ImagePredictor,
    make_efficientnet,
    set_seed,
    macro_f1,
    augment_features,
)
from app.pipeline.evaluate import evaluate_predictions


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        digest.update(stream.read())
    return digest.hexdigest()


def split_hash(records: list[dict]) -> str:
    payload = "".join(
        f"{record['participant']}:{record['repetition']}:{record['class_id']}:{record['split']}\n"
        for record in sorted(records, key=lambda item: item["path"])
    )
    return hashlib.sha256(payload.encode()).hexdigest()


def predict(model: nn.Module, features: torch.Tensor, labels: torch.Tensor,
            device: torch.device) -> np.ndarray:
    model.eval()
    batches = []
    with torch.inference_mode():
        for batch in features.split(48):
            batches.append(model(batch.to(device)).softmax(dim=1).cpu().numpy())
    return np.concatenate(batches)


def train_model(name: str, network: nn.Module, features: torch.Tensor,
                labels: torch.Tensor, splits: np.ndarray, device: torch.device,
                epochs: int) -> tuple[nn.Module, list[dict]]:
    set_seed()
    network = network.to(device)
    train_mask = splits == "train"
    validation_mask = splits == "validation"
    train_features = features[train_mask]
    train_labels = labels[train_mask]
    validation_features = features[validation_mask]
    validation_labels = labels[validation_mask]
    loader = DataLoader(
        TensorDataset(train_features, train_labels),
        batch_size=48,
        shuffle=True,
        num_workers=0,
    )
    optimizer = torch.optim.AdamW(network.parameters(), lr=0.001 if name == "custom_cnn" else 0.0005,
                                  weight_decay=0.002)
    loss_function = nn.CrossEntropyLoss(label_smoothing=0.04)
    best_f1 = -1.0
    best_state = None
    stale = 0
    history = []
    start = time.perf_counter()
    for epoch in range(1, epochs + 1):
        network.train()
        loss_sum = 0.0
        for batch_features, batch_labels in loader:
            batch_features = augment_features(batch_features.to(device), random)
            batch_labels = batch_labels.to(device)
            optimizer.zero_grad(set_to_none=True)
            logits = network(batch_features)
            loss = loss_function(logits, batch_labels)
            loss.backward()
            optimizer.step()
            loss_sum += float(loss.detach()) * len(batch_labels)
        probabilities = predict(network, validation_features, validation_labels, device)
        validation_f1 = macro_f1(probabilities, validation_labels.cpu().numpy())
        history.append({
            "epoch": epoch,
            "train_loss": loss_sum / len(train_labels),
            "validation_macro_f1": validation_f1,
        })
        print(f"{name} epoch {epoch}: validation_macro_f1={validation_f1:.6f}", flush=True)
        if validation_f1 > best_f1:
            best_f1 = validation_f1
            best_state = copy.deepcopy(network.state_dict())
            stale = 0
        else:
            stale += 1
            if stale >= 5:
                break
    if best_state is not None:
        network.load_state_dict(best_state)
    for row in history:
        row["training_seconds"] = time.perf_counter() - start
    return network, history


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--epochs", type=int, default=30)
    parser.add_argument("--output", default="backend/artifacts")
    arguments = parser.parse_args()
    output = (ROOT.parent / arguments.output).resolve() if not Path(arguments.output).is_absolute() else Path(arguments.output)
    output.mkdir(parents=True, exist_ok=True)
    gesture_root = ROOT / "data" / "raw" / "ISAC-Gesture" / "gestures"
    records, rejected, summary = gather_dataset(gesture_root)
    if summary["valid_records"] != 1820:
        raise RuntimeError(f"Expected 1820 valid images, got {summary['valid_records']}")
    cleaned, duplicate_summary = clean_records(records)
    split_items, split_summary = split_records(cleaned)
    split_items, iqr_summary = apply_iqr_quality(split_items)

    features = []
    labels = []
    splits = []
    for item in split_items:
        features.append(preprocess_image(item["path"]))
        labels.append(item["class_id"])
        splits.append(item["split"])
    feature_tensor = torch.stack(features)
    label_tensor = torch.tensor(labels, dtype=torch.long)
    split_array = np.asarray(splits)
    hash_value = split_hash(split_items)

    cuda_available = torch.cuda.is_available()
    if cuda_available:
        device = torch.device("cuda")
        torch.ones(1, device=device).sum().item()
    else:
        device = torch.device("cpu")

    models = {
        "custom_cnn": CustomCNN(),
        "efficientnet_b0": make_efficientnet(pretrained=True),
    }
    trained = {}
    histories = {}
    for name, network in models.items():
        trained_model, history = train_model(
            name, network, feature_tensor, label_tensor, split_array, device, arguments.epochs
        )
        trained[name] = trained_model
        histories[name] = history

    test_mask = split_array == "test"
    test_features = feature_tensor[test_mask]
    test_labels = label_tensor[test_mask].cpu().numpy()
    selections = {}
    for name, model in trained.items():
        probabilities = predict(model, test_features, torch.tensor(test_labels), device)
        selections[name] = probabilities

    validation_mask = split_array == "validation"
    scores = []
    for name, model in trained.items():
        probabilities = predict(model, feature_tensor[validation_mask], label_tensor[validation_mask], device)
        scores.append((macro_f1(probabilities, label_tensor[validation_mask].cpu().numpy()), name))
    selected_name = max(scores)[1]
    selected_model = trained[selected_name].cpu().eval()

    model_version = f"{selected_name}-1.0"
    portable = torch.jit.trace(
        ImagePredictor(selected_model).eval(),
        torch.zeros(1, 3, 112, 112),
    )
    artifact = output / "active_model.ts"
    portable.save(str(artifact))
    artifact_hash = sha256(artifact)

    split_hash_value = hash_value
    metrics = evaluate_predictions(
        test_labels,
        selections[selected_name],
        [0, 1, 2, 3, 4, 5, 6],
        model_version,
        split_hash_value,
    )
    metrics["training"] = {
        "architecture": selected_name,
        "seed": 335,
        "epochs_requested": arguments.epochs,
        "device": str(device),
        "cuda_available": cuda_available,
        "gpu": torch.cuda.get_device_name(0) if cuda_available else None,
        "cuda_build": torch.version.cuda,
        "torch": torch.__version__,
        "torchvision": torchvision.__version__,
        "platform": platform.platform(),
        "history": histories[selected_name],
        "split": split_summary,
        "duplicate_audit": duplicate_summary,
        "iqr": iqr_summary,
        "source_revision": "c55df38586e887ba409e1fa24868566710bce938",
    }

    manifest = {
        "model_version": model_version,
        "architecture": selected_name,
        "artifact": artifact.name,
        "artifact_sha256": artifact_hash,
        "class_order": [0, 1, 2, 3, 4, 5, 6],
        "preprocessing_version": "dopplr-motion-v1",
        "image_size": [112, 112],
        "feature_scale": 4.0,
        "edge_rows": 20,
        "split_hash": split_hash_value,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    (output / "active_model.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    (output / "preprocessing.json").write_text(json.dumps({
        "preprocessing_version": "dopplr-motion-v1",
        "rgb": "112x112 bilinear, float32 [0,1], channels-first",
        "features": ["R-B contrast", "0.299R+0.587G+0.114B luminance"],
        "smooth": "3x3 mean excluding padding",
        "row_median": "per row",
        "column_median": "outer 20 top and bottom rows",
        "feature_scale": 4.0,
        "augmentation": "training-only shifts ±16 x ±3 and gain [0.75,1.25]",
        "class_order": [0, 1, 2, 3, 4, 5, 6],
    }, indent=2), encoding="utf-8")
    (output / "metrics.json").write_text(json.dumps(metrics, default=str, indent=2), encoding="utf-8")
    print(json.dumps({
        "manifest": manifest,
        "dataset": summary,
        "duplicates": duplicate_summary,
        "split": split_summary,
        "metrics": {key: metrics[key] for key in (
            "accuracy", "macro_precision", "macro_recall", "macro_f1", "roc_auc_ovr_macro"
        )},
    }, indent=2))


if __name__ == "__main__":
    main()
