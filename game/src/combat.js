// LANTERN CLASH — combat: hitboxes, hits, blocks, meter, hitstop,
// knockback, the weapon clash, and the two specials. Every number that
// lands on a fighter passes through applyHit, so the feel (hitstop,
// shake, sparks, damage numbers) stays in one place.

import {
  CHIP_DAMAGE,
  CLASH_DAMAGE,
  CLASH_HITSTOP_FRAMES,
  GROUND_Y,
  HITSTOP,
  METER_MAX,
  METER_ON_BLOCK,
  METER_ON_HIT,
  METER_ON_TAKEN,
  SHAKE,
} from './config.js';
import {
  boxesOverlap,
  fighterBodyBox,
  fighterReachBox,
  hasArmour,
  hasInvulnerability,
} from './fighters.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_CLASH = 8;
export const EVENT_SPECIAL = 16;

const COMBO_WINDOW_FRAMES = 30;
const COMBO_BONUS_CAP = 3;

/** Start a move: the fighter is locked into startup -> active -> recovery. */
export function startAttack(fighter, moveName) {
  const move = fighter.def.moves[moveName];
  if (!move) return false;
  fighter.state = 'attack';
  fighter.stateTime = 0;
  fighter.move = move;
  fighter.moveName = moveName;
  fighter.moveTime = 0;
  fighter.moveHitDone = false;
  fighter.specialHits = 0;
  fighter.specialCooldown = 0;
  fighter.blocking = false;
  return true;
}

export function gainMeter(fighter, amount) {
  fighter.meter = Math.min(METER_MAX, fighter.meter + amount);
}

function addSpark(state, x, y, big) {
  state.sparks.push({ x, y, life: big ? 16 : 10, maxLife: big ? 16 : 10, big });
}

function addDamageNumber(state, x, y, text, colour) {
  state.damageNumbers.push({ x, y, text, colour, life: 45, maxLife: 45 });
}

function pushSparkBurst(state, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = state.random() * Math.PI * 2;
    const speed = 60 + state.random() * 180;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 18 + state.random() * 12,
      maxLife: 30,
      size: 2 + state.random() * 3,
      colour: state.random() < 0.5 ? '#ffd94a' : '#ff7a2a',
    });
  }
}

/**
 * Land one move on a defender. Handles block (chip damage), Koba's armour
 * (light hits deal damage but never stagger a mid-swing heavy), Sari's
 * invulnerability while dashing, her chain-combo bonus, meter, hitstop,
 * knockback, sparks and the KO. Returns an event bitmask.
 */
