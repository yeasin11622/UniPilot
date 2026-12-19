import test, { after } from "node:test";
import assert from "node:assert/strict";
import { apiRequest, createTestUser, cleanupTestUsers, closeTestDatabase } from "./helpers/api.js";

const emails = [];
after(async () => {
  await cleanupTestUsers(emails);
  await closeTestDatabase();
});

test("Regression Testing: protected features still block unauthenticated requests", async () => {
  for (const path of ["/api/courses", "/api/profile", "/api/study-planner", "/api/quizzes", "/api/study-sessions"]) {
    const result = await apiRequest(path);
    assert.equal(result.status, 401, `${path} should require authentication`);
  }
});

test("Regression Testing: course create, read, update and delete remain functional", async () => {
  const account = await createTestUser("Regression Test");
  emails.push(account.email);

  const created = await apiRequest("/api/courses", {
    method: "POST",
    token: account.token,
    body: { course_code: "REG-101", course_name: "Regression Testing", description: "Initial course" },
  });
  assert.equal(created.status, 201);
  const courseId = created.data.course.id;

  const listed = await apiRequest("/api/courses", { token: account.token });
  assert.ok(listed.data.courses.some((course) => course.id === courseId));

  const updated = await apiRequest(`/api/courses/${courseId}`, {
    method: "PUT",
    token: account.token,
    body: { course_code: "REG-101", course_name: "Updated Regression Testing", description: "Updated course" },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.course.course_name, "Updated Regression Testing");

  const deleted = await apiRequest(`/api/courses/${courseId}`, {
    method: "DELETE",
    token: account.token,
  });
  assert.equal(deleted.status, 200);
  assert.equal(deleted.data.success, true);
});
