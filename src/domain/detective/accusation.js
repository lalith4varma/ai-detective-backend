// Scoring rules for the final accusation. Pure function: no database.

export const SCORE = {
  murderer: 60,
  motive: 20,
  method: 20,
};

export function evaluateAccusation({ truth, accusation, discoveredCount }) {
  if (discoveredCount === 0) {
    return {
      allowed: false,
      reason: "Find at least one clue before you accuse someone.",
    };
  }

  const correctMurderer = accusation.characterId === truth.murdererId;
  const correctMotive = accusation.motive === truth.motive;
  const correctMethod = accusation.method === truth.method;

  const score =
    (correctMurderer ? SCORE.murderer : 0) +
    (correctMotive ? SCORE.motive : 0) +
    (correctMethod ? SCORE.method : 0);

  return {
    allowed: true,
    // Naming the right person solves the case; motive and method add points.
    status: correctMurderer ? "SOLVED" : "FAILED",
    score,
    correctMurderer,
    correctMotive,
    correctMethod,
  };
}
