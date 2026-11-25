import { Prisma } from '@prisma/client';
import { AppError } from '../lib/AppError.js';
import { isProd } from '../lib/env.js';

// 404 for unknown routes
export function notFound(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Central error handler. Express 5 forwards errors thrown in async
// handlers here automatically, so controllers don't need try/catch.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // Our own expected errors
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.details && { errors: err.details }),
    });
  }

  // Known Prisma errors -> friendly HTTP responses
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      // Unique constraint failed (e.g. email taken, slot already booked)
      return res.status(409).json({ success: false, message: 'Resource already exists or is already taken' });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON in request body' });
  }

  // Anything else is a bug: log it, hide details from clients in production
  console.error('💥 Unexpected error:', err);
  res.status(500).json({
    success: false,
    message: 'Something went wrong',
    ...(!isProd && { error: err.message, stack: err.stack }),
  });
}
