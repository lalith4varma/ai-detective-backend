import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import investigationRoutes from "./src/modules/investigations/investigation.routes.js";
import {
  notFoundHandler,
  errorHandler,
} from "./src/middleware/error-handler.js";
import { apiLimiter } from "./src/middleware/rate-limit.js";
import pool from "./src/config/database.js";

dotenv.config();

const app = express();

// On Render every request comes through ONE proxy. Trust exactly that one
// hop, so req.ip is the visitor's real IP (read from X-Forwarded-For) and
// the rate limiter counts each visitor separately. Not `true`: that would
// let a client fake its IP by sending its own X-Forwarded-For header.
app.set("trust proxy", 1);

// Security headers on every response (also removes "X-Powered-By: Express").
app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
  })
);

app.use(express.json());

// General limit for every /api route: 300 requests / 15 min per IP.
app.use("/api", apiLimiter);

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    service: "ai-detective-api",
  });
});

app.use("/api/investigations", investigationRoutes);

// These two must come AFTER all routes.
app.use(notFoundHandler); // no route matched
app.use(errorHandler); // any error from any route ends up here

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`AI Detective API running on port ${PORT}`);
});

// Render sends SIGTERM before it stops or replaces the server (Ctrl+C sends
// SIGINT). Stop taking new requests, let the ones in progress finish, then
// close the database pool and exit.
function shutdown(signal) {
  console.log(`${signal} received. Shutting down...`);

  server.close(async () => {
    await pool.end();
    console.log("Server and database pool closed.");
    process.exit(0);
  });

  // If a request hangs, don't wait forever.
  setTimeout(() => {
    console.error("Shutdown took too long. Forcing exit.");
    process.exit(1);
  }, 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));