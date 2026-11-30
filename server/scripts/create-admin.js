// Creates an ADMIN account, or turns an existing account into an admin.
// Registration can't create admins on purpose (anyone could sign up as one),
// so this is the only way in.
//
// Run (in server/):
//   npm run create:admin                         -> admin@test.com / test1234 (development only)
//   $env:ADMIN_EMAIL="you@example.com"; $env:ADMIN_PASSWORD="a-strong-password"; npm run create:admin
//
// In production ADMIN_EMAIL and ADMIN_PASSWORD must both be set (no defaults).
// If the account exists and ADMIN_PASSWORD is set, its password is replaced.

import bcrypt from 'bcrypt';
import { prisma } from '../src/lib/prisma.js';
import { isProd } from '../src/lib/env.js';

const email = (process.env.ADMIN_EMAIL ?? (isProd ? '' : 'admin@test.com')).trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? (isProd ? '' : 'test1234');
const name = process.env.ADMIN_NAME ?? 'TurfSpot Admin';

if (!email || !password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (required in production).');
  process.exit(1);
}
if (password.length < 8) {
  console.error('ADMIN_PASSWORD must be at least 8 characters.');
  process.exit(1);
}

try {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && process.env.ADMIN_PASSWORD) {
    // A password was given on purpose: make it the new one (e.g. replace the
    // test password on the live database)
    await prisma.user.update({ where: { email }, data: { role: 'ADMIN', passwordHash: await bcrypt.hash(password, 10) } });
    console.log(`✅ ${email} is an ADMIN, password updated.`);
  } else if (existing) {
    await prisma.user.update({ where: { email }, data: { role: 'ADMIN' } });
    console.log(`✅ ${email} is now an ADMIN (password unchanged).`);
  } else {
    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.user.create({ data: { email, name, passwordHash, role: 'ADMIN' } });
    console.log(`✅ Created ADMIN ${email}.`);
  }
} finally {
  await prisma.$disconnect();
}
