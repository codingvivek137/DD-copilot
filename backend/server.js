import dotenv from "dotenv";
dotenv.config();

console.log("🔧 ENV CHECK —",
  "MONGODB_URI:", process.env.MONGODB_URI ? "✅ loaded" : "❌ missing",
  "| CLOUDINARY_CLOUD_NAME:", process.env.CLOUDINARY_CLOUD_NAME ? "✅ loaded" : "❌ missing",
  "| CLOUDINARY_API_KEY:", process.env.CLOUDINARY_API_KEY ? "✅ loaded" : "❌ missing",
  "| CLOUDINARY_API_SECRET:", process.env.CLOUDINARY_API_SECRET ? "✅ loaded" : "❌ missing"
);

import "express-async-errors";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { connectDB } from "./config/db.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { rateLimiter } from "./middleware/rateLimiter.js";

// Routes
import authRoutes from "./routes/auth.js";
import documentRoutes from "./routes/documents.js";
import analysisRoutes from "./routes/analysis.js";
import projectRoutes from "./routes/projects.js";

const app = express();
const PORT = process.env.PORT || 5000;

// ── Connect Database ──────────────────────────────────
connectDB();

// ── Global Middleware ─────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true,
}));
app.use(morgan("dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(rateLimiter);

// ── Health Check ──────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString(), version: "1.0.0" });
});

// ── API Routes ────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/analysis", analysisRoutes);

// ── 404 Handler ───────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ── Global Error Handler ──────────────────────────────
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`\n🚀 DD·COPILOT Backend running on http://localhost:${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV}`);
  console.log(`🔗 Client URL: ${process.env.CLIENT_URL}\n`);
});

export default app;