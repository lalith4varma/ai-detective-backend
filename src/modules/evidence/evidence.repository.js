import pool from "../../config/database.js";

export async function createEvidence(
  {
    id,
    caseId,
    locationId,
    name,
    description,
    type,
    truthRelevance,
    metadata,
  },
  db = pool
) {
  const result = await db.query(
    `
      INSERT INTO evidence (
        id,
        case_id,
        location_id,
        name,
        description,
        type,
        truth_relevance,
        metadata
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *;
    `,
    [
      id,
      caseId,
      locationId,
      name,
      description,
      type,
      truthRelevance,
      metadata,
    ]
  );

  return result.rows[0];
}

export async function findEvidenceByCaseId(caseId, db = pool) {
  const result = await db.query(
    `
      SELECT *
      FROM evidence
      WHERE case_id = $1
      ORDER BY created_at ASC;
    `,
    [caseId]
  );

  return result.rows;
}

export async function findEvidenceByLocationId(locationId, db = pool) {
  const result = await db.query(
    `
      SELECT *
      FROM evidence
      WHERE location_id = $1
      ORDER BY created_at ASC;
    `,
    [locationId]
  );

  return result.rows;
}
