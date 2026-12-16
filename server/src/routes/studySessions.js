import express from "express";
import pool from "../db.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticateToken);

// Get all study sessions
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, title, started_at, ended_at, duration_seconds
             FROM study_sessions
             WHERE user_id = $1
             ORDER BY started_at DESC`,
            [req.user.id]
        );

        res.json(result.rows);
    } catch (error) {
        console.error("Get study sessions error:", error);
        res.status(500).json({ message: "Failed to load study sessions." });
    }
});

// Start a study session
router.post("/start", async (req, res) => {
    try {
        const title = req.body.title?.trim() || "Study Session";

        if (title.length > 180) {
            return res.status(400).json({
                message: "Session title must be 180 characters or fewer."
            });
        }

        const activeSession = await pool.query(
            `SELECT id FROM study_sessions
             WHERE user_id = $1 AND ended_at IS NULL
             LIMIT 1`,
            [req.user.id]
        );

        if (activeSession.rows.length > 0) {
            return res.status(409).json({
                message: "You already have an active study session."
            });
        }

        const result = await pool.query(
            `INSERT INTO study_sessions (user_id, title)
             VALUES ($1, $2)
             RETURNING id, title, started_at, ended_at, duration_seconds`,
            [req.user.id, title]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error("Start study session error:", error);
        res.status(500).json({ message: "Failed to start study session." });
    }
});

// Stop an active study session
router.patch("/:id/stop", async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE study_sessions
             SET ended_at = NOW(),
                 duration_seconds = GREATEST(
                     0,
                     FLOOR(EXTRACT(EPOCH FROM (NOW() - started_at)))::INTEGER
                 )
             WHERE id = $1
               AND user_id = $2
               AND ended_at IS NULL
             RETURNING id, title, started_at, ended_at, duration_seconds`,
            [req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Active study session not found."
            });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error("Stop study session error:", error);
        res.status(500).json({ message: "Failed to stop study session." });
    }
});

export default router;