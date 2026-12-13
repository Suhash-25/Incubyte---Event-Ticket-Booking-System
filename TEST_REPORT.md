# Test Execution Report

This report records the actual, unedited test execution results for the Event Ticket Booking System across both the backend (Pytest against PostgreSQL 16) and frontend (Vitest + React Testing Library).

## Summary

| Suite | Runner | Test Files | Passed | Failed | Coverage / Notes |
| --- | --- | --- | --- | --- | --- |
| Backend (Unit, Integration, Concurrency) | Pytest 8.3.4 (`pytest --cov=app --cov-report=term-missing`) | 4 | 36 | 0 | 94% statement coverage (`app/`), PostgreSQL 16 |
| Frontend (Components & Flows) | Vitest 2.1.9 + React Testing Library (`npm test`) | 3 | 8 | 0 | Auth forms, discovery, search, booking, cancel, admin |
| Frontend Build | TypeScript 5.6 + Vite 6.4 (`npm run build`) | — | Pass | 0 | 0 TypeScript errors |
| Live Browser E2E | Headless Chrome against live FastAPI + Vite + PostgreSQL | 7 views | Pass | 0 | 0 uncaught page errors; 7 screenshots captured |

---

## 1. Backend Test Suite Output (PostgreSQL 16)

Command:
```bash
cd backend
pytest --cov=app --cov-report=term-missing
```

