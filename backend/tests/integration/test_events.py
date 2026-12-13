from datetime import datetime, timedelta, timezone
from decimal import Decimal
from sqlalchemy.orm import Session

from app.models import Booking, BookingStatus, Event, UserRole


def _future_dt(days: int = 10) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def _past_dt(days: int = 5) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()


def _event_payload(**overrides):
    base = {
        "event_code": "CONF-2026-01",
        "name": "Cloud Native Summit",
        "venue": "Grand Convention Center",
        "category": "conference",
        "event_datetime": _future_dt(15),
        "ticket_price": "99.50",
        "total_capacity": 100,
    }
    base.update(overrides)
    return base


def test_admin_can_create_event(client, create_user, auth_headers) -> None:
    admin = create_user(email="admin@example.com", role=UserRole.ADMIN)

    response = client.post(
        "/api/events",
        json=_event_payload(),
        headers=auth_headers(admin),
    )

    assert response.status_code == 201
    data = response.json()
    assert data["event_code"] == "CONF-2026-01"
    assert data["name"] == "Cloud Native Summit"
    assert Decimal(str(data["ticket_price"])) == Decimal("99.50")
    assert data["total_capacity"] == 100
    assert data["available_seats"] == 100


def test_normal_user_cannot_create_event(client, create_user, auth_headers) -> None:
    user = create_user(email="normal@example.com", role=UserRole.USER)

    response = client.post(
        "/api/events",
        json=_event_payload(),
        headers=auth_headers(user),
    )
    assert response.status_code == 403


def test_duplicate_event_code_rejected(client, create_user, auth_headers) -> None:
    admin = create_user(email="admin@example.com", role=UserRole.ADMIN)
    headers = auth_headers(admin)

    first = client.post("/api/events", json=_event_payload(event_code="DUP-01"), headers=headers)
    assert first.status_code == 201

    second = client.post("/api/events", json=_event_payload(event_code="DUP-01", name="Other"), headers=headers)
    assert second.status_code == 409
    assert "event code" in second.json()["detail"].lower()


def test_invalid_event_details_rejected(client, create_user, auth_headers) -> None:
    admin = create_user(email="admin@example.com", role=UserRole.ADMIN)
    headers = auth_headers(admin)

    neg_price = client.post(
        "/api/events",
        json=_event_payload(event_code="NEG-P", ticket_price="-10.00"),
        headers=headers,
    )
    assert neg_price.status_code == 422

    neg_cap = client.post(
        "/api/events",
        json=_event_payload(event_code="NEG-C", total_capacity=-5),
        headers=headers,
    )
    assert neg_cap.status_code == 422

    blank_name = client.post(
        "/api/events",
        json=_event_payload(event_code="BLANK-N", name="   "),
        headers=headers,
    )
    assert blank_name.status_code == 422


def test_list_upcoming_events_excludes_past_and_paginates(client, create_user, auth_headers) -> None:
    admin = create_user(email="admin@example.com", role=UserRole.ADMIN)
    user = create_user(email="user@example.com", role=UserRole.USER)

    client.post(
        "/api/events",
        json=_event_payload(event_code="PAST-1", name="Past Show", event_datetime=_past_dt(2)),
        headers=auth_headers(admin),
    )
    client.post(
        "/api/events",
        json=_event_payload(event_code="FUT-2", name="Later Event", event_datetime=_future_dt(20)),
        headers=auth_headers(admin),
    )
    client.post(
        "/api/events",
        json=_event_payload(event_code="FUT-1", name="Sooner Event", event_datetime=_future_dt(5)),
        headers=auth_headers(admin),
    )

    response = client.get("/api/events?page=1&page_size=1", headers=auth_headers(user))
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 2
    assert data["total_pages"] == 2
    assert len(data["items"]) == 1
    assert data["items"][0]["event_code"] == "FUT-1"

    page2 = client.get("/api/events?page=2&page_size=1", headers=auth_headers(user))
    assert page2.status_code == 200
    assert page2.json()["items"][0]["event_code"] == "FUT-2"


def test_update_event_and_prevent_capacity_below_booked(
    client, db_session: Session, create_user, auth_headers
) -> None:
    admin = create_user(email="admin@example.com", role=UserRole.ADMIN)
    user = create_user(email="buyer@example.com", role=UserRole.USER)
    headers = auth_headers(admin)

    created = client.post(
        "/api/events",
        json=_event_payload(event_code="UPD-1", total_capacity=10),
        headers=headers,
    ).json()
    event_id = created["id"]

    # Simulate 6 committed seats
    event = db_session.get(Event, event_id)
    event.available_seats = 4
    db_session.add(
        Booking(
            user_id=user.id,
            event_id=event_id,
            tickets=6,
            unit_price=Decimal("99.50"),
            total_price=Decimal("597.00"),
            status=BookingStatus.CONFIRMED,
        )
    )
    db_session.commit()

    # Reducing total capacity below 6 must fail
    too_small = client.put(
        f"/api/events/{event_id}",
        json={"total_capacity": 5},
        headers=headers,
    )
    assert too_small.status_code == 400

    # Increasing capacity to 15 should update available_seats to 9 (15 - 6)
    updated = client.put(
        f"/api/events/{event_id}",
        json={"name": "Updated Summit", "total_capacity": 15},
        headers=headers,
    )
    assert updated.status_code == 200
    body = updated.json()
    assert body["name"] == "Updated Summit"
    assert body["total_capacity"] == 15
    assert body["available_seats"] == 9


