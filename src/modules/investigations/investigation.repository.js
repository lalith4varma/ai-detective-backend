import pool from "../../config/database.js";

export async function createInvestigation(caseId, db = pool) {
  const result = await db.query(
    `
      INSERT INTO investigations (case_id)
      VALUES ($1)
      RETURNING *;
    `,
    [caseId]
  );

  return result.rows[0];
}

export async function findInvestigationById(id, db = pool) {
  const result = await db.query(
    `
      SELECT *
      FROM investigations
      WHERE id = $1;
    `,
    [id]
  );

  return result.rows[0] ?? null;
}

// Adds a room to the "searched" list, only if it isn't already there.
export async function addSearchedLocation(id, locationId, db = pool) {
  await db.query(
    `
      UPDATE investigations
      SET searched_location_ids = array_append(searched_location_ids, $2)
      WHERE id = $1
        AND NOT ($2 = ANY(searched_location_ids));
    `,
    [id, locationId]
  );
}

// Records several found clues in ONE query. unnest() turns the array into
// rows; ON CONFLICT DO NOTHING skips clues this player already has
// (the composite primary key from migration 002 detects the duplicate).
export async function addDiscoveredEvidence(investigationId, evidenceIds, db = pool) {
  if (evidenceIds.length === 0) {
    return;
  }

  await db.query(
    `
      INSERT INTO investigation_evidence (investigation_id, evidence_id)
      SELECT $1, unnest($2::uuid[])
      ON CONFLICT DO NOTHING;
    `,
    [investigationId, evidenceIds]
  );
}

export async function findDiscoveredEvidence(investigationId, db = pool) {
  const result = await db.query(
    `
      SELECT e.*, ie.discovered_at
      FROM investigation_evidence ie
      JOIN evidence e ON e.id = ie.evidence_id
      WHERE ie.investigation_id = $1
      ORDER BY ie.discovered_at ASC;
    `,
    [investigationId]
  );

  return result.rows;
}

// clock_timestamp() instead of the default NOW(): inside a transaction NOW()
// is the SAME for every row, so the question and the answer would get equal
// times and could come back in the wrong order.
export async function addDialogueMessage(
  { investigationId, caseId, characterId, sender, message },
  db = pool
) {
  const result = await db.query(
    `
      INSERT INTO dialogue_messages
        (investigation_id, case_id, character_id, sender, message, created_at)
      VALUES ($1, $2, $3, $4, $5, clock_timestamp())
      RETURNING *;
    `,
    [investigationId, caseId, characterId, sender, message]
  );

  return result.rows[0];
}

export async function findDialogue(investigationId, db = pool) {
  const result = await db.query(
    `
      SELECT *
      FROM dialogue_messages
      WHERE investigation_id = $1
      ORDER BY created_at ASC;
    `,
    [investigationId]
  );

  return result.rows;
}

// "AND status = 'ACTIVE'" makes accusing a one-time action even if two
// requests arrive at the same moment: only the first one updates a row.
export async function completeInvestigation(
  { id, status, accusedCharacterId, accusedMotive, accusedMethod, score },
  db = pool
) {
  const result = await db.query(
    `
      UPDATE investigations
      SET status = $2,
          accused_character_id = $3,
          accused_motive = $4,
          accused_method = $5,
          score = $6,
          completed_at = NOW()
      WHERE id = $1
        AND status = 'ACTIVE'
      RETURNING *;
    `,
    [id, status, accusedCharacterId, accusedMotive, accusedMethod, score]
  );

  return result.rows[0] ?? null;
}
