// One small wrapper around fetch for every API call.
//
// - Always sends the httpOnly auth cookie (credentials: 'include').
// - Our backend always answers JSON like { success, message, errors? }.
//   If the request failed, we throw an ApiError with that message, so pages can
//   just show error.message, and forms can show error.fieldErrors next to inputs.

export class ApiError extends Error {
  constructor(status, message, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    // [{ field: 'email', message: 'Enter a valid email' }] -> { email: 'Enter a valid email' }
    // If a field has several errors, keep the first one.
    this.fieldErrors = {};
    for (const e of errors) this.fieldErrors[e.field] ??= e.message;
  }
}

async function request(method, path, body) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    // Network down, or the API server isn't running
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.message || `Something went wrong (${res.status})`,
      data?.errors ?? []
    );
  }
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body ?? {}),
  patch: (path, body) => request('PATCH', path, body ?? {}),
  delete: (path) => request('DELETE', path),
};
