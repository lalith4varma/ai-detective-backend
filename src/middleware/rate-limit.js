import rateLimit from "express-rate-limit";

// Same JSON shape as our error handler, so the frontend handles it the same way.
const tooMany = (message) => ({ success: false, error: { message } });

const common = {
  standardHeaders: "draft-8", // RateLimit headers tell the client how many requests are left
  legacyHeaders: false, // don't send the old X-RateLimit-* headers
};

// All API routes: 300 requests per 15 minutes per IP address.
// (A full game is roughly 30-60 requests, so this leaves plenty of room.)
export const apiLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 300,
  message: tooMany("Too many requests, please try again later."),
});

// Starting a game writes ~18 rows, so it gets a stricter limit:
// 5 per minute per IP address.
export const startGameLimiter = rateLimit({
  ...common,
  windowMs: 60 * 1000,
  limit: 5,
  message: tooMany("You're starting new cases too quickly. Wait a minute."),
});

// Questions to suspects: 30 per minute. This will matter even more once
// each question costs money (AI).
export const interrogateLimiter = rateLimit({
  ...common,
  windowMs: 60 * 1000,
  limit: 30,
  message: tooMany("You're asking questions too quickly. Wait a moment."),
});
