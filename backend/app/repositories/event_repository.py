from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Booking, BookingStatus, Event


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

    def get_admin_stats(self) -> dict[str, int]:
        now = datetime.now(timezone.utc)
        total_events = self.db.scalar(select(func.count(Event.id))) or 0
        upcoming_events = (
            self.db.scalar(select(func.count(Event.id)).where(Event.event_datetime > now)) or 0
        )
        total_bookings = (
            self.db.scalar(
                select(func.count(Booking.id)).where(Booking.status == BookingStatus.CONFIRMED)
            )
            or 0
        )
        available_seats = self.db.scalar(select(func.coalesce(func.sum(Event.available_seats), 0))) or 0
        return {
            "total_events": int(total_events),
            "upcoming_events": int(upcoming_events),
            "total_bookings": int(total_bookings),
            "available_seats": int(available_seats),
        }

    def search(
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
    ) -> tuple[list[Event], int]:
        stmt = select(Event)

        if not include_past:
            stmt = stmt.where(Event.event_datetime > datetime.now(timezone.utc))
        if name:
            stmt = stmt.where(Event.name.ilike(f"%{name.strip()}%"))
        if venue:
            stmt = stmt.where(Event.venue.ilike(f"%{venue.strip()}%"))
        if city:
            stmt = stmt.where(Event.city.ilike(f"%{city.strip()}%"))
        if category:
            stmt = stmt.where(Event.category.ilike(f"%{category.strip()}%"))
        if featured is not None:
            stmt = stmt.where(Event.is_featured.is_(featured))
        if trending is not None:
            stmt = stmt.where(Event.is_trending.is_(trending))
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

        if sort_by == "date_desc":
            order_clauses = (Event.event_datetime.desc(), Event.id.asc())
        elif sort_by == "price_asc":
            order_clauses = (Event.ticket_price.asc(), Event.event_datetime.asc(), Event.id.asc())
        elif sort_by == "price_desc":
            order_clauses = (Event.ticket_price.desc(), Event.event_datetime.asc(), Event.id.asc())
        elif sort_by == "availability_desc":
            order_clauses = (Event.available_seats.desc(), Event.event_datetime.asc(), Event.id.asc())
        else:
            order_clauses = (Event.event_datetime.asc(), Event.id.asc())

        ordered = (
            stmt.order_by(*order_clauses)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        items = list(self.db.scalars(ordered).all())
        return items, total
