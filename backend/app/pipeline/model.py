"""Custom CNN and two-channel EfficientNet-B0 implementations."""

import copy
import hashlib
import json
import random
import platform
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterable

import numpy as np
import torch
import torchvision
from torch import nn
from torch.utils.data import DataLoader, TensorDataset

from app.pipeline.features import IMAGE_SIZE, preprocess_image


CLASS_ORDER = [0, 1, 2, 3, 4, 5, 6]
SEED = 335


class CustomCNN(nn.Module):
    def __init__(self, num_classes: int = 7, dropout: float = 0.25):
        super().__init__()
        blocks = []
        in_channels = 2
        for width in (24, 48, 80):
            blocks.extend([
                nn.Conv2d(in_channels, width, 3, padding=1, bias=False),
                nn.BatchNorm2d(width),
                nn.SiLU(),
                nn.Conv2d(width, width, 3, padding=1, bias=False),
                nn.BatchNorm2d(width),
                nn.SiLU(),
                nn.MaxPool2d(2),
            ])
            in_channels = width
        self.features = nn.Sequential(*blocks)
        self.classifier = nn.Sequential(
            nn.AdaptiveAvgPool2d((7, 5)),
            nn.Flatten(),
            nn.Linear(80 * 7 * 5, 112),
            nn.SiLU(),
            nn.Dropout(dropout),
            nn.Linear(112, num_classes),
        )

    def forward(self, images: torch.Tensor) -> torch.Tensor:
        return self.classifier(self.features(images))


def make_efficientnet(num_classes: int = 7, pretrained: bool = False) -> nn.Module:
    weights = torchvision.models.EfficientNet_B0_Weights.DEFAULT if pretrained else None
    network = torchvision.models.efficientnet_b0(weights=weights, dropout=0.20)
    stem = network.features[0][0]
    replacement = nn.Conv2d(
        2,
        stem.out_channels,
        kernel_size=stem.kernel_size,
        stride=stem.stride,
        padding=stem.padding,
        bias=False,
    )
    with torch.no_grad():
        replacement.weight.copy_(stem.weight.mean(dim=1, keepdim=True).repeat(1, 2, 1, 1) * 1.5)
    network.features[0][0] = replacement
    network.classifier[1] = nn.Linear(network.classifier[1].in_features, num_classes)
    return network


def augment_features(features: torch.Tensor, rng: random.Random | None = None) -> torch.Tensor:
    if rng is None:
        rng = random
    dy = rng.randint(-3, 3)
    dx = rng.randint(-16, 16)
    padded = torch.nn.functional.pad(
        features,
        (16, 16, 3, 3),
        mode="replicate",
    )
    shifted = padded[
        :,
        :,
        3 - dy:3 - dy + IMAGE_SIZE[0],
        16 - dx:16 - dx + IMAGE_SIZE[1],
    ]
    gain = 0.75 + 0.50 * torch.rand(
        len(features),
        1,
        1,
        1,
        device=features.device,
    )
    return shifted * gain


def set_seed(seed: int = SEED) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


def file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def macro_f1(probabilities: np.ndarray, labels: np.ndarray) -> float:
    predictions = probabilities.argmax(axis=1)
    scores = []
    for class_id in range(7):
        tp = int(((predictions == class_id) & (labels == class_id)).sum())
        fp = int(((predictions == class_id) & (labels != class_id)).sum())
        fn = int(((predictions != class_id) & (labels == class_id)).sum())
        precision = tp / (tp + fp) if tp + fp else 0.0
        recall = tp / (tp + fn) if tp + fn else 0.0
        scores.append(2 * precision * recall / (precision + recall) if precision + recall else 0.0)
    return float(np.mean(scores))


class ImagePredictor(nn.Module):
    def __init__(self, classifier: nn.Module):
        super().__init__()
        self.classifier = classifier

    def forward(self, rgb: torch.Tensor) -> torch.Tensor:
        features = torch.nn.functional.avg_pool2d(
            torch.cat((
                rgb[:, 0:1] - rgb[:, 2:3],
                0.299 * rgb[:, 0:1] + 0.587 * rgb[:, 1:2] + 0.114 * rgb[:, 2:3],
            ), dim=1),
            3,
            stride=1,
            padding=1,
            count_include_pad=False,
        )
        row = features.median(dim=-1, keepdim=True).values
        residual = features - row
        outer = torch.cat((residual[:, :, :20], residual[:, :, -20:]), dim=2)
        column = outer.median(dim=-2, keepdim=True).values
        return self.classifier(4.0 * (residual - column))
