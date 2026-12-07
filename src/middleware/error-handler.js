// For errors we create on purpose, e.g.
//   throw new AppError(404, "Investigation not found");
export class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

// Any URL that matched no route.
export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: { message: `Route ${req.method} ${req.originalUrl} not found` },
  });
}

// Every error ends up here, so the response always has the same JSON shape.
// Express recognises an error handler by its 4 parameters, so `_next` must
// stay even though it's unused.
export function errorHandler(err, _req, res, _next) {
  // AppError sets statusCode; Express's JSON parser sets status
  // (e.g. 400 when the request body is broken JSON).
  const statusCode = err.statusCode ?? err.status ?? 500;

  if (statusCode >= 500) {
    // Full details go to OUR logs only, never to the client.
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      // 4xx = the client's mistake, safe to explain.
      // 5xx = our bug, hide the details.
      message: statusCode >= 500 ? "Something went wrong" : err.message,
    },
  });
}
