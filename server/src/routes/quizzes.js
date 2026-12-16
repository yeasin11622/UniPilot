import express from "express";

import pool from "../db.js";
import { authenticateToken } from "../middleware/auth.js";
import { aiConfigured, generateValidatedAnswer } from "../gemini.js";

const router = express.Router();

router.use(authenticateToken);

// GET: List quizzes belonging to the logged-in student
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT q.id, q.title, q.subject, q.topic, q.created_at,
              COUNT(qq.id)::int AS question_count
       FROM quizzes q
       LEFT JOIN quiz_questions qq ON qq.quiz_id = q.id
       WHERE q.user_id = $1
       GROUP BY q.id
       ORDER BY q.created_at DESC`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Load quizzes error:", error.message);
    res.status(500).json({ message: "Unable to load quizzes." });
  }
});

// POST: Create a quiz with questions
router.post("/", async (req, res) => {
  const client = await pool.connect();

  try {
    const { title, subject, topic, questions } = req.body;

    if (
      !title?.trim() ||
      !subject?.trim() ||
      !Array.isArray(questions) ||
      questions.length === 0
    ) {
      return res.status(400).json({
        message: "Title, subject and at least one question are required.",
      });
    }

    const validQuestions = questions.every((question) =>
      question.question_text?.trim() &&
      question.option_a?.trim() &&
      question.option_b?.trim() &&
      question.option_c?.trim() &&
      question.option_d?.trim() &&
      ["A", "B", "C", "D"].includes(question.correct_answer)
    );

    if (!validQuestions) {
      return res.status(400).json({
        message: "One or more questions have invalid details.",
      });
    }

    await client.query("BEGIN");

    const quizResult = await client.query(
      `INSERT INTO quizzes (user_id, title, subject, topic)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, subject, topic`,
      [req.user.id, title.trim(), subject.trim(), topic?.trim() || null]
    );

    const quiz = quizResult.rows[0];

    for (let index = 0; index < questions.length; index++) {
      const question = questions[index];

      await client.query(
        `INSERT INTO quiz_questions
         (quiz_id, question_text, option_a, option_b, option_c,
          option_d, correct_answer, explanation, topic, question_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          quiz.id,
          question.question_text.trim(),
          question.option_a.trim(),
          question.option_b.trim(),
          question.option_c.trim(),
          question.option_d.trim(),
          question.correct_answer,
          question.explanation || null,
          question.topic || topic || null,
          index + 1,
        ]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      message: "Quiz created successfully.",
      quiz,
      question_count: questions.length,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Create quiz error:", error.message);
    res.status(500).json({ message: "Unable to create quiz." });
  } finally {
    client.release();
  }
});

// GET: Load quiz questions without revealing correct answers
router.get("/:id/questions", async (req, res) => {
  try {
    const quiz = await pool.query(
      "SELECT id, title, subject FROM quizzes WHERE id = $1 AND user_id = $2",
      [req.params.id, req.user.id]
    );

    if (quiz.rowCount === 0) {
      return res.status(404).json({ message: "Quiz not found." });
    }

    const questions = await pool.query(
      `SELECT id, question_text, option_a, option_b,
              option_c, option_d, topic, question_order
       FROM quiz_questions
       WHERE quiz_id = $1
       ORDER BY question_order ASC`,
      [req.params.id]
    );

    res.json({ quiz: quiz.rows[0], questions: questions.rows });
  } catch (error) {
    console.error("Load quiz questions error:", error.message);
    res.status(500).json({ message: "Unable to load questions." });
  }
});

