"""Held-out evaluation and metrics storage helpers."""

from datetime import datetime, timezone
from typing import Any

import numpy as np
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    precision_recall_fscore_support,
    roc_auc_score,
    roc_curve,
)


def evaluate_predictions(
    truth: np.ndarray,
    probabilities: np.ndarray,
    class_order: list[int],
    model_version: str,
    split_hash: str,
) -> dict[str, Any]:
    predicted = probabilities.argmax(axis=1)
    precision, recall, f1, support = precision_recall_fscore_support(
        truth,
        predicted,
        labels=class_order,
        zero_division=0,
    )
    matrix = confusion_matrix(truth, predicted, labels=class_order)
    auc = float(roc_auc_score(
        truth,
        probabilities,
        labels=class_order,
        multi_class="ovr",
        average="macro",
    ))
    roc = {}
    for index, class_id in enumerate(class_order):
        binary_truth = (truth == class_id).astype(int)
        fpr, tpr, thresholds = roc_curve(binary_truth, probabilities[:, index])
        roc[str(class_id)] = {
            "class_id": class_id,
            "fpr": [float(value) for value in fpr],
            "tpr": [float(value) for value in tpr],
            "thresholds": [float(value) for value in thresholds],
            "auc": float(roc_auc_score(binary_truth, probabilities[:, index])) if len(set(binary_truth)) > 1 else None,
        }
    return {
        "model_version": model_version,
        "timestamp": datetime.now(timezone.utc),
        "class_order": class_order,
        "split_hash": split_hash,
        "accuracy": float(accuracy_score(truth, predicted)),
        "macro_precision": float(precision.mean()),
        "macro_recall": float(recall.mean()),
        "macro_f1": float(f1.mean()),
        "roc_auc_ovr_macro": auc,
        "confusion_matrix": matrix.tolist(),
        "support": support.tolist(),
        "per_class": [
            {
                "class_id": class_id,
                "precision": float(precision[index]),
                "recall": float(recall[index]),
                "f1": float(f1[index]),
                "support": int(support[index]),
            }
            for index, class_id in enumerate(class_order)
        ],
        "roc": roc,
    }
