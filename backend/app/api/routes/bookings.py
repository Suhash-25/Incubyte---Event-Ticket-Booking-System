from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models import User
from app.schemas.booking import (
    BookingCreateRequest,
    BookingResponse,
    ProcessPaymentRequest,
)
from app.services.booking_service import BookingService

router = APIRouter(tags=["Bookings & Payments"])


@router.post(
    "/api/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_event_tickets(
    event_id: int,
    payload: BookingCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    booking = BookingService(db).book_tickets(
        user_id=current_user.id,
        event_id=event_id,
        tickets=payload.tickets,
    )
    return BookingResponse.from_orm_booking(booking)


@router.post(
    "/api/events/{event_id}/reserve",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def reserve_event_tickets(
    event_id: int,
    payload: BookingCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    booking = BookingService(db).reserve_tickets(
        user_id=current_user.id,
        event_id=event_id,
        tickets=payload.tickets,
    )
    return BookingResponse.from_orm_booking(booking)


@router.get("/api/bookings/me", response_model=list[BookingResponse])
def get_my_bookings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BookingResponse]:
    bookings = BookingService(db).list_user_bookings(current_user.id)
    return [BookingResponse.from_orm_booking(b) for b in bookings]


@router.get("/api/bookings/{booking_id}", response_model=BookingResponse)
def get_booking_detail(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    booking = BookingService(db).get_booking_for_user(
        user_id=current_user.id,
        booking_id=booking_id,
    )
    return BookingResponse.from_orm_booking(booking)


@router.post("/api/bookings/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    booking = BookingService(db).cancel_booking(
        user_id=current_user.id,
        booking_id=booking_id,
    )
    return BookingResponse.from_orm_booking(booking)


@router.post("/api/payments/{payment_id}/process", response_model=BookingResponse)
def process_demo_payment(
    payment_id: int,
    payload: ProcessPaymentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    booking = BookingService(db).process_demo_payment(
        user_id=current_user.id,
        payment_id=payment_id,
        payload=payload,
    )
    return BookingResponse.from_orm_booking(booking)
