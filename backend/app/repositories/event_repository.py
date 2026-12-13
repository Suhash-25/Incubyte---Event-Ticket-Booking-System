from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Booking, Event


class EventRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, event_id: int) -> Event | None:
        return self.db.get(Event, event_id)

    def get_by_id_for_update(self, event_id: int) -> Event | None:
        stmt = select(Event).where(Event.id == event_id).with_for_update()
        return self.db.scalar(stmt)

    def get_by_code(self, event_code: str) -> Event | None:
        stmt = select(Event).where(Event.event_code == event_code.upper())
        return self.db.scalar(stmt)

    def has_bookings(self, event_id: int) -> bool:
        stmt = select(func.count(Booking.id)).where(Booking.event_id == event_id)
        return (self.db.scalar(stmt) or 0) > 0

    def create(self, event: Event) -> Event:
        self.db.add(event)
        self.db.commit()
        self.db.refresh(event)
        return event

    def delete(self, event: Event) -> None:
        self.db.delete(event)
        self.db.commit()

    def search(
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
    ) -> tuple[list[Event], int]:
        stmt = select(Event)

        if not include_past:
            stmt = stmt.where(Event.event_datetime > datetime.now(timezone.utc))
        if name:
            stmt = stmt.where(Event.name.ilike(f"%{name.strip()}%"))
        if venue:
            stmt = stmt.where(Event.venue.ilike(f"%{venue.strip()}%"))
        if category:
            stmt = stmt.where(Event.category.ilike(f"%{category.strip()}%"))
        if date_from is not None:
            dt_from = date_from.replace(tzinfo=timezone.utc) if date_from.tzinfo is None else date_from
            stmt = stmt.where(Event.event_datetime >= dt_from)
        if date_to is not None:
            dt_to = date_to.replace(tzinfo=timezone.utc) if date_to.tzinfo is None else date_to
            stmt = stmt.where(Event.event_datetime <= dt_to)
        if min_price is not None:
            stmt = stmt.where(Event.ticket_price >= min_price)
        if max_price is not None:
            stmt = stmt.where(Event.ticket_price <= max_price)

        count_stmt = select(func.count()).select_from(stmt.subquery())
        total = self.db.scalar(count_stmt) or 0

        ordered = (
            stmt.order_by(Event.event_datetime.asc(), Event.id.asc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        items = list(self.db.scalars(ordered).all())
        return items, total
