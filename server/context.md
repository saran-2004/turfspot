TurfSpot: Project Context (keep this file updated)
Who I am

Saranya Kamaraj, B.Tech CSE student at IIIT Kottayam (2023–2027). Building TurfSpot as my main full stack portfolio project to show recruiters and use in cold emails.

What TurfSpot is

A sports turf and court booking platform (similar to Playo or Hudle).

Players: search venues by city and sport, pick hourly slots, pay online, view and cancel bookings
Owners: add venues and courts, set prices and opening hours, see bookings and earnings
Admin: approve venues, view everything
Tech stack
Backend: Node.js, Express 5, Prisma ORM, PostgreSQL (Neon), zod validation
Auth: bcrypt + JWT stored in an httpOnly cookie; roles PLAYER / OWNER / ADMIN
Payments: Razorpay (test mode)
Frontend: React (Vite) + Tailwind CSS
Deployment: frontend on Vercel, backend on Render, database on Neon (all in Singapore region)
Key design decisions
Money stored as integers in paise (₹800 = 80000)
Slots are hourly; a booking has startHour and endHour (endHour is exclusive)
Double-booking prevention: a BookingSlot table has one row per booked hour with UNIQUE(courtId, date, hour). Rows are deleted when a booking is cancelled or expires.
PENDING bookings hold slots until expiresAt; unpaid bookings become EXPIRED and their slots are released
Express 5 handles async errors on its own; controllers throw new AppError(status, message)
Folder structure: server/src/{routes, controllers, middleware, validators, lib}
Database: Neon Postgres, region AWS ap-southeast-1 (Singapore), same region as Render. Only the Postgres service is enabled (no Neon Auth/storage/functions).
Prisma uses two URLs: DATABASE_URL = pooled (-pooler) for the app, DIRECT_URL = direct for migrations (directUrl in the datasource block).
Staying on Prisma 5.22 (don't upgrade to the 8.x release candidate). Don't run npm audit fix --force.
New venues start isApproved = false; unapproved venues return 404 to the public (only owner/admin can see them).
Venues/courts with upcoming PENDING/CONFIRMED bookings can't be deleted (409); owners set court isActive: false instead.
Venue images are stored as URL strings for now; upload method to be decided later.
Roadmap and progress
[x] Step 1: backend setup, Prisma schema, auth API (register, login, logout, me)
[x] Step 2: venues and courts (owner CRUD, public search and filters)
[ ] Step 3: slot availability and booking API
[ ] Step 4: Razorpay payments and slot-hold expiry
[ ] Step 5: React frontend (auth, search, venue page, slot picker, checkout)
[ ] Step 6: owner dashboard and admin panel
[ ] Step 7: emails, tests, deployment, README polish
Current status / notes

(Update after each step: what works, any errors, what's next.)

Step 1: done (2026-11-25). Neon connected, initial migration applied, npm run dev works, GET /api/health ok.

lib/: env.js (zod-validated env), prisma.js, jwt.js (cookie: sameSite none + secure in prod), AppError.js.
middleware/: auth.js (requireAuth, optionalAuth, requireRole), validate.js (zod; data on req.validated because Express 5 req.query is read-only), errorHandler.js (AppError, Prisma P2002→409, P2025→404, bad JSON→400).
Auth API: register (PLAYER/OWNER only), login, logout, me; rate limited. All tested in Thunder Client.

Step 2: done (2026-11-25).

New files: lib/access.js (getManageableVenue/Court ownership checks, today(), upcoming-bookings filter), validators/common.validator.js (cuid ids, sport enum, case-insensitive), validators/venue.validator.js, validators/court.validator.js, controllers/venue.controller.js, controllers/court.controller.js, routes/venue.routes.js, routes/court.routes.js.
Endpoints: GET /api/venues (approved only; filters city, sport, q; pagination; ratings via one groupBy), GET /api/venues/cities, GET /api/venues/mine, GET /api/venues/:id (optionalAuth, canManage flag), POST/PATCH/DELETE /api/venues, POST /api/venues/:venueId/courts, PATCH/DELETE /api/courts/:id.
Tested: owner register → 201, create venue → 201 (isApproved false), add court → 201 (sport uppercased, 80000 paise), /mine shows it, public search empty until approved, approved via Prisma Studio, search + filters work, details as guest → canManage false, invalid sport → 400, openHour > closeHour → 400, player creating venue → 403.
Test data: owner@test.com (OWNER), player@test.com (PLAYER), venue "Green Field Arena" (Tiruchirappalli) id cmwv2z8cb0002v02d33wguphs, court "Turf A" id cmwv3egwa0004v02dyx1zs983, ₹800/hr.
Testing tips learned: use a New Request tab per endpoint; watch for spaces when pasting ids ("Invalid id" = bad paste); file names must match imports exactly (e.g. venue.routes.js).
Not committed to git yet (plan: commit after Steps 1+2).
Next: Step 3, slot availability and booking API.
After TurfSpot

Next project: upgrade my Hostel Complaint Management System (Django) with a React frontend and deploy it.