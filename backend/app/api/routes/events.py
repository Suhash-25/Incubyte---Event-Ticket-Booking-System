from datetime import datetime
from decimal import Decimal
from typing import Literal
from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.database.session import get_db
from app.models import User
from app.schemas.event import (
    AddSeatsRequest,
    AdminStatsResponse,
    EventCreateRequest,
    EventResponse,
    EventUpdateRequest,
    PaginatedEventsResponse,
)
from app.services.booking_service import BookingService
from app.services.event_service import EventService

router = APIRouter(tags=["Events"])


@router.get("/api/admin/stats", response_model=AdminStatsResponse)
def get_admin_stats(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminStatsResponse:
    BookingService(db).release_expired_reservations()
    return EventService(db).get_admin_stats()


@router.post("/api/events", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreateRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> EventResponse:
    event = EventService(db).create_event(payload)
    return EventResponse.model_validate(event)


@router.get("/api/events", response_model=PaginatedEventsResponse)
def list_events(
    featured: bool | None = Query(default=None),
    trending: bool | None = Query(default=None),
    include_past: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    db: Session = Depends(get_db),
) -> PaginatedEventsResponse:
    BookingService(db).release_expired_reservations()
    return EventService(db).list_events(
        featured=featured,
        trending=trending,
        include_past=include_past,
        page=page,
        page_size=page_size,
    )


@router.get("/api/events/search", response_model=PaginatedEventsResponse)
def search_events(
    name: str | None = Query(default=None),
    venue: str | None = Query(default=None),
    city: str | None = Query(default=None),
    category: str | None = Query(default=None),
    date_from: datetime | None = Query(default=None),
    date_to: datetime | None = Query(default=None),
    min_price: Decimal | None = Query(default=None, ge=Decimal("0")),
    max_price: Decimal | None = Query(default=None, ge=Decimal("0")),
    featured: bool | None = Query(default=None),
    trending: bool | None = Query(default=None),
    sort_by: Literal["date_asc", "date_desc", "price_asc", "price_desc", "availability_desc"] = Query(
        default="date_asc"
    ),
    include_past: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    db: Session = Depends(get_db),
) -> PaginatedEventsResponse:
    BookingService(db).release_expired_reservations()
    return EventService(db).search_events(
        name=name,
        venue=venue,
        city=city,
        category=category,
        date_from=date_from,
        date_to=date_to,
        min_price=min_price,
        max_price=max_price,
        featured=featured,
        trending=trending,
        sort_by=sort_by,
        include_past=include_past,
        page=page,
        page_size=page_size,
    )


@router.get("/api/events/{event_id}", response_model=EventResponse)
def get_event(
    event_id: int,
    db: Session = Depends(get_db),
) -> EventResponse:
    BookingService(db).release_expired_reservations()
    event = EventService(db).get_event(event_id)
    return EventResponse.model_validate(event)


@router.put("/api/events/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    payload: EventUpdateRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> EventResponse:
    event = EventService(db).update_event(event_id, payload)
    return EventResponse.model_validate(event)


@router.delete("/api/events/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Response:
    EventService(db).delete_event(event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/api/events/{event_id}/add-seats", response_model=EventResponse)
def add_seats(
    event_id: int,
    payload: AddSeatsRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> EventResponse:
    event = EventService(db).add_seats(event_id, payload)
    return EventResponse.model_validate(event)
