import crypto from "crypto";
import { createRandom } from "../../lib/random.js";
import { checkSolvability } from "./solvability.js";
import {
  FIRST_NAMES,
  LAST_NAMES,
  VENUES,
  ROOMS,
  OCCUPATIONS,
  RELATIONSHIPS,
  METHODS,
  MOTIVES,
  TIMES,
} from "./case-data.js";

const MAX_ATTEMPTS = 10;

// "a chef" but "an engineer": use "an" before a vowel sound.
const withArticle = (word) => `${/^[aeiou]/i.test(word) ? "an" : "a"} ${word}`;

// Public entry point: returns a case that has PASSED the fairness checker.
// The generator below is built to always pass, but if a future change breaks
// a rule, we retry and finally fail loudly instead of saving an unfair case.
export function generateSolvableCase({ seed = Date.now() } = {}) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const generated = generateCase({ seed: seed + attempt });
    const { solvable, problems } = checkSolvability(generated);

    if (solvable) {
      return generated;
    }

    console.warn(`Generated case was not solvable (attempt ${attempt + 1}):`, problems);
  }

  throw new Error(`Could not generate a solvable case in ${MAX_ATTEMPTS} attempts.`);
}

// Builds one case. Pure JavaScript: no database, no network.
export function generateCase({ seed = Date.now() } = {}) {
  const random = createRandom(seed);

  const venue = random.pick(VENUES);

  // --- People ---------------------------------------------------------------
  // Shuffling first and last names separately and pairing them up gives
  // 5 people with no repeated first OR last name (easier for the player).
  const firstNames = random.shuffle(FIRST_NAMES);
  const lastNames = random.shuffle(LAST_NAMES);
  const jobs = random.shuffle(OCCUPATIONS); // unique jobs = unique personal items
  const relationships = random.shuffle(RELATIONSHIPS);

  const people = Array.from({ length: 5 }, (_, i) => ({
    id: crypto.randomUUID(),
    firstName: firstNames[i],
    name: `${firstNames[i]} ${lastNames[i]}`,
    age: random.int(25, 65),
    occupation: jobs[i],
  }));

  const [victim, ...suspects] = people;

  // Hidden roles. `suspects` is already in random order, so taking them by
  // position still gives a random murderer every game.
  const [murderer, witness, companion, herring] = suspects;

  suspects.forEach((s, i) => {
    s.relationship = relationships[i];
  });

  // --- Rooms ----------------------------------------------------------------
  const rooms = ROOMS.map((room) => ({
    id: crypto.randomUUID(),
    name: room.name,
    description: room.description,
    metadata: {},
  }));

  // Four DIFFERENT rooms, so the stories never accidentally overlap.
  const [crimeRoom, murdererClaimRoom, pairRoom, herringRoom, ...otherRooms] =
    random.shuffle(rooms);

  // --- What happened (the answer key) ----------------------------------------
  const [motive, herringMotive] = random.shuffle(Object.keys(MOTIVES));
  const method = random.pick(Object.keys(METHODS));

  const truth = {
    victimId: victim.id,
    murdererId: murderer.id,
    motive,
    method,
    crimeLocationId: crimeRoom.id,
    timeOfDeath: TIMES.timeOfDeath,
  };

  // --- What each suspect says (knowledge) and hides (secrets) ---------------
  const timeWindow = `from ${TIMES.alibiFrom} to ${TIMES.alibiTo}`;

  const stories = new Map([
    [
      murderer.id,
      {
        knowledge: {
          alibi: {
            locationId: murdererClaimRoom.id,
            companionId: null,
            statement: `I was alone in the ${murdererClaimRoom.name} ${timeWindow}.`,
          },
          observations: [],
        },
        secrets: {
          isLying: true,
          truth: `I was really in the ${crimeRoom.name} at ${TIMES.timeOfDeath}. I killed ${victim.firstName}.`,
          secret: MOTIVES[motive].secret(victim),
        },
      },
    ],
    [
      witness.id,
      {
        knowledge: {
          alibi: {
            locationId: pairRoom.id,
            companionId: companion.id,
            statement: `I was in the ${pairRoom.name} with ${companion.name} ${timeWindow}. I only stepped out for a few minutes around ${TIMES.witnessSighting}.`,
          },
          observations: [
            `At about ${TIMES.witnessSighting}, when I stepped out, I saw ${murderer.name} walking towards the ${crimeRoom.name}.`,
          ],
        },
        secrets: { isLying: false, secret: null },
      },
    ],
    [
      companion.id,
      {
        knowledge: {
          alibi: {
            locationId: pairRoom.id,
            companionId: witness.id,
            statement: `I was in the ${pairRoom.name} with ${witness.name} ${timeWindow}. ${witness.firstName} stepped out for a few minutes around ${TIMES.witnessSighting}.`,
          },
          observations: [],
        },
        secrets: { isLying: false, secret: null },
      },
    ],
    [
      herring.id,
      {
        knowledge: {
          alibi: {
            locationId: herringRoom.id,
            companionId: null,
            statement: `I was in the ${herringRoom.name} ${timeWindow}.`,
          },
          observations: [],
        },
        // Innocent, but has a motive they want to hide. That's what makes
        // them look guilty (a "red herring").
        secrets: { isLying: false, secret: MOTIVES[herringMotive].secret(victim) },
      },
    ],
  ]);

  // --- Clues ------------------------------------------------------------------
  // The two motive clues go into random rooms (never the crime scene).
  const [motiveRoom, herringMotiveRoom] = random.shuffle([
    murdererClaimRoom,
    pairRoom,
    ...otherRooms,
  ]);

  const clue = (room, name, description, type, truthRelevance) => ({
    id: crypto.randomUUID(),
    locationId: room.id,
    name,
    description,
    type,
    truthRelevance,
    metadata: {},
  });

  const evidence = [
    // HOW: found at the crime scene.
    clue(crimeRoom, METHODS[method].clueName, METHODS[method].clueDescription, "PHYSICAL", {
      kind: "METHOD",
      value: method,
    }),

    // WHO: the murderer's personal item, at the scene they say they never visited.
    clue(
      crimeRoom,
      murderer.occupation.item,
      `${murderer.occupation.itemDescription} It looks like something ${withArticle(murderer.occupation.job.toLowerCase())} would carry.`,
      "PHYSICAL",
      { kind: "PLACES_AT_SCENE", characterId: murderer.id }
    ),

    // WHY: links the murderer to the motive.
    clue(motiveRoom, MOTIVES[motive].clueName, MOTIVES[motive].clue(murderer, victim), "DOCUMENT", {
      kind: "MOTIVE",
      characterId: murderer.id,
      value: motive,
    }),

    // FALSE LEAD: the red herring's motive.
    clue(
      herringMotiveRoom,
      MOTIVES[herringMotive].clueName,
      MOTIVES[herringMotive].clue(herring, victim),
      "DOCUMENT",
      { kind: "MOTIVE", characterId: herring.id, value: herringMotive }
    ),

    // ...and the clue that clears the red herring.
    clue(
      herringRoom,
      "CCTV photo",
      `A CCTV camera photo from the ${herringRoom.name}, taken at ${TIMES.cctvPhoto}. It clearly shows ${herring.name}.`,
      "PHOTO",
      { kind: "CONFIRMS_ALIBI", characterId: herring.id }
    ),
  ];

  // --- Put it together ----------------------------------------------------------
  const toCharacter = (person, role) => ({
    id: person.id,
    name: person.name,
    role,
    age: person.age,
    occupation: person.occupation.job,
    description:
      role === "VICTIM"
        ? `${person.occupation.job}. The victim.`
        : `${person.occupation.job}. ${victim.firstName}'s ${person.relationship}.`,
    personality: {},
    knowledge: role === "VICTIM" ? {} : {
      relationship: person.relationship,
      ...stories.get(person.id).knowledge,
    },
    secrets: role === "VICTIM" ? {} : stories.get(person.id).secrets,
    memory: {},
  });

  // Show suspects in a random order, so the murderer isn't always listed first.
  const characters = [
    toCharacter(victim, "VICTIM"),
    ...random.shuffle(suspects).map((s) => toCharacter(s, "SUSPECT")),
  ];

  const incidentTime = new Date();
  incidentTime.setHours(21, 40, 0, 0);

  return {
    title: `The ${venue} Case`,
    summary: `${victim.name}, ${withArticle(victim.occupation.job.toLowerCase())}, was found dead in the ${crimeRoom.name} of the ${venue} at ${TIMES.bodyFound}. Four people were in the building that evening. One of them is lying.`,
    location: venue,
    incidentTime: incidentTime.toISOString(),
    characters,
    locations: rooms,
    truth,
    evidence,
  };
}
