import app from './app.js';
import { env } from './lib/env.js';
import { prisma } from './lib/prisma.js';
import { paymentMode } from './lib/razorpay.js';
import { emailMode } from './lib/email.js';
import { startBookingJobs } from './jobs/bookingJobs.js';

async function start() {
  // Fail fast if the database is unreachable
  await prisma.$connect();
  console.log('✅ Database connected');

  const server = app.listen(env.PORT, () => {
    console.log(`🚀 TurfSpot API running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
    console.log(`💳 Payments: ${paymentMode} mode`);
    console.log(`✉️  Emails: ${emailMode} mode`);
  });

  const stopJobs = startBookingJobs();

  // Graceful shutdown (Render sends SIGTERM on redeploy)
  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down...`);
    stopJobs();
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch(async (err) => {
  console.error('❌ Failed to start server:', err);
  await prisma.$disconnect();
  process.exit(1);
});
