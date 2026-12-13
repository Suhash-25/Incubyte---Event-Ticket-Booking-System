from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, StrictInt

from app.models import BookingStatus


class BookingCreateRequest(BaseModel):
    tickets: StrictInt = Field(..., ge=1)


class BookingEventSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    event_id: int
    tickets: int
    unit_price: Decimal
    total_price: Decimal
    booked_at: datetime
    status: BookingStatus
    event: BookingEventSummary
