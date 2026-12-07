import crypto from "crypto";
import {
  createEvidence as createEvidenceRepository,
  findEvidenceByCaseId as findEvidenceByCaseIdRepository,
  findEvidenceByLocationId as findEvidenceByLocationIdRepository,
} from "./evidence.repository.js";

export async function createEvidence(evidenceData, db) {
  const evidence = {
    id: crypto.randomUUID(),
    truthRelevance: {},
    metadata: {},
    ...evidenceData,
  };

  return createEvidenceRepository(evidence, db);
}

export async function findEvidenceByCaseId(caseId, db) {
  return findEvidenceByCaseIdRepository(caseId, db);
}

export async function findEvidenceByLocationId(locationId, db) {
  return findEvidenceByLocationIdRepository(locationId, db);
}
