// A *seeded* random number generator (the "mulberry32" algorithm).
//
// Why not just Math.random()? Math.random() can't be replayed. With a seed,
// createRandom(42) gives the SAME sequence of numbers every time, so a test
// (or a bug report) can recreate the exact same case.
// Without a seed it uses the current time, so every real game is different.
export function createRandom(seed = Date.now()) {
  let state = seed >>> 0;

  // Returns a number from 0 (inclusive) to 1 (exclusive), like Math.random().
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Whole number from min to max, both included.
  function int(min, max) {
    return min + Math.floor(next() * (max - min + 1));
  }

  function pick(array) {
    return array[Math.floor(next() * array.length)];
  }

  // Fisher-Yates shuffle on a copy (the original array is not changed).
  function shuffle(array) {
    const copy = [...array];

    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }

    return copy;
  }

  return { next, int, pick, shuffle };
}
