import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

process.env.JWT_SECRET ||= "unipilot-unit-test-secret";
const { authenticateToken } = await import("../server/src/middleware/auth.js");

function mockResponse() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    },
  };
}

test("Unit Testing: authentication middleware rejects a missing token", () => {
  const req = { headers: {} };
  const res = mockResponse();
  let nextCalled = false;

  authenticateToken(req, res, () => { nextCalled = true; });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(nextCalled, false);
});

test("Unit Testing: authentication middleware rejects an invalid token", () => {
  const req = { headers: { authorization: "Bearer not-a-valid-token" } };
  const res = mockResponse();
  let nextCalled = false;

  authenticateToken(req, res, () => { nextCalled = true; });

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.success, false);
  assert.equal(nextCalled, false);
});

test("Unit Testing: authentication middleware accepts a valid token", () => {
  const payload = { id: "test-user-id", email: "student@example.com" };
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const header = encode({ alg: "HS256", typ: "JWT" });
  const body = encode({ ...payload, exp: Math.floor(Date.now() / 1000) + 60 });
  const unsignedToken = `${header}.${body}`;
  const signature = createHmac("sha256", process.env.JWT_SECRET)
    .update(unsignedToken)
    .digest("base64url");
  const token = `${unsignedToken}.${signature}`;
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = mockResponse();
  let nextCalled = false;

  authenticateToken(req, res, () => { nextCalled = true; });

  assert.equal(nextCalled, true);
  assert.equal(req.user.id, payload.id);
  assert.equal(req.user.email, payload.email);
});
