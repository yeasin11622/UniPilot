import test, { after } from "node:test";
import assert from "node:assert/strict";
import { apiRequest, createTestUser, cleanupTestUsers, closeTestDatabase } from "./helpers/api.js";

const emails = [];
after(async () => {
  await cleanupTestUsers(emails);
  await closeTestDatabase();
});

test("User Acceptance Testing: student can organize a course and study task", async () => {
  const account = await createTestUser("UAT Student");
  emails.push(account.email);

  const course = await apiRequest("/api/courses", {
    method: "POST",
    token: account.token,
    body: { course_code: "UAT-201", course_name: "User Acceptance Testing", description: "Student course" },
  });
  assert.equal(course.status, 201);
  assert.equal(course.data.course.course_name, "User Acceptance Testing");

  const task = await apiRequest("/api/study-planner", {
    method: "POST",
    token: account.token,
    body: {
      title: "Prepare for the test",
      subject: "Software Engineering",
      dueDate: new Date(Date.now() + 86400000).toISOString(),
      priority: "High",
    },
  });
  assert.equal(task.status, 201);
  assert.equal(task.data.title, "Prepare for the test");
  assert.equal(task.data.status, "pending");

  const completed = await apiRequest(`/api/study-planner/${task.data.id}`, {
    method: "PATCH",
    token: account.token,
    body: { status: "completed" },
  });
  assert.equal(completed.status, 200);
  assert.equal(completed.data.status, "completed");
});
