import test, { after } from "node:test";
import assert from "node:assert/strict";
import { apiRequest, createTestUser, cleanupTestUsers, closeTestDatabase } from "./helpers/api.js";

const emails = [];
after(async () => {
  await cleanupTestUsers(emails);
  await closeTestDatabase();
});

test("Alpha Testing: internal validation checks reject incomplete or invalid data", async () => {
  const missingRegistration = await apiRequest("/api/auth/register", {
    method: "POST",
    body: { full_name: "", email: "", password: "" },
  });
  assert.equal(missingRegistration.status, 400);

  const shortPassword = await apiRequest("/api/auth/register", {
    method: "POST",
    body: { full_name: "Alpha Student", email: "alpha-short-password@example.com", password: "123" },
  });
  assert.equal(shortPassword.status, 400);

  const account = await createTestUser("Alpha QA");
  emails.push(account.email);

  const invalidCourse = await apiRequest("/api/courses", {
    method: "POST",
    token: account.token,
    body: { course_code: "", course_name: "" },
  });
  assert.equal(invalidCourse.status, 400);

  const invalidTask = await apiRequest("/api/study-planner", {
    method: "POST",
    token: account.token,
    body: { title: "Task", subject: "Testing", dueDate: new Date().toISOString(), priority: "Urgent" },
  });
  assert.equal(invalidTask.status, 400);

  const longSessionTitle = await apiRequest("/api/study-sessions/start", {
    method: "POST",
    token: account.token,
    body: { title: "S".repeat(181) },
  });
  assert.equal(longSessionTitle.status, 400);
});
