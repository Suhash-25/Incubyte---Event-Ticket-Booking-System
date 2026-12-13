from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.models import User, UserRole
from app.repositories.user_repository import UserRepository
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserResponse


class AuthService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.users = UserRepository(db)

    def register(self, payload: RegisterRequest) -> User:
        normalized_email = payload.email.lower()
        existing = self.users.get_by_email(normalized_email)
        if existing is not None:
            raise ConflictError("Email is already registered")

        password_hash = hash_password(payload.password)
        try:
            return self.users.create(
                full_name=payload.full_name,
                email=normalized_email,
                password_hash=password_hash,
                role=UserRole.USER,
            )
        except IntegrityError as exc:
            self.db.rollback()
            raise ConflictError("Email is already registered") from exc

    def login(self, payload: LoginRequest) -> TokenResponse:
        user = self.users.get_by_email(payload.email.lower())
        if user is None or not verify_password(payload.password, user.password_hash):
            raise UnauthorizedError("Invalid email or password")

        token = create_access_token(subject=str(user.id), role=user.role.value)
        return TokenResponse(
            access_token=token,
            token_type="bearer",
            user=UserResponse.model_validate(user),
        )
