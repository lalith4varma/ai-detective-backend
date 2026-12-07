import { createCase as createCaseRepository } from "./case.repository.js";
import { createCharacter } from "../characters/character.service.js";
import { createLocation } from "../locations/location.service.js";
import { createEvidence } from "../evidence/evidence.service.js";

// Saves an already-generated case. It does NOT open its own transaction:
// the caller passes `client`, so saving the case can be part of a bigger
// all-or-nothing operation (starting a game = save case + create investigation).
export async function saveCase(generatedCase, client) {
  const savedCase = await createCaseRepository(
    {
      title: generatedCase.title,
      summary: generatedCase.summary,
      location: generatedCase.location,
      incidentTime: generatedCase.incidentTime,
      truthData: generatedCase.truth,
    },
    client
  );

  const characters = [];

  for (const character of generatedCase.characters) {
    const savedCharacter = await createCharacter(
      {
        id: character.id,
        caseId: savedCase.id,
        name: character.name,
        role: character.role,
        age: character.age,
        occupation: character.occupation,
        description: character.description ?? null,
        personality: character.personality ?? {},
        knowledge: character.knowledge ?? {},
        secrets: character.secrets ?? {},
        memory: character.memory ?? {},
      },
      client
    );

    characters.push(savedCharacter);
  }

  const savedLocations = [];

  for (const location of generatedCase.locations) {
    const savedLocation = await createLocation(
      {
        id: location.id,
        caseId: savedCase.id,
        name: location.name,
        description: location.description,
        metadata: location.metadata,
      },
      client
    );

    savedLocations.push(savedLocation);
  }

  const savedEvidence = [];

  for (const evidence of generatedCase.evidence) {
    const savedEvidenceItem = await createEvidence(
      {
        id: evidence.id,
        caseId: savedCase.id,
        locationId: evidence.locationId,
        name: evidence.name,
        description: evidence.description,
        type: evidence.type,
        truthRelevance: evidence.truthRelevance,
        metadata: evidence.metadata,
      },
      client
    );

    savedEvidence.push(savedEvidenceItem);
  }

  return {
    ...savedCase,
    characters,
    locations: savedLocations,
    evidence: savedEvidence,
  };
}
