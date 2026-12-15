import { Router } from "express";
import { GoogleGenAI } from "@google/genai";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.use(authenticateToken);

const apiKey = process.env.GEMINI_API_KEY;

const ai = apiKey
  ? new GoogleGenAI({ apiKey })
  : null;

router.post("/chat", async (req, res) => {
  try {
    const message = ( req.body.message ?? req.body.message ?? "" ).trim();

    if (!message) {
      return res.status(400).json({
        success: false,
        message: "Please enter a question.",
      });
    }

    if (!ai) {
      return res.status(503).json({
        success: false,
        message: "Gemini API key is not configured.",
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are UniPilot AI, a friendly university study tutor.
Explain concepts clearly using simple language and examples.
Help students understand topics step by step.

Student question: ${message}`,
    });

    const answer = response.text;

    if (!answer) {
      throw new Error("Gemini returned an empty response.");
    }

    return res.json({
      success: true,
      answer,
    });

  } catch (error) {
    console.error("Gemini API error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to generate an answer. Please try again.",
    });
  }
});

export default router;