from functools import lru_cache
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore", case_sensitive=False)
    app_name: str = "DOPPLR API"
    environment: str = "development"
    frontend_origin: str = "http://localhost:3000"
    mongo_uri: str = "mongodb://127.0.0.1:27017"
    mongo_database: str = "dopplr"
    mongo_timeout_ms: int = Field(default=1500, ge=50, le=10000)
    model_path: str = "artifacts/active_model.ts"
    jwt_secret: str = ""
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = Field(default=20, ge=5, le=60)
    test_mongo_uri: str = ""


@lru_cache
def get_settings() -> Settings:
    return Settings()
