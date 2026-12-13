from datetime import datetime, timedelta, timezone
from decimal import Decimal
from sqlalchemy.orm import Session

from app.core.exceptions import (
    ConflictError,
    ForbiddenError,
    GoneError,
    NotFoundError,
    ValidationError,
)
from app.models import Booking, BookingStatus, Payment, PaymentStatus
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.schemas.booking import ProcessPaymentRequest

RESERVATION_HOLD_MINUTES = 10


class BookingService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.events = EventRepository(db)
        self.bookings = BookingRepository(db)

    def release_expired_reservations(self) -> int:
        expired_bookings = self.bookings.get_expired_pending_for_update()
        if not expired_bookings:
            return 0

        try:
            for booking in expired_bookings:
                event = self.events.get_by_id_for_update(booking.event_id)
                if event is not None:
                    event.available_seats += booking.tickets
                booking.status = BookingStatus.EXPIRED
                booking.expires_at = None
                for payment in booking.payments:
                    if payment.status == PaymentStatus.PENDING:
                        payment.status = PaymentStatus.CANCELLED
                        payment.failure_reason = "Seat reservation expired before payment completed"
            self.db.commit()
            return len(expired_bookings)
        except Exception:
            self.db.rollback()
            raise

    def book_tickets(self, *, user_id: int, event_id: int, tickets: int) -> Booking:
        self.release_expired_reservations()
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
            self.db.flush()

            payment = Payment(
                booking_id=booking.id,
                amount=total_price,
                currency="INR",
                status=PaymentStatus.SUCCESSFUL,
                is_demo=True,
            )
            self.db.add(payment)
            self.db.commit()
            self.db.refresh(booking)
            booking.event = event
            booking.payments = [payment]
            return booking
        except Exception:
            self.db.rollback()
            raise

    def reserve_tickets(self, *, user_id: int, event_id: int, tickets: int) -> Booking:
        self.release_expired_reservations()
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
                status=BookingStatus.PENDING,
                expires_at=datetime.now(timezone.utc) + timedelta(minutes=RESERVATION_HOLD_MINUTES),
            )
            self.db.add(booking)
            self.db.flush()

            payment = Payment(
                booking_id=booking.id,
                amount=total_price,
                currency="INR",
                status=PaymentStatus.PENDING,
                is_demo=True,
            )
            self.db.add(payment)
            self.db.commit()
            self.db.refresh(booking)
            booking.event = event
            booking.payments = [payment]
            return booking
        except Exception:
            self.db.rollback()
            raise

    def get_booking_for_user(self, *, user_id: int, booking_id: int) -> Booking:
        self.release_expired_reservations()
        booking = self.bookings.get_by_id(booking_id)
        if booking is None:
            raise NotFoundError("Booking not found")
        if booking.user_id != user_id:
            raise ForbiddenError("You do not have permission to view this booking")
        return booking

    def process_demo_payment(
        self,
        *,
        user_id: int,
        payment_id: int,
        payload: ProcessPaymentRequest,
    ) -> Booking:
        try:
            payment = self.bookings.get_payment_for_update(payment_id)
            if payment is None:
                raise NotFoundError("Payment record not found")

            booking = self.bookings.get_by_id_for_update(payment.booking_id)
            if booking is None:
                raise NotFoundError("Associated booking not found")

            if booking.user_id != user_id:
                raise ForbiddenError("Only the booking owner can process this payment")

            if payment.status != PaymentStatus.PENDING or booking.status != BookingStatus.PENDING:
                raise ConflictError("This payment has already been processed")

            event = self.events.get_by_id_for_update(booking.event_id)
            if event is None:
                raise NotFoundError("Associated event not found")

            now = datetime.now(timezone.utc)
            if booking.expires_at is not None and booking.expires_at <= now:
                booking.status = BookingStatus.EXPIRED
                booking.expires_at = None
                payment.status = PaymentStatus.CANCELLED
                payment.failure_reason = "Seat reservation expired before payment completed"
                event.available_seats += booking.tickets
                self.db.commit()
                raise GoneError("Seat reservation has expired. Seats have been released.")

            if event.event_datetime <= now:
                booking.status = BookingStatus.CANCELLED
                booking.expires_at = None
                payment.status = PaymentStatus.CANCELLED
                payment.failure_reason = "Event has already started"
                event.available_seats += booking.tickets
                self.db.commit()
                raise ValidationError("Cannot complete payment after the event has started")

            payment.payment_method = payload.payment_method

            if payload.demo_outcome == "SUCCESSFUL":
                payment.status = PaymentStatus.SUCCESSFUL
                payment.failure_reason = None
                booking.status = BookingStatus.CONFIRMED
                booking.expires_at = None
            elif payload.demo_outcome == "FAILED":
                payment.status = PaymentStatus.FAILED
                payment.failure_reason = (
                    payload.failure_reason or "Simulated payment failure in Demo Payment Mode"
                )
                booking.status = BookingStatus.CANCELLED
                booking.expires_at = None
                event.available_seats += booking.tickets
            else:
                payment.status = PaymentStatus.CANCELLED
                payment.failure_reason = "Payment cancelled by user"
                booking.status = BookingStatus.CANCELLED
                booking.expires_at = None
                event.available_seats += booking.tickets

            self.db.commit()
            self.db.refresh(booking)
            self.db.refresh(payment)
            booking.event = event
            booking.payments = [payment]
            return booking
        except Exception:
            self.db.rollback()
            raise

    def list_user_bookings(self, user_id: int) -> list[Booking]:
        self.release_expired_reservations()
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

            if booking.status == BookingStatus.EXPIRED:
                raise ConflictError("Booking reservation has already expired")

            event = self.events.get_by_id_for_update(booking.event_id)
            if event is None:
                raise NotFoundError("Associated event not found")

            if event.event_datetime <= datetime.now(timezone.utc):
                raise ValidationError("Cannot cancel a booking after the event has already started")

            booking.status = BookingStatus.CANCELLED
            booking.expires_at = None
            event.available_seats += booking.tickets
            for payment in booking.payments:
                if payment.status == PaymentStatus.PENDING:
                    payment.status = PaymentStatus.CANCELLED
                    payment.failure_reason = "Booking cancelled by user"
            self.db.commit()
            self.db.refresh(booking)
            booking.event = event
            return booking
        except Exception:
            self.db.rollback()
            raise
