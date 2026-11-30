# AquaVenture – Claude Code Modification Prompts

Source: the two modification documents (Surf Provider + Admin, and Surfer).
These prompts change a system that is **already being built**, so every prompt tells Claude Code to extend what's there, not rebuild it.

---

## How to use these prompts

1. Run the prompts **in order**, one per Claude Code message. Wait for each to finish, then test and commit (`git commit`) before you send the next one.
2. **Attach the matching sample screenshot(s)** to every frontend prompt. Each prompt lists the images it needs.
3. Before Prompt 5 (seeding), put your images in a folder in the repo, for example `seed-assets/`. Use the file names in the **Image checklist** at the bottom, or tell Claude Code what your files are called.
4. If Claude Code asks a question or suggests a plan, read it before you approve.

| # | Prompt | Area |
|---|--------|------|
| 0 | Codebase audit and plan | Both |
| 1 | Data model and migrations | Backend |
| 2 | Surf Provider (school) APIs | Backend |
| 3 | Admin APIs | Backend |
| 4 | Surfer APIs | Backend |
| 5 | Database seeding | Backend |
| 6 | Design system and shared UI components | Frontend |
| 7 | Surf Provider pages | Frontend |
| 8 | Admin pages | Frontend |
| 9 | Surfer pages | Frontend |
| 10 | Integration, QA and cleanup | Both |

---

## PROMPT 0 – Codebase audit and modification plan (no code changes)

```
You are working on AquaVenture, a surf-lesson booking platform for Sri Lanka (prices in LKR).
It is a system that is ALREADY BEING BUILT. I am about to give you a series of modification
prompts. Do NOT change any code in this step.

The platform has three portals:
- Surfer portal (surfers find schools, get recommendations, book lessons, track progress)
- Surf Provider portal (surf schools manage lessons, slots, bookings, instructors, equipment, profile)
- Admin portal (surf community / platform admins manage schools, users, surf locations, bookings,
  reviews, analytics)

Task:
1. Explore the whole repository and tell me:
   - Frontend stack (framework, router, state management, UI/CSS library, chart library, icon set)
   - Backend stack (framework, ORM/ODM, database, auth method, validation library, folder structure)
   - The existing data models/tables and their fields
   - Existing API routes grouped by role
   - Existing frontend pages/routes grouped by role, and the shared layout/sidebar components
   - Whether a seed script and migrations already exist, and how they are run
   - How images/file uploads are stored and served
2. List the role names used in the code (e.g. surfer, school admin/provider, community admin,
   platform admin) and how role-based access is enforced.
3. Write the findings to docs/MODIFICATIONS_PLAN.md together with a short "gap list": which of
   these features already exist, partly exist, or are missing:
   Provider: dashboard stats, lessons, slots, bookings, instructors, equipment, profile
   Admin: dashboard, provider/school management, user management, bookings, reviews & reports,
          surf locations, analytics
   Surfer: dashboard, my profile, surf recommendation, find a school, surf conditions,
           surf spot explorer, surf progress tracker, booking history

Rules for all following prompts (save these in docs/MODIFICATIONS_PLAN.md too):
- Extend and modify the existing code. Do not rewrite working features or switch libraries.
- Follow the existing folder structure, naming, coding style, and API response format.
- Keep every existing route working unless a prompt explicitly says to change it.
- Use migrations for every schema change (if the project uses migrations).
- Ask me before deleting any existing file, table, or column.
```

---

## PROMPT 1 – Backend: data model and migrations

