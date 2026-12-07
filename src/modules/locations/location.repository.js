import pool from "../../config/database.js";

export async function createLocation(
  { id, caseId, name, description, metadata },
  db = pool
) {
  const result = await db.query(
    `
      INSERT INTO locations (
        id,
        case_id,
        name,
        description,
        metadata
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `,
    [
      id,
      caseId,
      name,
      description,
      metadata,
    ]
  );

  return result.rows[0];
}

export async function findLocationsByCaseId(caseId, db = pool) {
  const result = await db.query(
    `
      SELECT *
      FROM locations
      WHERE case_id = $1
      ORDER BY created_at ASC;
    `,
    [caseId]
  );

  return result.rows;
}
