# EventHub — Event Ticket Booking System

A full-stack, production-quality **Event Ticket Booking System** built with **FastAPI**, **SQLAlchemy 2.x**, **PostgreSQL**, **React**, **TypeScript**, and **Tailwind CSS** following **Test-Driven Development (TDD)** and clean layered architecture.

## Problem Statement

Event ticketing platforms must guarantee inventory accuracy under concurrent demand while giving attendees an intuitive way to discover events, reserve seats, and manage bookings, and giving administrators full control over event schedules and seat capacity. Overselling seats during simultaneous checkout requests, mutating historical booking totals when ticket prices change, or allowing duplicate cancellations to inflate available inventory are critical failure modes that this system prevents at both the application and PostgreSQL database layers.

## Key Features

- **JWT Authentication & Role-Based Access Control (RBAC)**:
  - Secure user registration and login with `bcrypt` password hashing and `PyJWT` access tokens.
  - Strict separation between `USER` and `ADMIN` roles; public registration never accepts role elevation.
  - Dedicated CLI script (`backend/scripts/create_admin.py`) to bootstrap the initial administrator safely.
- **Event Management & Multi-Filter Search**:
  - Admin-only CRUD for events (`POST`, `PUT`, `DELETE`) and atomic seat expansion (`POST /api/events/{id}/add-seats`).
  - Unique event codes enforced in both service logic and PostgreSQL unique constraints.
  - Capacity guard prevents shrinking `total_capacity` below already committed seats.
  - Paginated upcoming event listings with deterministic ordering and combinable search filters (name, venue, category, date range, min/max price).
- **Transactional, Concurrency-Safe Booking Engine**:
  - Uses PostgreSQL `SELECT ... FOR UPDATE` row-level locking inside atomic transactions so simultaneous booking requests for the last remaining seats can never oversell.
  - Snapshots `unit_price` and `total_price` using `Numeric`/`Decimal` arithmetic at booking time so later event price updates never alter past bookings.
  - Rejects zero, negative, fractional, boolean, missing, or excessive ticket counts and blocks bookings for events that have already started.
- **Booking History & Atomic Cancellation**:
  - Users can view only their own bookings (`GET /api/bookings/me`).
  - Only the original booking owner can cancel before the event starts.
  - Row-level locking on both the booking and event guarantees duplicate or concurrent cancellation requests cannot restore seats more than once.
- **Modern React + TypeScript SPA**:
  - Light-themed, responsive UI built with React 18, TypeScript, Vite, and Tailwind CSS.
  - Protected routes, role-aware admin navigation, live price calculation, disabled states for sold-out/started events, and real-time UI updates against the live FastAPI backend.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Backend | Python 3.11+, FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic, PyJWT, bcrypt, psycopg 3 |
| Database | PostgreSQL 16 (persistent storage, check constraints, indexes, row-level locking) |
| Frontend | React 18, TypeScript, Vite, React Router v6, Tailwind CSS v3, Lucide Icons |
| Testing | Pytest, FastAPI TestClient, HTTPX, Vitest, React Testing Library, jsdom |
| Local Dev | Docker Compose (PostgreSQL 16), Git |

## System Architecture

```text
event-ticket-booking/
├── backend/
│   ├── alembic/                  # Database migrations (0001_initial_schema.py)
│   ├── app/
│   │   ├── api/                  # FastAPI routers & auth/RBAC dependencies
│   │   ├── core/                 # Settings, JWT/bcrypt security, custom exceptions
│   │   ├── database/             # SQLAlchemy declarative Base and session factory
│   │   ├── models/               # ORM models: User, Event, Booking
│   │   ├── repositories/         # Data access & SELECT ... FOR UPDATE queries
│   │   ├── schemas/              # Pydantic request/response validation schemas
│   │   ├── services/             # Business rules & transaction boundaries
│   │   └── main.py               # FastAPI app factory & CORS/exception handlers
│   ├── scripts/
│   │   └── create_admin.py       # Secure initial admin bootstrap script
│   ├── tests/
│   │   ├── unit/                 # Security & token unit tests
│   │   └── integration/          # PostgreSQL integration & concurrency tests
│   ├── alembic.ini
│   ├── pytest.ini
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/           # EventCard, SearchBar, Modals, ProtectedRoute
│   │   ├── contexts/             # AuthContext (JWT session lifecycle)
│   │   ├── layouts/              # MainLayout (responsive top navigation)
│   │   ├── pages/                # Login, Register, Home, Details, Bookings, Admin
│   │   ├── services/             # Typed Fetch API client
│   │   ├── test/                 # Vitest + React Testing Library test suites
│   │   ├── types/                # TypeScript domain interfaces
│   │   └── utils/                # Currency & timezone-aware date formatters
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── prompts/                      # Unedited AI conversation transcript (.jsonl)
├── screenshots/                  # Genuine screenshots of the running application
├── docker-compose.yml            # Local PostgreSQL 16 service
├── .env.example                  # Environment variable template
└── README.md
```