```
Read docs/MODIFICATIONS_PLAN.md first. Using the existing ORM and conventions, update the data
model to support the modifications below. Reuse existing models and add fields to them where possible;
create new models only when needed. Create migrations, and update types/DTOs/validation schemas.

STATUS ENUMS (use these exact values; map existing values if they differ):
- BookingStatus: PENDING, ACCEPTED, REJECTED, COMPLETED, CANCELLED
- SchoolStatus: PENDING, APPROVED, REJECTED, SUSPENDED
- UserStatus: ACTIVE, SUSPENDED, BLOCKED
- UserRole: SURFER, SCHOOL_ADMIN, COMMUNITY_ADMIN, PLATFORM_ADMIN (map to existing role names)
- LocationStatus: ACTIVE, INACTIVE
- LessonStatus: ACTIVE, INACTIVE
- InstructorStatus: ACTIVE, INACTIVE, ON_LEAVE
- EquipmentStatus: AVAILABLE, IN_USE, MAINTENANCE
- SkillLevel: BEGINNER, INTERMEDIATE, ADVANCED (allow ALL_LEVELS on lessons)
- LessonType: PRIVATE, GROUP, SEMI_PRIVATE, KIDS, SURF_CAMP (keep existing ones if different)

MODELS / FIELDS NEEDED:

User (existing): add/ensure phone, country, profilePicture, status (UserStatus), role,
  createdAt (registration date), lastLoginAt.

SurferProfile (1–1 with User, role SURFER):
  skillLevel, surfingExperience (e.g. "Less than 6 months", "6–12 months", "1–3 years", "3+ years"),
  preferredLocationId (FK SurfLocation), preferredLessonType, budgetMin, budgetMax (LKR),
  boardTypePreference (Soft-top, Longboard, Funboard, Shortboard, Fish, No preference), bio,
  emergencyContactName, emergencyContactNumber, emergencyContactRelationship (all three optional).

SkillProgress (history, for the progress chart): surferId, skillLevel, progressPercent (0–100),
  recordedAt, note.

School (surf provider; existing): add contactPersonName, instagramUrl, facebookUrl, websiteUrl
  (all optional), operatingHours (opening/closing time, or a JSON per weekday), category
  (Surf School, Surf Camp, Tour Operator, Equipment Rental), region, status (SchoolStatus),
  rejectionReason, logo, coverImage, description, address, contact phone/email, surfLocationId.

SchoolActivityLog: schoolId, action (CREATED, APPROVED, REJECTED, SUSPENDED, REACTIVATED, UPDATED,
  DELETED), performedById, note, createdAt. Used by "View Activity History".

Lesson (existing): name, type, skillLevel, durationMinutes, price (LKR), maxParticipants,
  surfLocationId, description, image, status (LessonStatus), schoolId.

LessonSlot: lessonId, instructorId, date, startTime, endTime, maxCapacity, bookedParticipants
  (keep this computed or kept in sync from accepted/pending bookings). Availability
  (AVAILABLE / FULL) is derived from capacity.

Booking (existing): bookingRef (human-readable, e.g. BK-0001), surferId, slotId (and lessonId,
  schoolId, instructorId for easy querying), participants, totalPrice, status (BookingStatus),
  notes, rejectionReason, cancellationReason, cancelledAt, completedAt, createdAt.
  Add a cancellation rule: a surfer can cancel only when status is PENDING or ACCEPTED and
  the slot start is more than 24 hours away (put the 24h in config).

Review / Rating: bookingId (unique), surferId, schoolId, lessonId, instructorId, rating (1–5),
  comment, createdAt. A booking can be rated once and only after it is COMPLETED.

Report (for admin "Reviews & Reports"): reporterId, targetType (SCHOOL, REVIEW, USER), targetId,
  reason, status (OPEN, RESOLVED, DISMISSED), createdAt.

Instructor (existing or new): schoolId, fullName, phone, email, yearsOfExperience,
  skillLevels (array of SkillLevel), languages (array), certifications (optional),
  shortDescription (optional), photo, status (InstructorStatus).

Equipment: schoolId, name, type (Surfboard, Wetsuit, Leash, Paddle, Apparel, Safety, Other),
  quantity, availableQuantity, condition, description, image, status (EquipmentStatus).

SurfLocation (surf spot): name, region (e.g. Eastern Province, Southern Province, Western Province),
  area/town, description, latitude, longitude, bestSeason, skillLevels, waveType
  (Point break, Reef break, Beach break), image, status (LocationStatus).

SurfConditionSnapshot (cache/fallback for conditions): surfLocationId, waveHeightM, wavePeriodS,
  windSpeedKmh, windDirection, temperatureC, weatherSummary, tide (nullable text, e.g. "Rising"),
  rating (Poor/Fair/Good/Excellent), recordedAt.

Achievement / SurferAchievement: code (FIRST_LESSON, WAVE_RIDER, CONSISTENT_SURFER, PROGRESS_STAR),
  title, description, icon; SurferAchievement links surfer + achievement + earnedAt.

ActivityLog (generic, for "Recent Activity" on dashboards): actorId, role, schoolId (nullable),
  type (BOOKING_CREATED, BOOKING_STATUS_CHANGED, LESSON_CREATED, LESSON_UPDATED, INSTRUCTOR_ADDED,
  INSTRUCTOR_UPDATED, PROFILE_UPDATED, ...), message, entityType, entityId, createdAt.

Add sensible indexes (status, schoolId, surferId, slot date) and soft-delete only where the documents
need it (SurfLocation uses status INACTIVE instead of delete).

When done: run the migrations, make sure the project builds and existing tests pass, and give me a
summary table of every model that was changed or added.
```

---

## PROMPT 2 – Backend: Surf Provider (school) APIs

```
Read docs/MODIFICATIONS_PLAN.md. Implement or modify the Surf Provider (SCHOOL_ADMIN) APIs.
All routes must be scoped to the logged-in provider's own school. Follow the existing route
prefix, controller/service pattern, validation, and error/response format. Every list endpoint must
support pagination (page, limit), search (q), and sorting, and return { items, total, page, limit }
(or the project's existing pagination format).

1. DASHBOARD  GET /provider/dashboard
   Return: totalLessons, totalBookings, pendingRequests, completedLessons, upcomingLessons
   (ACCEPTED bookings with slot date >= today), averageRating, occupancyRate,
   upcomingLessonsList (next 5), bookingOverview (series grouped by week or month, ?range=weekly|monthly),
   recentActivity (last 10 from ActivityLog: bookings, lesson updates, instructor changes).
   Write to ActivityLog whenever bookings, lessons or instructors change.

2. LESSONS  /provider/lessons
   GET list (filters: type, skillLevel, status, q) plus summary { totalLessons, activeLessons,
   totalBookings, averageRating }. GET /:id, POST, PUT /:id, DELETE /:id (block delete if the lesson
   has future ACCEPTED bookings; suggest deactivating instead). Image upload uses the existing
   upload mechanism.

3. SLOTS  /provider/slots
   GET list (filters: lessonId, instructorId, date range, availability AVAILABLE|FULL, q) with
   each slot returning lesson name, date, start/end time, instructor name, bookedParticipants,
   maxCapacity, availability.
   Summary { totalSlots, availableSlots, bookedParticipants / totalCapacity, fullyBookedSlots }.
   POST, PUT /:id, DELETE /:id. Validate: no overlapping slots for the same instructor, capacity
   >= current booked participants, instructor must belong to the school and be ACTIVE.

4. BOOKINGS  /provider/bookings
   GET list with status tab filter (ALL, PENDING, ACCEPTED, REJECTED, CANCELLED, COMPLETED),
   date range, lessonId, q (surfer name or booking ID). Each row: bookingRef, surfer name,
   lesson, date & time, participants, instructor, status. Price is NOT needed in the list.
   Summary counts per status.
   GET /:id full details (surfer contact, lesson, slot, instructor, participants, price, notes,
   timeline). PATCH /:id/accept, /:id/reject (reason), /:id/complete (only after slot time),
   PATCH /:id/instructor (change instructor). Accepting must check slot capacity.

5. INSTRUCTORS  /provider/instructors
   CRUD with fields: fullName, phone, email, yearsOfExperience, skillLevels[], languages[],
   certifications (optional), shortDescription (optional), photo, status.
   Filters: status, skillLevel, q. Summary { totalInstructors, activeInstructors, inactiveInstructors }.

6. EQUIPMENT  /provider/equipment
   Add, Edit (details + quantity), View, Delete, Search by name, Filter by type and status.
   Summary { totalEquipment, available, inUse, maintenance }.

7. PROFILE  GET/PUT /provider/profile
   Existing school info plus the three new fields: contactPersonName, social links (Instagram,
   Facebook, website; optional, validate URLs), operatingHours. Return registration status
   (PENDING/APPROVED/...) and quick stats (lessons, instructors, years active).
   A provider whose school is not APPROVED can edit its profile but cannot publish lessons/slots
   to surfers.

Add or update tests for the new endpoints using the project's existing test setup. Then give me a
route table: method, path, purpose.
```

