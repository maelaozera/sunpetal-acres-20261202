// A tiny seeded random source (mulberry32), so a screenshot seed always plays
// the same weather, pests and garden. The world owns one instance; nothing else
// here touches Math.random, which would break the deterministic screenshots.

/** Make a random function from a 32-bit seed. */
export function createRandom(seed) {
  let value = seed >>> 0;
  return function random() {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry of `items` with the given weights, using `random`. */
export function pickWeighted(random, items, weights) {
  let total = 0;
  for (let index = 0; index < weights.length; index += 1) total += weights[index];
  let roll = random() * total;
  for (let index = 0; index < items.length; index += 1) {
    roll -= weights[index];
    if (roll <= 0) return items[index];
  }
  return items[items.length - 1];
}

/** An integer from 0 to `max` (exclusive), from `random`. */
export function randomInt(random, max) {
  return Math.floor(random() * max);
}