export function applyHit(state, attacker, defender, move) {
  if (defender.hp <= 0) return 0;
  if (hasInvulnerability(defender)) return 0;
  if (defender.state === 'ko') return 0;

  let damage = move.damage;
  let events = EVENT_HIT;

  // Sari's payoff for short reach: hits chained inside the window add
  // damage, up to +3, and the combo counter rides on the attacker.
  if (attacker.def.id === 'sari' && attacker.comboTimer > 0) {
    attacker.combo += 1;
    damage += Math.min(attacker.combo - 1, COMBO_BONUS_CAP);
  } else {
    attacker.combo = 1;
  }
  attacker.comboTimer = COMBO_WINDOW_FRAMES;

  const box = fighterBodyBox(defender);
  const hitX = defender.x - defender.facing * (defender.def.width / 2);
  const hitY = defender.y - defender.def.height * 0.55;

  const blocked = defender.blocking && defender.onGround && defender.state === 'block';
  if (blocked) {
    defender.hp = Math.max(1, defender.hp - CHIP_DAMAGE);
    gainMeter(defender, METER_ON_BLOCK);
    gainMeter(attacker, 1);
    defender.vx = attacker.facing * 160;
    addSpark(state, hitX, hitY, false);
    addDamageNumber(state, hitX, hitY - 30, `${CHIP_DAMAGE}`, '#9fd8ff');
    state.hitstop = Math.max(state.hitstop, 2);
    return EVENT_BLOCK;
  }

  // Koba's armour: a light hit on a mid-swing heavy or special still hurts,
  // but he does not flinch, is not knocked back and the action never stops.
  if (hasArmour(defender) && move.strength === 'light') {
    defender.hp = Math.max(0, defender.hp - damage);
    defender.flash = 6;
    addSpark(state, hitX, hitY, false);
    addDamageNumber(state, hitX, hitY - 30, `${damage}`, '#ffb08a');
    addDamageNumber(state, hitX, hitY - 58, 'ARMOUR', '#ffd94a');
    gainMeter(attacker, METER_ON_HIT);
    gainMeter(defender, METER_ON_TAKEN);
    if (defender.hp <= 0) return applyKnockout(state, attacker, defender, move);
    return EVENT_HIT;
  }

  defender.hp = Math.max(0, defender.hp - damage);
  defender.flash = 8;
  defender.state = 'hit';
  defender.stateTime = 0;
  defender.lastHitstun = move.hitstun;
  defender.vx = attacker.facing * move.knockback;
  defender.vy = move.strength === 'special' ? -260 : 0;
  if (defender.vy !== 0) defender.onGround = false;
  state.hitstop = Math.max(state.hitstop, move.hitstop);
  state.shake = Math.max(state.shake, SHAKE[move.strength] ?? SHAKE.light);
  gainMeter(attacker, METER_ON_HIT);
  gainMeter(defender, METER_ON_TAKEN);
  addSpark(state, hitX, hitY, move.strength !== 'light');
  pushSparkBurst(state, hitX, hitY, move.strength === 'special' ? 22 : 10);
  const label = attacker.combo > 1 && attacker.def.id === 'sari' ? `${damage}  x${attacker.combo}` : `${damage}`;
  addDamageNumber(state, hitX, hitY - 30, label, move.strength === 'special' ? '#ffd94a' : '#ffffff');

  if (defender.hp <= 0) return applyKnockout(state, attacker, defender, move) | events;
  return events;
}

function applyKnockout(state, attacker, defender, move) {
  defender.state = 'ko';
  defender.stateTime = 0;
  defender.vx = attacker.facing * 120;
  defender.vy = -320;
  defender.onGround = false;
  state.hitstop = Math.max(state.hitstop, HITSTOP.ko);
  state.shake = Math.max(state.shake, SHAKE.special);
  return EVENT_KO;
}

/**
 * The clash: both fighters' weapons are active and their reach boxes meet.
 * Neither hit lands; instead a big spark, a freeze-frame, a little chip
 * damage on both health bars and a shove apart. This is the cover moment.
 */
export function checkWeaponClash(state, first, second) {
  const boxA = fighterReachBox(first);
  const boxB = fighterReachBox(second);
  if (!boxA || !boxB) return 0;
  if (!boxesOverlap(boxA, boxB)) return 0;
  const midX = (first.x + second.x) / 2;
  const midY = first.y - first.def.height * 0.6;
  addSpark(state, midX, midY, true);
  pushSparkBurst(state, midX, midY, 26);
  addDamageNumber(state, midX, midY - 44, 'CLASH!', '#ffd94a');
  first.hp = Math.max(1, first.hp - CLASH_DAMAGE);
  second.hp = Math.max(1, second.hp - CLASH_DAMAGE);
  first.vx = -first.facing * 120;
  second.vx = -second.facing * 120;
  first.moveHitDone = true;
  second.moveHitDone = true;
  state.hitstop = Math.max(state.hitstop, CLASH_HITSTOP_FRAMES);
  state.shake = Math.max(state.shake, SHAKE.heavy);
  return EVENT_CLASH;
}

/** One active-frame sweep: a melee move whose reach box meets the foe. */
export function tryMeleeHit(state, attacker, defender) {
  if (attacker.moveHitDone) return 0;
  const reach = fighterReachBox(attacker);
  if (!reach) return 0;
  if (!boxesOverlap(reach, fighterBodyBox(defender))) return 0;
  attacker.moveHitDone = true;
  return applyHit(state, attacker, defender, attacker.move);
}

