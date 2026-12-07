import pool from "./database.js";

// Runs `work` inside a database transaction: either EVERY query succeeds
// (COMMIT), or NONE of them are saved (ROLLBACK).
//
// Why pool.connect()? The pool holds several connections, and each
// pool.query() may use a different one. A transaction only works when all
// its queries run on the SAME connection, so we check out one client and
// hand it to `work`, which must pass it to every query.
//
// Usage:
//   const result = await withTransaction(async (client) => {
//     await someRepository.insert(data, client);
//     return something;
//   });
export async function withTransaction(work) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    // Always return the connection to the pool, success or failure.
    // Forgetting this "leaks" connections until the pool runs out.
    client.release();
  }
}