---

## PROMPT 3 – Backend: Admin APIs

```
Read docs/MODIFICATIONS_PLAN.md. Implement or modify the Admin (COMMUNITY_ADMIN / PLATFORM_ADMIN)
APIs. Use the same pagination/search/sort/response conventions as before.

1. DASHBOARD  GET /admin/dashboard
   totalSchools, totalUsers, totalBookings, averageRating (each with a change vs last month),
   pendingApprovals (latest pending schools with approve/reject), schoolStatusBreakdown
   (approved/pending/rejected for a donut chart), recentBookings (latest 5),
   platformActivity (bookings/registrations per day for the last 7 days or per ?range).

2. PROVIDER / SCHOOL MANAGEMENT  /admin/schools
   GET list with status tabs (ALL, PENDING, APPROVED, REJECTED, SUSPENDED), q (school name),
   filters: location/region, category, status. Summary { total, approved, pending, rejected }.
   GET /:id, POST (Add School: creates school + its SCHOOL_ADMIN user, or links an existing user),
   PUT /:id.
   Status actions (each writes a SchoolActivityLog entry):
     PATCH /:id/approve        allowed from PENDING
     PATCH /:id/reject         allowed from PENDING (reason required)
     PATCH /:id/suspend        allowed from APPROVED (reason)
     PATCH /:id/reactivate     allowed from SUSPENDED (and REJECTED, if you agree)
     GET   /:id/activity       activity history
     DELETE /:id               allowed for APPROVED and SUSPENDED; block if there are future accepted
                               bookings
   Return the allowed actions for each school in the list response (e.g. allowedActions: [...]) so
   the frontend "..." menu can be built from the status:
     PENDING   -> approve, reject, view, activity
     APPROVED  -> suspend, view, activity, delete
     SUSPENDED -> reactivate, view, activity, delete
   Rejected/suspended schools and their lessons must not appear in surfer-facing endpoints.

3. USER MANAGEMENT  /admin/users
   Category tabs: ALL, SURFER, SCHOOL_ADMIN, COMMUNITY (community/platform admins).
   Stats per category (count + new this month). q searches name, email or ID.
   Filters: user type, status (ACTIVE, SUSPENDED, BLOCKED), registration date range.
   GET /:id, POST (Add User), PUT /:id, PATCH /:id/status { status, reason }, DELETE /:id.
   An admin cannot block or delete themselves. Blocked/suspended users cannot log in (enforce
   this in the auth middleware with a clear error message).

4. BOOKINGS (monitor)  GET /admin/bookings, GET /admin/bookings/:id
   Platform-wide, filters: status, school, date range, q.

5. REVIEWS & REPORTS  /admin/reviews, /admin/reports
   List reviews (filter by school, rating), hide/delete a review. List reports, PATCH status
   (RESOLVED/DISMISSED).

6. SURF LOCATIONS  /admin/locations
   Tabs ALL, ACTIVE, INACTIVE; q by name; filters region, status.
   Summary { total, active, inactive }. Table fields: name, region, status, description.
   GET /:id, POST (Add Location), PUT /:id, PATCH /:id/deactivate, PATCH /:id/reactivate.
   Deactivate keeps the record but hides it from surfer listings, recommendations and the
   explorer. Do NOT hard delete.

7. ANALYTICS  GET /admin/analytics?range=7d|30d|6m|1y
   bookings over time, bookings by status, top schools by bookings and rating, top locations,
   new users over time by role, revenue (sum of COMPLETED booking prices, LKR).

Protect all routes with role checks. Add tests for the status transitions (valid and invalid).
Give me the route table at the end.
```

---

## PROMPT 4 – Backend: Surfer APIs

