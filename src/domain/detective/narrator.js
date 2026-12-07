// Rule-based answers for suspects (used until the AI is added, and kept
// as the fallback afterwards). It looks for keywords in the question and
// answers ONLY from that suspect's stored knowledge and secrets.
//
// The order of the checks matters: the more specific topics come first.

const TOPICS = {
  item: ["yours", "belong", "dropped", "drop", "item", "found"],
  motive: [
    "money", "will", "debt", "owe", "loan", "letter", "secret", "hide",
    "hiding", "blackmail", "love", "revenge", "why", "motive", "reason",
    "angry", "argue", "fight", "hate", "kill",
  ],
  saw: ["see", "saw", "seen", "notice", "anyone", "anybody", "suspicious", "hear", "heard", "else"],
  where: ["where", "alibi", "doing", "were you", "9", "pm", "night", "evening", "time"],
  victim: ["victim", "know", "relationship", "relation", "friend", "partner", "family"],
};

export function answerQuestion({ suspect, question, victim, rooms, crimeLocationId }) {
  const q = question.toLowerCase();
  const mentions = (words) => words.some((word) => q.includes(word));

  const { alibi, observations = [], relationship } = suspect.knowledge;
  const { isLying, secret } = suspect.secrets;
  const victimFirstName = victim.name.split(" ")[0];
  const crimeRoom = rooms.find((room) => room.id === crimeLocationId);
  const claimRoom = rooms.find((room) => room.id === alibi.locationId);

  const isMurderer = isLying === true;
  const isRedHerring = !isMurderer && Boolean(secret);

  // 1. Asked about the crime scene by name.
  if (crimeRoom && q.includes(crimeRoom.name.toLowerCase())) {
    return isMurderer
      ? `The ${crimeRoom.name}? I never went near it. I told you, I was in the ${claimRoom.name}.`
      : `No, I wasn't in the ${crimeRoom.name}. ${alibi.statement}`;
  }

  // 2. Confronted with something that was found.
  if (mentions(TOPICS.item)) {
    return isMurderer
      ? "That's not mine. Anyone could have dropped it."
      : "I don't know anything about that.";
  }

  // 3. Asked about a reason to hurt the victim.
  if (mentions(TOPICS.motive)) {
    if (isMurderer) {
      return `I had no reason to hurt ${victimFirstName}. We got along fine.`;
    }
    if (isRedHerring) {
      return "I... I don't want to talk about that. It has nothing to do with what happened.";
    }
    return `I had no reason to hurt ${victimFirstName}. You're wasting your time with me.`;
  }

  // 4. Asked what they saw.
  if (mentions(TOPICS.saw)) {
    return observations[0] ?? "I didn't notice anything unusual.";
  }

  // 5. Asked where they were.
  if (mentions(TOPICS.where)) {
    return alibi.statement;
  }

  // 6. Asked about the victim.
  if (q.includes(victimFirstName.toLowerCase()) || mentions(TOPICS.victim)) {
    return `${victimFirstName} was my ${relationship}. I still can't believe they're gone.`;
  }

  return `I've told you what I know. Ask me where I was, what I saw, or about ${victimFirstName}.`;
}
