import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Neon closes idle connections on its side. Without this listener, that
// error is "unhandled" and Node crashes the whole server.
pool.on("error", (err) => {
  console.error("Unexpected database error on an idle connection:", err.message);
});

export default pool;

