# EventHub India — Event Ticket Booking Platform

A full-stack, production-quality **Event Ticket Booking System** localised for India, built with **FastAPI**, **SQLAlchemy 2.x**, **PostgreSQL 16**, **React 18**, **TypeScript**, and **Tailwind CSS** following **Test-Driven Development (TDD)** and clean layered architecture.

## Project Overview

EventHub India lets users discover concerts, technology conferences, stand-up comedy, cultural festivals, food carnivals, and workshops across Indian cities with transparent **INR (`₹`)** pricing, timezone-aware **IST (`Asia/Kolkata`)** schedules, atomic seat locking, and a server-verified **Demo Payment Mode** checkout workflow.

## Key Features

- **Premium Dark-Theme UI & Indian Localisation**:
  - Deep dark navy and charcoal design system with violet/electric-blue accents, responsive mobile navigation, and real event photography with graceful fallbacks.
  - Centralised INR (`₹`) currency formatting (`en-IN`) and Indian date/time formatting (`13 Dec 2026`, `Asia/Kolkata` IST).
  - Curated Indian sample catalogue across Bengaluru, Mumbai, Delhi, Hyderabad, Pune, Mysuru, Chennai, Goa, Kochi, and Jaipur.
- **Public Landing & Event Discovery Dashboard**:
  - Hero search bar, category navigation, Featured & Trending sections, Popular Indian Cities, and multi-filter discovery (search by name, city, category, date range, min/max `₹` price, and sort order).
- **JWT Authentication & Password Visibility**:
  - `bcrypt` password hashing, `PyJWT` tokens, Remember Me persistence, live password strength guidance, and accessible **Show / Hide Password** eye-icon toggles on all password inputs.
  - Role-based access control (`USER` vs `ADMIN`) with secure CLI admin bootstrapping (`backend/scripts/create_admin.py`).
- **Transactional Seat Reservation & Demo Payment Mode**:
  - Checkout reserves seats atomically for **10 minutes** using PostgreSQL `SELECT ... FOR UPDATE` row-level locking (`POST /api/events/{id}/reserve`), creating a `PENDING` booking (`EVH-YYYYMMDD-XXXXXX`) and `PENDING` demo payment (`DEMO-PAY-XXXXXXXX`).
  - Supports **UPI**, **Debit Card**, **Credit Card**, **Net Banking**, and **Wallet** in clearly labelled **DEMO PAYMENT MODE** — never connects to real gateways and never stores sensitive card numbers, CVV, or banking credentials.
  - Server-side payment verification (`POST /api/payments/{id}/process`) transitions bookings to `CONFIRMED` only on `SUCCESSFUL` payment, releases reserved seats immediately on `FAILED`, `CANCELLED`, or `EXPIRED` reservations, and blocks duplicate payment processing under concurrency.
- **Tabbed My Bookings & Atomic Cancellation**:
  - Filterable **Upcoming**, **Past**, and **Cancelled** views with booking reference, payment status badge, booking details modal, and owner-only pre-event cancellation with exact seat restoration.
- **Admin Dashboard**:
  - Real-time KPI summary (`/api/admin/stats`: Total Events, Upcoming Events, Confirmed Bookings, Available Seats), event search, Create/Edit event modals with image preview, atomic seat additions, and safe deletion.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Backend | Python 3.11+, FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic, PyJWT, bcrypt, psycopg 3 |
| Database | PostgreSQL 16 (CHECK constraints, indexes, row-level `FOR UPDATE` locking) |
| Frontend | React 18, TypeScript, Vite, React Router v6, Tailwind CSS v3, Lucide Icons |
| Testing | Pytest, FastAPI TestClient, HTTPX, Vitest, React Testing Library, jsdom |
| Local Dev | Docker Compose (PostgreSQL 16), Git |

## Architecture & Project Structure