## Database Design

PostgreSQL stores three normalized tables with foreign keys, indexes, and database-level `CHECK` constraints:

- **`users`**: `id`, `full_name`, `email` (unique, indexed), `password_hash`, `role` (`USER` | `ADMIN`), `created_at` (timestamptz).
- **`events`**: `id`, `event_code` (unique, indexed), `name`, `venue`, `category`, `event_datetime` (timestamptz), `ticket_price` (`NUMERIC(10,2)`, `>= 0`), `total_capacity` (`>= 0`), `available_seats` (`>= 0` and `<= total_capacity`), `created_at`, `updated_at`.
- **`bookings`**: `id`, `user_id` (FK -> `users.id`), `event_id` (FK -> `events.id`), `tickets` (`>= 1`), `unit_price` (`NUMERIC(10,2)` snapshot at booking time), `total_price` (`NUMERIC(12,2)`), `booked_at` (timestamptz), `status` (`CONFIRMED` | `CANCELLED`).

## API Endpoint Documentation

### Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new `USER` account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT bearer token |
| `GET` | `/api/auth/me` | Authenticated | Return current authenticated user profile |

### Events
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events` | Admin | Create a new event (unique `event_code`) |
| `GET` | `/api/events` | Authenticated | Paginated upcoming events (`include_past`, `page`, `page_size`) |
| `GET` | `/api/events/search` | Authenticated | Multi-filter search (`name`, `venue`, `category`, `date_from`, `date_to`, `min_price`, `max_price`) |
| `GET` | `/api/events/{id}` | Authenticated | Fetch details for a single event |
| `PUT` | `/api/events/{id}` | Admin | Update event details (protects committed seat capacity) |
| `DELETE` | `/api/events/{id}` | Admin | Delete an event (blocked if bookings exist) |
| `POST` | `/api/events/{id}/add-seats` | Admin | Atomically add seats (`{"seats": 50}`) |

### Bookings
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events/{id}/book` | Authenticated | Atomically book tickets (`{"tickets": 2}`) with row-level locking |
| `GET` | `/api/bookings/me` | Authenticated | List the logged-in user's bookings |
| `POST` | `/api/bookings/{id}/cancel` | Owner only | Atomically cancel booking before event start and restore seats |

## Booking and Cancellation Business Rules

1. Ticket count must be a strict whole integer `>= 1` (zero, negative, fractional, boolean, and missing values return `422`).
2. Booking more tickets than `available_seats` returns `409 Conflict` without modifying inventory.
3. Booking an event whose `event_datetime <= now(UTC)` returns `400 Bad Request` without modifying inventory.
4. `total_price = unit_price * tickets` is computed with `Decimal` and stored on the booking row so subsequent event price updates never change historical bookings.
5. Seat deduction and booking insertion execute inside one PostgreSQL transaction using `SELECT ... FOR UPDATE` on the event row.
6. Only the original booking owner (`booking.user_id == current_user.id`) can cancel a booking, and only before the event starts.
7. Cancelling sets `status = CANCELLED` and restores `booking.tickets` to `event.available_seats` atomically; repeated or concurrent cancellation requests return `409 Conflict` and never restore seats twice.

## Local Setup & Running Instructions

### 1. Environment Variables

Copy `.env.example` to `backend/.env` and update values as needed:

```bash
cp .env.example backend/.env
```

Key variables:
- `DATABASE_URL`: PostgreSQL connection string for the main application (`postgresql+psycopg://postgres:postgres@localhost:5432/event_booking`)
- `TEST_DATABASE_URL`: PostgreSQL connection string for integration tests (`postgresql+psycopg://postgres:postgres@localhost:5432/event_booking_test`)
- `JWT_SECRET_KEY`: Strong random secret for signing JWT tokens
- `CORS_ORIGINS`: Comma-separated frontend origins (`http://localhost:5173,http://127.0.0.1:5173`)
- `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`: Used by the admin bootstrap script

### 2. Start PostgreSQL with Docker Compose

```bash
docker compose up -d
```

Create the dedicated test database (for running Pytest):

```bash
docker exec event_booking_postgres psql -U postgres -c "CREATE DATABASE event_booking_test;"
```

