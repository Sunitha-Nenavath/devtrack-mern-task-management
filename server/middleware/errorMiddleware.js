/**
 * Custom error class for predictable HTTP errors (400, 404, etc.).
 */
export class AppError extends Error {
  constructor(statusCode, message, errors = undefined) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

/**
 * Handles requests to endpoints that do not exist.
 */
export function notFoundHandler(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Centralized Express error handler.
 * Returns a consistent JSON shape and never exposes stack traces or secrets.
 */
export function errorHandler(err, req, res, _next) {
  // Invalid JSON syntax in request body
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload.",
    });
  }

  // Known operational error raised by our controllers/middleware
  if (err instanceof AppError) {
    const payload = {
      success: false,
      message: err.message,
    };
    if (err.errors && err.errors.length > 0) {
      payload.errors = err.errors;
    }
    return res.status(err.statusCode).json(payload);
  }

  // Mongoose invalid ObjectId
  if (err?.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid task ID format.",
    });
  }

  // Mongoose schema validation error
  if (err?.name === "ValidationError") {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: messages,
    });
  }

  // Unexpected server/database error — log minimal context server-side only
  console.error(`[Server Error] ${req.method} ${req.originalUrl}:`, err?.message || err);

  return res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
}
