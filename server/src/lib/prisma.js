import { PrismaClient } from '@prisma/client';
import { isProd } from './env.js';

// A single shared PrismaClient for the whole app.
// Creating a new client per request would open too many DB connections.
export const prisma = new PrismaClient({
  log: isProd ? ['error'] : ['warn', 'error'],
});
