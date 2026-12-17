from datetime import datetime
from pydantic import BaseModel


class PredictionResponse(BaseModel):
    id: str
    class_id: int
    confidence: float
    scores: list[float]
    model_version: str
    timestamp: datetime


class MetricPerClass(BaseModel):
    class_id: int
    precision: float
    recall: float
    f1: float
    support: int


class RocCurve(BaseModel):
    class_id: int
    fpr: list[float]
    tpr: list[float]
    thresholds: list[float]
    auc: float | None


class MetricsResponse(BaseModel):
    model_version: str
    timestamp: datetime | str
    class_order: list[int]
    split_hash: str
    artifact_sha256: str | None = None
    accuracy: float
    macro_precision: float
    macro_recall: float
    macro_f1: float
    roc_auc_ovr_macro: float
    confusion_matrix: list[list[int]]
    support: list[int]
    per_class: list[MetricPerClass]
    roc: dict[str, RocCurve] | None = None
