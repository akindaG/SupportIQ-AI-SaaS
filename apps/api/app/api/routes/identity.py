from uuid import UUID

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import select

from app.api.deps import CurrentUser, DbSession
from app.models.domain import MembershipRole, Organization, OrganizationMember


router = APIRouter(prefix="/v1", tags=["identity"])


class MembershipRead(BaseModel):
    organization_id: UUID
    organization_name: str
    organization_slug: str
    role: MembershipRole


class MeResponse(BaseModel):
    id: UUID
    email: str
    name: str
    memberships: list[MembershipRead]


@router.get("/me", response_model=MeResponse)
async def get_me(current_user: CurrentUser, db: DbSession) -> MeResponse:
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
    memberships = [
        MembershipRead(
            organization_id=organization.id,
            organization_name=organization.name,
            organization_slug=organization.slug,
            role=membership.role,
        )
        for membership, organization in rows
    ]
    return MeResponse(
        id=current_user.user_id,
        email=current_user.email,
        name=current_user.name,
        memberships=memberships,
    )
