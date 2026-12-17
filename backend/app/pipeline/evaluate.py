"""Held-out evaluation and metrics storage helpers."""

from datetime import datetime, timezone
from typing import Any

import numpy as np
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    precision_recall_fscore_support,
    roc_auc_score,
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
    }