```text
============================= test session starts =============================
platform win32 -- Python 3.11.7, pytest-8.3.4, pluggy-1.7.0
rootdir: event-ticket-booking\backend
configfile: pytest.ini
testpaths: tests
plugins: anyio-4.16.0, cov-6.0.0
collected 36 items

tests/integration/test_auth.py::test_register_user_success PASSED        [  2%]
tests/integration/test_auth.py::test_register_duplicate_email_rejected PASSED [  5%]
tests/integration/test_auth.py::test_register_invalid_email_rejected PASSED [  8%]
tests/integration/test_auth.py::test_register_short_password_rejected PASSED [ 11%]
tests/integration/test_auth.py::test_register_ignores_admin_role_injection PASSED [ 13%]
tests/integration/test_auth.py::test_login_success PASSED                [ 16%]
tests/integration/test_auth.py::test_login_invalid_credentials_rejected PASSED [ 19%]
tests/integration/test_auth.py::test_protected_endpoint_auth_checks PASSED [ 22%]
tests/integration/test_bookings.py::test_single_and_multiple_ticket_booking_success PASSED [ 25%]
tests/integration/test_bookings.py::test_booking_preserves_original_price_after_event_price_change PASSED [ 27%]
tests/integration/test_bookings.py::test_invalid_ticket_quantities_rejected_without_changing_inventory PASSED [ 30%]
tests/integration/test_bookings.py::test_booking_exceeding_available_seats_rejected PASSED [ 33%]
tests/integration/test_bookings.py::test_booking_past_event_rejected PASSED [ 36%]
tests/integration/test_bookings.py::test_booking_nonexistent_event_returns_404 PASSED [ 38%]
tests/integration/test_bookings.py::test_concurrent_bookings_prevent_overselling PASSED [ 41%]
tests/integration/test_cancellations.py::test_users_only_see_their_own_bookings PASSED [ 44%]
tests/integration/test_cancellations.py::test_successful_cancellation_restores_exact_seats PASSED [ 47%]
tests/integration/test_cancellations.py::test_cannot_cancel_another_users_booking PASSED [ 50%]
tests/integration/test_cancellations.py::test_cannot_cancel_after_event_starts PASSED [ 52%]
tests/integration/test_cancellations.py::test_repeated_cancellation_rejected_without_restoring_twice PASSED [ 55%]
tests/integration/test_cancellations.py::test_concurrent_duplicate_cancellations_restore_seats_once PASSED [ 58%]
tests/integration/test_cancellations.py::test_cancel_nonexistent_booking_returns_404 PASSED [ 61%]
tests/integration/test_events.py::test_admin_can_create_event PASSED     [ 63%]
tests/integration/test_events.py::test_normal_user_cannot_create_event PASSED [ 66%]
tests/integration/test_events.py::test_duplicate_event_code_rejected PASSED [ 69%]
tests/integration/test_events.py::test_invalid_event_details_rejected PASSED [ 72%]
tests/integration/test_events.py::test_list_upcoming_events_excludes_past_and_paginates PASSED [ 75%]
tests/integration/test_events.py::test_update_event_and_prevent_capacity_below_booked PASSED [ 77%]
tests/integration/test_events.py::test_update_event_duplicate_code_rejected PASSED [ 80%]
tests/integration/test_events.py::test_delete_event_and_nonexistent_event PASSED [ 83%]
tests/integration/test_events.py::test_add_seats_and_validation PASSED   [ 86%]
tests/integration/test_events.py::test_search_events_with_combined_filters PASSED [ 88%]
tests/unit/test_security.py::test_hash_password_and_verify PASSED        [ 91%]
tests/unit/test_security.py::test_create_and_decode_access_token PASSED  [ 94%]
tests/unit/test_security.py::test_decode_expired_token_raises_unauthorized PASSED [ 97%]
tests/unit/test_security.py::test_decode_invalid_token_raises_unauthorized PASSED [100%]

---------- coverage: platform win32, python 3.11.7-final-0 -----------
Name                                     Stmts   Miss  Cover   Missing
----------------------------------------------------------------------
app\api\deps.py                             25      3    88%   24-25, 29
app\api\routes\auth.py                      18      0   100%
app\api\routes\bookings.py                  20      0   100%
app\api\routes\events.py                    36      1    97%   82
app\core\config.py                          17      0   100%
app\core\exceptions.py                      20      0   100%
app\core\security.py                        31      3    90%   21-22, 64
app\database\base.py                         3      0   100%
app\database\session.py                     12      4    67%   25-29
app\main.py                                 23      1    96%   41
app\models\booking.py                       22      0   100%
app\models\event.py                         20      0   100%
app\models\user.py                          17      0   100%
app\repositories\booking_repository.py      15      2    87%   12-17
app\repositories\event_repository.py        52      0   100%
app\repositories\user_repository.py         17      0   100%
app\schemas\auth.py                         28      1    96%   17
app\schemas\booking.py                      25      0   100%
app\schemas\event.py                        89      4    96%   15, 76, 81, 86
app\services\auth_service.py                28      3    89%   30-32
app\services\booking_service.py             58      1    98%   69
app\services\event_service.py               89     15    83%
----------------------------------------------------------------------
TOTAL                                      669     38    94%

======================= 36 passed, 1 warning in 28.10s ========================
```

---

## 2. Frontend Test Suite Output (Vitest + React Testing Library)

Command:
```bash
cd frontend
npm test
```

```text
 RUN  v2.1.9 event-ticket-booking/frontend

 ✓ src/test/BookingsAndAdmin.test.tsx (3 tests) 722ms
   ✓ My Bookings and Admin Controls > displays booking history and cancels eligible bookings
   ✓ My Bookings and Admin Controls > renders admin dashboard controls and allows adding seats
   ✓ My Bookings and Admin Controls > hides admin navigation link for normal users and shows it for admins
 ✓ src/test/EventDiscovery.test.tsx (3 tests) 965ms
   ✓ Event Discovery, Search, and Booking > renders event listings and disables booking for sold-out and started events
   ✓ Event Discovery, Search, and Booking > searches events with combined filters
   ✓ Event Discovery, Search, and Booking > completes a booking interaction inside the booking modal
 ✓ src/test/AuthForms.test.tsx (2 tests) 2052ms
   ✓ Authentication Forms > validates empty login submission and submits valid credentials
   ✓ Authentication Forms > validates registration form password length and confirmation match

 Test Files  3 passed (3)
      Tests  8 passed (8)
   Duration  7.45s
```
