// The fairness checker. Every generated case must pass this BEFORE it is
// saved, so a player can always solve it from the clues and the statements.
//
// Returns { solvable: boolean, problems: string[] }.
// It lists every problem instead of stopping at the first one, which makes
// bugs in the generator easy to see.
export function checkSolvability({ truth, characters, evidence }) {
  const problems = [];

  const suspects = characters.filter((c) => c.role === "SUSPECT");
  const murderer = suspects.find((c) => c.id === truth.murdererId);
  const innocents = suspects.filter((c) => c.id !== truth.murdererId);

  const hasClue = (match) =>
    evidence.some((e) => {
      const r = e.truthRelevance;
      return Object.entries(match).every(([key, value]) =>
        key === "locationId" ? e.locationId === value : r[key] === value
      );
    });

  // Rule 1: the murderer must be one of the suspects (never the victim).
  if (!murderer) {
    problems.push("The murderer is not one of the suspects.");
    return { solvable: false, problems };
  }

  // Rule 2: a clue must reveal HOW the victim died.
  if (!hasClue({ kind: "METHOD", value: truth.method })) {
    problems.push("No clue reveals the method.");
  }

  // Rule 3: a clue must link the murderer to the motive (WHY).
  if (!hasClue({ kind: "MOTIVE", characterId: murderer.id, value: truth.motive })) {
    problems.push("No clue links the murderer to the motive.");
  }

  // Rule 4: a clue must put the murderer AT the crime scene, while the
  // murderer claims to have been somewhere else. That is the contradiction
  // the player has to notice.
  const placedAtScene = hasClue({
    kind: "PLACES_AT_SCENE",
    characterId: murderer.id,
    locationId: truth.crimeLocationId,
  });
  const claimsElsewhere =
    murderer.knowledge.alibi.locationId !== truth.crimeLocationId;

  if (!placedAtScene || !claimsElsewhere) {
    problems.push("Nothing contradicts the murderer's alibi.");
  }

  // Rule 5: no one may back up the murderer's story. Otherwise the player
  // would have two equally good stories and no way to choose.
  if (isAlibiConfirmed(murderer, suspects, evidence)) {
    problems.push("Someone confirms the murderer's alibi.");
  }

  // Rule 6: every innocent suspect must have an alibi that is confirmed,
  // either by another person or by a clue, so they can be ruled out.
  for (const innocent of innocents) {
    if (innocent.knowledge.alibi.locationId === truth.crimeLocationId) {
      problems.push(`${innocent.name} claims to have been at the crime scene.`);
    }

    if (!isAlibiConfirmed(innocent, suspects, evidence)) {
      problems.push(`${innocent.name}'s alibi is not confirmed.`);
    }
  }

  return { solvable: problems.length === 0, problems };
}

// An alibi is confirmed when:
// - a clue says so (e.g. a CCTV photo), or
// - the person they say they were with tells the same story back
//   (same room, and names them as their companion).
function isAlibiConfirmed(person, suspects, evidence) {
  const byClue = evidence.some(
    (e) =>
      e.truthRelevance.kind === "CONFIRMS_ALIBI" &&
      e.truthRelevance.characterId === person.id
  );

  const alibi = person.knowledge.alibi;
  const companion = suspects.find((s) => s.id === alibi.companionId);
  const byCompanion =
    Boolean(companion) &&
    companion.knowledge.alibi.companionId === person.id &&
    companion.knowledge.alibi.locationId === alibi.locationId;

  return byClue || byCompanion;
}