```text
event-ticket-booking/
├── backend/
│   ├── alembic/                  # Migrations: 0001_initial_schema, 0002_payments_and_events
│   ├── app/
│   │   ├── api/                  # FastAPI routers & JWT/RBAC dependencies
│   │   ├── core/                 # Settings, JWT/bcrypt security, HTTP exceptions
│   │   ├── database/             # SQLAlchemy Base and session factory
│   │   ├── models/               # User, Event, Booking, Payment ORM models
│   │   ├── repositories/         # Data access & SELECT ... FOR UPDATE queries
│   │   ├── schemas/              # Pydantic validation & response schemas
│   │   ├── services/             # Business rules, reservation expiry, demo payment engine
│   │   └── main.py               # FastAPI app factory & CORS configuration
│   ├── scripts/
│   │   ├── create_admin.py       # Secure initial admin bootstrap script
│   │   └── seed_indian_events.py # Indian event catalogue seeder
│   ├── tests/
│   │   ├── unit/                 # Security & JWT unit tests
│   │   └── integration/          # PostgreSQL auth, events, bookings, cancellations, payments tests
│   ├── alembic.ini
│   ├── pytest.ini
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/           # EventCard, EventImage, SearchBar, Admin Modals, ProtectedRoute
│   │   ├── contexts/             # AuthContext (JWT lifecycle)
│   │   ├── layouts/              # MainLayout (responsive dark navbar & footer)
│   │   ├── pages/                # Landing, Discover, EventDetails, Checkout, MyBookings, Admin, Auth
│   │   ├── services/             # Typed Fetch API client
│   │   ├── test/                 # Vitest + React Testing Library test suites
│   │   ├── types/                # TypeScript domain types
│   │   └── utils/                # Centralised INR formatter & IST date helpers
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── prompts/                      # Unedited Antigravity conversation transcript (.jsonl)
├── screenshots/                  # Genuine screenshots of the redesigned application
├── docker-compose.yml            # Local PostgreSQL 16 service
├── .env.example                  # Environment variable template
├── TEST_REPORT.md                # Full verbatim Pytest & Vitest results
└── README.md
```

## API Overview

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a `USER` account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT token |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `GET` | `/api/events` | Public | Paginated upcoming events (`featured`, `trending`, `include_past`) |
| `GET` | `/api/events/search` | Public | Multi-filter search (`name`, `city`, `venue`, `category`, `date_from`, `date_to`, `min_price`, `max_price`, `sort_by`) |
| `GET` | `/api/events/{id}` | Public | Single event details |
| `POST` | `/api/events` | Admin | Create event (unique `event_code`) |
| `PUT` | `/api/events/{id}` | Admin | Update event (protects committed seat capacity) |
| `DELETE` | `/api/events/{id}` | Admin | Delete event (blocked if bookings exist) |
| `POST` | `/api/events/{id}/add-seats` | Admin | Atomically add seats (`{"seats": 50}`) |
| `GET` | `/api/admin/stats` | Admin | Dashboard KPIs (total/upcoming events, confirmed bookings, available seats) |
| `POST` | `/api/events/{id}/reserve` | Authenticated | Atomically hold seats for 10 min (`PENDING` booking + demo payment) |
| `POST` | `/api/events/{id}/book` | Authenticated | Direct atomic booking endpoint (backward-compatible) |
| `POST` | `/api/payments/{id}/process` | Owner only | Verify Demo Payment (`SUCCESSFUL` / `FAILED` / `CANCELLED`) |
| `GET` | `/api/bookings/me` | Authenticated | Logged-in user's bookings with payment status |
| `GET` | `/api/bookings/{id}` | Owner only | Single booking & payment details |
| `POST` | `/api/bookings/{id}/cancel` | Owner only | Atomically cancel booking before event start & restore seats |

## Demo Payment Mode Explanation

No real payment gateway is integrated. During checkout (`/checkout/:bookingId`), EventHub runs in a clearly labelled **DEMO PAYMENT MODE**:
- Seats are held for **10 minutes** (`PENDING` status) via PostgreSQL row-level locking.
- Users can test **UPI** (fictional format validated server-side, e.g. `demo.user@okaxis`), **Debit Card**, **Credit Card**, **Net Banking**, or **Wallet** without transmitting or storing real card/banking credentials.
- Reviewers can explicitly trigger **Simulate Success**, **Simulate Failure**, or **Cancel Payment**:
  - **Success**: Marks payment `SUCCESSFUL` and booking `CONFIRMED`.
  - **Failure / Cancellation / Expiry**: Marks payment `FAILED`/`CANCELLED` and booking `CANCELLED`/`EXPIRED`, immediately restoring held seats to `available_seats`.

## Local Setup & Running Instructions

### 1. Environment Variables
```bash
cp .env.example backend/.env
```

### 2. Database Setup (PostgreSQL 16)
```bash
docker compose up -d
docker exec event_booking_postgres psql -U postgres -c "CREATE DATABASE event_booking_test;"
```

