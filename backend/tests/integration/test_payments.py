from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from decimal import Decimal
import threading
from sqlalchemy.orm import Session

from app.models import Booking, BookingStatus, Event, Payment, PaymentStatus, UserRole
from tests.conftest import TestingSessionLocal


def _create_indian_event(
    db_session: Session,
    *,
    code: str = "BLR-TECH-01",
    city: str = "Bengaluru",
    price: str = "799.00",
    capacity: int = 10,
) -> Event:
    event = Event(
        event_code=code,
        name="Bengaluru Tech Summit",
        venue="BIEC Exhibition Centre",
        city=city,
        category="Technology Conferences",
        description="Premier engineering and AI conference in Bengaluru.",
        organizer="India Tech Collective",
        is_featured=True,
        is_trending=True,
        event_datetime=datetime.now(timezone.utc) + timedelta(days=10),
        ticket_price=Decimal(price),
        total_capacity=capacity,
        available_seats=capacity,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


def test_reserve_and_successful_demo_upi_payment_confirms_booking(
    client, db_session: Session, create_user, auth_headers
) -> None:
    user = create_user(email="priya@example.com")
    event = _create_indian_event(db_session, code="PAY-OK-1", price="799.00", capacity=10)
    headers = auth_headers(user)

    reserve = client.post(
        f"/api/events/{event.id}/reserve",
        json={"tickets": 2},
        headers=headers,
    )
    assert reserve.status_code == 201
    reserved_data = reserve.json()
    assert reserved_data["status"] == "PENDING"
    assert reserved_data["booking_reference"].startswith("EVH-")
    assert Decimal(str(reserved_data["total_price"])) == Decimal("1598.00")
    assert reserved_data["payment"]["status"] == "PENDING"
    assert reserved_data["payment"]["currency"] == "INR"
    assert reserved_data["payment"]["is_demo"] is True

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 8

    # Invalid UPI format should be rejected with 422
    bad_upi = client.post(
        f"/api/payments/{reserved_data['payment']['id']}/process",
        json={
            "payment_method": "UPI",
            "upi_id": "invalid-upi-id",
            "demo_outcome": "SUCCESSFUL",
        },
        headers=headers,
    )
    assert bad_upi.status_code == 422

    # Valid demo UPI payment confirms the booking
    pay = client.post(
        f"/api/payments/{reserved_data['payment']['id']}/process",
        json={
            "payment_method": "UPI",
            "upi_id": "demo.user@okaxis",
            "demo_outcome": "SUCCESSFUL",
        },
        headers=headers,
    )
    assert pay.status_code == 200
    paid = pay.json()
    assert paid["status"] == "CONFIRMED"
    assert paid["payment"]["status"] == "SUCCESSFUL"
    assert paid["payment"]["payment_method"] == "UPI"

    # Duplicate payment processing must be rejected
    dup = client.post(
        f"/api/payments/{reserved_data['payment']['id']}/process",
        json={
            "payment_method": "UPI",
            "upi_id": "demo.user@okaxis",
            "demo_outcome": "SUCCESSFUL",
        },
        headers=headers,
    )
    assert dup.status_code == 409


def test_failed_and_cancelled_demo_payment_releases_reserved_seats(
    client, db_session: Session, create_user, auth_headers
) -> None:
    user = create_user(email="rohan@example.com")
    event = _create_indian_event(db_session, code="PAY-FAIL-1", price="499.00", capacity=5)
    headers = auth_headers(user)

    # Scenario 1: FAILED payment releases seats
    r1 = client.post(f"/api/events/{event.id}/reserve", json={"tickets": 3}, headers=headers).json()
    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 2

    fail_resp = client.post(
        f"/api/payments/{r1['payment']['id']}/process",
        json={
            "payment_method": "DEBIT_CARD",
            "demo_outcome": "FAILED",
            "failure_reason": "Simulated bank decline in Demo Mode",
        },
        headers=headers,
    )
    assert fail_resp.status_code == 200
    assert fail_resp.json()["status"] == "CANCELLED"
    assert fail_resp.json()["payment"]["status"] == "FAILED"

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 5

    # Scenario 2: CANCELLED payment releases seats
    r2 = client.post(f"/api/events/{event.id}/reserve", json={"tickets": 2}, headers=headers).json()
    cancel_resp = client.post(
        f"/api/payments/{r2['payment']['id']}/process",
        json={
            "payment_method": "WALLET",
            "demo_outcome": "CANCELLED",
        },
        headers=headers,
    )
    assert cancel_resp.status_code == 200
    assert cancel_resp.json()["status"] == "CANCELLED"
    assert cancel_resp.json()["payment"]["status"] == "CANCELLED"

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 5


def test_expired_reservation_releases_seats_and_blocks_payment(
    client, db_session: Session, create_user, auth_headers
) -> None:
    user = create_user(email="expire@example.com")
    event = _create_indian_event(db_session, code="PAY-EXP-1", price="999.00", capacity=4)
    headers = auth_headers(user)

    r = client.post(f"/api/events/{event.id}/reserve", json={"tickets": 2}, headers=headers).json()

    # Force reservation expiry in DB
    booking = db_session.get(Booking, r["id"])
    booking.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
    db_session.commit()

    resp = client.post(
        f"/api/payments/{r['payment']['id']}/process",
        json={
            "payment_method": "UPI",
            "upi_id": "test@upi",
            "demo_outcome": "SUCCESSFUL",
        },
        headers=headers,
    )
    assert resp.status_code == 410
    assert "expired" in resp.json()["detail"].lower()

    db_session.expire_all()
    assert db_session.get(Event, event.id).available_seats == 4
    assert db_session.get(Booking, r["id"]).status == BookingStatus.EXPIRED
    assert db_session.get(Payment, r["payment"]["id"]).status == PaymentStatus.CANCELLED


def test_other_user_cannot_process_payment_and_concurrent_payment_runs_once(
    client, db_session: Session, create_user, auth_headers
) -> None:
    owner = create_user(email="ownerpay@example.com")
    other = create_user(email="otherpay@example.com")
    event = _create_indian_event(db_session, code="PAY-CONC-1", capacity=10)

    r = client.post(
        f"/api/events/{event.id}/reserve",
        json={"tickets": 2},
        headers=auth_headers(owner),
    ).json()
    payment_id = r["payment"]["id"]

    forbidden = client.post(
        f"/api/payments/{payment_id}/process",
        json={"payment_method": "NET_BANKING", "demo_outcome": "SUCCESSFUL"},
        headers=auth_headers(other),
    )
    assert forbidden.status_code == 403

    barrier = threading.Barrier(4)

    def attempt(_: int) -> int:
        barrier.wait()
        return client.post(
            f"/api/payments/{payment_id}/process",
            json={"payment_method": "NET_BANKING", "demo_outcome": "SUCCESSFUL"},
            headers=auth_headers(owner),
        ).status_code

    with ThreadPoolExecutor(max_workers=4) as pool:
        statuses = list(pool.map(attempt, range(4)))

    assert statuses.count(200) == 1
    assert statuses.count(409) == 3

    with TestingSessionLocal() as verify_db:
        assert verify_db.get(Event, event.id).available_seats == 8


def test_public_event_search_by_city_sorting_and_admin_stats(
    client, db_session: Session, create_user, auth_headers
) -> None:
    admin = create_user(email="statsadmin@example.com", role=UserRole.ADMIN)
    user = create_user(email="statsuser@example.com", role=UserRole.USER)
    _create_indian_event(db_session, code="BLR-1", city="Bengaluru", price="1499.00", capacity=50)
    _create_indian_event(db_session, code="MUM-1", city="Mumbai", price="499.00", capacity=30)

    # Public guest browsing works without auth header
    guest = client.get("/api/events/search?city=Mumbai")
    assert guest.status_code == 200
    assert [e["event_code"] for e in guest.json()["items"]] == ["MUM-1"]

    sorted_asc = client.get("/api/events/search?sort_by=price_asc")
    assert sorted_asc.status_code == 200
    assert [e["event_code"] for e in sorted_asc.json()["items"]] == ["MUM-1", "BLR-1"]

    # Admin stats endpoint
    assert client.get("/api/admin/stats", headers=auth_headers(user)).status_code == 403
    stats = client.get("/api/admin/stats", headers=auth_headers(admin))
    assert stats.status_code == 200
    body = stats.json()
    assert body["total_events"] == 2
    assert body["upcoming_events"] == 2
    assert body["available_seats"] == 80