```
Read docs/MODIFICATIONS_PLAN.md. Implement or modify the Surfer APIs. Surfer-facing endpoints
must only ever return APPROVED schools, ACTIVE lessons and ACTIVE locations.

1. DASHBOARD  GET /surfer/dashboard
   skillLevel, totalBookings, completedLessons, totalSurfHours, nextUpcomingLesson,
   progress (percent toward the next level and change this month), achievements (earned + locked).

2. MY PROFILE  GET/PUT /surfer/profile
   Account info: profilePicture (upload), fullName, email (read-only or verified change),
   phone, country.
   Surfing profile: skillLevel, surfingExperience, preferredLocationId, preferredLessonType,
   budgetMin/budgetMax (LKR), boardTypePreference, bio.
   Emergency contact (optional): name, number, relationship.
   Log PROFILE_UPDATED to ActivityLog. If skillLevel changes, insert a SkillProgress row.

3. SURF RECOMMENDATION  GET /surfer/recommendations
   Score every bookable lesson (ACTIVE lesson, APPROVED school, ACTIVE location, at least one
   future AVAILABLE slot) against the surfer profile:
     - skill level match (exact = high, ALL_LEVELS = medium, mismatch = excluded or very low)
     - preferred location match
     - preferred lesson type match
     - price within budgetMin–budgetMax (slightly over budget = small penalty)
     - small bonus for school rating
   Return the top N (default 6) with: lesson, school name, location, lesson type, price,
   matchScore (0–100), and reasons[] in plain language, e.g.
   "Matches your Beginner level", "At your preferred spot: Arugam Bay",
   "Within your budget (LKR 5,000–10,000)", "Private lesson, as you prefer".
   Allow query overrides (?skillLevel=&locationId=&lessonType=&budgetMin=&budgetMax=) so the
   surfer can try other preferences, plus PUT /surfer/preferences to save them to the profile.
   If the profile is incomplete, return a flag profileIncomplete: true plus popular lessons.

4. FIND A SCHOOL  GET /surfer/schools
   q (name), filters: locationId, skillLevel, lessonType, minPrice, maxPrice;
   sort: name_asc, name_desc, price_asc, price_desc, rating_desc.
   Each item: name, logo/cover, location, rating, review count, lesson types, price range
   ("from LKR X").
   GET /surfer/schools/:id – full profile: description, contact, operating hours, social links,
     instructors (ACTIVE), lessons with prices, equipment/services, upcoming available slots,
     reviews.
   GET /surfer/schools/compare?ids=a,b,c (2–3 schools) – side-by-side: location, rating,
     price range, lesson types, skill levels, instructor count, languages, equipment.

5. BOOKING REQUEST  POST /surfer/bookings { slotId, participants, notes }
   Validate capacity and that the slot is in the future; create a PENDING booking with
   bookingRef; log activity.

6. SURF CONDITIONS  GET /surfer/conditions?locationId=
   Current conditions for a location (wave height, wave period, wind speed + direction,
   temperature, weather, tide if available, rating) plus a 5–7 day forecast and simple
   "surf tips" based on the conditions and the surfer's level.
   Data source: use the free Open-Meteo Marine API (waves) and the Open-Meteo Forecast API (wind,
   temperature, weather code) using the location's lat/lng. No API key is needed. Put the base URLs in
   config/env. Cache results for 30–60 minutes in SurfConditionSnapshot. If the external call fails
   or the network is unavailable, fall back to the latest snapshot (seeded data) and return
   source: "cached". Tide is optional; return null if it isn't available.

7. SURF SPOT EXPLORER  GET /surfer/spots, GET /surfer/spots/:id
   List all ACTIVE locations with: name, area/region, image, current wave height, wind speed,
   weather, tide (if available), skill levels, lat/lng (for the map), and the number of schools there.
   Filters: region, skillLevel, conditions rating; sort by name or wave height; q.
   Detail: description, best season, wave type, conditions + forecast, schools at this spot.

8. SURF PROGRESS TRACKER  GET /surfer/progress?range=6m|1y|all
   Stats: totalCompletedLessons, skill improvement (percent change in range), totalSurfHours
   (sum of completed lesson durations), averageLessonRating (from the surfer's own reviews; null
   if none).
   Progress chart series from SkillProgress over the range.
   Current level + percent toward the next level. Put the thresholds in config, e.g.
   Beginner->Intermediate after 10 completed lessons, Intermediate->Advanced after 25.
   Achievements (evaluate and award whenever a booking becomes COMPLETED or the profile changes):
     FIRST_LESSON       first completed lesson
     WAVE_RIDER         5 completed lessons
     CONSISTENT_SURFER  lessons in 3 consecutive weeks (or 4+ in a calendar month)
     PROGRESS_STAR      moved up a skill level
   Recent activity: completed lessons, profile updates, other surf activity from ActivityLog.

9. BOOKING HISTORY  GET /surfer/bookings?status=ALL|UPCOMING|COMPLETED|CANCELLED
   (UPCOMING = PENDING or ACCEPTED with a future slot). Summary { total, completed, upcoming,
   cancelled }. Each item: school name, lesson name/type, location, date & time, participants,
   price, status, plus flags canCancel, canRate, hasReceipt.
   GET /surfer/bookings/:id details.
   PATCH /surfer/bookings/:id/cancel { reason } – enforce the cancellation rule.
   POST /surfer/bookings/:id/review { rating, comment } – only when COMPLETED and not yet rated.
   GET /surfer/bookings/:id/receipt – PDF or printable HTML receipt for ACCEPTED/COMPLETED
   bookings (use a library already in the project if there is one; otherwise a small one like pdfkit).

Add tests for the recommendation scoring, the cancellation rule and the achievement evaluation.
Give me the route table at the end.
```

---

## PROMPT 5 – Database seeding

> Before running this prompt, copy your images into `seed-assets/` (see the **Image checklist** at the bottom of this file).

