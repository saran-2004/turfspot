# TurfSpot API (server)

Node.js + Express 5 + Prisma + PostgreSQL backend for TurfSpot.

## Folder structure

```
server/
├── prisma/
│   └── schema.prisma          # database models
├── src/
│   ├── server.js              # starts the server (DB connect, listen, graceful shutdown)
│   ├── app.js                 # Express app: security, CORS, JSON, cookies, routes, errors
│   ├── routes/
│   │   ├── index.js           # mounts every module under /api
│   │   └── auth.routes.js
│   ├── controllers/
│   │   └── auth.controller.js # request handlers (business logic)
│   ├── middleware/
│   │   ├── auth.js            # requireAuth, requireRole
│   │   ├── validate.js        # zod validation for body/query/params
│   │   └── errorHandler.js    # notFound + central error handler
│   ├── validators/
│   │   └── auth.validator.js  # zod schemas
│   └── lib/
│       ├── env.js             # validated environment variables
│       ├── prisma.js          # shared PrismaClient
│       ├── jwt.js             # sign/verify token, cookie options
│       └── AppError.js        # custom error class
├── .env.example
└── package.json
```

## Setup

```bash
cd server
npm install
cp .env.example .env        # then fill in DATABASE_URL and JWT_SECRET
npx prisma migrate dev --name init
npm run dev
```

Check it works: `GET http://localhost:5000/api/health`

## Auth endpoints

| Method | Path                 | Auth | Body                                         |
|--------|----------------------|------|----------------------------------------------|
| POST   | /api/auth/register   | –    | name, email, password, phone?, role?         |
| POST   | /api/auth/login      | –    | email, password                              |
| POST   | /api/auth/logout     | –    | –                                            |
| GET    | /api/auth/me         | ✅   | –                                            |

The JWT is set as an httpOnly cookie named `token`. From the frontend, send requests with `credentials: 'include'` (fetch) or `withCredentials: true` (axios).
