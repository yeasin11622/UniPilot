import test, { after } from "node:test";
import assert from "node:assert/strict";
import { apiRequest, createTestUser, cleanupTestUsers, closeTestDatabase } from "./helpers/api.js";

const emails = [];
after(async () => {
  await cleanupTestUsers(emails);
  await closeTestDatabase();
});

test("Beta Testing: separate student accounts see only their own course data", async () => {
  const studentA = await createTestUser("Beta Student A");
  const studentB = await createTestUser("Beta Student B");
  emails.push(studentA.email, studentB.email);

  const course = await apiRequest("/api/courses", {
    method: "POST",
    token: studentA.token,
    body: { course_code: "BETA-301", course_name: "Private Student Course", description: "Belongs to student A" },
  });
  assert.equal(course.status, 201);

  const studentBList = await apiRequest("/api/courses", { token: studentB.token });
  assert.equal(studentBList.status, 200);
  assert.equal(studentBList.data.courses.some((item) => item.id === course.data.course.id), false);

  const studentBDirectAccess = await apiRequest(`/api/courses/${course.data.course.id}`, {
    token: studentB.token,
  });
  assert.equal(studentBDirectAccess.status, 404);

  const studentAList = await apiRequest("/api/courses", { token: studentA.token });
  assert.equal(studentAList.data.courses.some((item) => item.id === course.data.course.id), true);
});
