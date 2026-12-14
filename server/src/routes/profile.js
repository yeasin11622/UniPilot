import express from "express";
import pool from "../db.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// Protect all profile routes
router.use(authenticateToken);

// GET logged-in student's profile
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email, university,
              department, academic_semester, created_at
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    res.json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Profile fetch error:", error);
    res.status(500).json({
      success: false,
      message: "Could not load profile",
    });
  }
});

// UPDATE logged-in student's profile
router.put("/", async (req, res) => {
  try {
    const {
      full_name,
      university,
      department,
      academic_semester,
    } = req.body;

    if (!full_name || !full_name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Full name is required",
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET full_name = $1,
           university = $2,
           department = $3,
           academic_semester = $4,
           updated_at = NOW()
       WHERE id = $5
       RETURNING id, full_name, email, university,
                 department, academic_semester, created_at`,
      [
        full_name.trim(),
        university?.trim() || null,
        department?.trim() || null,
        academic_semester?.trim() || null,
        req.user.id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    res.json({
      success: true,
      message: "Profile updated successfully",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).json({
      success: false,
      message: "Could not update profile",
    });
  }
});

export default router;