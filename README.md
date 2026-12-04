# TurfSpot

[![CI](https://github.com/saran-2004/turfspot/actions/workflows/ci.yml/badge.svg)](https://github.com/saran-2004/turfspot/actions/workflows/ci.yml)

**Book sports turfs and courts by the hour.** Players find a venue, pick free slots, pay and get a confirmation email. Venue owners manage courts, prices and bookings. Admins approve venues.

A full-stack booking platform in the style of Playo and Hudle, built end to end: React frontend, Express + PostgreSQL API, payments, email and Google sign-in, deployed on Vercel, Render and Neon.

**Live demo: [turfspot-steel.vercel.app](https://turfspot-steel.vercel.app)**

| Try it as | How |
|---|---|
| Player | Log in → **Player demo** (or sign up / Continue with Google) |
| Venue owner | Log in → **Owner demo** |

Payments run in **demo mode**: the full Razorpay order → pay → verify flow, with no real money. The free servers sleep when idle, so the first visit can take up to a minute.

![Home page](docs/screenshots/home.jpg)

---

## Features

**Players**
- Search venues by city, sport, date and hour (filters live in the URL, so searches are shareable)
- Venue pages with a photo gallery, courts, amenities, house rules and a map
- Pick up to 4 consecutive hourly slots, see the total, and pay
- Slots are held for 10 minutes during checkout, with a live countdown
- My bookings (upcoming / past), cancellation with an automatic refund up to 6 hours before the start
- Confirmation email with the booking details after a successful payment
- Sign in with email + password or **Continue with Google**

**Venue owners**
- Add venues and courts, set prices, opening hours, surface, size and rules
- Pause a court instead of deleting it when it still has upcoming bookings
- Dashboard: earnings this month, a 14-day earnings chart, today's bookings
- Bookings table with filters, and cancel + refund from the table

**Admin**
- Approve or hide venues (new venues are invisible to the public until approved)
- Platform revenue, refunds, bookings by status, users

| Venue page and booking card | Checkout with slot hold |
|---|---|
| ![Venue page](docs/screenshots/venue.jpg) | ![Checkout](docs/screenshots/checkout.jpg) |

| Owner dashboard | Admin panel |
|---|---|
| ![Owner dashboard](docs/screenshots/owner-dashboard.jpg) | ![Admin panel](docs/screenshots/admin.jpg) |

<p>
  <img src="docs/screenshots/mobile-home.jpg" alt="Home on a phone" width="260">
  &nbsp;
  <img src="docs/screenshots/mobile-booking.jpg" alt="Booking card on a phone" width="260">
</p>

---

## Tech stack

| Area | Tools |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, React Router, TanStack Query, Lucide icons |
| Backend | Node.js, Express 5, Prisma ORM, zod validation |
| Database | PostgreSQL on Neon |
| Auth | bcrypt + JWT in an httpOnly cookie, roles (Player / Owner / Admin), Google Identity Services |
| Payments | Razorpay (orders, HMAC signature verification, refunds), demo mode without keys |
| Email | Brevo transactional email API |
| Hosting | Vercel (frontend), Render (API), Neon (database), all in Singapore |

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|pages| V[Vercel<br/>React app]
  B -->|/api/* rewritten by Vercel| R[Render<br/>Express API]
  R --> N[(Neon<br/>PostgreSQL)]
  R -->|orders, refunds| RZ[Razorpay]
  R -->|booking emails| BR[Brevo]
  R -->|verify ID token| G[Google]
```

The frontend calls `/api/...` on its own domain and Vercel forwards those requests to Render. So the site and the API share one origin: the login cookie stays first-party (`SameSite=Lax`, `HttpOnly`, `Secure`) and there are no CORS problems.

## How the important parts work

**No double bookings.** Every booked hour is a row in a `BookingSlot` table with a database `UNIQUE(courtId, date, hour)` constraint. A booking and its slot rows are created in one write, so if two players grab the same hour at the same moment, the database rejects the second one (returned as `409 Conflict`). There's no "check, then insert" race.

**Slot holds that expire.** A new booking is `PENDING` and holds its slots for 10 minutes. If it isn't paid in time it becomes `EXPIRED` and its slot rows are deleted, freeing the hours. Expired holds are released by a background job every minute, and also lazily before any availability check, so it stays correct even if the job is late.

**Payments that can't be faked.** The server creates the Razorpay order and computes the price itself. After payment, it checks the signature `HMAC-SHA256(orderId|paymentId, secret)` with a constant-time comparison. Only then does it confirm, with a conditional update (`WHERE status = 'PENDING'`), so the expiry job and a late payment can never both "win". A payment that arrives after the hold expired is refunded automatically.

**Refunds.** Players can cancel paid bookings up to 6 hours before the start for a full refund; owners and admins can cancel any time. Refunds are recorded first and sent to Razorpay after, and a job retries any refund that failed.

**Exactly one confirmation email.** The email is sent only by the request whose conditional update actually confirmed the booking, so double clicks and retries can't send duplicates. It's sent after the booking is saved and never blocks or breaks the payment.

**Google sign-in done safely.** The browser only passes Google's ID token along. The server verifies its signature and audience (our Client ID) with Google's library, requires a verified email, and then links or creates the account and issues the same session cookie as a password login.

**Other details**
- Money is stored as integers in paise (₹800 = `80000`), so there are no floating-point errors.
- Dates and "has this slot started?" use India time (IST), not the server's time zone.
- Every request body and query is validated with zod; the frontend shows the server's field errors under each input.
- Login and sign-up are rate limited; new venues stay hidden until an admin approves them.

## Project structure

```
.github/workflows/      CI: unit tests, build, API smoke test, browser tests
e2e/                    browser tests (puppeteer-core)
client/                 React app (Vite)
  src/pages/            one file per page (Home, Explore, Venue, Booking, owner/, admin/)
  src/components/       UI pieces (venue/, home/, dashboard/)
  src/hooks/            data fetching with TanStack Query
server/                 Express API
  prisma/               schema.prisma + migrations
  src/routes/           URL → controller
  src/controllers/      request handlers
  src/validators/       zod schemas
  src/middleware/       auth, validation, errors
  src/lib/              booking rules, payments, email, time (IST), env
  src/jobs/             expire holds + retry refunds every minute
  scripts/              smoke test, demo seed, create admin
render.yaml             Render Blueprint (API)
client/vercel.json      Vercel rewrite /api → Render
```

## Run it locally

You need Node.js 22+ and a PostgreSQL database (a free [Neon](https://neon.tech) project works).

```bash
# 1. API
cd server
npm install
cp .env.example .env          # fill in DATABASE_URL, DIRECT_URL, JWT_SECRET
npx prisma migrate deploy     # create the tables
npm run seed:demo             # demo venues + player@test.com / owner@test.com (password test1234)
npm run dev                   # http://localhost:5000/api/health

# 2. Frontend (second terminal)
cd client
npm install
npm run dev                   # http://localhost:5173
```

Without Razorpay keys, payments use a built-in mock with the same flow. Without a Brevo key, emails are printed in the terminal. Without a Google Client ID, the Google button is hidden. See `server/.env.example` for every setting.

## Tests

Four layers, all automated. GitHub Actions runs every one of them on each push (see the CI badge above), against a fresh PostgreSQL database.

| Layer | Command | What it covers |
|---|---|---|
| Server unit tests (62) | `cd server && npm test` | booking date window, India-time helpers, payment signature checks (correct, tampered, replayed), input validation (no ADMIN sign-ups, price limits, max 4 hours), the confirmation email (details, HTML escaping), dashboard earnings per day |
| Client unit tests (26) | `cd client && npm test` | slot picker rules (tap, stretch, shorten, never across a booked hour, max 4 hours), rupee and hour formatting, India-time dates |
| API smoke test (95 checks) | `cd server && npm run test:smoke` | the real API and database: booking, double-booking rejection, slot holds and expiry, payments (fake/tampered signatures, double and late payment with automatic refund), the 6-hour cancellation rule, owner and admin permissions, Google sign-in guards |
| Browser tests (35 checks) | `cd e2e && npm install && npm test` | Chrome clicking through the app: guest picks slots → logs in → pays → my bookings → cancels with refund; owner creates a venue, adds and pauses a court, cancels a paid booking; admin approves the venue; phone widths |

Unit tests need nothing else. The smoke and browser tests need the API (and, for browser tests, the site) running with the demo data: `npm run seed:demo` and `npm run create:admin` in `server/`. They use Node's built-in test runner and puppeteer-core with your installed Chrome (`CHROME_PATH` to point at another browser).

## Deployment

The live site runs on Vercel + Render + Neon. Step-by-step instructions, including the production database branch and admin setup, are in [DEPLOY.md](DEPLOY.md).

## Credits

Demo venue photos are from Wikimedia Commons under CC licences. Full credits are on the site's [Photo credits](https://turfspot-steel.vercel.app/credits) page.

---

Built by **Saranya Kamaraj**, B.Tech Computer Science and Engineering, IIIT Kottayam (2023–2027) · [GitHub](https://github.com/saran-2004)