### 3. Run Database Migrations

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
```

### 4. Create the Initial Admin Account

Public registration always creates normal `USER` accounts. To create (or promote) an administrator safely, run:

```bash
cd backend
python scripts/create_admin.py --name "Platform Admin" --email "admin@eventhub.com" --password "AdminPassword123!"
```

(If omitted, the script reads `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, and `INITIAL_ADMIN_PASSWORD` from `backend/.env`.)

### 5. Start the Backend Server

```bash
cd backend
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Interactive OpenAPI docs are available at `http://127.0.0.1:8000/docs`.

### 6. Start the Frontend Development Server

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Running Tests & Actual Test Results

Full verbatim test outputs are also saved in [`TEST_REPORT.md`](TEST_REPORT.md).

### Backend Tests (Pytest + PostgreSQL 16)

```bash
cd backend
pytest --cov=app --cov-report=term-missing
```

Actual verified results:
- **36 passed, 0 failed** (including 10-thread concurrent booking overselling prevention and 5-thread concurrent duplicate cancellation tests against real PostgreSQL 16).
- **94% overall backend statement coverage** across `app/` (`100%` on auth routes, booking routes, models, event repository, user repository, and booking schemas; `98%` on `booking_service.py`).

### Frontend Tests (Vitest + React Testing Library)

```bash
cd frontend
npm test
```

Actual verified results:
- **3 test files passed, 8 tests passed, 0 failed**:
  - `src/test/AuthForms.test.tsx` (2 tests: login & registration validation and API submission)
  - `src/test/EventDiscovery.test.tsx` (3 tests: event listing, sold-out/started disabled states, multi-filter search, booking modal interaction)
  - `src/test/BookingsAndAdmin.test.tsx` (3 tests: booking history & cancellation, admin dashboard seat addition, role-based admin nav visibility)

## Application Screenshots

### Login Page
![Login Page](screenshots/01-login.png)

### Registration Page
![Registration Page](screenshots/02-register.png)

### Event Discovery Homepage
![Event Discovery](screenshots/03-events-discovery.png)

### Event Search & Filtering
![Event Search](screenshots/04-events-search.png)

### Booking Interface
![Booking Interface](screenshots/05-booking-interface.png)

### My Bookings
![My Bookings](screenshots/06-my-bookings.png)

### Admin Dashboard
![Admin Dashboard](screenshots/07-admin-dashboard.png)

## My AI Usage

- **AI Environment & Model**: Built in **Antigravity** using **Gemini 4 Neon**.
- **How AI Assisted**:
  - Designed the layered FastAPI architecture (`routes -> services -> repositories -> models`) and PostgreSQL schema constraints (`CHECK` constraints, indexes, and `Numeric` currency columns).
  - Guided strict Red-Green-Refactor TDD cycles by writing failing unit, integration, and multi-threaded PostgreSQL concurrency tests before implementing each feature slice.
  - Built the React + TypeScript + Tailwind SPA components, modals, routing, and Vitest + React Testing Library test suites.
  - Verified the live application end-to-end with headless Chrome and captured genuine screenshots of every required view.
- **Decisions Reviewed & Validated**:
  - Confirmed `SELECT ... FOR UPDATE` row-level locking in both `book_tickets` and `cancel_booking` with multi-threaded barrier tests against PostgreSQL 16.
  - Verified during live E2E testing that `.local` emails are rejected by `email-validator` (RFC reserved TLD) and updated the default admin seed email to `admin@eventhub.com`.
  - Caught and fixed a CORS mismatch between `http://localhost:5173` and `http://127.0.0.1:5173` during live browser verification.
- **What Was Learned & Workflow Impact**:
  - Writing database-backed concurrency tests early forced clean transaction boundaries and repository locking methods from the start, eliminating race conditions before any UI was built.
  - Running the full stack live caught real configuration edge cases (reserved `.local` email validation and CORS origin hostnames) that isolated unit tests alone do not surface.
- **Limitations Encountered**:
  - Docker Desktop's Windows Linux engine pipe was unavailable in the local session, so PostgreSQL 16 was verified locally via WSL2 Ubuntu 24.04 while retaining `docker-compose.yml` for standard Docker Compose setups.
  - The IDE's Chrome DevTools MCP server was not connected in this session, so live browser E2E verification and screenshot capture were executed via Playwright driving the locally installed Google Chrome browser.
  - The complete, unedited Antigravity session transcript is preserved verbatim in [`prompts/antigravity-session-transcript.jsonl`](prompts/antigravity-session-transcript.jsonl).

## Known Limitations

- Local deployment configuration (`docker-compose.yml`, `.env.example`, and independent backend/frontend build scripts) is provided and verified locally; live cloud hosting was not provisioned as no cloud deployment credentials were provided.