### 3. Backend Migrations, Admin & Indian Sample Seed
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
python scripts/create_admin.py --name "Platform Admin" --email "admin@eventhub.com" --password "AdminPassword123!"
python scripts/seed_indian_events.py --reset
```

### 4. Start Backend & Frontend
```bash
# Terminal 1 (Backend on http://127.0.0.1:8000)
cd backend
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# Terminal 2 (Frontend on http://localhost:5173)
cd frontend
npm install
npm run dev
```

## Cloud Deployment (Render + Vercel Free Tier)

### 1. Deploy Backend + PostgreSQL on Render (`render.yaml`)
1. Open [Render Dashboard](https://dashboard.render.com/) → **New +** → **Blueprint**.
2. Connect this GitHub repository — Render automatically reads `render.yaml` and provisions:
   - **`eventhub-db`**: Free managed PostgreSQL database (Singapore region).
   - **`eventhub-api`**: FastAPI web service that automatically runs Alembic migrations, creates the initial admin account, seeds the 10 Indian sample events, and starts `uvicorn`.
3. Set the two prompted environment variables:
   - `INITIAL_ADMIN_PASSWORD`: A strong admin password (at least 8 characters).
   - `CORS_ORIGINS`: Your Vercel frontend URL once deployed (e.g., `https://eventhub-india.vercel.app`).
4. Note your live backend URL (e.g., `https://eventhub-api.onrender.com`).

### 2. Deploy Frontend on Vercel (`frontend/vercel.json`)
1. Open [Vercel Dashboard](https://vercel.com/new) and import this GitHub repository.
2. Set **Root Directory** to `frontend` (Framework Preset: **Vite**).
3. Add Environment Variable:
   - `VITE_API_BASE_URL` = `https://<your-render-backend>.onrender.com/api`
4. Click **Deploy**. `frontend/vercel.json` automatically handles React Router SPA rewrites.
5. Copy your Vercel production URL back into Render's `CORS_ORIGINS` variable and redeploy the Render service.

## Running Tests & Actual Results

Full verbatim outputs are recorded in [`TEST_REPORT.md`](TEST_REPORT.md).

- **Backend (`cd backend && pytest --cov=app --cov-report=term-missing`)**: **41 passed, 0 failed** against PostgreSQL 16 (including concurrent booking overselling prevention, concurrent duplicate payment protection, reservation expiry, and concurrent cancellation tests).
- **Frontend (`cd frontend && npm test`)**: **3 test files passed, 9 tests passed, 0 failed** (including password visibility toggle, INR formatting, city/category/sort search, Demo Payment success & failure flows, My Bookings cancellation, and Admin Dashboard stats/controls).
- **Production Build (`cd frontend && npm run build`)**: Passed with 0 TypeScript errors.

## Application Screenshots

### Landing Page
![Landing Page](screenshots/01-landing.png)

### Registration (with Show/Hide Password)
![Registration Page](screenshots/02-register.png)

### Login
![Login Page](screenshots/03-login.png)

### Event Discovery Dashboard
![Event Discovery Dashboard](screenshots/04-events-discovery.png)

### Event Details (INR & IST)
![Event Details](screenshots/05-event-details.png)

### Checkout & Demo Payment Mode
![Demo Payment Checkout](screenshots/06-checkout-demo-payment.png)

### My Bookings
![My Bookings](screenshots/07-my-bookings.png)

### Admin Dashboard
![Admin Dashboard](screenshots/08-admin-dashboard.png)

## My AI Usage

- **AI Environment & Model**: Built and iteratively upgraded in **Antigravity** using **Gemini 4 Neon**.
- **How AI Assisted**:
  - Designed the initial layered FastAPI + SQLAlchemy 2.0 + PostgreSQL architecture and Alembic migrations (`0001_initial_schema` and `0002_payments_and_events`).
  - Practiced strict Red-Green-Refactor TDD for authentication, event management, concurrency-safe bookings, cancellations, seat reservation expiry, and server-verified demo payment state transitions.
  - Redesigned the React + TypeScript + Tailwind SPA into a dark-theme Indian event platform with centralised INR (`₹`) formatting, IST (`Asia/Kolkata`) date handling, Show/Hide password toggles, and full Demo Payment Mode UX.
  - Verified the live stack end-to-end (including failed & successful demo payments and mobile overflow checks) and captured genuine screenshots.
- **Decisions Reviewed & Validated**:
  - Preserved backward compatibility on `POST /api/events/{id}/book` while introducing `POST /api/events/{id}/reserve` + `POST /api/payments/{id}/process` so bookings are never confirmed prior to server-side payment verification in checkout.
  - Enforced zero storage of sensitive card numbers, CVV, or banking credentials in the `payments` table.
  - Fixed real-world issues discovered during live verification (RFC `.local` email rejection, CORS origin parity for `localhost` and `127.0.0.1`, and Alembic `VARCHAR(32)` revision ID length).
- **Transparency**:
  - All AI-assisted commits include the required `Co-authored-by` trailer.
  - The complete, unedited Antigravity conversation transcript is preserved verbatim in [`prompts/antigravity-session-transcript.jsonl`](prompts/antigravity-session-transcript.jsonl).
