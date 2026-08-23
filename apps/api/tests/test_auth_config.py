import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_production_rejects_development_auth() -> None:
    with pytest.raises(ValidationError):
        Settings(environment="production", auth_mode="development")


def test_oidc_mode_requires_provider_configuration() -> None:
    with pytest.raises(ValidationError):
        Settings(auth_mode="oidc", oidc_issuer="", oidc_audience="", oidc_jwks_url="")


def test_oidc_configuration_accepts_complete_provider() -> None:
    settings = Settings(
        auth_mode="oidc",
        oidc_issuer="https://identity.example.com/",
        oidc_audience="https://api.supportiq.ai",
        oidc_jwks_url="https://identity.example.com/.well-known/jwks.json",
    )
    assert settings.oidc_algorithm_list == ["RS256"]
