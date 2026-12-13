from datetime import timedelta
import pytest

from app.core.exceptions import UnauthorizedError
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_hash_password_and_verify() -> None:
    raw = "SecurePass123!"
    hashed = hash_password(raw)

    assert hashed != raw
    assert hashed.startswith("$2")
    assert verify_password(raw, hashed) is True
    assert verify_password("WrongPass123!", hashed) is False


def test_create_and_decode_access_token() -> None:
    token = create_access_token(subject="42", role="USER")
    payload = decode_access_token(token)

    assert payload["sub"] == "42"
    assert payload["role"] == "USER"
    assert "exp" in payload


def test_decode_expired_token_raises_unauthorized() -> None:
    token = create_access_token(
        subject="42",
        role="USER",
        expires_delta=timedelta(seconds=-10),
    )

    with pytest.raises(UnauthorizedError):
        decode_access_token(token)


def test_decode_invalid_token_raises_unauthorized() -> None:
    with pytest.raises(UnauthorizedError):
        decode_access_token("not.a.valid.jwt")
