import { AppError } from '../lib/AppError.js';

// Reusable validation middleware.
// Usage: router.post('/register', validate({ body: registerSchema }), register)
//
// Note for Express 5: req.query is read-only (a getter), so validated
// query/params are stored on req.validated instead of overwriting them.
export const validate = (schemas) => (req, res, next) => {
  req.validated = {};

  for (const part of ['body', 'query', 'params']) {
    const schema = schemas[part];
    if (!schema) continue;

    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      const fieldErrors = result.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      }));
      throw new AppError(400, 'Validation failed', fieldErrors);
    }
    req.validated[part] = result.data;
  }

  // Body is writable, so replace it with the cleaned version
  // (trimmed strings, unknown fields stripped).
  if (req.validated.body) req.body = req.validated.body;

  next();
};
