from datetime import timedelta
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token
from app.models import User, UserRole


def test_register_user_success(client, db_session: Session) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Alice Johnson",
            "email": "Alice@Example.com",
            "password": "Password123!",
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data["full_name"] == "Alice Johnson"
    assert data["email"] == "alice@example.com"
    assert data["role"] == "USER"
    assert "password" not in data
    assert "password_hash" not in data
    assert "id" in data

    saved_user = db_session.scalar(select(User).where(User.email == "alice@example.com"))
    assert saved_user is not None
    assert saved_user.password_hash != "Password123!"


def test_register_duplicate_email_rejected(client) -> None:
    payload = {
        "full_name": "Bob Smith",
        "email": "bob@example.com",
        "password": "Password123!",
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    second = client.post(
        "/api/auth/register",
        json={**payload, "email": "BOB@example.com"},
    )
    assert second.status_code == 409
    assert "already registered" in second.json()["detail"].lower()


def test_register_invalid_email_rejected(client) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Invalid Email",
            "email": "not-an-email",
            "password": "Password123!",
        },
    )
    assert response.status_code == 422


def test_register_short_password_rejected(client) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Short Pass",
            "email": "short@example.com",
            "password": "123",
        },
    )
    assert response.status_code == 422


def test_register_ignores_admin_role_injection(client) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Attempt Admin",
            "email": "attempt@example.com",
            "password": "Password123!",
            "role": "ADMIN",
        },
    )
    assert response.status_code == 201
    assert response.json()["role"] == "USER"


def test_login_success(client, create_user) -> None:
    create_user(email="login@example.com", password="Password123!")

    response = client.post(
        "/api/auth/login",
        json={"email": "login@example.com", "password": "Password123!"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "login@example.com"
    assert "password_hash" not in data["user"]


def test_login_invalid_credentials_rejected(client, create_user) -> None:
    create_user(email="valid@example.com", password="Password123!")

    wrong_pass = client.post(
        "/api/auth/login",
        json={"email": "valid@example.com", "password": "WrongPassword!"},
    )
    assert wrong_pass.status_code == 401

    wrong_email = client.post(
        "/api/auth/login",
        json={"email": "missing@example.com", "password": "Password123!"},
    )
    assert wrong_email.status_code == 401


def test_protected_endpoint_auth_checks(client, create_user, auth_headers) -> None:
    user = create_user(email="me@example.com", role=UserRole.USER)

    missing = client.get("/api/auth/me")
    assert missing.status_code == 401

    invalid = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer invalid.token.value"},
    )
    assert invalid.status_code == 401

    expired_token = create_access_token(
        subject=str(user.id),
        role=user.role.value,
        expires_delta=timedelta(seconds=-5),
    )
    expired = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert expired.status_code == 401

    valid = client.get("/api/auth/me", headers=auth_headers(user))
    assert valid.status_code == 200
    assert valid.json()["email"] == "me@example.com"
