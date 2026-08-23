from functools import lru_cache
from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "SupportIQ AI SaaS API"
    environment: Literal["development", "test", "staging", "production"] = "development"
    auth_mode: Literal["development", "oidc"] = "development"
    database_url: str = (
        "postgresql+asyncpg://supportiq:supportiq@localhost:5432/supportiq"
    )
    redis_url: str = "redis://localhost:6379/0"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="SUPPORTIQ_",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @model_validator(mode="after")
    def reject_development_auth_in_production(self) -> "Settings":
        if self.environment == "production" and self.auth_mode == "development":
            raise ValueError("Development authentication cannot be used in production")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
