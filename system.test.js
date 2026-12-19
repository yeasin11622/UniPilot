import test, { after } from "node:test";
import assert from "node:assert/strict";
import { apiRequest, createTestUser, cleanupTestUsers, closeTestDatabase } from "./helpers/api.js";

const emails = [];
after(async () => {
  await cleanupTestUsers(emails);
  await closeTestDatabase();
});

test("System Testing: complete UniPilot student workflow works end to end", async () => {
  const health = await apiRequest("/api/health");
  assert.equal(health.status, 200);

  const account = await createTestUser("System Test Student");
  emails.push(account.email);

  const course = await apiRequest("/api/courses", {
    method: "POST",
    token: account.token,
    body: { course_code: "SYS-401", course_name: "System Testing", description: "End-to-end course" },
  });
  assert.equal(course.status, 201);

  const task = await apiRequest("/api/study-planner", {
    method: "POST",
    token: account.token,
    body: {
      title: "Complete UniPilot workflow",
      subject: "Software Engineering",
      dueDate: new Date(Date.now() + 86400000).toISOString(),
      priority: "Medium",
    },
  });
  assert.equal(task.status, 201);

  const session = await apiRequest("/api/study-sessions/start", {
    method: "POST",
    token: account.token,
    body: { title: "System Test Study Session" },
  });
  assert.equal(session.status, 201);
  const stoppedSession = await apiRequest(`/api/study-sessions/${session.data.id}/stop`, {
    method: "PATCH",
    token: account.token,
  });
  assert.equal(stoppedSession.status, 200);
  assert.ok(stoppedSession.data.ended_at);

  const quiz = await apiRequest("/api/quizzes", {
    method: "POST",
    token: account.token,
    body: {
      title: "System Test Quiz",
      subject: "Software Engineering",
      topic: "Testing",
      questions: [{
        question_text: "Which technique tests the complete integrated application?",
        option_a: "Unit testing",
        option_b: "System testing",
        option_c: "Code review",
        option_d: "Formatting",
        correct_answer: "B",
        explanation: "System testing evaluates the complete integrated system.",
        topic: "Testing",
      }],
    },
  });
  assert.equal(quiz.status, 201);

  const questions = await apiRequest(`/api/quizzes/${quiz.data.quiz.id}/questions`, {
    token: account.token,
  });
  assert.equal(questions.status, 200);
  assert.equal(questions.data.questions.length, 1);
  assert.ok(!("correct_answer" in questions.data.questions[0]));

  const submission = await apiRequest(`/api/quizzes/${quiz.data.quiz.id}/attempts`, {
    method: "POST",
    token: account.token,
    body: { answers: [{ question_id: questions.data.questions[0].id, selected_answer: "B" }] },
  });
  assert.equal(submission.status, 201);
  assert.equal(submission.data.percentage, 100);
  assert.equal(submission.data.attempt.score, 1);
});
