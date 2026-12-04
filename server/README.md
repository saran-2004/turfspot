# TurfSpot API (server)

Express 5 + Prisma + PostgreSQL API for TurfSpot. See the [main README](../README.md) for the project overview, architecture and how to run everything.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | start the API with auto-restart (http://localhost:5000) |
| `npm start` | start the API (production) |
| `npm test` | 62 unit tests (no database needed) |
| `npm run test:smoke` | 95 automated API checks against the running API and database |
| `npm run seed:demo` | demo venues + `player@test.com` / `owner@test.com` (development) |
| `npm run create:admin` | create an admin, or give an existing user the admin role (`ADMIN_EMAIL`, `ADMIN_PASSWORD`) |
| `npm run prisma:migrate` / `prisma:deploy` | create / apply database migrations |

## Endpoints

All under `/api`. Auth is a JWT in an httpOnly cookie named `token`, so the frontend sends requests with `credentials: 'include'`. Bodies and queries are validated with zod; errors come back as `{ success: false, message, errors? }`.

**Health:** `GET /health` returns `{ status, payments: razorpay|mock|disabled, email: brevo|console|disabled }`.

**Auth**

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/auth/register` | anyone | name, email, password, phone?, role (PLAYER or OWNER) |
| POST | `/auth/login` | anyone | email, password |
| POST | `/auth/google` | anyone | credential (Google ID token), role? |
| GET | `/auth/providers` | anyone | `{ google: { clientId } \| null }` |
| POST | `/auth/logout` | anyone | clears the cookie |
| GET | `/auth/me` | logged in | the current user |

**Venues and courts**

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/venues` | anyone | approved venues; `city, sport, q, date, hour, page, limit` |
| GET | `/venues/cities` | anyone | cities that have venues |
| GET | `/venues/mine` | owner | the owner's venues, approved or not |
| GET | `/venues/:id` | anyone | details, courts, rules, reviews, rating (unapproved = 404 unless owner/admin) |
| POST / PATCH / DELETE | `/venues`, `/venues/:id` | owner | delete is refused (409) with upcoming bookings |
| POST | `/venues/:venueId/courts` | owner | name, sport, pricePerHour (paise), surface?, size? |
| PATCH / DELETE | `/courts/:id` | owner | `isActive: false` pauses a court |
| GET | `/courts/:id/availability?date=` | anyone | every hour: available / booked / past |

**Bookings and payments**

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/bookings` | player | courtId, date, startHour, endHour (end exclusive, max 4 hours). Holds the slots for 10 minutes |
| GET | `/bookings/mine` | player | `status, when=upcoming\|past, page` |
| GET | `/bookings/:id` | player / owner / admin | with `canCancel` |
| PATCH | `/bookings/:id/cancel` | player / owner / admin | refunds paid bookings (players: up to 6 hours before) |
| POST | `/payments/order` | player | bookingId → Razorpay order (reused if it exists) |
| POST | `/payments/verify` | player | razorpay_order_id, razorpay_payment_id, razorpay_signature |
| POST | `/payments/mock-pay` | player | demo/mock mode only: a correctly signed fake payment |

**Dashboards**

| Method | Path | Who |
|---|---|---|
| GET | `/owner/stats`, `/owner/bookings` | owner |
| GET | `/admin/stats`, `/admin/venues`, `/admin/bookings`, `/admin/users` | admin |
| PATCH | `/admin/venues/:id/approval` | admin (`{ isApproved }`) |

## Folder structure

```
src/
  server.js        starts the server, background jobs, graceful shutdown
  app.js           Express app: security headers, CORS, JSON, cookies, routes, errors
  routes/          URL → middleware → controller
  controllers/     request handlers
  validators/      zod schemas
  middleware/      auth (requireAuth, optionalAuth, requireRole), validate, errorHandler
  lib/             booking rules, payment + refunds, Razorpay wrapper, email, stats, IST time, env
  jobs/            every minute: expire unpaid holds, retry failed refunds
test/              unit tests (node:test); setup.js gives them safe settings
prisma/            schema.prisma + migrations
scripts/           smoke-test, seed-demo, create-admin
```
