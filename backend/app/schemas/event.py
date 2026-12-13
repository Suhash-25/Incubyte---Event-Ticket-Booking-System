from datetime import datetime, timezone
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_validator


def _ensure_non_empty(value: str, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} cannot be empty")
    return cleaned


def _normalize_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


class EventCreateRequest(BaseModel):
    event_code: str = Field(..., min_length=2, max_length=64)
    name: str = Field(..., min_length=2, max_length=200)
    venue: str = Field(..., min_length=2, max_length=200)
    city: str = Field(default="Bengaluru", min_length=2, max_length=100)
    category: str = Field(..., min_length=2, max_length=100)
    description: str = Field(default="", max_length=3000)
    image_url: str | None = Field(default=None, max_length=500)
    organizer: str | None = Field(default=None, max_length=150)
    is_featured: bool = False
    is_trending: bool = False
    event_datetime: datetime
    ticket_price: Decimal = Field(..., ge=Decimal("0.00"), decimal_places=2)
    total_capacity: StrictInt = Field(..., ge=0)

    @field_validator("event_code")
    @classmethod
    def validate_code(cls, value: str) -> str:
        return _ensure_non_empty(value, "Event code").upper()

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _ensure_non_empty(value, "Event name")

    @field_validator("venue")
    @classmethod
    def validate_venue(cls, value: str) -> str:
        return _ensure_non_empty(value, "Venue")

    @field_validator("city")
    @classmethod
    def validate_city(cls, value: str) -> str:
        return _ensure_non_empty(value, "City")

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str) -> str:
        return _ensure_non_empty(value, "Category")

    @field_validator("event_datetime")
    @classmethod
    def validate_datetime(cls, value: datetime) -> datetime:
        return _normalize_utc(value)


class EventUpdateRequest(BaseModel):
    event_code: str | None = Field(default=None, min_length=2, max_length=64)
    name: str | None = Field(default=None, min_length=2, max_length=200)
    venue: str | None = Field(default=None, min_length=2, max_length=200)
    city: str | None = Field(default=None, min_length=2, max_length=100)
    category: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=3000)
    image_url: str | None = Field(default=None, max_length=500)
    organizer: str | None = Field(default=None, max_length=150)
    is_featured: bool | None = None
    is_trending: bool | None = None
    event_datetime: datetime | None = None
    ticket_price: Decimal | None = Field(default=None, ge=Decimal("0.00"), decimal_places=2)
    total_capacity: StrictInt | None = Field(default=None, ge=0)

    @field_validator("event_code")
    @classmethod
    def validate_code(cls, value: str | None) -> str | None:
        return _ensure_non_empty(value, "Event code").upper() if value is not None else None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        return _ensure_non_empty(value, "Event name") if value is not None else None

    @field_validator("venue")
    @classmethod
    def validate_venue(cls, value: str | None) -> str | None:
        return _ensure_non_empty(value, "Venue") if value is not None else None

    @field_validator("city")
    @classmethod
    def validate_city(cls, value: str | None) -> str | None:
        return _ensure_non_empty(value, "City") if value is not None else None

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str | None) -> str | None:
        return _ensure_non_empty(value, "Category") if value is not None else None

    @field_validator("event_datetime")
    @classmethod
    def validate_datetime(cls, value: datetime | None) -> datetime | None:
        return _normalize_utc(value) if value is not None else None


class AddSeatsRequest(BaseModel):
    seats: StrictInt = Field(..., ge=1)


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    city: str
    category: str
    description: str
    image_url: str | None
    organizer: str | None
    is_featured: bool
    is_trending: bool
    event_datetime: datetime
    ticket_price: Decimal
    total_capacity: int
    available_seats: int
    created_at: datetime
    updated_at: datetime


class PaginatedEventsResponse(BaseModel):
    items: list[EventResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminStatsResponse(BaseModel):
    total_events: int
    upcoming_events: int
    total_bookings: int
    available_seats: int
