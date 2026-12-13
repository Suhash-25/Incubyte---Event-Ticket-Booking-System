from datetime import datetime
from decimal import Decimal
from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_admin
from app.database.session import get_db
from app.models import User
from app.schemas.event import (
    AddSeatsRequest,
    EventCreateRequest,
    EventResponse,
    EventUpdateRequest,
    PaginatedEventsResponse,
)
from app.services.event_service import EventService

router = APIRouter(prefix="/api/events", tags=["Events"])


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreateRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> EventResponse:
    event = EventService(db).create_event(payload)
    return EventResponse.model_validate(event)


@router.get("", response_model=PaginatedEventsResponse)
def list_events(
    include_past: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaginatedEventsResponse:
    return EventService(db).list_events(
        include_past=include_past,
        page=page,
        page_size=page_size,
    )


@router.get("/search", response_model=PaginatedEventsResponse)
def search_events(
    name: str | None = Query(default=None),
    venue: str | None = Query(default=None),
    category: str | None = Query(default=None),
    date_from: datetime | None = Query(default=None),
    date_to: datetime | None = Query(default=None),
    min_price: Decimal | None = Query(default=None, ge=Decimal("0")),
    max_price: Decimal | None = Query(default=None, ge=Decimal("0")),
    include_past: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaginatedEventsResponse:
    return EventService(db).search_events(
        name=name,
        venue=venue,
        category=category,
        date_from=date_from,
        date_to=date_to,
        min_price=min_price,
        max_price=max_price,
        include_past=include_past,
        page=page,
        page_size=page_size,
    )


@router.get("/{event_id}", response_model=EventResponse)
def get_event(
    event_id: int,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EventResponse:
    event = EventService(db).get_event(event_id)
    return EventResponse.model_validate(event)


@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    payload: EventUpdateRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> EventResponse:
    event = EventService(db).update_event(event_id, payload)
    return EventResponse.model_validate(event)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Response:
    EventService(db).delete_event(event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/add-seats", response_model=EventResponse)
def add_seats(
    event_id: int,
    payload: AddSeatsRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> EventResponse:
    event = EventService(db).add_seats(event_id, payload)
    return EventResponse.model_validate(event)
