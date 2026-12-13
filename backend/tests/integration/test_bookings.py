from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from decimal import Decimal
import threading
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Booking, BookingStatus, Event, UserRole
from tests.conftest import TestingSessionLocal


def _create_event(
    db_session: Session,
    *,
    code: str = "BOOK-01",
    price: str = "49.99",
    capacity: int = 10,
    offset_days: int = 5,
) -> Event:
    event = Event(
        event_code=code,
        name=f"Event {code}",
        venue="Central Hall",
        category="concert",
        event_datetime=datetime.now(timezone.utc) + timedelta(days=offset_days),
        ticket_price=Decimal(price),
        total_capacity=capacity,
        available_seats=capacity,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


def test_single_and_multiple_ticket_booking_success(
    client, db_session: Session, create_user, auth_headers
) -> None:
    user = create_user(email="buyer@example.com", role=UserRole.USER)
    event = _create_event(db_session, code="MULTI-1", price="33.35", capacity=10)

    r1 = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 1},
        headers=auth_headers(user),
    )
    assert r1.status_code == 201
    b1 = r1.json()
    assert b1["tickets"] == 1
    assert Decimal(str(b1["unit_price"])) == Decimal("33.35")
    assert Decimal(str(b1["total_price"])) == Decimal("33.35")
    assert b1["status"] == "CONFIRMED"
    assert b1["booked_at"] is not None

    r2 = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 3},
        headers=auth_headers(user),
    )
    assert r2.status_code == 201
    b2 = r2.json()
    assert b2["tickets"] == 3
    assert Decimal(str(b2["total_price"])) == Decimal("100.05")

    db_session.expire_all()
    refreshed = db_session.get(Event, event.id)
    assert refreshed.available_seats == 6


def test_booking_preserves_original_price_after_event_price_change(
    client, db_session: Session, create_user, auth_headers
) -> None:
    admin = create_user(email="admin@example.com", role=UserRole.ADMIN)
    user = create_user(email="buyer@example.com", role=UserRole.USER)
    event = _create_event(db_session, code="PRICE-LOCK", price="50.00", capacity=20)

    booking = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 2},
        headers=auth_headers(user),
    ).json()
    assert Decimal(str(booking["total_price"])) == Decimal("100.00")

    update = client.put(
        f"/api/events/{event.id}",
        json={"ticket_price": "120.00"},
        headers=auth_headers(admin),
    )
    assert update.status_code == 200

    my_bookings = client.get("/api/bookings/me", headers=auth_headers(user)).json()
    assert len(my_bookings) == 1
    assert Decimal(str(my_bookings[0]["unit_price"])) == Decimal("50.00")
    assert Decimal(str(my_bookings[0]["total_price"])) == Decimal("100.00")


def test_invalid_ticket_quantities_rejected_without_changing_inventory(
    client, db_session: Session, create_user, auth_headers
) -> None:
    user = create_user(email="buyer@example.com", role=UserRole.USER)
    event = _create_event(db_session, code="INVALID-QTY", capacity=10)
    headers = auth_headers(user)

    for payload in [
        {"tickets": 0},
        {"tickets": -3},
        {"tickets": 1.5},
        {"tickets": True},
        {"tickets": "2"},
        {},
    ]:
        resp = client.post(f"/api/events/{event.id}/book", json=payload, headers=headers)
        assert resp.status_code == 422, f"Expected 422 for payload {payload}, got {resp.status_code}"

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 10


def test_booking_exceeding_available_seats_rejected(
    client, db_session: Session, create_user, auth_headers
) -> None:
    user = create_user(email="buyer@example.com", role=UserRole.USER)
    event = _create_event(db_session, code="LOW-SEATS", capacity=2)

    resp = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 3},
        headers=auth_headers(user),
    )
    assert resp.status_code == 409
    assert "available" in resp.json()["detail"].lower()

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 2


def test_booking_past_event_rejected(
    client, db_session: Session, create_user, auth_headers
) -> None:
    user = create_user(email="buyer@example.com", role=UserRole.USER)
    past_event = _create_event(db_session, code="PAST-BOOK", capacity=10, offset_days=-1)

    resp = client.post(
        f"/api/events/{past_event.id}/book",
        json={"tickets": 1},
        headers=auth_headers(user),
    )
    assert resp.status_code == 400
    assert "already started" in resp.json()["detail"].lower()

    db_session.expire_all()
    assert db_session.get(Event, past_event.id).available_seats == 10


def test_booking_nonexistent_event_returns_404(client, create_user, auth_headers) -> None:
    user = create_user(email="buyer@example.com", role=UserRole.USER)

    resp = client.post(
        "/api/events/999999/book",
        json={"tickets": 1},
        headers=auth_headers(user),
    )
    assert resp.status_code == 404


def test_concurrent_bookings_prevent_overselling(
    client, db_session: Session, create_user, auth_headers
) -> None:
    event = _create_event(db_session, code="CONC-01", price="40.00", capacity=3)
    users = [
        create_user(email=f"concurrent{i}@example.com", role=UserRole.USER)
        for i in range(10)
    ]
    headers_list = [auth_headers(u) for u in users]
    barrier = threading.Barrier(len(users))

    def attempt_booking(headers: dict[str, str]) -> int:
        barrier.wait()
        resp = client.post(
            f"/api/events/{event.id}/book",
            json={"tickets": 1},
            headers=headers,
        )
        return resp.status_code

    with ThreadPoolExecutor(max_workers=len(users)) as pool:
        results = list(pool.map(attempt_booking, headers_list))

    assert results.count(201) == 3
    assert results.count(409) == 7

    with TestingSessionLocal() as verify_db:
        refreshed = verify_db.get(Event, event.id)
        assert refreshed.available_seats == 0
        confirmed_total = verify_db.scalar(
            select(func.coalesce(func.sum(Booking.tickets), 0)).where(
                Booking.event_id == event.id,
                Booking.status == BookingStatus.CONFIRMED,
            )
        )
        assert confirmed_total == 3
