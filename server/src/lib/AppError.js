// Custom error for "expected" failures (bad input, not found, forbidden...).
// Controllers just `throw new AppError(404, 'Venue not found')` and the
// central error handler turns it into a clean JSON response.
export class AppError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details; // optional extra info, e.g. field errors
  }
}
