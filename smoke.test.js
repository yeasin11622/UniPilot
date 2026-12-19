import test, { after } from "node:test";
import assert from "node:assert/strict";
import { apiRequest, closeTestDatabase } from "./helpers/api.js";

after(async () => closeTestDatabase());

test("Smoke Testing: UniPilot API health endpoint is available", async () => {
  const result = await apiRequest("/api/health");
  assert.equal(result.status, 200);
  assert.equal(result.data.status, "ok");
  assert.equal(result.data.service, "unipilot-api");
});

test("Smoke Testing: PostgreSQL database connection is available", async () => {
  const result = await apiRequest("/api/db-health");
  assert.equal(result.status, 200);
  assert.equal(result.data.status, "ok");
  assert.ok(result.data.database);
});

test("Smoke Testing: public AI Tutor model list loads", async () => {
  const result = await apiRequest("/api/ai/models");
  assert.equal(result.status, 200);
  assert.ok(Array.isArray(result.data.models));
  assert.ok(result.data.models.length > 0);
});
