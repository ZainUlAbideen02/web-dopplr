"""Dataset cleaning, duplicate removal and reproducible split logic."""

import hashlib
import random

import numpy as np
from PIL import Image

from app.pipeline.gather import ManifestRecord


SEED = 335


def clean_records(records: list[ManifestRecord]) -> tuple[list[dict], dict]:
    deduplicated: list[dict] = []
    seen: dict[str, dict] = {}
    conflicts = 0
    duplicates = 0
    for record in records:
        with Image.open(record.path) as image:
            rgb = image.convert("RGB")
            digest = hashlib.sha256(str(rgb.size).encode() + rgb.tobytes()).hexdigest()
        previous = seen.get(digest)
        if previous and previous["class_id"] != record.class_id:
            conflicts += 1
            continue
        if previous:
            duplicates += 1
            continue
        item = record.model_dump()
        item["rgb_sha256"] = digest
        seen[digest] = item
        deduplicated.append(item)
    return deduplicated, {
        "before": len(records),
        "after": len(deduplicated),
        "exact_duplicate_removed": duplicates,
        "cross_label_conflicts_removed": conflicts,
    }


def split_records(records: list[dict]) -> tuple[list[dict], dict]:
    rng = random.Random(SEED)
    groups: dict[tuple[str, str], list[dict]] = {}
    for record in records:
        groups.setdefault((record["participant"], record["repetition"]), []).append(record)

    participant_keys: dict[str, list[tuple[str, str]]] = {}
    for participant, repetition in sorted(groups):
        participant_keys.setdefault(participant, []).append((participant, repetition))

    test_keys: set[tuple[str, str]] = set()
    remaining_keys: set[tuple[str, str]] = set()
    for participant, keys in participant_keys.items():
        shuffled = sorted(keys)
        rng.shuffle(shuffled)
        test_count = max(1, round(len(shuffled) * 0.20))
        test_keys.update(shuffled[:test_count])
        remaining_keys.update(shuffled[test_count:])

    remaining_by_participant: dict[str, list[tuple[str, str]]] = {}
    for key in sorted(remaining_keys):
        remaining_by_participant.setdefault(key[0], []).append(key)
    validation_keys: set[tuple[str, str]] = set()
    for participant, keys in remaining_by_participant.items():
        shuffled = sorted(keys)
        rng.shuffle(shuffled)
        validation_count = max(1, round(len(shuffled) * 0.20))
        validation_keys.update(shuffled[:validation_count])

    split_items: list[dict] = []
    split_counts = {"train": 0, "validation": 0, "test": 0}
    for record in records:
        key = (record["participant"], record["repetition"])
        if key in test_keys:
            split = "test"
        elif key in validation_keys:
            split = "validation"
        else:
            split = "train"
        item = dict(record)
        item["split"] = split
        split_items.append(item)
        split_counts[split] += 1

    group_splits = {
        key: {
            item["split"] for item in split_items
            if (item["participant"], item["repetition"]) == key
        }
        for key in groups
    }
    leaked = sum(len(splits) > 1 for splits in group_splits.values())
    class_coverage = {
        split: sorted({
            item["class_id"] for item in split_items if item["split"] == split
        })
        for split in ("train", "validation", "test")
    }
    summary = {
        "seed": SEED,
        "split_counts": split_counts,
        "groups": len(groups),
        "group_leaked_groups": leaked,
        "class_coverage": class_coverage,
    }
    if leaked:
        raise RuntimeError("Participant/repetition leakage detected.")
    return split_items, summary


def apply_iqr_quality(records: list[dict]) -> tuple[list[dict], dict]:
    training = [record for record in records if record["split"] == "train"]
    training_means: list[float] = []
    for record in training:
        with Image.open(record["path"]) as image:
            rgb = np.asarray(image.convert("RGB"), dtype=np.float32) / 255.0
            training_means.append(float(rgb.mean()))
    if not training_means:
        return records, {"excluded": 0, "rule": "insufficient training data"}
    values = np.asarray(training_means)
    q1, q3 = np.percentile(values, [25, 75])
    iqr = q3 - q1
    low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr
    kept = []
    excluded = 0
    for record in records:
        if record["split"] == "train":
            with Image.open(record["path"]) as image:
                rgb = np.asarray(image.convert("RGB"), dtype=np.float32) / 255.0
            if not low <= float(rgb.mean()) <= high:
                excluded += 1
                continue
        kept.append(record)
    return kept, {
        "rule": "training-only image mean IQR",
        "q1": float(q1),
        "q3": float(q3),
        "bounds": [float(low), float(high)],
        "excluded": excluded,
    }
