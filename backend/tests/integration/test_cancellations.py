from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from decimal import Decimal
import threading
from sqlalchemy.orm import Session

from app.models import Booking, BookingStatus, Event, UserRole
from tests.conftest import TestingSessionLocal


def _create_event(db_session: Session, *, code: str, capacity: int = 10, offset_days: int = 5) -> Event:
    event = Event(
        event_code=code,
        name=f"Event {code}",
        venue="Symphony Hall",
        category="theatre",
        event_datetime=datetime.now(timezone.utc) + timedelta(days=offset_days),
        ticket_price=Decimal("60.00"),
        total_capacity=capacity,
        available_seats=capacity,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


def test_users_only_see_their_own_bookings(
    client, db_session: Session, create_user, auth_headers
) -> None:
    u1 = create_user(email="u1@example.com")
    u2 = create_user(email="u2@example.com")
    event = _create_event(db_session, code="OWN-LIST", capacity=10)

    client.post(f"/api/events/{event.id}/book", json={"tickets": 2}, headers=auth_headers(u1))
    client.post(f"/api/events/{event.id}/book", json={"tickets": 1}, headers=auth_headers(u2))

    b1 = client.get("/api/bookings/me", headers=auth_headers(u1)).json()
    b2 = client.get("/api/bookings/me", headers=auth_headers(u2)).json()

    assert len(b1) == 1
    assert b1[0]["user_id"] == u1.id
    assert b1[0]["tickets"] == 2
    assert len(b2) == 1
    assert b2[0]["user_id"] == u2.id
    assert b2[0]["tickets"] == 1


def test_successful_cancellation_restores_exact_seats(
    client, db_session: Session, create_user, auth_headers
) -> None:
    user = create_user(email="cancel@example.com")
    event = _create_event(db_session, code="CAN-1", capacity=10)
    headers = auth_headers(user)

    booking = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 4},
        headers=headers,
    ).json()

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 6

    cancelled = client.post(f"/api/bookings/{booking['id']}/cancel", headers=headers)
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "CANCELLED"

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 10


def test_cannot_cancel_another_users_booking(
    client, db_session: Session, create_user, auth_headers
) -> None:
    owner = create_user(email="owner@example.com")
    other = create_user(email="other@example.com")
    admin = create_user(email="admin@example.com", role=UserRole.ADMIN)
    event = _create_event(db_session, code="CAN-OWNER", capacity=10)

    booking = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 2},
        headers=auth_headers(owner),
    ).json()

    r_other = client.post(f"/api/bookings/{booking['id']}/cancel", headers=auth_headers(other))
    assert r_other.status_code == 403

    r_admin = client.post(f"/api/bookings/{booking['id']}/cancel", headers=auth_headers(admin))
    assert r_admin.status_code == 403

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 8


def test_cannot_cancel_after_event_starts(
    client, db_session: Session, create_user, auth_headers
) -> None:
    user = create_user(email="late@example.com")
    event = _create_event(db_session, code="CAN-PAST", capacity=10, offset_days=-1)
    event.available_seats = 8
    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=2,
        unit_price=Decimal("60.00"),
        total_price=Decimal("120.00"),
        status=BookingStatus.CONFIRMED,
    )
    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)

    resp = client.post(f"/api/bookings/{booking.id}/cancel", headers=auth_headers(user))
    assert resp.status_code == 400
    assert "already started" in resp.json()["detail"].lower()

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 8
    assert db_session.get(Booking, booking.id).status == BookingStatus.CONFIRMED


def test_repeated_cancellation_rejected_without_restoring_twice(
    client, db_session: Session, create_user, auth_headers
) -> None:
    user = create_user(email="dupcan@example.com")
    event = _create_event(db_session, code="CAN-DUP", capacity=10)
    headers = auth_headers(user)

    booking = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 3},
        headers=headers,
    ).json()

    first = client.post(f"/api/bookings/{booking['id']}/cancel", headers=headers)
    assert first.status_code == 200

    second = client.post(f"/api/bookings/{booking['id']}/cancel", headers=headers)
    assert second.status_code == 409
    assert "already cancelled" in second.json()["detail"].lower()

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 10


def test_concurrent_duplicate_cancellations_restore_seats_once(
    client, db_session: Session, create_user, auth_headers
) -> None:
    user = create_user(email="conccan@example.com")
    event = _create_event(db_session, code="CAN-CONC", capacity=10)
    headers = auth_headers(user)

    booking = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 4},
        headers=headers,
    ).json()

    barrier = threading.Barrier(5)

    def attempt_cancel(_: int) -> int:
        barrier.wait()
        return client.post(f"/api/bookings/{booking['id']}/cancel", headers=headers).status_code

    with ThreadPoolExecutor(max_workers=5) as pool:
        statuses = list(pool.map(attempt_cancel, range(5)))

    assert statuses.count(200) == 1
    assert statuses.count(409) == 4

    with TestingSessionLocal() as verify_db:
        assert verify_db.get(Event, event.id).available_seats == 10


def test_cancel_nonexistent_booking_returns_404(client, create_user, auth_headers) -> None:
    user = create_user(email="missing@example.com")
    resp = client.post("/api/bookings/999999/cancel", headers=auth_headers(user))
    assert resp.status_code == 404
