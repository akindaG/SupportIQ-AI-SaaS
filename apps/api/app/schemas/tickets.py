from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.models.domain import TicketStatus


class TicketCreate(BaseModel):
    subject: str | None = Field(default=None, max_length=500)
    body: str = Field(min_length=2, max_length=50_000)
    source: str = Field(default="manual", min_length=2, max_length=50)
    external_id: str | None = Field(default=None, max_length=255)
    customer_id: UUID | None = None


class TicketRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    organization_id: UUID
    customer_id: UUID | None
    external_id: str | None
    source: str
    subject: str | None
    body: str
    status: TicketStatus
    priority: str
    created_at: datetime
    updated_at: datetime