```
Read docs/MODIFICATIONS_PLAN.md. Create (or replace the existing) database seed script so the
whole system can be demoed with realistic Sri Lankan surf data. Use the existing ORM and
add an npm script (or the project's equivalent): "seed" and "seed:reset" (reset = wipe the seeded
tables in the correct FK order, then re-seed). The seed must be idempotent (running it twice does
not create duplicates; use upserts on unique keys such as email, bookingRef, and location name).

IMAGES: my images are in ./seed-assets/ (sub-folders: schools, lessons, locations, instructors,
equipment, avatars, banners). Copy them into the location the app uses to serve uploads (or
upload them through the existing storage service) and store the right paths/URLs in the records.
If an expected image file is missing, log a warning and use a placeholder. Don't fail.
List the files in ./seed-assets first and match them to records by file name.

Use dates RELATIVE TO TODAY so that "upcoming", "completed" and chart data always look right.
Hash all passwords with the app's existing hashing.

SEED DATA:

1. Admins
   - Platform Admin: admin@aquaventure.lk / Admin@123
   - Community Admin: community@aquaventure.lk / Admin@123
   - 2 more community admins.

2. Surf locations (12; lat/lng must be accurate):
   Eastern Province: Arugam Bay (Main Point), Whisky Point, Peanut Farm, Pottuvil Point,
     Elephant Rock, Okanda, Lighthouse Point (Arugam Bay), Pasikudah
   Southern Province: Weligama, Mirissa, Hikkaduwa
   Western Province: Mount Lavinia (INACTIVE)
   Plus one more INACTIVE spot. Each has description, region, area, wave type, best season
   (East coast: April–October; South/West coast: November–April), skill levels and an image.

3. Surf conditions: snapshots for every active location for the last 7 days and the next 5 days,
   with realistic values (wave height 0.5–2.5 m, period 8–14 s, wind 5–25 km/h, 26–31 °C,
   tide text such as Rising/Falling/High/Low).

4. Schools (12, all statuses represented):
   APPROVED (8): Arugam Bay Surf School, Surf Vibes School, BlueWave Surf School,
     Whisky Point Surf Co, Peanut Farm Surf Camp, Weligama Surf Academy, Mirissa Surf Club,
     Hikkaduwa Wave Riders
   PENDING (2): East Coast Surf Academy, Pottuvil Surf Lodge
   REJECTED (1): Surf Lanka Tours (with rejectionReason)
   SUSPENDED (1): Ocean Breeze Surf Camp (with reason)
   Each school has: its own SCHOOL_ADMIN user (e.g. arugambay@aquaventure.lk / School@123), contact
   person name, phone (+94 7X XXX XXXX), email, address, category, region, location, description,
   operating hours (e.g. 6:00 AM – 6:00 PM), social links on most of them (not all), logo and cover
   image, and SchoolActivityLog entries that match their status history.

5. Instructors: 4–6 per approved school (mostly ACTIVE, one INACTIVE or ON_LEAVE in some schools),
   with Sri Lankan and international names, 1–12 years experience, skill levels, languages
   (English, Sinhala, Tamil, German, French...), some with certifications (ISA Level 1,
   ISA Level 2, Lifeguard, First Aid), short descriptions, photos.

6. Lessons: 4–6 per approved school mixing types and levels, e.g. Beginner Group Lesson
   (LKR 5,000, 2 h, max 8), Private Surf Lesson (LKR 9,000–12,000, 1.5 h, max 1),
   Intermediate Surf Lesson, Advanced Surf Coaching, Kids Surf Session, Surf Training Session,
   3-Day Surf Camp (LKR 35,000+). A couple INACTIVE.

7. Slots: for each active lesson, slots from 30 days ago to 21 days ahead (morning 6:00–8:00
   and afternoon 3:30–5:30), assigned to active instructors with no overlaps. Some future slots
   FULL, most AVAILABLE.

8. Equipment: 6–10 items per school (Soft-top surfboards, Longboards, Shortboards,
   Wetsuits/rash guards, Leashes, Paddle board, Surf wax, Helmets), mixed statuses
   (AVAILABLE, IN_USE, MAINTENANCE) and quantities.

9. Surfers (40): Sri Lankan and international tourists, realistic emails
   (e.g. amal.perera@example.com / Surfer@123), countries (Sri Lanka, UK, Germany, Australia,
   France, India, Maldives, Russia...), full surfer profiles (different skill levels, preferred
   locations, lesson types, budgets, board types, bios), about half with emergency contacts.
   Status: mostly ACTIVE, 3 SUSPENDED, 2 BLOCKED. Registration dates spread over the last 12 months.
   DEMO SURFER: amal@aquaventure.lk / Surfer@123, Intermediate, preferred location Arugam Bay,
   preferred type Private, budget LKR 5,000–12,000. Give this surfer a rich history: 8 completed
   bookings over the last 6 months, 1 accepted upcoming, 1 pending, 1 cancelled, 1 rejected;
   reviews on most completed lessons; SkillProgress rows showing growth (e.g. 20% → 70%);
   achievements FIRST_LESSON, WAVE_RIDER and CONSISTENT_SURFER earned, PROGRESS_STAR locked.

10. Bookings: ~250 across all approved schools, over the last 6 months and next 3 weeks,
    every status represented in realistic proportions (past → mostly COMPLETED, some CANCELLED/
    REJECTED; future → ACCEPTED/PENDING). Keep slot bookedParticipants consistent with bookings.
    bookingRef format BK-0001...

11. Reviews: on ~70% of completed bookings, ratings mostly 4–5 with some 2–3, short realistic
    comments. Recompute school/lesson average ratings.

12. Reports: 5 (mix of OPEN, RESOLVED, DISMISSED).

13. ActivityLog: generate entries for the bookings, lesson changes, instructor additions and
    profile updates above so every dashboard "Recent Activity" has content.

14. Achievements: insert the 4 achievement definitions and award them to surfers based on their
    seeded history (use the same evaluation function as the API).

At the end, print a summary table (records per table) and the list of demo login credentials.
Also write the demo credentials to docs/DEMO_ACCOUNTS.md. Run the seed and confirm it works.
```

---

## PROMPT 6 – Frontend: design system and shared components

> Attach: the Surfer dashboard sample (Surfer doc, section 01) and the Provider dashboard sample (Provider doc, section 01).

