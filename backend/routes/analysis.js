import express from "express";
import { runAnalysisController, getAnalysisHistory, getSingleAnalysis } from "../controllers/analysisController.js";
import { protect } from "../middleware/auth.js";
import { analysisLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

router.use(protect);

router.post("/run", analysisLimiter, runAnalysisController);
router.get("/:projectId", getAnalysisHistory);
router.get("/single/:id", getSingleAnalysis);

export default router;
