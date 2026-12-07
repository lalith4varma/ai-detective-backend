import { METHODS, MOTIVES, TIMES } from "../../domain/detective/case-data.js";

// Builds what the PLAYER is allowed to see (allowlist, as in Step 1).
// While the game is ACTIVE: no truth, no secrets, no knowledge, and only
// the clues this player has found. After the accusation, `result` reveals
// the answer and explains it.
export function toGameState(game) {
  const { investigation, caseRow, characters, locations, discovered, dialogue } = game;

  const roomName = (id) => locations.find((l) => l.id === id)?.name ?? null;
  const victim = characters.find((c) => c.role === "VICTIM");
  const searched = new Set(investigation.searched_location_ids);

  const person = (c) => ({
    id: c.id,
    name: c.name,
    age: c.age,
    occupation: c.occupation,
    description: c.description,
  });

  return {
    id: investigation.id,
    status: investigation.status,
    startedAt: investigation.started_at,
    completedAt: investigation.completed_at,

    case: {
      title: caseRow.title,
      summary: caseRow.summary,
      venue: caseRow.location,
      // Public: the summary already says where the body was found.
      bodyFoundIn: roomName(caseRow.truth_data.crimeLocationId),
      timeline: {
        bodyFound: TIMES.bodyFound,
        alibiWindow: `${TIMES.alibiFrom} – ${TIMES.alibiTo}`,
      },
    },

    victim: person(victim),
    suspects: characters.filter((c) => c.role === "SUSPECT").map(person),

    rooms: locations.map((l) => ({
      id: l.id,
      name: l.name,
      description: l.description,
      searched: searched.has(l.id),
    })),

    evidence: discovered.map((e) => ({
      id: e.id,
      name: e.name,
      description: e.description,
      type: e.type,
      roomId: e.location_id,
      roomName: roomName(e.location_id),
      discoveredAt: e.discovered_at,
    })),

    conversations: dialogue.map((m) => ({
      id: m.id,
      characterId: m.character_id,
      sender: m.sender,
      message: m.message,
      createdAt: m.created_at,
    })),

    // Choices for the accusation form.
    options: {
      motives: Object.entries(MOTIVES).map(([value, m]) => ({ value, label: m.label })),
      methods: Object.entries(METHODS).map(([value, m]) => ({ value, label: m.label })),
    },

    result: investigation.status === "ACTIVE" ? null : buildResult(game),
  };
}

// Only called AFTER the game ends, so it may use the secret data.
function buildResult({ investigation, caseRow, characters, locations, evidence }) {
  const truth = caseRow.truth_data;
  const roomName = (id) => locations.find((l) => l.id === id)?.name;
  const byId = (id) => characters.find((c) => c.id === id);
  const clueOf = (kind, characterId) =>
    evidence.find(
      (e) =>
        e.truth_relevance.kind === kind &&
        (!characterId || e.truth_relevance.characterId === characterId)
    );

  const murderer = byId(truth.murdererId);
  const victim = characters.find((c) => c.role === "VICTIM");
  const accused = byId(investigation.accused_character_id);
  const crimeRoom = roomName(truth.crimeLocationId);

  const itemClue = clueOf("PLACES_AT_SCENE", murderer.id);
  const motiveClue = clueOf("MOTIVE", murderer.id);
  const methodClue = clueOf("METHOD");
  const alibiClue = clueOf("CONFIRMS_ALIBI");
  const witness = characters.find((c) => c.knowledge?.observations?.length > 0);
  const herring = alibiClue && byId(alibiClue.truth_relevance.characterId);

  const explanation = [
    `${murderer.name} said they were in the ${roomName(murderer.knowledge.alibi.locationId)}, but their ${itemClue.name.toLowerCase()} was found in the ${crimeRoom}.`,
    witness &&
      `${witness.name} saw ${murderer.name} walking towards the ${crimeRoom} at ${TIMES.witnessSighting}.`,
    `The ${motiveClue.name.toLowerCase()} shows the motive: ${MOTIVES[truth.motive].label.toLowerCase()}.`,
    `The ${methodClue.name.toLowerCase()} shows how ${victim.name} died: ${METHODS[truth.method].label.toLowerCase()}.`,
    herring &&
      `${herring.name} looked suspicious, but the CCTV photo proves they were in the ${roomName(alibiClue.location_id)}.`,
  ].filter(Boolean);

  return {
    solved: investigation.status === "SOLVED",
    score: investigation.score,
    accused: {
      characterId: investigation.accused_character_id,
      name: accused?.name ?? null,
      motive: investigation.accused_motive,
      method: investigation.accused_method,
      correctMurderer: investigation.accused_character_id === truth.murdererId,
      correctMotive: investigation.accused_motive === truth.motive,
      correctMethod: investigation.accused_method === truth.method,
    },
    truth: {
      murdererId: murderer.id,
      murdererName: murderer.name,
      motive: truth.motive,
      motiveLabel: MOTIVES[truth.motive].label,
      method: truth.method,
      methodLabel: METHODS[truth.method].label,
      crimeRoom,
    },
    explanation,
  };
}
