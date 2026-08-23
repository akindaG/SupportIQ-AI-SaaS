import re
from uuid import UUID, uuid4

from fastapi import APIRouter, status
from pydantic import BaseModel, Field
from sqlalchemy import select

from app.api.deps import CurrentUser, DbSession
from app.models.domain import MembershipRole, Organization, OrganizationMember


router = APIRouter(prefix="/v1/organizations", tags=["organizations"])


class OrganizationCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)


class OrganizationRead(BaseModel):
    id: UUID
    name: str
    slug: str
    role: MembershipRole


def _slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")[:100] or "workspace"


@router.get("", response_model=list[OrganizationRead])
async def list_organizations(current_user: CurrentUser, db: DbSession) -> list[OrganizationRead]:
    rows = (
        await db.execute(
            select(OrganizationMember, Organization)
            .join(Organization, Organization.id == OrganizationMember.organization_id)
            .where(
                OrganizationMember.user_id == current_user.user_id,
                OrganizationMember.is_active.is_(True),
            )
            .order_by(Organization.name)
        )
    ).all()
    return [
        OrganizationRead(id=organization.id, name=organization.name, slug=organization.slug, role=membership.role)
        for membership, organization in rows
    ]


@router.post("", response_model=OrganizationRead, status_code=status.HTTP_201_CREATED)
async def create_organization(
    payload: OrganizationCreate,
    current_user: CurrentUser,
    db: DbSession,
) -> OrganizationRead:
    base_slug = _slugify(payload.name)
    slug = base_slug
    if await db.scalar(select(Organization.id).where(Organization.slug == slug)):
        slug = f"{base_slug}-{uuid4().hex[:6]}"

    organization = Organization(name=payload.name.strip(), slug=slug)
    db.add(organization)
    await db.flush()
    membership = OrganizationMember(
        organization_id=organization.id,
        user_id=current_user.user_id,
        role=MembershipRole.OWNER,
    )
    db.add(membership)
    await db.commit()
    return OrganizationRead(
        id=organization.id,
        name=organization.name,
        slug=organization.slug,
        role=membership.role,
    )