```
Read docs/MODIFICATIONS_PLAN.md. The attached images are the target design for the AquaVenture UI.
Before changing the individual pages, update the global design system so all three portals look
consistent. Keep the existing UI library; restyle and extend it instead of replacing it.

Design rules (from the modification document):
- Sidebar: keep the current dark navy (#0B1F3A-ish; use the existing value if one exists), with a
  wave/beach illustration at the bottom like in the images, the AquaVenture logo at the top, then
  the user avatar, name and role, then the menu items with Lucide icons, active item highlighted in
  blue, and Logout at the bottom.
- Main background: very light grey (#F5F7FB).
- Cards: white, 12–16px radius, subtle shadow.
- Buttons: one consistent primary blue (#1A73E8 / #2563EB). Define primary, secondary/outline,
  danger and ghost variants.
- Font: Inter (or Poppins for headings). Load it once globally.
- Icons: Lucide everywhere (install lucide-react, or the Lucide package for the framework).
  Replace any mixed icon sets.
- Spacing: consistent padding (page 24px, card 20px; 8px spacing scale).
- Dates: one consistent format everywhere through a single helper, e.g. "22 Nov 2026" and
  "22 Nov 2026, 6:00 AM". Money: "LKR 5,000" through a single helper.
- Responsive: support mobile and tablet. The sidebar collapses into a drawer with a hamburger
  button under 1024px, tables scroll horizontally or turn into cards on mobile, and stat cards wrap.

Create or refactor these reusable components (one place, used by all portals):
- AppLayout / DashboardLayout (sidebar + top bar with page title, subtitle, notification bell,
  avatar menu)
- Sidebar (menu items passed per role)
- PageHeader and HeroBanner (title + optional surf banner image with slogan, e.g.
  "Surf. Explore. Progress.", "Teach • Surf • Inspire", "Explore. Surf. Enjoy.")
- StatCard (icon in a soft-coloured circle, value, label, optional trend "+12% this month")
- DataTable (columns, row actions, loading skeleton, empty state, horizontal scroll on mobile)
- StatusBadge (one colour map for all statuses: Pending=amber, Accepted/Approved/Active/
  Available=green, Rejected/Blocked=red, Completed=blue, Cancelled=grey, Suspended=purple,
  Inactive=grey, Full/Fully booked=red, In Use=amber, Maintenance=purple)
- StatusTabs (tabs with counts), SearchInput, FilterBar (selects + date range + Reset)
- Pagination ("Showing 1–10 of 48")
- ActionMenu ("..." dropdown whose items are passed in)
- Modal / Drawer, ConfirmDialog (for delete/reject/suspend with an optional reason field)
- FormField components for the forms that follow
- EmptyState, Loading skeletons, Toast notifications
- ChartCard wrapper (use the existing chart library, or add Recharts if there is none)

Apply the new layout to every existing page so nothing looks broken, and keep all routes
working. Show me before/after screenshots or describe the changes per page.
```

---

## PROMPT 7 – Frontend: Surf Provider portal

> Attach the 7 Provider sample screenshots: Dashboard, Lessons, Slots, Bookings, Instructors, Equipment, Profile.

```
Read docs/MODIFICATIONS_PLAN.md. Use the shared components from the previous step and the APIs
from the provider backend prompt. The attached images are the target design. Match their layout,
but use real API data (no hard-coded numbers). Sidebar: Dashboard, Lessons, Slots, Bookings,
Instructors, Equipment, Profile, Logout.

1. DASHBOARD ("Welcome back, {School name}!")
   Stat cards: Total Lessons, Total Bookings, Pending Requests, Completed Lessons,
   Upcoming Lessons (plus Average Rating and Occupancy if they fit, as in the image).
   Upcoming Lessons list (image, lesson name, location, date/time, participants, status badge,
   "View All").
   Booking Overview line chart with a Weekly/Monthly toggle (bookings vs lessons).
   Recent Activity feed (new bookings, lesson updates, instructor changes, with relative time).
   Quick Actions: Add Lesson, Manage Slots, Manage Equipment, View Bookings.

2. LESSONS ("My Lessons", banner "Teach • Surf • Inspire")
   Summary cards: Total Lessons, Active Lessons, Total Bookings (+ Average Rating).
   "My Lessons" table: image, lesson name, type, skill level, duration, location, price, status,
   actions (view, edit, delete). "Add Lesson" button opens a form modal/page.
   Search plus filters (type, skill level, status) that only show when there are multiple lessons.
   Keep this page focused; remove anything else that is on it now.

3. SLOTS ("Lesson Slots")
   Cards: Total Slots, Available, Booked participants / total capacity, Fully Booked.
   Search plus filters (lesson, instructor, date, status) and Reset. "Add Slot" button.
   Table: lesson, date, time, instructor, booked/max capacity (e.g. "6/8"), availability badge
   (Available / Full), Edit and Delete actions. Add/Edit slot form with validation messages
   from the API (overlaps, capacity).

4. BOOKINGS
   Keep the status tabs (All, Pending, Accepted, Rejected, Cancelled, Completed) with counts.
   Search (surfer name or booking ID), date range filter, lesson filter.
   Table columns: Booking ID, Surfer name, Lesson, Date & Time, Participants, Instructor,
   Status, Actions. REMOVE the price column.
   Actions: View Details (drawer/modal with complete booking info including price, surfer contact,
   notes and status timeline), Accept, Reject (with reason), Mark Completed, Change Instructor.

5. INSTRUCTORS
   Cards: Total, Active, Inactive. Search plus status/skill filters. Table: photo, name,
   experience, skill levels (chips), languages, contact, status, actions.
   "Add Instructor" form fields in this order: Full Name, Phone Number, Email Address,
   Years of Experience, Skill Levels (multi-select), Languages (multi-select/tags),
   Certifications (optional), Short Description (optional), Status. Edit uses the same form.

6. EQUIPMENT
   Cards: Total Equipment, Available, In Use, Maintenance.
   Search by name, filter by type and status. Table: image, name, type, quantity, status,
   actions View / Edit / Delete. Add Equipment form; View shows full details; Delete confirms first.

7. PROFILE
   Keep the current profile sections (registration status badge, school card with logo,
   business information, contact, location, quick stats, Save Changes).
   Add ONLY these three: Contact Person Name, Social Media Links (Instagram, Facebook, Website;
   optional), Operating Hours (opening and closing time).
   If the school is PENDING/REJECTED/SUSPENDED, show a clear notice banner explaining what it means.

Every page must handle loading, empty and error states, and work on mobile/tablet.
```

---

## PROMPT 8 – Frontend: Admin portal

> Attach the Admin screenshots: Platform Overview dashboard, User Management, Surf Schools, Surf Locations, and the "... option" menu image.

