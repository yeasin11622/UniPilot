import express from "express";
import pool from "../db.js";

const router = express.Router();

// GET: Retrieve all courses
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, user_id, course_code, course_name,
              description, created_at
       FROM courses
       ORDER BY created_at DESC`
    );

    res.json({
      success: true,
      count: result.rows.length,
      courses: result.rows,
    });
  } catch (error) {
    console.error("Get courses error:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve courses",
    });
  }
});

// POST: Create a course
router.post("/", async (req, res) => {
  const { user_id, course_code, course_name, description } = req.body;

  if (!user_id || !course_code?.trim() || !course_name?.trim()) {
    return res.status(400).json({
      success: false,
      message: "user_id, course_code and course_name are required",
    });
  }

  try {
    const result = await pool.query(
      `INSERT INTO courses
       (user_id, course_code, course_name, description)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        user_id,
        course_code.trim(),
        course_name.trim(),
        description?.trim() || null,
      ]
    );

    res.status(201).json({
      success: true,
      course: result.rows[0],
    });
  } catch (error) {
    console.error("Create course error:", error.message);

    if (error.code === "23503") {
      return res.status(400).json({
        success: false,
        message: "The specified user does not exist",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to create course",
    });
  }
});

// GET: Retrieve one course
router.get("/:id", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM courses WHERE id = $1",
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    res.json({
      success: true,
      course: result.rows[0],
    });
  } catch (error) {
    console.error("Get course error:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve course",
    });
  }
});

// PUT: Update a course
router.put("/:id", async (req, res) => {
  const { user_id, course_code, course_name, description } = req.body;

  if (!user_id || !course_code?.trim() || !course_name?.trim()) {
    return res.status(400).json({
      success: false,
      message: "user_id, course_code and course_name are required",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE courses
       SET course_code = $1,
           course_name = $2,
           description = $3
       WHERE id = $4 AND user_id = $5
       RETURNING *`,
      [
        course_code.trim(),
        course_name.trim(),
        description?.trim() || null,
        req.params.id,
        user_id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    res.json({
      success: true,
      course: result.rows[0],
    });
  } catch (error) {
    console.error("Update course error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to update course",
    });
  }
});

// DELETE: Remove a course
router.delete("/:id", async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM courses WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    res.json({
      success: true,
      message: "Course deleted successfully",
    });
  } catch (error) {
    console.error("Delete course error:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to delete course",
    });
  }
});

export default router;