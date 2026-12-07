import { withTransaction } from "../../config/transaction.js";
import { AppError } from "../../middleware/error-handler.js";
import { generateSolvableCase } from "../../domain/detective/case-generator.js";
import { evaluateAccusation } from "../../domain/detective/accusation.js";
import { answerQuestion } from "../../domain/detective/narrator.js";
import { saveCase } from "../cases/case.service.js";
import { findCaseById } from "../cases/case.repository.js";
import { findCharactersByCaseId } from "../characters/character.repository.js";
import { findLocationsByCaseId } from "../locations/location.repository.js";
import { findEvidenceByCaseId } from "../evidence/evidence.repository.js";
import {
  createInvestigation,
  findInvestigationById,
  addSearchedLocation,
  addDiscoveredEvidence,
  findDiscoveredEvidence,
  addDialogueMessage,
  findDialogue,
  completeInvestigation,
} from "./investigation.repository.js";
import { toGameState } from "./investigation.presenter.js";

// --- Helpers ----------------------------------------------------------------

// Loads everything about one game. The 6 queries don't depend on each other,
// so Promise.all runs them at the same time instead of one after another.
async function loadGame(investigationId) {
  const investigation = await findInvestigationById(investigationId);

  if (!investigation) {
    throw new AppError(404, "Investigation not found.");
  }

  const caseId = investigation.case_id;

  const [caseRow, characters, locations, evidence, discovered, dialogue] =
    await Promise.all([
      findCaseById(caseId),
      findCharactersByCaseId(caseId),
      findLocationsByCaseId(caseId),
      findEvidenceByCaseId(caseId),
      findDiscoveredEvidence(investigationId),
      findDialogue(investigationId),
    ]);

  return { investigation, caseRow, characters, locations, evidence, discovered, dialogue };
}

function assertActive(game) {
  if (game.investigation.status !== "ACTIVE") {
    throw new AppError(409, "This case is already closed.");
  }
}

// Ids come from the player, so always check they belong to THIS game.
function findSuspect(game, characterId) {
  const suspect = game.characters.find(
    (c) => c.id === characterId && c.role === "SUSPECT"
  );

  if (!suspect) {
    throw new AppError(404, "That suspect is not part of this case.");
  }

  return suspect;
}

// --- Game actions -------------------------------------------------------------

export async function startInvestigation() {
  // Pure JavaScript, already checked by the fairness rules.
  const generatedCase = generateSolvableCase();

  // Save the case AND create the game together, or neither.
  const investigationId = await withTransaction(async (client) => {
    const savedCase = await saveCase(generatedCase, client);
    const investigation = await createInvestigation(savedCase.id, client);
    return investigation.id;
  });

  return toGameState(await loadGame(investigationId));
}

export async function getInvestigation(investigationId) {
  return toGameState(await loadGame(investigationId));
}

export async function searchRoom(investigationId, locationId) {
  const game = await loadGame(investigationId);
  assertActive(game);

  const room = game.locations.find((l) => l.id === locationId);

  if (!room) {
    throw new AppError(404, "That room is not part of this case.");
  }

  const alreadyFound = new Set(game.discovered.map((e) => e.id));
  const cluesInRoom = game.evidence.filter((e) => e.location_id === locationId);
  const newClueIds = cluesInRoom
    .filter((e) => !alreadyFound.has(e.id))
    .map((e) => e.id);

  await withTransaction(async (client) => {
    await addSearchedLocation(investigationId, locationId, client);
    await addDiscoveredEvidence(investigationId, newClueIds, client);
  });

  const state = toGameState(await loadGame(investigationId));

  return {
    room: room.name,
    newClueIds,
    message:
      cluesInRoom.length === 0
        ? `You searched the ${room.name} but found nothing useful.`
        : newClueIds.length === 0
          ? `You have already found everything in the ${room.name}.`
          : `You found ${newClueIds.length} clue${newClueIds.length > 1 ? "s" : ""} in the ${room.name}.`,
    state,
  };
}

export async function interrogate(investigationId, { characterId, question }) {
  const game = await loadGame(investigationId);
  assertActive(game);

  const suspect = findSuspect(game, characterId);
  const victim = game.characters.find((c) => c.role === "VICTIM");

  // Later the AI replaces this one call. Everything else stays the same.
  const reply = answerQuestion({
    suspect,
    question,
    victim,
    rooms: game.locations,
    crimeLocationId: game.caseRow.truth_data.crimeLocationId,
  });

  const caseId = game.investigation.case_id;

  await withTransaction(async (client) => {
    await addDialogueMessage(
      { investigationId, caseId, characterId, sender: "PLAYER", message: question },
      client
    );
    await addDialogueMessage(
      { investigationId, caseId, characterId, sender: "CHARACTER", message: reply },
      client
    );
  });

  return {
    reply: { characterId, message: reply },
    state: toGameState(await loadGame(investigationId)),
  };
}

export async function accuse(investigationId, { characterId, motive, method }) {
  const game = await loadGame(investigationId);
  assertActive(game);
  findSuspect(game, characterId);

  const verdict = evaluateAccusation({
    truth: game.caseRow.truth_data,
    accusation: { characterId, motive, method },
    discoveredCount: game.discovered.length,
  });

  if (!verdict.allowed) {
    throw new AppError(400, verdict.reason);
  }

  const updated = await completeInvestigation({
    id: investigationId,
    status: verdict.status,
    accusedCharacterId: characterId,
    accusedMotive: motive,
    accusedMethod: method,
    score: verdict.score,
  });

  // Another request closed the case a moment earlier.
  if (!updated) {
    throw new AppError(409, "This case is already closed.");
  }

  return toGameState(await loadGame(investigationId));
}
