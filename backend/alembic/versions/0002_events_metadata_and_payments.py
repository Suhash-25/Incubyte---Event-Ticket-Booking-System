"""Add event metadata, booking references/expiry, and demo payments table

Revision ID: 0002_payments_and_events
Revises: 0001_initial_schema
Create Date: 2026-12-13 09:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0002_payments_and_events"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE booking_status ADD VALUE IF NOT EXISTS 'PENDING'")
    op.execute("ALTER TYPE booking_status ADD VALUE IF NOT EXISTS 'EXPIRED'")

    op.add_column("events", sa.Column("city", sa.String(length=100), nullable=False, server_default="Bengaluru"))
    op.add_column("events", sa.Column("description", sa.Text(), nullable=False, server_default=""))
    op.add_column("events", sa.Column("image_url", sa.String(length=500), nullable=True))
    op.add_column("events", sa.Column("organizer", sa.String(length=150), nullable=True))
    op.add_column("events", sa.Column("is_featured", sa.Boolean(), nullable=False, server_default="false"))
    op.add_column("events", sa.Column("is_trending", sa.Boolean(), nullable=False, server_default="false"))
    op.create_index("ix_events_city", "events", ["city"], unique=False)

    op.add_column("bookings", sa.Column("booking_reference", sa.String(length=32), nullable=True))
    op.add_column("bookings", sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True))
    op.execute(
        "UPDATE bookings SET booking_reference = 'EVH-LEGACY-' || LPAD(id::text, 6, '0') WHERE booking_reference IS NULL"
    )
    op.alter_column("bookings", "booking_reference", nullable=False)
    op.create_index("ix_bookings_booking_reference", "bookings", ["booking_reference"], unique=True)
    op.create_index("ix_bookings_expires_at", "bookings", ["expires_at"], unique=False)

    payment_method = sa.Enum("UPI", "DEBIT_CARD", "CREDIT_CARD", "NET_BANKING", "WALLET", name="payment_method")
    payment_status = sa.Enum("PENDING", "SUCCESSFUL", "FAILED", "CANCELLED", name="payment_status")

    op.create_table(
        "payments",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("booking_id", sa.Integer(), nullable=False),
        sa.Column("payment_reference", sa.String(length=40), nullable=False),
        sa.Column("amount", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column("currency", sa.String(length=10), nullable=False, server_default="INR"),
        sa.Column("payment_method", payment_method, nullable=True),
        sa.Column("status", payment_status, nullable=False, server_default="PENDING"),
        sa.Column("is_demo", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("failure_reason", sa.String(length=255), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint("amount >= 0", name="ck_payments_amount_non_negative"),
        sa.ForeignKeyConstraint(["booking_id"], ["bookings.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("payment_reference", name="uq_payments_payment_reference"),
    )
    op.create_index("ix_payments_booking_id", "payments", ["booking_id"], unique=False)
    op.create_index("ix_payments_payment_reference", "payments", ["payment_reference"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_payments_payment_reference", table_name="payments")
    op.drop_index("ix_payments_booking_id", table_name="payments")
    op.drop_table("payments")
    sa.Enum(name="payment_status").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="payment_method").drop(op.get_bind(), checkfirst=True)

    op.drop_index("ix_bookings_expires_at", table_name="bookings")
    op.drop_index("ix_bookings_booking_reference", table_name="bookings")
    op.drop_column("bookings", "expires_at")
    op.drop_column("bookings", "booking_reference")

    op.drop_index("ix_events_city", table_name="events")
    op.drop_column("events", "is_trending")
    op.drop_column("events", "is_featured")
    op.drop_column("events", "organizer")
    op.drop_column("events", "image_url")
    op.drop_column("events", "description")
    op.drop_column("events", "city")
