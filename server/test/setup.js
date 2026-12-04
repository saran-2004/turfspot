// Loaded before every unit test (npm test -> node --import ./test/setup.js).
// Gives src/lib/env.js a complete, safe set of settings, so the tests:
//   - run the same on every machine and in CI, with or without a .env file
//   - never use real keys: payments run in mock mode, emails in console mode
//   - never touch a real database (unit tests don't run queries; Prisma only
//     connects on the first query)
// dotenv never overrides variables that are already set, so these win over .env.
Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://test:test@localhost:5432/turfspot_unit_tests',
  DIRECT_URL: 'postgresql://test:test@localhost:5432/turfspot_unit_tests',
  JWT_SECRET: 'unit-test-secret-that-is-at-least-32-characters-long',
  CLIENT_URL: 'https://turfspot.test',
  RAZORPAY_KEY_ID: '',
  RAZORPAY_KEY_SECRET: '',
  BREVO_API_KEY: '',
  EMAIL_FROM: '',
  GOOGLE_CLIENT_ID: '',
});