// POST: Submit answers and calculate score on the server
router.post("/:id/attempts", async (req, res) => {
  const client = await pool.connect();

  try {
    const { answers } = req.body;

    if (!Array.isArray(answers)) {
      return res.status(400).json({
        message: "Answers must be provided as an array.",
      });
    }

    await client.query("BEGIN");

    const quizResult = await client.query(
      "SELECT id FROM quizzes WHERE id = $1 AND user_id = $2",
      [req.params.id, req.user.id]
    );

    if (quizResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Quiz not found." });
    }

    const questionResult = await client.query(
      `SELECT id, question_text, option_a, option_b, option_c,
              option_d, correct_answer, explanation, topic
       FROM quiz_questions
       WHERE quiz_id = $1`,
      [req.params.id]
    );

    const questions = questionResult.rows;

    if (
      questions.length === 0 ||
      answers.length !== questions.length
    ) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "Please submit an answer for every question.",
      });
    }

    const answerMap = new Map();

    for (const answer of answers) {
      if (
        !answer ||
        typeof answer.question_id !== "string" ||
        !["A", "B", "C", "D"].includes(answer.selected_answer) ||
        answerMap.has(answer.question_id)
      ) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          message: "Invalid or duplicate answer.",
        });
      }

      answerMap.set(answer.question_id, answer.selected_answer);
    }

    if (questions.some((question) => !answerMap.has(question.id))) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "Answers do not match this quiz.",
      });
    }

    let score = 0;

    const review = questions.map((question) => {
      const selected = answerMap.get(question.id);
      const correct = selected === question.correct_answer;

      if (correct) score++;

      return {
        question_id: question.id,
        question_text: question.question_text,
        selected_answer: selected,
        correct_answer: question.correct_answer,
        is_correct: correct,
        explanation: question.explanation,
        topic: question.topic,
      };
    });

    const attemptResult = await client.query(
      `INSERT INTO quiz_attempts
       (quiz_id, user_id, score, total_questions)
       VALUES ($1, $2, $3, $4)
       RETURNING id, score, total_questions, completed_at`,
      [req.params.id, req.user.id, score, questions.length]
    );

    const attempt = attemptResult.rows[0];

    for (const item of review) {
      await client.query(
        `INSERT INTO quiz_answers
         (attempt_id, question_id, selected_answer, is_correct)
         VALUES ($1, $2, $3, $4)`,
        [
          attempt.id,
          item.question_id,
          item.selected_answer,
          item.is_correct,
        ]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      message: "Quiz submitted successfully.",
      attempt,
      percentage: Math.round((score / questions.length) * 100),
      review,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Submit quiz error:", error.message);
    res.status(500).json({ message: "Unable to submit quiz." });
  } finally {
    client.release();
  }
});

