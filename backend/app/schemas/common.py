from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    service: str


class ReadyDependency(BaseModel):
    status: str
    detail: str


class ReadyResponse(BaseModel):
    status: str
    dependencies: dict[str, ReadyDependency]
