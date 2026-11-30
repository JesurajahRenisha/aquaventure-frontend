# AquaVenture

Surf-lesson booking platform for Sri Lanka (prices in LKR) with three portals:

| Portal | Who | Main pages |
|---|---|---|
| **Surfer** (`/surfer`) | Surfers / tourists | Dashboard, My Profile, Surf Recommendation, Surf Conditions, Surf Spot Explorer (map), Find a School (+ compare, school profile, booking request), Surf Progress, Booking History (cancel, rate, receipt) |
| **Surf Provider** (`/school`) | School admins | Dashboard, Lessons, Slots, Bookings (accept / reject / complete / change instructor), Instructors, Equipment, Profile |
| **Admin** (`/admin`) | Platform & community admins | Platform Overview, Provider Management (approve / reject / suspend / reactivate / delete + activity history), User Management (add, edit, suspend, block, reset password, CSV export), Bookings, Reviews & Reports, Surf Locations (map picker, deactivate / reactivate), Analytics |

- **Frontend:** React 19 + Vite, react-router, Recharts (charts), Leaflet + OpenStreetMap (maps, no API key), lucide-react (icons). Shared design system in `src/components/ui` and `src/styles/theme.css`; all dates and money go through `src/utils/format.js`.
- **Backend:** `../Aquaventure-backend` – Spring Boot 4, JPA, Flyway, PostgreSQL, JWT.

## Running locally

```bash
# 1. PostgreSQL database "aquaventure_db" (defaults: postgres / 1234, override with DB_USERNAME / DB_PASSWORD)

# 2. Backend – http://localhost:8080 (Flyway migrations run automatically)
cd ../Aquaventure-backend
./mvnw spring-boot:run

# 3. Demo data (see docs/DEMO_ACCOUNTS.md for logins)
cd ../aquaventure-frontend
npm run seed          # idempotent: upserts master data, adds booking history only if there is none
npm run seed:reset    # wipes the seeded tables and regenerates everything with dates relative to today

# 4. Frontend – http://localhost:5173
npm install
npm run dev
```

Demo logins: `amal@aquaventure.lk / Surfer@123` (surfer), `arugambay@aquaventure.lk / School@123` (provider),
`admin@aquaventure.lk / Admin@123` (admin). Full list: `../docs/DEMO_ACCOUNTS.md`.

## Environment variables

| Variable | Where | Default | Purpose |
|---|---|---|---|
| `VITE_API_BASE_URL` | frontend | `http://localhost:8080/api` | Backend API base URL (images are served from the same origin under `/uploads/images/...`) |
| `DB_USERNAME`, `DB_PASSWORD` | backend | `postgres` / `1234` | PostgreSQL credentials |
| `JWT_SECRET` | backend | dev value | JWT signing key – **change in production** |
| `CORS_ALLOWED_ORIGINS` | backend | localhost:5173 / 3000 | Allowed frontend origins |
| `STORAGE_BASE_DIR` | backend | `./uploads` | Uploaded files; images are public under `/uploads/images/**` |
| `OPEN_METEO_MARINE_URL` | backend | `https://marine-api.open-meteo.com/v1/marine` | Wave data (no API key) |
| `OPEN_METEO_FORECAST_URL` | backend | `https://api.open-meteo.com/v1/forecast` | Wind / temperature / weather (no API key) |
| `SEED_ASSETS_DIR` | backend (seed) | `./seed-assets` | Images used by the seed |

Other settings in `application.properties`: `app.booking.cancellation-cutoff-hours` (24),
`app.progress.beginner-to-intermediate-lessons` (10), `app.progress.intermediate-to-advanced-lessons` (25),
`app.conditions.forecast-days` (7), `app.conditions.cache-minutes` (60).

## Business rules worth knowing

- Surfers only ever see **APPROVED** schools, **ACTIVE** lessons and **ACTIVE** locations.
- A surfer can cancel a PENDING / ACCEPTED booking only while the lesson starts more than 24 h from now.
- A provider can mark a booking completed only after the lesson has started; each completion moves the surfer's
  skill progress forward and re-evaluates achievements (First Lesson, Wave Rider, Consistent Surfer, Progress Star).
- A booking can be rated once, after it is completed.
- Surf conditions come from Open-Meteo and are cached in `surf_condition_snapshots`; when the API is unreachable the
  last snapshot is shown with a "cached data" note.
- Surf locations are never hard-deleted (deactivated instead); deleted schools and users are soft-deleted so booking
  history is kept. Blocked / suspended users cannot sign in and their existing tokens stop working.

## Checks

```bash
npm run lint && npm run build              # frontend
cd ../Aquaventure-backend && ./mvnw test   # backend (174 tests)
```

More detail: `../docs/MODIFICATIONS_PLAN.md` (audit, route mapping, rules) and `../Aquaventure-backend/API.md`.
