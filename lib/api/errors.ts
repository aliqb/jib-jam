/** An error that maps directly to an HTTP response. Throw it from services or handlers. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new ApiError(400, "BAD_REQUEST", message, details);

export const unauthorized = (message = "Authentication required") =>
  new ApiError(401, "UNAUTHORIZED", message);

export const forbidden = (message = "You can't modify this resource") =>
  new ApiError(403, "FORBIDDEN", message);

export const notFound = (resource = "Resource") =>
  new ApiError(404, "NOT_FOUND", `${resource} not found`);

export const conflict = (message: string, details?: unknown) =>
  new ApiError(409, "CONFLICT", message, details);
