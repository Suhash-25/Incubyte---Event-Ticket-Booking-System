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
    AdminStatsResponse,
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
            city=payload.city,
            category=payload.category,
            description=payload.description,
            image_url=payload.image_url,
            organizer=payload.organizer,
            is_featured=payload.is_featured,
            is_trending=payload.is_trending,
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

    def get_admin_stats(self) -> AdminStatsResponse:
        return AdminStatsResponse(**self.events.get_admin_stats())

    def list_events(
        self,
        *,
        featured: bool | None = None,
        trending: bool | None = None,
        include_past: bool = False,
        page: int = 1,
        page_size: int = 12,
    ) -> PaginatedEventsResponse:
        items, total = self.events.search(
            featured=featured,
            trending=trending,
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
        city: str | None = None,
        category: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
        featured: bool | None = None,
        trending: bool | None = None,
        sort_by: str = "date_asc",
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
        if payload.city is not None:
            event.city = payload.city
        if payload.category is not None:
            event.category = payload.category
        if payload.description is not None:
            event.description = payload.description
        if payload.image_url is not None:
            event.image_url = payload.image_url
        if payload.organizer is not None:
            event.organizer = payload.organizer
        if payload.is_featured is not None:
            event.is_featured = payload.is_featured
        if payload.is_trending is not None:
            event.is_trending = payload.is_trending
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
