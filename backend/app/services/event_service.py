from datetime import datetime
from decimal import Decimal
import math
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.models import Event
from app.repositories.event_repository import EventRepository
from app.schemas.event import (
    AddSeatsRequest,
    EventCreateRequest,
    EventResponse,
    EventUpdateRequest,
    PaginatedEventsResponse,
)


class EventService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.events = EventRepository(db)

    def create_event(self, payload: EventCreateRequest) -> Event:
        if self.events.get_by_code(payload.event_code) is not None:
            raise ConflictError(f"Event code '{payload.event_code}' already exists")

        event = Event(
            event_code=payload.event_code,
            name=payload.name,
            venue=payload.venue,
            category=payload.category,
            event_datetime=payload.event_datetime,
            ticket_price=payload.ticket_price,
            total_capacity=payload.total_capacity,
            available_seats=payload.total_capacity,
        )
        try:
            return self.events.create(event)
        except IntegrityError as exc:
            self.db.rollback()
            raise ConflictError(f"Event code '{payload.event_code}' already exists") from exc

    def get_event(self, event_id: int) -> Event:
        event = self.events.get_by_id(event_id)
        if event is None:
            raise NotFoundError("Event not found")
        return event

    def list_events(
        self,
        *,
        include_past: bool = False,
        page: int = 1,
        page_size: int = 12,
    ) -> PaginatedEventsResponse:
        items, total = self.events.search(
            include_past=include_past,
            page=page,
            page_size=page_size,
        )
        return self._paginate(items, total, page, page_size)

    def search_events(
        self,
        *,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
        include_past: bool = False,
        page: int = 1,
        page_size: int = 12,
    ) -> PaginatedEventsResponse:
        if min_price is not None and max_price is not None and min_price > max_price:
            raise ValidationError("min_price cannot be greater than max_price")
        if date_from is not None and date_to is not None and date_from > date_to:
            raise ValidationError("date_from cannot be later than date_to")

        items, total = self.events.search(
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
        return self._paginate(items, total, page, page_size)

    def update_event(self, event_id: int, payload: EventUpdateRequest) -> Event:
        event = self.events.get_by_id_for_update(event_id)
        if event is None:
            raise NotFoundError("Event not found")

        if payload.event_code is not None and payload.event_code != event.event_code:
            existing = self.events.get_by_code(payload.event_code)
            if existing is not None and existing.id != event.id:
                raise ConflictError(f"Event code '{payload.event_code}' already exists")
            event.event_code = payload.event_code

        if payload.name is not None:
            event.name = payload.name
        if payload.venue is not None:
            event.venue = payload.venue
        if payload.category is not None:
            event.category = payload.category
        if payload.event_datetime is not None:
            event.event_datetime = payload.event_datetime
        if payload.ticket_price is not None:
            event.ticket_price = payload.ticket_price

        if payload.total_capacity is not None:
            committed_seats = event.total_capacity - event.available_seats
            if payload.total_capacity < committed_seats:
                raise ValidationError(
                    f"Total capacity cannot be less than already booked seats ({committed_seats})"
                )
            event.total_capacity = payload.total_capacity
            event.available_seats = payload.total_capacity - committed_seats

        try:
            self.db.commit()
            self.db.refresh(event)
            return event
        except IntegrityError as exc:
            self.db.rollback()
            raise ConflictError("Event update violated a unique or capacity constraint") from exc

    def delete_event(self, event_id: int) -> None:
        event = self.events.get_by_id(event_id)
        if event is None:
            raise NotFoundError("Event not found")
        if self.events.has_bookings(event_id):
            raise ConflictError("Cannot delete an event that has existing bookings")
        self.events.delete(event)

    def add_seats(self, event_id: int, payload: AddSeatsRequest) -> Event:
        event = self.events.get_by_id_for_update(event_id)
        if event is None:
            raise NotFoundError("Event not found")

        event.total_capacity += payload.seats
        event.available_seats += payload.seats
        self.db.commit()
        self.db.refresh(event)
        return event

    @staticmethod
    def _paginate(
        items: list[Event],
        total: int,
        page: int,
        page_size: int,
    ) -> PaginatedEventsResponse:
        total_pages = math.ceil(total / page_size) if total > 0 else 1
        return PaginatedEventsResponse(
            items=[EventResponse.model_validate(item) for item in items],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )
