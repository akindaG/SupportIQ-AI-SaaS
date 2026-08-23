from typing import Annotated
from uuid import UUID

from fastapi import Depends, Header, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.models.domain import MembershipRole, OrganizationMember


DbSession = Annotated[AsyncSession, Depends(get_db)]


class TenantContext(BaseModel):
    organization_id: UUID
    user_id: UUID
    role: MembershipRole


async def require_tenant_context(
    db: DbSession,
    x_organization_id: Annotated[str | None, Header(alias="X-Organization-ID")] = None,
    x_user_id: Annotated[str | None, Header(alias="X-User-ID")] = None,
) -> TenantContext:
    settings = get_settings()

    if settings.auth_mode != "development":
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="OIDC authentication adapter is not configured yet",
        )

    if not x_organization_id or not x_user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Development mode requires X-Organization-ID and X-User-ID headers",
        )

    try:
        organization_id = UUID(x_organization_id)
        user_id = UUID(x_user_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tenant and user headers must be valid UUID values",
        ) from exc

    membership = await db.scalar(
        select(OrganizationMember).where(
            OrganizationMember.organization_id == organization_id,
            OrganizationMember.user_id == user_id,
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
        user_id=user_id,
        role=membership.role,
    )


Tenant = Annotated[TenantContext, Depends(require_tenant_context)]