// GET: View the logged-in student's quiz history
router.get("/history/all", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.id, a.quiz_id, q.title, q.subject,
              a.score, a.total_questions, a.completed_at
       FROM quiz_attempts a
       JOIN quizzes q ON q.id = a.quiz_id
       WHERE a.user_id = $1
       ORDER BY a.completed_at DESC`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Quiz history error:", error.message);
    res.status(500).json({ message: "Unable to load quiz history." });
  }
});

router.post("/generate-from-document", async (req, res) => {
  let client;
  let transactionStarted = false;
  let heartbeat;

  try {
    const {
      documentId,
      title,
      subject,
      topic,
      questionCount = 10,
    } = req.body;

    if (!aiConfigured()) {
      return res.status(503).json({
        message: "Gemini API key is not configured.",
      });
    }

    if (
      typeof documentId !== "string" ||
      !/^[0-9a-f-]{36}$/i.test(documentId)
    ) {
      return res.status(400).json({
        message: "Please select a valid PDF document.",
      });
    }

    if (
      !Number.isInteger(questionCount) ||
      questionCount < 5 ||
      questionCount > 20
    ) {
      return res.status(400).json({
        message: "Choose between 5 and 20 questions.",
      });
    }

    const documentResult = await pool.query(
      `SELECT original_name, extracted_text
       FROM study_documents
       WHERE id = $1 AND user_id = $2`,
      [documentId, req.user.id]
    );

    if (documentResult.rowCount === 0) {
      return res.status(404).json({
        message: "Selected PDF was not found.",
      });
    }

    const document = documentResult.rows[0];

    const prompt = `
You are UniPilot, a university examination question generator.

Create exactly ${questionCount} multiple-choice questions
based only on the following PDF content.

Topic: ${topic || "General"}
Subject: ${subject || "General"}

Requirements:
- Each question must have four options.
- Options must be labeled A, B, C, and D.
- Only one option must be correct.
- Include the correct answer.
- Include a short educational explanation.
- Avoid duplicate questions.
- Do not invent information outside the PDF.

Return ONLY valid JSON in this exact format:
{
  "questions": [
    {
      "question_text": "Question here",
      "option_a": "Option A",
      "option_b": "Option B",
      "option_c": "Option C",
      "option_d": "Option D",
      "correct_answer": "A",
      "explanation": "Explanation here"
    }
  ]
}

PDF content:
${document.extracted_text.slice(0, 80000)}
`;

    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("X-Accel-Buffering", "no");

    // Long quiz generations sit silent for tens of seconds, which the
    // Railway proxy treats as a dead app. Flush whitespace to keep the
    // connection alive — leading whitespace is valid JSON, so the
    // client still parses the final body.
    heartbeat = setInterval(() => res.write(" "), 4000);

    // Models drift on exact counts and wrap JSON in prose, so every
    // response is parsed defensively and the chain retries the next
    // model until one returns usable questions.
    const questions = await generateValidatedAnswer(prompt, {
      timeoutMs: 90000,
      validate: (rawText) => {
        const cleaned = rawText.replace(/```(?:json)?/gi, "").trim();

        const start = cleaned.indexOf("{");
        const end = cleaned.lastIndexOf("}");

        if (start === -1 || end <= start) {
          throw new Error("No JSON object found in the AI response.");
        }

        const parsed = JSON.parse(cleaned.slice(start, end + 1));

        const candidates = Array.isArray(parsed.questions)
          ? parsed.questions
          : [];

        const usable = candidates
          .map((q) => ({
            question_text: q.question_text?.trim(),
            option_a: q.option_a?.trim(),
            option_b: q.option_b?.trim(),
            option_c: q.option_c?.trim(),
            option_d: q.option_d?.trim(),
            correct_answer: String(q.correct_answer ?? "")
              .trim()
              .toUpperCase(),
            explanation: q.explanation?.trim() || null,
          }))
          .filter(
            (q) =>
              q.question_text &&
              q.option_a &&
              q.option_b &&
              q.option_c &&
              q.option_d &&
              ["A", "B", "C", "D"].includes(q.correct_answer)
          );

        if (usable.length === 0) {
          throw new Error("No usable questions in the AI response.");
        }

        return usable.slice(0, questionCount);
      },
    });

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const quizResult = await client.query(
      `INSERT INTO quizzes (user_id, title, subject, topic)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, subject, topic`,
      [
        req.user.id,
        title?.trim() || `${document.original_name} - AI Quiz`,
        subject?.trim() || "PDF Practice",
        topic?.trim() || null,
      ]
    );

    const quiz = quizResult.rows[0];

    for (let index = 0; index < questions.length; index++) {
      const q = questions[index];

      await client.query(
        `INSERT INTO quiz_questions
         (quiz_id, question_text, option_a, option_b,
          option_c, option_d, correct_answer,
          explanation, topic, question_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          quiz.id,
          q.question_text.trim(),
          q.option_a.trim(),
          q.option_b.trim(),
          q.option_c.trim(),
          q.option_d.trim(),
          q.correct_answer,
          q.explanation || null,
          topic || null,
          index + 1,
        ]
      );
    }

    await client.query("COMMIT");
    transactionStarted = false;

    clearInterval(heartbeat);

    res.statusCode = 201;
    return res.end(
      JSON.stringify({
        message: "AI quiz generated successfully.",
        quiz,
        question_count: questions.length,
      })
    );

  } catch (error) {
    if (heartbeat) clearInterval(heartbeat);

    if (client && transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("AI quiz generation error:", error.message);

    if (res.headersSent) {
      res.statusCode = 500;
      return res.end(
        JSON.stringify({
          message: "Unable to generate the AI quiz. Please try again.",
        })
      );
    }

    return res.status(500).json({
      message: "Unable to generate the AI quiz. Please try again.",
    });

  } finally {
    if (client) client.release();
  }
});

router.post("/demo-from-document", async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const { documentId } = req.body;

    if (
      typeof documentId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(documentId)
    ) {
      return res.status(400).json({
        message: "Please select a valid PDF document.",
      });
    }

    // Verify that this PDF belongs to the logged-in student.
    const documentResult = await pool.query(
      `SELECT id, original_name
       FROM study_documents
       WHERE id = $1 AND user_id = $2`,
      [documentId, req.user.id]
    );

    if (documentResult.rowCount === 0) {
      return res.status(404).json({
        message: "PDF document not found.",
      });
    }

    const document = documentResult.rows[0];

    // Clearly labeled sample questions for testing.
    // These questions are NOT generated from the PDF.
    const questions = [
      {
        question_text: "What is the main purpose of reviewing lecture notes?",
        option_a: "To improve understanding and memory",
        option_b: "To avoid attending classes",
        option_c: "To memorize without understanding",
        option_d: "To replace all practical work",
        correct_answer: "A",
        explanation: "Reviewing notes helps reinforce learning and understanding.",
      },
      {
        question_text: "Which approach is best when learning a difficult topic?",
        option_a: "Ignore the topic",
        option_b: "Break it into smaller concepts",
        option_c: "Skip all examples",
        option_d: "Study everything at once",
        correct_answer: "B",
        explanation: "Breaking complex topics into smaller parts makes learning easier.",
      },
      {
        question_text: "Why are practice questions useful?",
        option_a: "They replace every textbook",
        option_b: "They guarantee full marks",
        option_c: "They help evaluate understanding",
        option_d: "They eliminate the need to study",
        correct_answer: "C",
        explanation: "Practice questions help identify strengths and knowledge gaps.",
      },
      {
        question_text: "What should a student do after making a mistake?",
        option_a: "Ignore the mistake",
        option_b: "Stop studying",
        option_c: "Memorize the wrong answer",
        option_d: "Review the mistake and understand the correction",
        correct_answer: "D",
        explanation: "Reviewing mistakes helps students learn from them.",
      },
      {
        question_text: "Which is a good study habit?",
        option_a: "Following a regular study schedule",
        option_b: "Studying only before an exam",
        option_c: "Avoiding revision",
        option_d: "Ignoring difficult subjects",
        correct_answer: "A",
        explanation: "A regular study schedule supports consistent learning.",
      },
    ];

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const quizResult = await client.query(
      `INSERT INTO quizzes (user_id, title, subject, topic)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, subject, topic`,
      [
        req.user.id,
        `${document.original_name} - Demo Quiz`,
        "Demo Mode",
        "Sample Questions",
      ]
    );

    const quiz = quizResult.rows[0];

    for (let index = 0; index < questions.length; index++) {
      const q = questions[index];

      await client.query(
        `INSERT INTO quiz_questions
         (quiz_id, question_text, option_a, option_b,
          option_c, option_d, correct_answer,
          explanation, topic, question_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          quiz.id,
          q.question_text,
          q.option_a,
          q.option_b,
          q.option_c,
          q.option_d,
          q.correct_answer,
          q.explanation,
          "Demo Mode",
          index + 1,
        ]
      );
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(201).json({
      message: "Demo quiz created successfully.",
      mode: "demo",
      quiz,
      question_count: questions.length,
    });

  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("Demo quiz error:", error.message);

    return res.status(500).json({
      message: "Unable to create demo quiz.",
    });

  } finally {
    if (client) client.release();
  }
});

export default router;