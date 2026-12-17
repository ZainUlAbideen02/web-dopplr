"""Notebook-compatible DOPPLR image preprocessing."""

from typing import Literal

import torch
import io
import torch.nn.functional as functional
from PIL import Image
import numpy as np


IMAGE_SIZE = (112, 112)
EDGE_ROWS = 20
FEATURE_SCALE = 4.0


def resize_normalize_rgb(path: str) -> torch.Tensor:
    with Image.open(path) as image:
        rgb = image.convert("RGB").resize(
            IMAGE_SIZE,
            Image.Resampling.BILINEAR,
        )
        import numpy as np
        array = np.asarray(rgb, dtype="float32") / 255.0
    return torch.from_numpy(array).permute(2, 0, 1).contiguous()


def motion_features(rgb: torch.Tensor) -> torch.Tensor:
    if rgb.ndim == 3:
        rgb = rgb.unsqueeze(0)
    if tuple(rgb.shape[-2:]) != IMAGE_SIZE:
        raise ValueError("RGB input must end with 112x112.")
    if rgb.shape[1] != 3:
        raise ValueError("RGB input must have three channels.")

    contrast = rgb[:, 0:1] - rgb[:, 2:3]
    luminance = (
        0.299 * rgb[:, 0:1]
        + 0.587 * rgb[:, 1:2]
        + 0.114 * rgb[:, 2:3]
    )
    signal = torch.cat((contrast, luminance), dim=1)
    smooth = functional.avg_pool2d(
        signal,
        kernel_size=3,
        stride=1,
        padding=1,
        count_include_pad=False,
    )
    residual = smooth - smooth.median(dim=-1, keepdim=True).values
    outer = torch.cat(
        (residual[:, :, :EDGE_ROWS], residual[:, :, -EDGE_ROWS:]),
        dim=2,
    )
    column_background = outer.median(dim=-2, keepdim=True).values
    result = FEATURE_SCALE * (residual - column_background)
    if rgb.shape[0] == 1:
        return result[0]
    return result


def preprocess_image(path: str) -> torch.Tensor:
    return motion_features(resize_normalize_rgb(path))


def preprocess_bytes(contents: bytes) -> torch.Tensor:
    with Image.open(io.BytesIO(contents)) as image:
        image.verify()
    with Image.open(io.BytesIO(contents)) as image:
        rgb = image.convert("RGB").resize(
            IMAGE_SIZE,
            Image.Resampling.BILINEAR,
        )
        array = np.asarray(rgb, dtype="float32") / 255.0
    tensor = torch.from_numpy(array).permute(2, 0, 1).contiguous()
    return motion_features(tensor)


def rgb_bytes(contents: bytes) -> torch.Tensor:
    with Image.open(io.BytesIO(contents)) as image:
        image.verify()
    with Image.open(io.BytesIO(contents)) as image:
        if image.width < 16 or image.height < 16 or image.width > 4096 or image.height > 4096:
            raise ValueError("image dimensions out of bounds")
        rgb = image.convert("RGB").resize(
            IMAGE_SIZE,
            Image.Resampling.BILINEAR,
        )
        array = np.asarray(rgb, dtype="float32") / 255.0
    return torch.from_numpy(array).permute(2, 0, 1).contiguous()
