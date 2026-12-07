import express from "express";
import { validate } from "../../middleware/validate.js";
import { startGameLimiter, interrogateLimiter } from "../../middleware/rate-limit.js";
import {
  idParams,
  searchBody,
  interrogateBody,
  accuseBody,
} from "./investigation.schemas.js";
import {
  startInvestigationController,
  getInvestigationController,
  searchRoomController,
  interrogateController,
  accuseController,
} from "./investigation.controller.js";

const router = express.Router();

// Each route is a middleware chain: limiter -> validation -> controller.
// If any step fails, the later steps never run.

router.post("/", startGameLimiter, startInvestigationController);

router.get("/:id", validate({ params: idParams }), getInvestigationController);

router.post(
  "/:id/search",
  validate({ params: idParams, body: searchBody }),
  searchRoomController
);

router.post(
  "/:id/interrogate",
  interrogateLimiter,
  validate({ params: idParams, body: interrogateBody }),
  interrogateController
);

router.post(
  "/:id/accuse",
  validate({ params: idParams, body: accuseBody }),
  accuseController
);

export default router;
