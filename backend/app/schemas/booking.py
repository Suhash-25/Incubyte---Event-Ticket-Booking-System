from datetime import datetime
from decimal import Decimal
import re
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, StrictInt, model_validator

from app.models import BookingStatus, PaymentMethod, PaymentStatus

UPI_REGEX = re.compile(r"^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$")


class BookingCreateRequest(BaseModel):
    tickets: StrictInt = Field(..., ge=1)


class ProcessPaymentRequest(BaseModel):
    payment_method: PaymentMethod
    demo_outcome: Literal["SUCCESSFUL", "FAILED", "CANCELLED"] = "SUCCESSFUL"
    upi_id: str | None = Field(default=None, max_length=100)
    failure_reason: str | None = Field(default=None, max_length=255)

    @model_validator(mode="after")
    def validate_demo_payment_fields(self) -> "ProcessPaymentRequest":
        if self.payment_method == PaymentMethod.UPI and self.demo_outcome != "CANCELLED":
            if not self.upi_id or not UPI_REGEX.match(self.upi_id.strip()):
                raise ValueError("Please provide a valid demo UPI ID (e.g. demo.user@okaxis)")
        return self


class BookingEventSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    city: str
    category: str
    image_url: str | None = None
    event_datetime: datetime


class PaymentSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    payment_reference: str
    amount: Decimal
    currency: str
    payment_method: PaymentMethod | None
    status: PaymentStatus
    is_demo: bool
    failure_reason: str | None
    created_at: datetime
    updated_at: datetime


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    booking_reference: str
    user_id: int
    event_id: int
    tickets: int
    unit_price: Decimal
    total_price: Decimal
    booked_at: datetime
    expires_at: datetime | None
    status: BookingStatus
    event: BookingEventSummary
    payment: PaymentSummary | None = None

    @classmethod
    def from_orm_booking(cls, booking) -> "BookingResponse":
        latest_payment = booking.payments[0] if getattr(booking, "payments", None) else None
        return cls(
            id=booking.id,
            booking_reference=booking.booking_reference,
            user_id=booking.user_id,
            event_id=booking.event_id,
            tickets=booking.tickets,
            unit_price=booking.unit_price,
            total_price=booking.total_price,
            booked_at=booking.booked_at,
            expires_at=booking.expires_at,
            status=booking.status,
            event=BookingEventSummary.model_validate(booking.event),
            payment=PaymentSummary.model_validate(latest_payment) if latest_payment else None,
        )
