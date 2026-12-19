import { randomUUID } from "node:crypto";
import pool from "../../server/src/db.js";

export const API_BASE_URL = process.env.API_BASE_URL || "http://127.0.0.1:5000";
export const TEST_PASSWORD = "UniPilotTest@123";

export async function apiRequest(path, options = {}) {
  const headers = { Accept: "application/json" };

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  return { status: response.status, data };
}

export async function createTestUser(label = "Student") {
  const email = `unipilot-${label.toLowerCase().replace(/[^a-z0-9]/g, "-")}-${randomUUID()}@example.com`;
  const result = await apiRequest("/api/auth/register", {
    method: "POST",
    body: {
      full_name: `UniPilot ${label}`,
      email,
      password: TEST_PASSWORD,
      university: "Test University",
      department: "Computer Science",
      academic_semester: "Fall 2026",
    },
  });

  if (result.status !== 201 || !result.data.token) {
    throw new Error(`Test account registration failed (${result.status}): ${JSON.stringify(result.data)}`);
  }

  return { email, token: result.data.token, user: result.data.user };
}

export async function cleanupTestUsers(emails = []) {
  for (const email of emails.filter(Boolean)) {
    await pool.query("DELETE FROM users WHERE email = $1", [email]);
  }
}

export async function closeTestDatabase() {
  await pool.end();
}
