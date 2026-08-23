import hashlib
from typing import Annotated
from uuid import UUID

from fastapi import Depends, Header, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import InvalidAccessToken, decode_access_token
from app.core.config import get_settings
from app.core.database import get_db
from app.models.domain import MembershipRole, OrganizationMember, User


DbSession = Annotated[AsyncSession, Depends(get_db)]


class AuthenticatedUser(BaseModel):
    user_id: UUID
    external_subject: str
    email: str
    name: str


class TenantContext(BaseModel):
    organization_id: UUID
    user_id: UUID
    role: MembershipRole


def _bearer_token(value: str | None) -> str:
    if not value or not value.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="A Bearer access token is required",
        )
    return value.split(" ", 1)[1].strip()


async def require_authenticated_user(
    db: DbSession,
    authorization: Annotated[str | None, Header(alias="Authorization")] = None,
    x_user_id: Annotated[str | None, Header(alias="X-User-ID")] = None,
) -> AuthenticatedUser:
    settings = get_settings()

    if settings.auth_mode == "development":
        if not x_user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Development mode requires X-User-ID",
            )
        try:
            user_id = UUID(x_user_id)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="X-User-ID must be a valid UUID",
            ) from exc
        user = await db.get(User, user_id)
        if user is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unknown user")
    else:
        token = _bearer_token(authorization)
        try:
            claims = decode_access_token(token, settings)
        except InvalidAccessToken as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=str(exc),
            ) from exc

        subject = str(claims["sub"])
        user = await db.scalar(select(User).where(User.external_subject == subject))
        if user is None:
            email = claims.get("email")
            if not email:
                digest = hashlib.sha256(subject.encode("utf-8")).hexdigest()[:16]
                email = f"oidc-{digest}@identity.invalid"
            name = claims.get("name") or claims.get("preferred_username") or "SupportIQ User"
            user = User(external_subject=subject, email=str(email).lower(), name=str(name)[:160])
            db.add(user)
            await db.commit()
            await db.refresh(user)

    return AuthenticatedUser(
        user_id=user.id,
        external_subject=user.external_subject,
        email=user.email,
        name=user.name,
    )


CurrentUser = Annotated[AuthenticatedUser, Depends(require_authenticated_user)]


async def require_tenant_context(
    db: DbSession,
    current_user: CurrentUser,
    x_organization_id: Annotated[str | None, Header(alias="X-Organization-ID")] = None,
) -> TenantContext:
    if not x_organization_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="X-Organization-ID is required",
        )

    try:
        organization_id = UUID(x_organization_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="X-Organization-ID must be a valid UUID",
        ) from exc

    membership = await db.scalar(
        select(OrganizationMember).where(
            OrganizationMember.organization_id == organization_id,
            OrganizationMember.user_id == current_user.user_id,
            OrganizationMember.is_active.is_(True),
        )
    )
    if membership is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is not an active member of this organization",
        )

    return TenantContext(
        organization_id=organization_id,
        user_id=current_user.user_id,
        role=membership.role,
    )


Tenant = Annotated[TenantContext, Depends(require_tenant_context)]
