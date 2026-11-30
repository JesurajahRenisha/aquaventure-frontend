# AquaVenture – Modifications Plan

This file records the codebase audit (Prompt 0) and the rules every later modification follows.

## 1. Stack

| Area | Frontend (`aquaventure-frontend/`) | Backend (`Aquaventure-backend/`, its own git repo) |
|---|---|---|
| Framework | React 19 + Vite 8 | Spring Boot 4.0 (Java 17 target), Spring MVC |
| Routing | react-router-dom 7 (`src/App.jsx`) | `@RestController`s under `controller/{admin,school,surfer,discovery}` |
| State | React context (`AuthContext`) + local component state | – |
| HTTP | axios (`src/api/apiClient.js`; unwraps the `{success,data,error}` envelope) | – |
| UI / CSS | Plain CSS (`styles/shared.css`, layout CSS files); no UI library | – |
| Charts / Icons | None before this work → **Recharts** + **lucide-react** added | – |
| ORM / DB | – | Spring Data JPA (Hibernate, `ddl-auto=validate`) on PostgreSQL |
| Migrations | – | Flyway, `src/main/resources/db/migration/V*.sql` (run automatically on start-up) |
| Auth | JWT stored in `localStorage` (`authToken`, `authUser`) | Stateless JWT (jjwt), BCrypt passwords, `@PreAuthorize` + URL rules in `SecurityConfig` |
| Validation | – | Jakarta Bean Validation on request DTOs; `GlobalExceptionHandler` → `ApiResponse.error(ApiError)` |
| Response format | – | `ApiResponse<T> { success, data, error, timestamp }`; lists use `PageResponse { content, page, size, totalElements, totalPages }` (Spring `Pageable`: `page`, `size`, `sort`) |
| Uploads | – | `FileStorageService` → `LocalFileStorageService` (`./uploads/<category>/<owner>/<uuid>-name`). Before this work only school documents were served (via an authenticated controller); `/uploads/**` is now served statically for images. |
| Tests | – | JUnit 5 + Spring Boot test + H2 (`application-test.properties`) |

## 2. Data model before the modifications

`users` (firstname, lastname, email, password, role, status, phone, nationality, is_local),
`surf_locations` (name, region, description, lat, lng, active),
`surf_schools` (+ `surf_school_documents`, `surf_school_images`, `surf_school_locations` M2M),
`instructors` (+ certifications, languages, skill levels collections), `lessons`, `lesson_slots`
(capacity, booked_count, status OPEN/FULL/CANCELLED, optimistic `version`), `equipment`,
`surfer_profiles`, `bookings`, `booking_equipment_items`, `progress_entries` (surf log), `notifications`,
`customer` (legacy).

## 3. Roles and access control

Code roles: `SURFER`, `SCHOOL_ADMIN` (= Surf Provider), `PLATFORM_ADMIN`, plus **`COMMUNITY_ADMIN`** (added).
Enforcement: URL rules in `SecurityConfig` (`/api/admin/**`, `/api/school/**`, `/api/surfer/**`) and
`@PreAuthorize` on each controller. School endpoints are always scoped to the caller's own school
(`SurfSchoolService.getOwnedSchoolOrThrow(principal.id)`); the client never sends a school id.
Frontend: `ProtectedRoute role="…"` redirects to the user's own portal.

## 4. Route mapping used by the prompts

The prompts use short paths; this project keeps its existing prefixes:

| Prompt path | Real path |
|---|---|
| `/provider/...` | `/api/school/me/...` |
| `/admin/...` | `/api/admin/...` |
| `/surfer/...` | `/api/surfer/me/...` (school discovery stays public at `/api/schools`, booking create at `/api/bookings`) |

List endpoints keep the existing `PageResponse` format. Summary counts are served from a sibling
`/summary` endpoint so existing list contracts don't change.

## 5. Gap list (state before the modifications)

| Portal | Feature | Before |
|---|---|---|
| Provider | Dashboard stats | Partial (pending count, upcoming slots, revenue) |
| | Lessons | Exists (CRUD); no filters/summary/image |
| | Slots | Exists (CRUD, overlap check); no filters/summary |
| | Bookings | Exists (list by status, accept/reject/complete); no search, detail, change instructor |
| | Instructors | Exists; no phone/email/status (ON_LEAVE) |
| | Equipment | Exists (rental-oriented); no image/condition/status/available qty |
| | Profile | Exists; missing contact person, social links, operating hours |
| Admin | Dashboard | Partial (`/api/admin/stats` counts) |
| | Provider/school management | Exists (list, approve/reject/suspend/reactivate); no add/edit/delete/activity log |
| | User management | Partial (list, suspend/reactivate); no add/edit/delete/block |
| | Bookings | Missing |
| | Reviews & reports | Missing |
| | Surf locations | Exists (CRUD); no area/image/wave type/season, no deactivate/reactivate tabs |
| | Analytics | Missing |
| Surfer | Dashboard | Partial |
| | My profile | Partial (no emergency contact, experience, picture) |
| | Surf recommendation | Partial (skill + location filter, no scoring) |
| | Find a school | Exists (public search/detail/compare) |
| | Surf conditions | Exists (Open-Meteo, 4 days, no fallback) |
| | Surf spot explorer | Missing (frontend placeholder) |
| | Progress tracker | Partial (manual log + summary) |
| | Booking history | Exists (list + cancel); no rating/receipt |

## 6. Rules for all modifications

- Extend and modify the existing code. Do not rewrite working features or switch libraries.
- Follow the existing folder structure, naming, coding style, and API response format.
- Keep every existing route working unless a prompt explicitly says to change it.
- Use Flyway migrations for every schema change (`V14+`), never `ddl-auto=update`.
- Ask before deleting any existing file, table, or column.
