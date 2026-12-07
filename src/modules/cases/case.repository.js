import pool from "../../config/database.js";

// Every repository function takes an optional `db` as its LAST argument.
// - Called normally, `db` is the pool (fine for a single query).
// - Called inside withTransaction(), we pass the transaction's client,
//   so the query becomes part of that transaction.
// Both pool and client have a .query() method, so the code is identical.

export async function createCase(
  { title, summary, location, incidentTime, truthData },
  db = pool
) {
  const result = await db.query(
    `
      INSERT INTO cases (
        title,
        summary,
        location,
        incident_time,
        truth_data
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `,
    [title, summary, location, incidentTime, truthData]
  );

  return result.rows[0];
}

export async function findCaseById(caseId, db = pool) {
  const result = await db.query(
    `
      SELECT *
      FROM cases
      WHERE id = $1;
    `,
    [caseId]
  );

  return result.rows[0] ?? null;
}