```
Read docs/MODIFICATIONS_PLAN.md. Build or modify the Admin portal using the shared components and
the admin APIs. The attached images are the target design.

SIDEBAR (exactly these): Dashboard, Provider Management, User Management, Bookings,
Reviews & Reports, Surf Locations, Analytics, Logout (with a confirm dialog that clears the
session securely).

1. DASHBOARD ("Platform Overview")
   Stat cards with trend: Total Surf Schools, Total Users, Total Bookings, Average Rating.
   "Pending Approvals" list with inline Approve / Reject buttons.
   "Registered Surf Schools" donut chart (Approved / Pending / Rejected) with the total in the centre.
   "Recent Bookings" table (Booking ID, surfer, school, date, status).
   "Platform Activity" line chart with a range selector.

2. PROVIDER MANAGEMENT ("Surf Schools")
   Cards: Total Schools, Approved, Pending, Rejected (with trend).
   Tabs: All Schools, Pending, Approved, Rejected, Suspended (with counts).
   Search by school name; filters: location, category, status. "Add School" button + form.
   Table: #, logo, school name, category, location/region, contact, registered date, status,
   actions: View (eye), Edit (pencil), More ("...").
   The "..." menu must be built from the school's status (use allowedActions from the API):
     Pending   -> Approve School, Reject School, View Details, View Activity History
     Approved  -> Suspend School, View Details, View Activity History, Delete School
     Suspended -> Reactivate School, View Details, View Activity History, Delete School
   Use the icons and colours from the image (green check approve, red X reject, amber pause suspend,
   blue play/refresh reactivate, red trash delete). Reject/Suspend/Delete open a ConfirmDialog
   (Reject/Suspend need a reason). View Activity History opens a timeline drawer.
   Refresh the counts and the row after every action. Pagination.

3. USER MANAGEMENT ("Users Management")
   Stat cards per category: All Users, Surfers, School Admins, Community (count + new this month).
   Category tabs: All Users, Surfers, School Admins, Community.
   Search by name, email or ID. Filters: user type, status, registration date range. Export
   button (CSV) if easy. "Add User" button + form (name, email, phone, role, school if school
   admin, status, temporary password).
   Table: #, avatar + name, email, role badge, phone, location/country, registered date,
   status (Active / Suspended / Blocked), actions View / Edit / More (Suspend, Block, Activate,
   Reset password, Delete). Pagination.

4. BOOKINGS – platform-wide table with status tabs, school filter, date range, search, and a
   View Details drawer (read-only).

5. REVIEWS & REPORTS – two tabs. Reviews: school, surfer, rating stars, comment, date,
   hide/delete. Reports: type, target, reason, reporter, status, Resolve/Dismiss.

6. SURF LOCATIONS
   Cards: Total Locations, Active, Inactive. Tabs: All Locations, Active, Inactive.
   Search by location name; filters: region, status. "Add Location" button.
   Table: #, image, location name, region, status, description (truncated), actions
   View / Edit / More (Deactivate or Reactivate, depending on status). Pagination.
   Add/Edit form: name, region, area, description, latitude, longitude (with a small map
   picker if Leaflet/react-leaflet is easy to add; otherwise numeric inputs), wave type, best
   season, skill levels, image, status.
   Deactivate confirm text: "This hides the location from surfers without deleting its record."

7. ANALYTICS – range selector (7 days, 30 days, 6 months, 1 year), charts: bookings over time,
   bookings by status, new users by role, revenue (LKR), top schools, top locations.

Remove old admin menu items/pages that are not in the list above only after asking me.
All pages: loading/empty/error states, responsive.
```

---

## PROMPT 9 – Frontend: Surfer portal

> Attach the Surfer screenshots: Dashboard, My Profile, Surf Recommendation, Find a School, Surf Conditions, Surf Spot Explorer, Surf Progress Tracker, Booking History.

