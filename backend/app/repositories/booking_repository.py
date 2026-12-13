from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models import Booking, BookingStatus, Payment


class BookingRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, booking_id: int) -> Booking | None:
        stmt = (
            select(Booking)
            .options(joinedload(Booking.event), selectinload(Booking.payments))
            .where(Booking.id == booking_id)
        )
        return self.db.scalar(stmt)

    def get_by_id_for_update(self, booking_id: int) -> Booking | None:
        stmt = select(Booking).where(Booking.id == booking_id).with_for_update()
        return self.db.scalar(stmt)

    def get_payment_for_update(self, payment_id: int) -> Payment | None:
        stmt = select(Payment).where(Payment.id == payment_id).with_for_update()
        return self.db.scalar(stmt)

    def get_expired_pending_for_update(self) -> list[Booking]:
        now = datetime.now(timezone.utc)
        stmt = (
            select(Booking)
            .where(
                Booking.status == BookingStatus.PENDING,
                Booking.expires_at.is_not(None),
                Booking.expires_at <= now,
            )
            .with_for_update(skip_locked=True)
        )
        return list(self.db.scalars(stmt).all())

    def list_by_user(self, user_id: int) -> list[Booking]:
        stmt = (
            select(Booking)
            .options(joinedload(Booking.event), selectinload(Booking.payments))
            .where(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc(), Booking.id.desc())
        )
        return list(self.db.scalars(stmt).all())
