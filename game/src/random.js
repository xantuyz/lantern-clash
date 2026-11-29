// Seeded random (mulberry32) so staged screenshots reproduce exactly
// from the same seed, and so the world never depends on Math.random.

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [0, n) from a seeded generator (0 when n is not positive). */
export function randomInt(random, n) {
  if (!(n > 0)) return 0;
  return Math.floor(random() * n);
}

/** Pick one element of an array from a seeded generator. */
export function randomPick(random, list) {
  return list[Math.floor(random() * list.length)];
}