```
Read docs/MODIFICATIONS_PLAN.md. Build or modify the Surfer portal using the shared components
and the surfer APIs. The attached images are the target design.
Sidebar: Dashboard, My Profile, Surf Recommendation, Surf Conditions, Surf Spots, Find a School,
Surf Progress, Booking History, Logout.

1. DASHBOARD ("Good Morning, {first name}!" – greeting based on time of day)
   Hero banner "Surf. Explore. Progress." Stat cards: Skill Level, Total Bookings, Completed
   Lessons, Surf Time (hours). Upcoming Lesson card. Your Progress (circular % + change this month).
   Achievements row (earned in colour, locked greyed out). Motivational quote card.

2. MY PROFILE – three sections as cards/tabs with one Save button per section:
   01 Account Information: Profile Picture (upload + preview), Full Name, Email Address,
      Phone Number, Country (searchable select).
   02 Surfing Profile: Skill Level, Surfing Experience, Preferred Location (from active
      locations), Preferred Lesson Type, Budget Range (LKR, min–max), Board Type Preference, Bio.
   03 Emergency Contact (optional): Contact Name, Contact Number, Relationship.
   Validation messages, success toast, and a profile-completeness indicator.

3. SURF RECOMMENDATION ("Your Personalized Surf Recommendations")
   Show which preferences are being used (skill level, location, lesson type, budget) with an
   "Update Preferences" button (modal that saves through the API, then refreshes the list).
   Recommendation cards: image, match % badge, lesson name, school name, location, lesson type,
   skill level, price, a "Why recommended" list with check icons (from reasons[]),
   "View Details" and "Request Booking" buttons.
   If the profile is incomplete, show a prompt that links to My Profile.

4. FIND A SCHOOL ("Find Your Perfect Surf School")
   Search by name; filters: location, skill level, lesson type, min price, max price; sort by
   name or price (and rating). School cards: cover image, name, location, rating, lesson types,
   "from LKR X", "View Profile", and a "Compare" checkbox.
   Compare: select 2–3 schools, a sticky "Compare (n)" bar opens a side-by-side comparison table.
   School profile page: header, about, operating hours, contact and social links, instructors,
   lessons with prices, equipment/services, reviews, available slots, and a "Request Booking"
   flow (pick lesson → slot → participants → notes → confirm → PENDING booking created; success
   toast that links to Booking History).

5. SURF CONDITIONS
   Location selector (default: preferred location). Current conditions banner: wave height,
   wind speed, temperature, tide, "Updated x min ago", and a "cached data" note when the
   API returns source: "cached". 5–7 day forecast cards. "Surf Spot Conditions" card for
   the selected spot. "Surfing Tips" list.

6. SURF SPOTS ("Surf Spot Explorer", banner "Explore. Surf. Enjoy.")
   Search; filters: locations/region, skill levels, conditions; sort.
   Spot cards: image, condition badge, name, area, wave height, wind speed, weather, tide,
   short description, "View Details" and "View on Map".
   Right-side map ("Surf Spots Map") with markers for every spot (use Leaflet + OpenStreetMap
   tiles, no API key). Clicking a card highlights its marker and the other way round. On mobile, the map
   moves below the list or into a "Map" tab. Detail page/drawer: description, best season, wave type,
   conditions + forecast, schools at this spot.

7. SURF PROGRESS ("Surf Progress Tracker")
   Top: circular skill-level % + current level (Beginner / Intermediate / Advanced) + progress
   to next level, plus stat tiles Lessons Completed, Total Surf Time, Average Rating.
   "Your Progress" line chart with 6 Months / 1 Year / All Time toggle.
   Achievements: First Lesson, Wave Rider, Consistent Surfer, Progress Star (earned date or locked).
   Recent Activity list.

8. BOOKING HISTORY
   Summary cards: Total Bookings, Completed, Upcoming, Cancelled.
   Filter tabs: All Bookings, Upcoming, Completed, Cancelled (with counts).
   Booking cards/rows: lesson image, surf school name, lesson name/type, location, date & time,
   participants, price, status badge (Pending, Accepted, Rejected, Completed, Cancelled).
   Actions: View Details; Cancel Booking (only if canCancel; confirm + reason);
   Rate Lesson (only if canRate; star rating + comment modal; afterwards show the stars);
   Download Receipt (only if hasReceipt).

All pages: loading/empty/error states, consistent date and LKR formatting, responsive on
mobile/tablet.
```

---

## PROMPT 10 – Integration, QA and cleanup

```
Read docs/MODIFICATIONS_PLAN.md. Do a full end-to-end check of the modifications:

1. Run "seed:reset", start the backend and frontend, and log in as each demo account from
   docs/DEMO_ACCOUNTS.md (platform admin, community admin, a school admin, the demo surfer).
2. Walk through these flows and fix any bugs you find:
   - Surfer updates profile → recommendations change and show correct reasons
   - Surfer finds a school, compares 2 schools, requests a booking
   - Provider sees it in Pending, accepts it, slot capacity updates, dashboard counts update,
     Recent Activity shows it
   - Provider marks a past booking Completed → surfer progress, hours and achievements update →
     surfer rates the lesson → rating shows for provider and admin
   - Surfer cancels an upcoming booking (allowed and blocked cases)
   - Admin approves a pending school → it appears in Find a School; suspends it → it disappears;
     reactivates it; activity history shows all of these
   - Admin deactivates a surf location → hidden from the explorer, recommendations and the
     profile location list; reactivates it
   - Admin blocks a user → that user can't log in
   - Role protection: each role gets 403 on the other roles' APIs and pages
3. Check every page at mobile (375px), tablet (768px) and desktop (1440px) widths.
4. Check for console errors, unused components/routes left over from the old UI, and
   inconsistent date/currency formats or icon sets.
5. Run lint, type-check, and all tests; fix failures.
6. Update README with the new features, environment variables (Open-Meteo URLs, etc.),
   and how to seed. Give me a final checklist of what was done and anything still pending.
```

---

## Image checklist (for seeding)

Put these in `seed-assets/` in your repo before running Prompt 5. The exact names don't matter; Claude Code matches files to records by name, so descriptive names work best.

| Folder | What to add | Suggested names |
|---|---|---|
| `seed-assets/locations/` | One photo per surf spot (12–13) | `arugam-bay.jpg`, `whisky-point.jpg`, `peanut-farm.jpg`, `pottuvil-point.jpg`, `elephant-rock.jpg`, `okanda.jpg`, `lighthouse-point.jpg`, `pasikudah.jpg`, `weligama.jpg`, `mirissa.jpg`, `hikkaduwa.jpg`, `mount-lavinia.jpg` |
| `seed-assets/schools/` | Logo + cover for each school | `arugam-bay-surf-school-logo.png`, `arugam-bay-surf-school-cover.jpg`, … |
| `seed-assets/lessons/` | One per lesson type | `beginner-group.jpg`, `private-lesson.jpg`, `intermediate.jpg`, `advanced-coaching.jpg`, `kids-session.jpg`, `surf-camp.jpg`, `training-session.jpg` |
| `seed-assets/instructors/` | Instructor photos (10–20, reused across schools) | `instructor-01.jpg` … |
| `seed-assets/equipment/` | One per equipment type | `soft-top.jpg`, `longboard.jpg`, `shortboard.jpg`, `wetsuit.jpg`, `leash.jpg`, `paddle.jpg`, `helmet.jpg`, `wax.jpg` |
| `seed-assets/avatars/` | Surfer/admin avatars (10–20, reused) | `avatar-01.jpg` … |
| `seed-assets/banners/` | Page hero banners | `surfer-dashboard.jpg`, `provider-lessons.jpg`, `spot-explorer.jpg`, `recommendations.jpg`, `find-school.jpg`, `sidebar-wave.png` |

If some images are missing, the seed uses placeholders and prints a warning, so you can add images later and run `seed:reset` again.
