import express from "express";
import pool from "../db.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// Protect all Study Planner routes
router.use(authenticateToken);

// GET: Retrieve the logged-in student's tasks
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, title, subject, scheduled_for, priority, status
       FROM study_tasks
       WHERE user_id = $1
       ORDER BY scheduled_for ASC`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Fetch study tasks error:", error.message);
    res.status(500).json({ message: "Unable to load study tasks." });
  }
});

// POST: Create a new study task
router.post("/", async (req, res) => {
  try {
    const { title, subject, dueDate, priority } = req.body;

    if (!title?.trim() || !subject?.trim() || !dueDate) {
      return res.status(400).json({
        message: "Title, subject and due date are required.",
      });
    }

    const allowedPriorities = ["Low", "Medium", "High"];

    if (!allowedPriorities.includes(priority)) {
      return res.status(400).json({
        message: "Invalid priority.",
      });
    }

    const result = await pool.query(
      `INSERT INTO study_tasks
       (user_id, title, subject, scheduled_for, priority, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING id, title, subject, scheduled_for, priority, status`,
      [
        req.user.id,
        title.trim(),
        subject.trim(),
        dueDate,
        priority.toLowerCase(),
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Create study task error:", error.message);
    res.status(500).json({ message: "Unable to create study task." });
  }
});

// PATCH: Update task completion status
router.patch("/:id", async (req, res) => {
  try {
    const { status } = req.body;

    if (!["pending", "completed"].includes(status)) {
      return res.status(400).json({
        message: "Invalid task status.",
      });
    }

    const result = await pool.query(
      `UPDATE study_tasks
       SET status = $1
       WHERE id = $2 AND user_id = $3
       RETURNING id, title, subject, scheduled_for, priority, status`,
      [status, req.params.id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Task not found." });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Update study task error:", error.message);
    res.status(500).json({ message: "Unable to update study task." });
  }
});

// DELETE: Delete a task belonging to the logged-in student
router.delete("/:id", async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM study_tasks
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [req.params.id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Task not found." });
    }

    res.json({ message: "Study task deleted successfully." });
  } catch (error) {
    console.error("Delete study task error:", error.message);
    res.status(500).json({ message: "Unable to delete study task." });
  }
});

export default router;