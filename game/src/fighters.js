// LANTERN CLASH — the two fighters: their stats, movesets and frame data.
// Koba is slow, long-reaching and armoured through his big swings; Sari is
// fast, short-reaching and paid in chained hits plus brief invulnerability
// while she dashes through her special. The numbers below are the whole
// match-up: reach, recovery and damage are deliberately different per move.

export function fighterKoba() {
  return {
    id: 'koba',
    name: 'KOBA',
    title: 'The Ember Smith',
    colour: '#e8491d',
    dark: '#8f2a0c',
    skin: '#e8b48a',
    width: 84,
    height: 168,
    walkSpeed: 150,
    jumpSpeed: 780,
    maxJumps: 1,
    spawnX: 380,
    moves: {
      light: {
        name: 'Hammer Jab', strength: 'light', startup: 6, active: 4, recovery: 10,
        reach: 70, damage: 5, hitstop: 4, knockback: 60, hitstun: 12, armour: false,
      },
      heavy: {
        name: 'Ember Arc', strength: 'heavy', startup: 14, active: 6, recovery: 26,
        reach: 120, damage: 12, hitstop: 7, knockback: 140, hitstun: 20, armour: true,
      },
      ranged: {
        name: 'Ember Toss', strength: 'light', startup: 12, active: 2, recovery: 18,
        reach: 0, damage: 6, hitstop: 4, knockback: 70, hitstun: 12, armour: false,
        projectile: true, projectileSpeed: 330,
      },
      special: {
        name: 'Ember Quake', strength: 'special', startup: 18, active: 8, recovery: 30,
        reach: 320, damage: 20, hitstop: 10, knockback: 220, hitstun: 30, armour: true,
        kind: 'quake', meterCost: 100,
      },
    },
  };
}

export function fighterSari() {
  return {
    id: 'sari',
    name: 'SARI',
    title: 'The Tide Dancer',
    colour: '#19b8d8',
    dark: '#0b5f7a',
    skin: '#f2c9a0',
    width: 64,
    height: 176,
    walkSpeed: 230,
    jumpSpeed: 820,
    maxJumps: 2,
    spawnX: 900,
    moves: {
      light: {
        name: 'Tide Kick', strength: 'light', startup: 4, active: 3, recovery: 7,
        reach: 55, damage: 4, hitstop: 4, knockback: 50, hitstun: 10, armour: false,
      },
      heavy: {
        name: 'Sash Cyclone', strength: 'heavy', startup: 10, active: 5, recovery: 18,
        reach: 90, damage: 8, hitstop: 7, knockback: 120, hitstun: 18, armour: false,
      },
      ranged: {
        name: 'Tide Lash', strength: 'light', startup: 9, active: 4, recovery: 14,
        reach: 150, damage: 5, hitstop: 4, knockback: 60, hitstun: 12, armour: false,
      },
      special: {
        name: 'Tide Rush', strength: 'special', startup: 10, active: 12, recovery: 20,
        reach: 70, damage: 6, hitstop: 10, knockback: 160, hitstun: 16, armour: false,
        kind: 'rush', meterCost: 100, maxChainHits: 3,
      },
    },
  };
}

/** A live fighter in the arena: definition plus per-round mutable state. */
export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: 600,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    displayHp: 100,
    meter: 0,
    wins: 0,
    state: 'idle',
    stateTime: 0,
    move: null,
    moveName: null,
    moveTime: 0,
    moveHitDone: false,
    blocking: false,
    jumps: 0,
    coyote: 0,
    flash: 0,
    invulnerable: 0,
    phasing: false,
    combo: 0,
    comboTimer: 0,
    specialHits: 0,
    specialCooldown: 0,
    walkPhase: 0,
    onGround: true,
  };
}

/** Total length of a move in frames: startup + active + recovery. */
export function moveDuration(move) {
  return move.startup + move.active + move.recovery;
}

/** Is the fighter mid-swing with armour (light hits cannot stagger him)? */
export function hasArmour(fighter) {
  if (fighter.state !== 'attack' || !fighter.move) return false;
  if (!fighter.move.armour) return false;
  return fighter.moveTime < fighter.move.startup + fighter.move.active;
}

/** Is the fighter briefly invulnerable (Sari dashing through her special)? */
export function hasInvulnerability(fighter) {
  return fighter.invulnerable > 0;
}

/** Body box of a fighter, in arena coordinates (x is the feet centre). */
export function fighterBodyBox(fighter) {
  const half = fighter.def.width / 2;
  return {
    x: fighter.x - half,
    y: fighter.y - fighter.def.height,
    width: fighter.def.width,
    height: fighter.def.height,
  };
}

/** Weapon reach box while a move is in its active frames, or null. */
export function fighterReachBox(fighter) {
  if (fighter.state !== 'attack' || !fighter.move) return null;
  const move = fighter.move;
  if (fighter.moveTime < move.startup || fighter.moveTime >= move.startup + move.active) return null;
  if (move.projectile) return null;
  const reach = move.reach;
  const front = fighter.x + fighter.facing * (fighter.def.width / 2);
  return {
    x: fighter.facing > 0 ? front : front - reach,
    y: fighter.y - fighter.def.height + 18,
    width: reach,
    height: 96,
  };
}

/** Do two axis-aligned boxes overlap? */
export function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}
