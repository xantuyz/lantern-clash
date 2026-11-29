// LANTERN CLASH — the CPU autopilot. When player 2 leaves the keys alone
// for five seconds of round one, the CPU takes the sash and plays at a
// middling level: it walks in, pokes in range, blocks sometimes, jumps
// sometimes, and spends a full meter. A human should still beat it.
// The same pilot steers the staged screenshot fights.

import { emptyPlayerInput } from './input.js';

const REACT_EVERY_FRAMES = 12;

/** Fresh pilot memory: reaction timer, current plan, aggression. */
export function createCpuPilot(random) {
  return {
    random,
    reactIn: 0,
    plan: null,
    planFrames: 0,
    aggression: 0.45 + random() * 0.2,
  };
}

/**
 * Decide one step of input for `me` against `foe`. The pilot only rethinks
 * every few frames, so its play reads human: it commits to a walk-in, a
 * poke, a block or a retreat instead of twitching every frame.
 */
export function cpuDecide(pilot, me, foe) {
  const snap = emptyPlayerInput();
  if (me.state === 'hit' || me.state === 'ko' || me.hp <= 0) return snap;
  pilot.reactIn -= 1;
  pilot.planFrames -= 1;
  if (pilot.planFrames <= 0) pilot.plan = null;

  const distance = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 1 : -1;
  const lightReach = me.def.moves.light.reach + me.def.width / 2 + foe.def.width / 2;
  const heavyReach = me.def.moves.heavy.reach + me.def.width / 2 + foe.def.width / 2;

  if (pilot.reactIn <= 0) {
    pilot.reactIn = REACT_EVERY_FRAMES;
    const roll = pilot.random();
    if (foe.state === 'attack' && foe.move && foe.moveTime < foe.move.startup && distance < 220) {
      pilot.plan = roll < 0.45 ? 'block' : 'retreat';
      pilot.planFrames = 18 + Math.floor(pilot.random() * 14);
    } else if (me.meter >= 100 && distance < heavyReach + 60 && roll < 0.5) {
      pilot.plan = 'special';
      pilot.planFrames = 6;
    } else if (distance <= lightReach && roll < 0.7) {
      pilot.plan = pilot.random() < 0.75 ? 'light' : 'heavy';
      pilot.planFrames = 8;
    } else if (distance <= heavyReach && roll < 0.55) {
      pilot.plan = 'heavy';
      pilot.planFrames = 8;
    } else if (distance > heavyReach + 40) {
      pilot.plan = pilot.random() < 0.12 ? 'jump-in' : 'approach';
      pilot.planFrames = 30;
    } else if (roll < 0.08) {
      pilot.plan = 'ranged';
      pilot.planFrames = 10;
    } else {
      pilot.plan = 'approach';
      pilot.planFrames = 20;
    }
  }

  switch (pilot.plan) {
    case 'approach':
      if (toward > 0) snap.right = true; else snap.left = true;
      break;
    case 'retreat':
      if (toward > 0) snap.left = true; else snap.right = true;
      break;
    case 'jump-in':
      if (toward > 0) snap.right = true; else snap.left = true;
      snap.jump = true;
      break;
    case 'block':
      snap.block = true;
      break;
    case 'light':
      snap.light = true;
      break;
    case 'heavy':
      snap.heavy = true;
      break;
    case 'special':
      snap.special = true;
      break;
    case 'ranged':
      snap.ranged = true;
      break;
    default:
      break;
  }
  return snap;
}

/** Has the human left player 2 alone long enough for the CPU to step in? */
export function cpuShouldTakeOver(idleFrames, threshold) {
  return idleFrames >= threshold;
}
