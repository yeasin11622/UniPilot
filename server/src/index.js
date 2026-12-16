import "dotenv/config";
import express from "express";
import cors from "cors";
import pool from "./db.js";
import coursesRouter from "./routes/courses.js";
import authRouter from "./routes/auth.js";
import aiRouter from "./routes/ai.js"
import profileRouter from "./routes/profile.js";
import studyPlannerRouter from "./routes/studyPlanner.js";
import quizzesRouter from "./routes/quizzes.js";
import studySessionsRouter from "./routes/studySessions.js";
import documentsRouter from "./routes/documents.js";

const app = express();
const port = Number(process.env.PORT || 5000);

// Allow local development and deployed frontend
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  process.env.CLIENT_ORIGIN,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
  })
);

app.use(express.json({ limit: "1mb" }));

// API routes
app.use("/api/auth", authRouter);
app.use("/api/courses", coursesRouter);
app.use("/api/ai", aiRouter);
app.use("/api/profile", profileRouter);
app.use("/api/study-planner", studyPlannerRouter);
app.use("/api/quizzes", quizzesRouter);
app.use("/api/study-sessions", studySessionsRouter);
app.use("/api/documents", documentsRouter);

// Basic API health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "unipilot-api",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// PostgreSQL connection health check
app.get("/api/db-health", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT NOW() AS server_time, current_database() AS database_name"
    );

    res.json({
      status: "ok",
      message: "PostgreSQL connected successfully",
      database: result.rows[0].database_name,
      serverTime: result.rows[0].server_time,
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);

    res.status(500).json({
      status: "error",
      message: "Database connection failed",
    });
  }
});

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: "Route not found",
    path: req.path,
  });
});

// Start server after configuring all middleware and routes
app.listen(port, () => {
  console.log(`UniPilot API listening on port ${port}`);
});