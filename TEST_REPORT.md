# Test Execution Report

This report records the actual test execution results for the EventHub India Event Ticket Booking System across both backend (Pytest against PostgreSQL 16) and frontend (Vitest + React Testing Library).

## Summary

| Suite | Runner | Test Files | Passed | Failed | Notes |
| --- | --- | --- | --- | --- | --- |
| Backend (Unit, Integration, Concurrency, Payments) | Pytest 8.3.4 (`pytest -v`) | 5 | 41 | 0 | PostgreSQL 16, row-level locking, reservation expiry |
| Frontend (Auth, Discovery, Demo Checkout, Bookings, Admin) | Vitest 2.1.9 (`npm test`) | 3 | 9 | 0 | Password visibility toggle, INR (`₹`), Demo Payment Mode |
| Frontend Production Build | TypeScript 5.6 + Vite 6.4 (`npm run build`) | — | Pass | 0 | 0 TypeScript errors |
| Live Browser E2E Verification | Headless Chrome against live FastAPI + Vite + PostgreSQL | 8 views | Pass | 0 | Verified mobile overflow, failed & successful demo payments, 0 page errors |

---

## 1. Backend Test Suite (41 Passed)

```text
tests/integration/test_auth.py::test_register_user_success PASSED
tests/integration/test_auth.py::test_register_duplicate_email_rejected PASSED
tests/integration/test_auth.py::test_register_invalid_email_rejected PASSED
tests/integration/test_auth.py::test_register_short_password_rejected PASSED
tests/integration/test_auth.py::test_register_ignores_admin_role_injection PASSED
tests/integration/test_auth.py::test_login_success PASSED
tests/integration/test_auth.py::test_login_invalid_credentials_rejected PASSED
tests/integration/test_auth.py::test_protected_endpoint_auth_checks PASSED
tests/integration/test_bookings.py::test_single_and_multiple_ticket_booking_success PASSED
tests/integration/test_bookings.py::test_booking_preserves_original_price_after_event_price_change PASSED
tests/integration/test_bookings.py::test_invalid_ticket_quantities_rejected_without_changing_inventory PASSED
tests/integration/test_bookings.py::test_booking_exceeding_available_seats_rejected PASSED
tests/integration/test_bookings.py::test_booking_past_event_rejected PASSED
tests/integration/test_bookings.py::test_booking_nonexistent_event_returns_404 PASSED
tests/integration/test_bookings.py::test_concurrent_bookings_prevent_overselling PASSED
tests/integration/test_cancellations.py::test_users_only_see_their_own_bookings PASSED
tests/integration/test_cancellations.py::test_successful_cancellation_restores_exact_seats PASSED
tests/integration/test_cancellations.py::test_cannot_cancel_another_users_booking PASSED
tests/integration/test_cancellations.py::test_cannot_cancel_after_event_starts PASSED
tests/integration/test_cancellations.py::test_repeated_cancellation_rejected_without_restoring_twice PASSED
tests/integration/test_cancellations.py::test_concurrent_duplicate_cancellations_restore_seats_once PASSED
tests/integration/test_cancellations.py::test_cancel_nonexistent_booking_returns_404 PASSED
tests/integration/test_events.py::test_admin_can_create_event PASSED
tests/integration/test_events.py::test_normal_user_cannot_create_event PASSED
tests/integration/test_events.py::test_duplicate_event_code_rejected PASSED
tests/integration/test_events.py::test_invalid_event_details_rejected PASSED
tests/integration/test_events.py::test_list_upcoming_events_excludes_past_and_paginates PASSED
tests/integration/test_events.py::test_update_event_and_prevent_capacity_below_booked PASSED
tests/integration/test_events.py::test_update_event_duplicate_code_rejected PASSED
tests/integration/test_events.py::test_delete_event_and_nonexistent_event PASSED
tests/integration/test_events.py::test_add_seats_and_validation PASSED
tests/integration/test_events.py::test_search_events_with_combined_filters PASSED
tests/integration/test_payments.py::test_reserve_and_successful_demo_upi_payment_confirms_booking PASSED
tests/integration/test_payments.py::test_failed_and_cancelled_demo_payment_releases_reserved_seats PASSED
tests/integration/test_payments.py::test_expired_reservation_releases_seats_and_blocks_payment PASSED
tests/integration/test_payments.py::test_other_user_cannot_process_payment_and_concurrent_payment_runs_once PASSED
tests/integration/test_payments.py::test_public_event_search_by_city_sorting_and_admin_stats PASSED
tests/unit/test_security.py::test_hash_password_and_verify PASSED
tests/unit/test_security.py::test_create_and_decode_access_token PASSED
tests/unit/test_security.py::test_decode_expired_token_raises_unauthorized PASSED
tests/unit/test_security.py::test_decode_invalid_token_raises_unauthorized PASSED

41 passed, 1 warning in 37.09s
```

---

## 2. Frontend Test Suite (9 Passed)

```text
 ✓ src/test/BookingsAndAdmin.test.tsx (3 tests) 623ms
   ✓ My Bookings and Admin Dashboard > displays INR booking history with tabs and cancels eligible bookings
   ✓ My Bookings and Admin Dashboard > renders admin stats and allows adding seats
   ✓ My Bookings and Admin Dashboard > hides admin navigation link for normal users and shows it for admins
 ✓ src/test/EventDiscovery.test.tsx (4 tests) 805ms
   ✓ Indian Event Discovery and Demo Payment Checkout > renders Indian events with INR pricing and sold-out / started states
   ✓ Indian Event Discovery and Demo Payment Checkout > searches events by city, category, and sorting
   ✓ Indian Event Discovery and Demo Payment Checkout > shows DEMO PAYMENT MODE with INR breakdown and confirms booking only after server verification
   ✓ Indian Event Discovery and Demo Payment Checkout > renders Payment Failed state when demo payment fails
 ✓ src/test/AuthForms.test.tsx (2 tests) 2265ms
   ✓ Authentication Forms and Password Visibility > toggles password visibility, validates empty login, and submits credentials
   ✓ Authentication Forms and Password Visibility > validates registration form, toggles password visibility, and submits

 Test Files  3 passed (3)
      Tests  9 passed (9)
   Duration  6.31s
```
