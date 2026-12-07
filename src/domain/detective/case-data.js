// All the words the generator builds stories from. Simple English on purpose.

export const FIRST_NAMES = [
  "Anna", "Ben", "Ravi", "Priya", "Tom", "Sara",
  "Arjun", "Meera", "John", "Neha", "Sam", "Lisa",
];

export const LAST_NAMES = [
  "Shah", "Brown", "Kumar", "Green", "Patel", "Hill",
  "Rao", "Wood", "Das", "Stone", "Iyer", "Clark",
];

export const VENUES = [
  "Sunrise Hotel",
  "Green Park Villa",
  "City Theatre",
  "Lake View Club",
  "Royal Museum",
];

export const ROOMS = [
  { name: "Lobby", description: "The main entrance, with a front desk and a few sofas." },
  { name: "Dining Room", description: "A large room with a long table, where dinner was served." },
  { name: "Kitchen", description: "A busy kitchen with stoves, shelves and a back door." },
  { name: "Library", description: "A quiet room full of books, with a big window." },
  { name: "Lounge", description: "A small private room with soft chairs and a music player." },
  { name: "Garden", description: "An outdoor garden with a path, benches and tall plants." },
];

// Each job has one personal item that only that person would carry.
// If it's found at the crime scene, it points to that person.
export const OCCUPATIONS = [
  { job: "Journalist", item: "Press ID card", itemDescription: "A press ID card with a broken neck strap." },
  { job: "Doctor", item: "Stethoscope", itemDescription: "A doctor's stethoscope." },
  { job: "Chef", item: "Chef's cap", itemDescription: "A white chef's cap with a small stain." },
  { job: "Lawyer", item: "Law firm pen", itemDescription: "An expensive pen with a law firm's name on it." },
  { job: "Photographer", item: "Lens cap", itemDescription: "A black lens cap from a professional camera." },
  { job: "Teacher", item: "School ID card", itemDescription: "A school staff ID card. The photo is scratched off." },
  { job: "Engineer", item: "Measuring tape", itemDescription: "A small metal measuring tape." },
  { job: "Musician", item: "Guitar pick", itemDescription: "A guitar pick with a lightning design." },
];

export const RELATIONSHIPS = [
  "business partner",
  "old friend",
  "neighbour",
  "ex-partner",
  "cousin",
  "co-worker",
];

// HOW the victim died. Each method leaves one clue at the crime scene.
export const METHODS = {
  POISON: {
    label: "Poison",
    clueName: "Small bottle",
    clueDescription: "A small glass bottle with a bitter smell. A few drops are still inside.",
  },
  HEAVY_OBJECT: {
    label: "Hit with a heavy object",
    clueName: "Cracked statue",
    clueDescription: "A heavy metal statue with a crack on one side. Someone tried to wipe it clean.",
  },
  PUSHED: {
    label: "Pushed from a height",
    clueName: "Open window",
    clueDescription: "The window is wide open and the railing outside is bent, as if someone fell against it.",
  },
  CHOKED: {
    label: "Choked with a scarf",
    clueName: "Torn scarf",
    clueDescription: "A silk scarf, torn and twisted, hidden behind a cushion.",
  },
};

// WHY. Each motive has a clue (a document) and a secret the person hides.
// `p` = the person with the motive, `v` = the victim.
export const MOTIVES = {
  MONEY: {
    label: "Money",
    clueName: "New will",
    clue: (p, v) => `A new will, signed last week. ${v.name} left most of their money to ${p.name}.`,
    secret: (v) => `${v.firstName} changed their will last week and left most of their money to me.`,
  },
  BLACKMAIL: {
    label: "Blackmail",
    clueName: "Threatening letter",
    clue: (p, v) => `A letter from ${v.name} to ${p.name}: "Pay me, or everyone will know your secret."`,
    secret: (v) => `${v.firstName} was blackmailing me. They wanted money to keep my secret.`,
  },
  REVENGE: {
    label: "Revenge",
    clueName: "Old newspaper",
    clue: (p, v) => `A newspaper from 10 years ago. ${p.name}'s family business shut down after ${v.name} reported them to the police.`,
    secret: (v) => `${v.firstName} ruined my family's business 10 years ago. I never forgave them.`,
  },
  JEALOUSY: {
    label: "Jealousy",
    clueName: "Torn love letter",
    clue: (p, v) => `A torn love letter from ${p.name} to ${v.name}. At the bottom it says: "You chose them over me!"`,
    secret: (v) => `I loved ${v.firstName}, but they chose someone else.`,
  },
  DEBT: {
    label: "Unpaid debt",
    clueName: "Loan note",
    clue: (p, v) => `A note saying ${p.name} owes ${v.name} ₹5 lakh. It is marked "LAST WARNING".`,
    secret: (v) => `I owe ${v.firstName} ₹5 lakh and I can't pay it back.`,
  },
};

// The fixed timeline every case follows.
export const TIMES = {
  alibiFrom: "9:00 PM",
  alibiTo: "10:00 PM",
  witnessSighting: "9:30 PM",
  timeOfDeath: "9:35 PM",
  cctvPhoto: "9:38 PM",
  bodyFound: "9:40 PM",
};
