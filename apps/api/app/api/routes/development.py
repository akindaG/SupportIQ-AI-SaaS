import re
from uuid import UUID

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select

from app.api.deps import DbSession
from app.core.config import get_settings
from app.models.domain import MembershipRole, Organization, OrganizationMember, User


router = APIRouter(prefix="/v1/dev", tags=["development"])


class BootstrapRequest(BaseModel):
    organization_name: str = Field(min_length=2, max_length=160)
    user_name: str = Field(min_length=2, max_length=160)
    email: EmailStr


class BootstrapResponse(BaseModel):
    organization_id: UUID
    user_id: UUID
    role: MembershipRole


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug[:120] or "workspace"


@router.post("/bootstrap", response_model=BootstrapResponse, status_code=status.HTTP_201_CREATED)
async def bootstrap(payload: BootstrapRequest, db: DbSession) -> BootstrapResponse:
    if get_settings().auth_mode != "development":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")

    slug = _slugify(payload.organization_name)
    organization = await db.scalar(select(Organization).where(Organization.slug == slug))
    if organization is None:
        organization = Organization(name=payload.organization_name, slug=slug)
        db.add(organization)
        await db.flush()

    subject = f"dev:{payload.email.lower()}"
    user = await db.scalar(select(User).where(User.external_subject == subject))
    if user is None:
        user = User(
            external_subject=subject,
            email=payload.email.lower(),
            name=payload.user_name,
        )
        db.add(user)
        await db.flush()

    membership = await db.scalar(
        select(OrganizationMember).where(
            OrganizationMember.organization_id == organization.id,
            OrganizationMember.user_id == user.id,
        )
    )
    if membership is None:
        membership = OrganizationMember(
            organization_id=organization.id,
            user_id=user.id,
            role=MembershipRole.OWNER,
        )
        db.add(membership)

    await db.commit()

    return BootstrapResponse(
        organization_id=organization.id,
        user_id=user.id,
        role=membership.role,
    )
