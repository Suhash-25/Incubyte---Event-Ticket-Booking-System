import argparse
import os
import sys
from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))
load_dotenv(BACKEND_DIR / ".env")

from app.core.security import hash_password
from app.database.session import SessionLocal
from app.models import UserRole
from app.repositories.user_repository import UserRepository


def main() -> None:
    parser = argparse.ArgumentParser(description="Create or promote an initial admin account.")
    parser.add_argument("--name", default=os.getenv("INITIAL_ADMIN_NAME", "Platform Admin"))
    parser.add_argument("--email", default=os.getenv("INITIAL_ADMIN_EMAIL"))
    parser.add_argument("--password", default=os.getenv("INITIAL_ADMIN_PASSWORD"))
    args = parser.parse_args()

    if not args.email or not args.password:
        print("Error: --email and --password (or INITIAL_ADMIN_EMAIL / INITIAL_ADMIN_PASSWORD) are required.")
        sys.exit(1)

    if len(args.password) < 8:
        print("Error: Admin password must be at least 8 characters.")
        sys.exit(1)

    db = SessionLocal()
    try:
        repo = UserRepository(db)
        existing = repo.get_by_email(args.email)
        if existing is not None:
            if existing.role != UserRole.ADMIN:
                existing.role = UserRole.ADMIN
                db.commit()
                print(f"Promoted existing user '{existing.email}' to ADMIN.")
            else:
                print(f"Admin account '{existing.email}' already exists.")
            return

        admin = repo.create(
            full_name=args.name.strip(),
            email=args.email.strip().lower(),
            password_hash=hash_password(args.password),
            role=UserRole.ADMIN,
        )
        print(f"Created admin account: {admin.email} (id={admin.id})")
    finally:
        db.close()


if __name__ == "__main__":
    main()
