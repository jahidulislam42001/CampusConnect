/** An error whose message is safe and useful to show to the student. */
export class ApiError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}
export const badRequest = (msg) => new ApiError(400, 'invalid', msg);
export const unauthorized = () => new ApiError(401, 'not_signed_in', 'Log in to continue.');
export const forbidden = (msg) => new ApiError(403, 'forbidden', msg);
export const notFound = (msg) => new ApiError(404, 'not_found', msg);
export const conflict = (msg) => new ApiError(409, 'conflict', msg);
export const tooMany = (msg) => new ApiError(429, 'too_many', msg);

export const isDuplicateKey = (err) => err && err.code === 11000;
