import express from "express";
import multer from "multer";
import { PDFParse } from "pdf-parse";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import pool from "../db.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

const uploadDirectory = path.resolve("uploads");

fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },
    filename: (req, file, cb) => {
        cb(null, `${crypto.randomUUID()}.pdf`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 25 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (
            file.mimetype !== "application/pdf" ||
            path.extname(file.originalname).toLowerCase() !== ".pdf"
        ) {
            return cb(new Error("Only PDF files are allowed."));
        }

        cb(null, true);
    }
});

router.use(authenticateToken);

router.get("/", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, original_name, file_size, created_at
             FROM study_documents
             WHERE user_id = $1
             ORDER BY created_at DESC`,
            [req.user.id]
        );

        res.json({
            documents: result.rows
        });
    } catch (error) {
        console.error("Fetch documents error:", error.message);

        res.status(500).json({
            message: "Unable to retrieve uploaded documents."
        });
    }
});

router.post("/upload", upload.single("document"), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: "Please select a PDF file." });
    }

    try {
        const fileBuffer = fs.readFileSync(req.file.path);

const parser = new PDFParse({ data: fileBuffer });

let extractedText;

try {
    const parsed = await parser.getText();
    extractedText = parsed.text;
} finally {
    await parser.destroy();
}

if (!extractedText || !extractedText.trim()) {
    fs.unlinkSync(req.file.path);

    return res.status(400).json({
        message: "No readable text found in this PDF."
    });
}

const result = await pool.query(
    `INSERT INTO study_documents
    (user_id, original_name, stored_name, file_size, extracted_text)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, original_name, file_size, created_at`,
    [
        req.user.id,
        req.file.originalname,
        req.file.filename,
        req.file.size,
        extractedText
    ]
);

        res.status(201).json({
            message: "PDF uploaded successfully.",
            document: result.rows[0]
        });
    } catch (error) {
        fs.unlinkSync(req.file.path);
        console.error("Document upload error:", error.message);
        res.status(500).json({ message: "Unable to save uploaded document." });
    }
});

export default router;