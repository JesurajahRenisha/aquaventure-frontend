# AquaVenture – Demo Accounts

Created by the demo seed (`npm run seed` / `npm run seed:reset` in `aquaventure-frontend`, or the Maven
commands below). All dates are relative to the day the seed was run.

| Role | Email | Password | Notes |
|---|---|---|---|
| Platform Admin | admin@aquaventure.lk | Admin@123 | Full admin portal |
| Community Admin | community@aquaventure.lk | Admin@123 | Admin portal (also nadeeka@ / rizwan@aquaventure.lk) |
| School Admin (approved) | arugambay@aquaventure.lk | School@123 | Arugam Bay Surf School – richest provider data |
| School Admin (approved) | surfvibes@, bluewave@, whiskypoint@, peanutfarm@, weligama@, mirissa@, hikkaduwa@aquaventure.lk | School@123 | |
| School Admin (pending) | eastcoast@aquaventure.lk, pottuvillodge@aquaventure.lk | School@123 | Shows the "pending approval" notice |
| School Admin (rejected) | surflanka@aquaventure.lk | School@123 | Has a rejection reason |
| School Admin (suspended) | oceanbreeze@aquaventure.lk | School@123 | Hidden from surfers |
| **Demo Surfer** | **amal@aquaventure.lk** | **Surfer@123** | Intermediate · Arugam Bay · Private · LKR 5,000–12,000; 8 completed, 1 upcoming, 1 pending, 1 cancelled, 1 rejected; 3 achievements earned |
| Surfers | `<first>.<last>@example.com` (e.g. nimal.silva@example.com, james.wilson@example.com) | Surfer@123 | 39 more surfers |
| Suspended surfers | marco.bianchi@example.com, giulia.romano@example.com, ethan.miller@example.com | Surfer@123 | Login is refused |
| Blocked surfers | olivia.davis@example.com, yuki.tanaka@example.com | Surfer@123 | Login is refused |

## Running the seed

```bash
cd Aquaventure-backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=seed                                            # seed (idempotent)
./mvnw spring-boot:run -Dspring-boot.run.profiles=seed -Dspring-boot.run.arguments=--seed.reset=true # seed:reset
```

`seed` upserts users, locations, schools, instructors, lessons and equipment and only generates booking
history when there is none. `seed:reset` wipes every seeded table (in foreign-key order) and regenerates
everything with fresh dates. Images come from `Aquaventure-backend/seed-assets/`; missing ones get a
generated placeholder and a warning.
