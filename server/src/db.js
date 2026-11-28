import pg from "pg";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

const envPath = fileURLToPath(
  new URL("../../.env", import.meta.url)
);

// Explicitly load .env from the UniPilot root folder
const envResult = dotenv.config({ path: envPath });

if (envResult.error) {
  console.error("Could not load UniPilot root .env file:", envResult.error.message);
}

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL error:", error.message);
});

export default pool;