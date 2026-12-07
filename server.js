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

dotenv.config();

const app = express();

// Security headers on every response (also removes "X-Powered-By: Express").
app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
  })
);

app.use(express.json());

// General limit for every /api route: 100 requests / 15 min per IP.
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

app.listen(PORT, () => {
  console.log(`AI Detective API running on port ${PORT}`);
});