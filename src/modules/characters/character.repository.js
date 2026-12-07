import pool from "../../config/database.js";

export async function createCharacter(
  {
    id,
    caseId,
    name,
    role,
    age,
    occupation,
    description,
    personality,
    knowledge,
    secrets,
    memory,
  },
  db = pool
) {
  const result = await db.query(
    `
      INSERT INTO characters (
        id,
        case_id,
        name,
        role,
        age,
        occupation,
        description,
        personality,
        knowledge,
        secrets,
        memory
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *;
    `,
    [
      id,
      caseId,
      name,
      role,
      age,
      occupation,
      description,
      personality,
      knowledge,
      secrets,
      memory,
    ]
  );

  return result.rows[0];
}

export async function findCharactersByCaseId(caseId, db = pool) {
  const result = await db.query(
    `
      SELECT *
      FROM characters
      WHERE case_id = $1
      ORDER BY created_at ASC;
    `,
    [caseId]
  );

  return result.rows;
}
