from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select

from app.api.deps import DbSession, Tenant
from app.models.domain import AuditEvent, Customer, Ticket
from app.schemas.tickets import TicketCreate, TicketRead


router = APIRouter(prefix="/v1/tickets", tags=["tickets"])


@router.post("", response_model=TicketRead, status_code=status.HTTP_201_CREATED)
async def create_ticket(payload: TicketCreate, tenant: Tenant, db: DbSession) -> TicketRead:
    if payload.customer_id is not None:
        customer = await db.scalar(
            select(Customer).where(
                Customer.id == payload.customer_id,
                Customer.organization_id == tenant.organization_id,
            )
        )
        if customer is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Customer does not exist in this organization",
            )

    ticket = Ticket(
        organization_id=tenant.organization_id,
        customer_id=payload.customer_id,
        external_id=payload.external_id,
        source=payload.source,
        subject=payload.subject,
        body=payload.body,
    )
    db.add(ticket)
    await db.flush()

    db.add(
        AuditEvent(
            organization_id=tenant.organization_id,
            actor_user_id=tenant.user_id,
            action="ticket.created",
            resource_type="ticket",
            resource_id=ticket.id,
            event_data={"source": ticket.source},
        )
    )

    await db.commit()
    await db.refresh(ticket)
    return TicketRead.model_validate(ticket)


@router.get("", response_model=list[TicketRead])
async def list_tickets(
    tenant: Tenant,
    db: DbSession,
    limit: int = Query(default=50, ge=1, le=100),
) -> list[TicketRead]:
    tickets = (
        await db.scalars(
            select(Ticket)
            .where(Ticket.organization_id == tenant.organization_id)
            .order_by(Ticket.created_at.desc())
            .limit(limit)
        )
    ).all()
    return [TicketRead.model_validate(ticket) for ticket in tickets]


@router.get("/{ticket_id}", response_model=TicketRead)
async def get_ticket(ticket_id: UUID, tenant: Tenant, db: DbSession) -> TicketRead:
    ticket = await db.scalar(
        select(Ticket).where(
            Ticket.id == ticket_id,
            Ticket.organization_id == tenant.organization_id,
        )
    )
    if ticket is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found")
    return TicketRead.model_validate(ticket)