def test_update_event_duplicate_code_rejected(client, create_user, auth_headers) -> None:
    admin = create_user(email="admin@example.com", role=UserRole.ADMIN)
    headers = auth_headers(admin)

    e1 = client.post("/api/events", json=_event_payload(event_code="CODE-A"), headers=headers).json()
    e2 = client.post("/api/events", json=_event_payload(event_code="CODE-B"), headers=headers).json()

    resp = client.put(
        f"/api/events/{e2['id']}",
        json={"event_code": e1["event_code"]},
        headers=headers,
    )
    assert resp.status_code == 409


def test_delete_event_and_nonexistent_event(client, create_user, auth_headers) -> None:
    admin = create_user(email="admin@example.com", role=UserRole.ADMIN)
    user = create_user(email="user@example.com", role=UserRole.USER)

    created = client.post(
        "/api/events",
        json=_event_payload(event_code="DEL-1"),
        headers=auth_headers(admin),
    ).json()

    forbidden = client.delete(f"/api/events/{created['id']}", headers=auth_headers(user))
    assert forbidden.status_code == 403

    deleted = client.delete(f"/api/events/{created['id']}", headers=auth_headers(admin))
    assert deleted.status_code == 204

    missing = client.get(f"/api/events/{created['id']}", headers=auth_headers(user))
    assert missing.status_code == 404

    missing_del = client.delete("/api/events/999999", headers=auth_headers(admin))
    assert missing_del.status_code == 404


def test_add_seats_and_validation(client, create_user, auth_headers) -> None:
    admin = create_user(email="admin@example.com", role=UserRole.ADMIN)
    user = create_user(email="user@example.com", role=UserRole.USER)

    created = client.post(
        "/api/events",
        json=_event_payload(event_code="SEATS-1", total_capacity=20),
        headers=auth_headers(admin),
    ).json()
    event_id = created["id"]

    forbidden = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 10},
        headers=auth_headers(user),
    )
    assert forbidden.status_code == 403

    invalid = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 0},
        headers=auth_headers(admin),
    )
    assert invalid.status_code == 422

    added = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 30},
        headers=auth_headers(admin),
    )
    assert added.status_code == 200
    assert added.json()["total_capacity"] == 50
    assert added.json()["available_seats"] == 50

    missing = client.post(
        "/api/events/999999/add-seats",
        json={"seats": 10},
        headers=auth_headers(admin),
    )
    assert missing.status_code == 404


def test_search_events_with_combined_filters(client, create_user, auth_headers) -> None:
    admin = create_user(email="admin@example.com", role=UserRole.ADMIN)
    user = create_user(email="user@example.com", role=UserRole.USER)
    admin_headers = auth_headers(admin)
    user_headers = auth_headers(user)

    d1 = (datetime.now(timezone.utc) + timedelta(days=5)).replace(microsecond=0)
    d2 = (datetime.now(timezone.utc) + timedelta(days=15)).replace(microsecond=0)
    d3 = (datetime.now(timezone.utc) + timedelta(days=30)).replace(microsecond=0)

    client.post(
        "/api/events",
        json=_event_payload(
            event_code="ROCK-1",
            name="Midnight Rock Concert",
            venue="Madison Arena",
            category="concert",
            event_datetime=d1.isoformat(),
            ticket_price="75.00",
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_event_payload(
            event_code="TECH-1",
            name="AI Engineering Conference",
            venue="Silicon Hall",
            category="conference",
            event_datetime=d2.isoformat(),
            ticket_price="250.00",
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_event_payload(
            event_code="JAZZ-1",
            name="Sunset Jazz Concert",
            venue="Madison Arena",
            category="concert",
            event_datetime=d3.isoformat(),
            ticket_price="120.00",
        ),
        headers=admin_headers,
    )

    by_name = client.get("/api/events/search?name=rock", headers=user_headers).json()
    assert [e["event_code"] for e in by_name["items"]] == ["ROCK-1"]

    by_venue = client.get("/api/events/search?venue=Madison", headers=user_headers).json()
    assert [e["event_code"] for e in by_venue["items"]] == ["ROCK-1", "JAZZ-1"]

    by_category = client.get("/api/events/search?category=conference", headers=user_headers).json()
    assert [e["event_code"] for e in by_category["items"]] == ["TECH-1"]

    by_price = client.get(
        "/api/events/search?min_price=100&max_price=200",
        headers=user_headers,
    ).json()
    assert [e["event_code"] for e in by_price["items"]] == ["JAZZ-1"]

    by_date = client.get(
        "/api/events/search",
        params={
            "date_from": (d1 + timedelta(days=1)).isoformat(),
            "date_to": (d2 + timedelta(days=1)).isoformat(),
        },
        headers=user_headers,
    ).json()
    assert [e["event_code"] for e in by_date["items"]] == ["TECH-1"]

    combined = client.get(
        "/api/events/search",
        params={
            "venue": "Madison",
            "category": "concert",
            "min_price": "100",
        },
        headers=user_headers,
    ).json()
    assert [e["event_code"] for e in combined["items"]] == ["JAZZ-1"]
