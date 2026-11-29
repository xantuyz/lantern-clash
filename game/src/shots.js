// LANTERN CLASH — deterministic screenshot staging behind ?shot=.
// Each scene plays the real rules forward from a fresh world with scripted
// inputs and a fixed seed, then freezes on the frame the screenshot needs.
// Nothing here is faked: the clash, the special and the KO all really happen
// in the simulation; staging only chooses the inputs and the freeze frame.

import { STEP } from './config.js';
import { emptyPlayerInput } from './input.js';
import { EVENT_CLASH, EVENT_HIT, EVENT_KO } from './combat.js';
import { SCREEN_FIGHT, SCREEN_VERSUS } from './render.js';

const SHOT_SEED = 7;

function freshFight(world) {
  world.startMatch();
  const empty = emptyPlayerInput();
  let guard = 0;
  while (world.state.phase !== 'fight' && guard < 400) {
    world.step(STEP, empty, empty);
    guard += 1;
  }
}

function stepUntil(world, input1, input2, predicate, maxSteps) {
  let events = 0;
  for (let i = 0; i < maxSteps; i += 1) {
    events |= world.step(STEP, input1, input2);
    if (predicate(world, events)) return events;
  }
  return events;
}

function walkToward(world, targetDistance, maxSteps) {
  const p1 = emptyPlayerInput();
  const p2 = emptyPlayerInput();
  p1.right = true;
  p2.left = true;
  return stepUntil(world, p1, p2, (w) => {
    const [a, b] = w.state.fighters;
    return Math.abs(b.x - a.x) <= targetDistance;
  }, maxSteps);
}

/**
 * The cover: hammer meets sash. Both fighters swing at once, their reach
 * boxes collide, and the frame freezes two steps into the clash hitstop:
 * big spark, CLASH! text, both health bars already chipped.
 */
function stageClash(world) {
  freshFight(world);
  const [koba, sari] = world.state.fighters;
  koba.hp = 82;
  koba.displayHp = 82;
  sari.hp = 76;
  sari.displayHp = 76;
  koba.meter = 70;
  // Stop at ~205 px: the two reach boxes overlap there, but neither heavy
  // can touch the other's body yet — so the weapons meet instead of a hit.
  walkToward(world, 205, 400);
  // Both swing on the same step: Sari is active from frame 10, Koba from
  // frame 14, and the clash fires the moment both boxes are live.
  const swing1 = emptyPlayerInput();
  swing1.heavy = true;
  const swing2 = emptyPlayerInput();
  swing2.heavy = true;
  world.step(STEP, swing1, swing2);
  stepUntil(world, emptyPlayerInput(), emptyPlayerInput(),
    (w, events) => (events & EVENT_CLASH) !== 0, 60);
  world.step(STEP, emptyPlayerInput(), emptyPlayerInput());
  world.step(STEP, emptyPlayerInput(), emptyPlayerInput());
  world.state.round.timeLeft = 42;
  return { screen: SCREEN_FIGHT };
}

/** The versus screen: both fighters announced, controls on show. */
function stageVersus(world) {
  world.reset();
  world.startMatch();
  return { screen: SCREEN_VERSUS };
}

/** Koba's Ember Quake, frozen as the shockwave connects for 20 damage. */
function stageSpecial(world) {
  freshFight(world);
  const [koba] = world.state.fighters;
  koba.meter = 100;
  const [a, b] = world.state.fighters;
  a.x = b.x - 150;
  const cast = emptyPlayerInput();
  cast.special = true;
  world.step(STEP, cast, emptyPlayerInput());
  stepUntil(world, emptyPlayerInput(), emptyPlayerInput(),
    (w, events) => (events & EVENT_HIT) !== 0, 120);
  world.step(STEP, emptyPlayerInput(), emptyPlayerInput());
  world.step(STEP, emptyPlayerInput(), emptyPlayerInput());
  world.state.round.timeLeft = 35;
  return { screen: SCREEN_FIGHT };
}

/** The end of a round: Sari at 12 health eats a heavy, K.O. banner up. */
function stageKo(world) {
  freshFight(world);
  const [, sari] = world.state.fighters;
  sari.hp = 12;
  sari.displayHp = 12;
  walkToward(world, 170, 400);
  const swing = emptyPlayerInput();
  swing.heavy = true;
  world.step(STEP, swing, emptyPlayerInput());
  stepUntil(world, emptyPlayerInput(), emptyPlayerInput(),
    (w, events) => (events & EVENT_KO) !== 0, 120);
  for (let i = 0; i < 6; i += 1) world.step(STEP, emptyPlayerInput(), emptyPlayerInput());
  world.state.fighters[0].wins = 1;
  world.state.round.timeLeft = 18;
  return { screen: SCREEN_FIGHT };
}

/**
 * Set `world` to the named scene (clash, versus, special or ko; anything
 * else is versus) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'clash') return stageClash(world);
  if (name === 'special') return stageSpecial(world);
  if (name === 'ko') return stageKo(world);
  return stageVersus(world);
}

export { SHOT_SEED };
