import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import pool from "./database.js";
import { withTransaction } from "./transaction.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const migrationsPath = path.join(__dirname, "../../migrations");

try {
  // On a brand-new database (e.g. production) this table doesn't exist yet.
  // IF NOT EXISTS makes this a no-op when it's already there.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      migration_name TEXT NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const files = await fs.readdir(migrationsPath);

  // Files are named 001_..., 002_..., so sorting = running in order.
  const migrations = files
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const migration of migrations) {
    const result = await pool.query(
      "SELECT 1 FROM schema_migrations WHERE migration_name = $1",
      [migration]
    );

    if (result.rowCount > 0) {
      console.log(`Skipping ${migration} - already applied.`);
      continue;
    }

    const sql = await fs.readFile(path.join(migrationsPath, migration), "utf8");

    // The SQL and the "mark as applied" row are saved together or not at all,
    // using the same helper as case creation (one client = a real transaction).
    await withTransaction(async (client) => {
      await client.query(sql);
      await client.query(
        "INSERT INTO schema_migrations (migration_name) VALUES ($1)",
        [migration]
      );
    });

    console.log(`Applied ${migration}`);
  }

  console.log("Migration process completed.");
} catch (error) {
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
