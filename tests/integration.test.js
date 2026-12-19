import test, { after } from "node:test";
import assert from "node:assert/strict";
import { apiRequest, createTestUser, cleanupTestUsers, closeTestDatabase } from "./helpers/api.js";

const emails = [];
after(async () => {
  await cleanupTestUsers(emails);
  await closeTestDatabase();
});

test("Integration Testing: registration, login and profile work together", async () => {
  const account = await createTestUser("Integration Test");
  emails.push(account.email);

  assert.ok(account.token);
  assert.equal(account.user.email, account.email);

  const login = await apiRequest("/api/auth/login", {
    method: "POST",
    body: { email: account.email, password: "UniPilotTest@123" },
  });
  assert.equal(login.status, 200);
  assert.equal(login.data.success, true);
  assert.ok(login.data.token);
  assert.ok(!("password_hash" in login.data.user));

  const profile = await apiRequest("/api/profile", { token: login.data.token });
  assert.equal(profile.status, 200);
  assert.equal(profile.data.user.email, account.email);

  const update = await apiRequest("/api/profile", {
    method: "PUT",
    token: login.data.token,
    body: {
      full_name: "Updated Integration Student",
      university: "Updated University",
      department: "Software Engineering",
      academic_semester: "Spring 2027",
    },
  });
  assert.equal(update.status, 200);
  assert.equal(update.data.user.full_name, "Updated Integration Student");
});
