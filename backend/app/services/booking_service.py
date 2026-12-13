from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.models import Booking, BookingStatus
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository


class BookingService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.events = EventRepository(db)
        self.bookings = BookingRepository(db)

    def book_tickets(self, *, user_id: int, event_id: int, tickets: int) -> Booking:
        try:
            event = self.events.get_by_id_for_update(event_id)
            if event is None:
                raise NotFoundError("Event not found")

            if event.event_datetime <= datetime.now(timezone.utc):
                raise ValidationError("Cannot book tickets for an event that has already started")

            if event.available_seats < tickets:
                raise ConflictError(
                    f"Only {event.available_seats} seat(s) available for this event"
                )

            unit_price = Decimal(event.ticket_price).quantize(Decimal("0.01"))
            total_price = (unit_price * tickets).quantize(Decimal("0.01"))

            event.available_seats -= tickets
            booking = Booking(
                user_id=user_id,
                event_id=event.id,
                tickets=tickets,
                unit_price=unit_price,
                total_price=total_price,
                status=BookingStatus.CONFIRMED,
            )
            self.db.add(booking)
            self.db.commit()
            self.db.refresh(booking)
            booking.event = event
            return booking
        except Exception:
            self.db.rollback()
            raise

    def list_user_bookings(self, user_id: int) -> list[Booking]:
        return self.bookings.list_by_user(user_id)

    def cancel_booking(self, *, user_id: int, booking_id: int) -> Booking:
        try:
            booking = self.bookings.get_by_id_for_update(booking_id)
            if booking is None:
                raise NotFoundError("Booking not found")

            if booking.user_id != user_id:
                raise ForbiddenError("Only the original booking owner can cancel this booking")

            if booking.status == BookingStatus.CANCELLED:
                raise ConflictError("Booking is already cancelled")

            event = self.events.get_by_id_for_update(booking.event_id)
            if event is None:
                raise NotFoundError("Associated event not found")

            if event.event_datetime <= datetime.now(timezone.utc):
                raise ValidationError("Cannot cancel a booking after the event has already started")

            booking.status = BookingStatus.CANCELLED
            event.available_seats += booking.tickets
            self.db.commit()
            self.db.refresh(booking)
            booking.event = event
            return booking
        except Exception:
            self.db.rollback()
            raise