/** Koba's Ember Toss: loose one slow ember that flies across the arena. */
export function launchEmber(state, attacker) {
  const move = attacker.def.moves.ranged;
  state.projectiles.push({
    x: attacker.x + attacker.facing * (attacker.def.width / 2 + 12),
    y: attacker.y - attacker.def.height * 0.62,
    vx: attacker.facing * move.projectileSpeed,
    owner: attacker,
    damage: move.damage,
    radius: 12,
    kind: 'ember',
    life: 240,
  });
}

/** Koba's Ember Quake: a shockwave that rolls both ways along the ground. */
export function launchQuake(state, attacker) {
  const move = attacker.def.moves.special;
  state.waves.push({
    x: attacker.x,
    radius: 30,
    maxRadius: move.reach,
    owner: attacker,
    damage: move.damage,
    hitDone: false,
    life: 40,
  });
  state.shake = Math.max(state.shake, SHAKE.special);
}

/** Step every projectile and shockwave; returns an event bitmask. */
export function updateProjectiles(state, dt) {
  let events = 0;
  const fighters = state.fighters;
  for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
    const p = state.projectiles[i];
    p.x += p.vx * dt;
    p.life -= 1;
    const foe = fighters.find((f) => f !== p.owner);
    if (foe && foe.hp > 0 && !hasInvulnerability(foe)) {
      const box = fighterBodyBox(foe);
      if (p.x > box.x - p.radius && p.x < box.x + box.width + p.radius
        && p.y > box.y - p.radius && p.y < box.y + box.height + p.radius) {
        const move = p.owner.def.moves.ranged;
        events |= applyHit(state, p.owner, foe, move);
        state.projectiles.splice(i, 1);
        continue;
      }
    }
    if (p.life <= 0 || p.x < 0 || p.x > 1280) state.projectiles.splice(i, 1);
  }
  for (let i = state.waves.length - 1; i >= 0; i -= 1) {
    const w = state.waves[i];
    w.radius += 640 * dt;
    w.life -= 1;
    const foe = fighters.find((f) => f !== w.owner);
    if (!w.hitDone && foe && foe.hp > 0 && foe.onGround && !hasInvulnerability(foe)) {
      if (Math.abs(foe.x - w.x) <= w.radius + foe.def.width / 2) {
        w.hitDone = true;
        events |= applyHit(state, w.owner, foe, w.owner.def.moves.special);
      }
    }
    if (w.life <= 0 || w.radius >= w.maxRadius) state.waves.splice(i, 1);
  }
  return events;
}

/** Sari's Tide Rush: while the dash runs she is invulnerable and passes through. */
export function updateTideRush(state, attacker, defender, dt) {
  if (attacker.state !== 'attack' || attacker.moveName !== 'special') return 0;
  if (attacker.moveTime < attacker.move.startup || attacker.moveTime >= attacker.move.startup + attacker.move.active) return 0;
  attacker.invulnerable = Math.max(attacker.invulnerable, 2);
  attacker.phasing = true;
  attacker.vx = attacker.facing * 540;
  attacker.specialCooldown -= dt * 60;
  if (attacker.specialHits >= attacker.move.maxChainHits) return 0;
  if (attacker.specialCooldown > 0) return 0;
  if (!boxesOverlap(fighterBodyBox(attacker), fighterBodyBox(defender))) return 0;
  attacker.specialHits += 1;
  attacker.specialCooldown = 6;
  return applyHit(state, attacker, defender, attacker.move);
}

/** Keep the fighters from standing inside each other (unless one is phasing). */
export function separateFighters(first, second) {
  if (first.phasing || second.phasing) return;
  if (first.hp <= 0 || second.hp <= 0) return;
  const minGap = (first.def.width + second.def.width) / 2 - 6;
  const gap = second.x - first.x;
  if (Math.abs(gap) >= minGap) return;
  const push = (minGap - Math.abs(gap)) / 2;
  const dir = gap >= 0 ? 1 : -1;
  first.x = Math.max(70, Math.min(1210, first.x - dir * push));
  second.x = Math.max(70, Math.min(1210, second.x + dir * push));
}

export { GROUND_Y };
