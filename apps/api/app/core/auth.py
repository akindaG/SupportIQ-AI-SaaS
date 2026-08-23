from functools import lru_cache

import jwt
from jwt import PyJWKClient
from jwt.exceptions import PyJWTError

from app.core.config import Settings, get_settings


class InvalidAccessToken(ValueError):
    pass


@lru_cache(maxsize=8)
def _jwks_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url, cache_keys=True)


def decode_access_token(token: str, settings: Settings | None = None) -> dict:
    config = settings or get_settings()
    if config.auth_mode != "oidc":
        raise InvalidAccessToken("OIDC authentication is not enabled")

    try:
        signing_key = _jwks_client(config.oidc_jwks_url).get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=config.oidc_algorithm_list,
            audience=config.oidc_audience,
            issuer=config.oidc_issuer,
            options={"require": ["exp", "iat", "sub"]},
        )
    except PyJWTError as exc:
        raise InvalidAccessToken("Access token validation failed") from exc

    if not claims.get("sub"):
        raise InvalidAccessToken("Access token does not contain a subject")
    return claims
