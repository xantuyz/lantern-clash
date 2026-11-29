// LANTERN CLASH — the world: the match itself. It owns the fighters, the
// round (see round.js), projectiles, particles and the clock, and steps all
// of them forward one fixed 1/60 s step at a time. The screens the player
// sees are title -> versus -> fight -> round end -> match end; the world
// moves between them and the renderer paints what is there.

import {
  ARENA_LEFT,
  ARENA_RIGHT,
  CPU_IDLE_FRAMES,
  GRAVITY,
  GROUND_Y,
  HITSTOP,
  INPUT_BUFFER_FRAMES,
  MAX_HP,
  ROUND_TIME,
  STEP,
} from './config.js';
import { createRandom } from './random.js';
import {
  createFighter,
  fighterKoba,
  fighterSari,
  moveDuration,
} from './fighters.js';
import {
  EVENT_KO,
  checkWeaponClash,
  launchEmber,
  launchQuake,
  separateFighters,
  startAttack,
  tryMeleeHit,
  updateProjectiles,
  updateTideRush,
} from './combat.js';
import { cpuDecide, cpuShouldTakeOver, createCpuPilot } from './ai.js';
import {
  ROUND_PHASE_END,
  ROUND_PHASE_FIGHT,
  ROUND_PHASE_KO,
  createRound,
  declareKnockout,
  declareRoundDraw,
  declareTimeUp,
  roundWinnerTakesMatch,
  startRoundIntro,
  updateRound,
} from './round.js';
import { bufferInput, consumeBufferedInput, createInputBuffer, emptyPlayerInput, tickInputBuffer } from './input.js';

export const EVENT_ROUND_END = 32;
export const EVENT_MATCH_END = 64;
export const EVENT_ROUND_START = 128;

export function createWorld(random) {
  const state = {
    random,
    time: 0,
    hitstop: 0,
    shake: 0,
    fighters: [],
    projectiles: [],
    waves: [],
    sparks: [],
    damageNumbers: [],
    particles: [],
    lanterns: [],
    rooftops: [],
    stars: [],
    round: createRound(1),
    matchWinner: -1,
    phase: 'title',
    idleFramesP2: 0,
    cpuActive: false,
    cpuPilot: null,
    buffers: [createInputBuffer(), createInputBuffer()],
  };

  for (let i = 0; i < 16; i += 1) {
    state.lanterns.push({
      x: 60 + random() * 1160,
      y: 150 + random() * 240,
      speed: 0.5 + random() * 0.8,
      phase: random() * Math.PI * 2,
      lit: random() < 0.85,
    });
  }
  for (let i = 0; i < 7; i += 1) {
    state.rooftops.push({ x: 40 + i * 180 + random() * 40, w: 110 + random() * 60, h: 60 + random() * 90 });
  }
  for (let i = 0; i < 70; i += 1) {
    state.stars.push({ x: random() * 1280, y: random() * 320, phase: random() * Math.PI * 2 });
  }

  function resetFighters() {
    const koba = createFighter(fighterKoba(), fighterKoba().spawnX, 1);
    const sari = createFighter(fighterSari(), fighterSari().spawnX, -1);
    koba.wins = state.fighters[0] ? state.fighters[0].wins : 0;
    sari.wins = state.fighters[1] ? state.fighters[1].wins : 0;
    state.fighters = [koba, sari];
  }

  function reset() {
    state.time = 0;
    state.hitstop = 0;
    state.shake = 0;
    state.projectiles = [];
    state.waves = [];
    state.sparks = [];
    state.damageNumbers = [];
    state.particles = [];
    state.round = createRound(1);
    state.matchWinner = -1;
    state.phase = 'title';
    state.idleFramesP2 = 0;
    state.cpuActive = false;
    state.cpuPilot = createCpuPilot(createRandom(1234));
    state.buffers = [createInputBuffer(), createInputBuffer()];
    resetFighters();
  }

  function startMatch() {
    state.fighters[0].wins = 0;
    state.fighters[1].wins = 0;
    state.round = createRound(1);
    state.matchWinner = -1;
    startRound();
  }

  function startRound() {
    resetFighters();
    state.projectiles = [];
    state.waves = [];
    state.sparks = [];
    state.damageNumbers = [];
    state.particles = [];
    startRoundIntro(state.round);
    state.phase = 'versus';
  }

  function endRoundWithWinner(winnerIndex) {
    const winner = state.fighters[winnerIndex];
    winner.wins += 1;
    winner.state = 'win';
    winner.stateTime = 0;
    if (roundWinnerTakesMatch(winner.wins)) {
      state.matchWinner = winnerIndex;
      state.phase = 'matchEnd';
      return EVENT_MATCH_END;
    }
    return EVENT_ROUND_END;
  }

  function stepFighter(fighter, foe, input, dt) {
    if (fighter.hp <= 0) return;
    if (fighter.flash > 0) fighter.flash -= 1;
    if (fighter.invulnerable > 0) fighter.invulnerable -= 1;
    if (fighter.comboTimer > 0) fighter.comboTimer -= 1;
    if (fighter.state === 'hit' && fighter.stateTime >= 0) {
      fighter.stateTime += dt;
    }

    const canAct = fighter.state === 'idle' || fighter.state === 'walk';
    const attackReady = canAct && fighter.onGround;

    if (input.jump && (canAct || fighter.state === 'jump')) {
      tryJump(fighter);
    }
    if (input.light) bufferInput(state.buffers[fighter === state.fighters[0] ? 0 : 1], 'light', INPUT_BUFFER_FRAMES);
    if (input.heavy) bufferInput(state.buffers[fighter === state.fighters[0] ? 0 : 1], 'heavy', INPUT_BUFFER_FRAMES);
    if (input.special) bufferInput(state.buffers[fighter === state.fighters[0] ? 0 : 1], 'special', INPUT_BUFFER_FRAMES);
    if (input.ranged) bufferInput(state.buffers[fighter === state.fighters[0] ? 0 : 1], 'ranged', INPUT_BUFFER_FRAMES);

    if (attackReady) {
      const action = consumeBufferedInput(state.buffers[fighter === state.fighters[0] ? 0 : 1]);
      if (action === 'special' && fighter.meter >= 100) {
        startAttack(fighter, 'special');
        fighter.meter = 0;
        if (fighter.moveName === 'special' && fighter.def.moves.special.kind === 'quake') {
          launchQuake(state, fighter);
        }
      } else if (action === 'ranged' && fighter.def.moves.ranged.projectile) {
        startAttack(fighter, 'ranged');
      } else if (action === 'light' || action === 'heavy' || action === 'ranged') {
        startAttack(fighter, action);
      }
    }

    if (fighter.state === 'attack') {
      fighter.moveTime += 1;
      // A swing plants the fighter's feet — except Sari's Tide Rush, whose
      // dash velocity is set by updateTideRush and must survive the step.
      const rushing = fighter.moveName === 'special'
        && fighter.def.moves.special.kind === 'rush'
        && fighter.moveTime >= fighter.move.startup
        && fighter.moveTime < fighter.move.startup + fighter.move.active;
      if (!rushing) fighter.vx = 0;
      const move = fighter.move;
      if (move.projectile && fighter.moveTime === move.startup) launchEmber(state, fighter);
      if (fighter.moveTime >= moveDuration(move)) {
        fighter.state = 'idle';
        fighter.stateTime = 0;
        fighter.move = null;
        fighter.moveName = null;
        fighter.phasing = false;
      }
    } else if (input.block && fighter.onGround && fighter.state !== 'hit') {
      fighter.state = 'block';
      fighter.blocking = true;
      fighter.vx = 0;
    } else if (fighter.state === 'block') {
      fighter.state = 'idle';
      fighter.blocking = false;
    }

    if (fighter.state === 'idle' || fighter.state === 'walk') {
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      if (dir !== 0) {
        fighter.state = 'walk';
        fighter.vx = dir * fighter.def.walkSpeed;
        fighter.walkPhase += dt * 10;
        fighter.facing = dir;
      } else {
        fighter.state = 'idle';
        fighter.vx = 0;
      }
    } else if (fighter.state === 'jump') {
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      if (dir !== 0) fighter.vx = dir * fighter.def.walkSpeed * 0.8;
    }

    if (!fighter.onGround) {
      fighter.vy += GRAVITY * dt;
    }
    fighter.x += fighter.vx * dt;
    fighter.y += fighter.vy * dt;
    if (fighter.y >= GROUND_Y) {
      fighter.y = GROUND_Y;
      fighter.vy = 0;
      fighter.onGround = true;
      fighter.jumps = 0;
      if (fighter.state === 'jump') fighter.state = 'idle';
    }
    fighter.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, fighter.x));

    if (fighter.state === 'hit') {
      const stunFrames = fighter.lastHitstun ?? 12;
      if (fighter.stateTime * 60 >= stunFrames) {
        fighter.state = 'idle';
        fighter.stateTime = 0;
        fighter.vx = 0;
      }
    }
    if (fighter.vx !== 0 && fighter.onGround && fighter.state !== 'attack') {
      fighter.vx *= 0.8;
      if (Math.abs(fighter.vx) < 5) fighter.vx = 0;
    }

    fighter.displayHp += (fighter.hp - fighter.displayHp) * 0.08;
    if (Math.abs(fighter.displayHp - fighter.hp) < 0.2) fighter.displayHp = fighter.hp;
  }

  function tryJump(fighter) {
    if (fighter.onGround || fighter.coyote > 0) {
      fighter.vy = -fighter.def.jumpSpeed;
      fighter.onGround = false;
      fighter.jumps = 1;
      fighter.coyote = 0;
      fighter.state = 'jump';
      fighter.stateTime = 0;
    } else if (fighter.jumps < fighter.def.maxJumps) {
      fighter.vy = -fighter.def.jumpSpeed * 0.92;
      fighter.jumps += 1;
      fighter.state = 'jump';
      fighter.stateTime = 0;
    }
  }

  function step(dt, input1, input2) {
    state.time += dt;
    let events = 0;

    if (state.phase === 'title') {
      for (const f of state.fighters) {
        f.state = 'idle';
        f.stateTime += dt;
      }
      return 0;
    }

    if (state.phase === 'versus' || state.phase === 'fight'
      || state.phase === 'roundEnd' || state.phase === 'matchEnd') {
      const transition = updateRound(state.round, dt);
      if (transition === 'fight') {
        state.phase = 'fight';
        events |= EVENT_ROUND_START;
      } else if (transition === 'timeout') {
        const [a, b] = state.fighters;
        if (a.hp === b.hp) {
          declareRoundDraw(state.round);
          state.phase = 'roundEnd';
        } else {
          const winnerIndex = a.hp > b.hp ? 0 : 1;
          declareTimeUp(state.round, winnerIndex);
          state.phase = 'roundEnd';
          events |= endRoundWithWinner(winnerIndex);
        }
      } else if (transition === 'ko-end') {
        state.phase = 'roundEnd';
        events |= endRoundWithWinner(state.round.winner);
      } else if (transition === 'round-over') {
        if (state.round.draw) {
          state.round = createRound(state.round.number);
          startRound();
        } else if (state.matchWinner < 0) {
          state.round = createRound(state.round.number + 1);
          startRound();
        }
      }
    }

    if (state.phase === 'roundEnd' || state.phase === 'matchEnd') {
      updateCosmetics(dt);
      return events;
    }

    if (state.phase !== 'fight') {
      updateCosmetics(dt);
      return events;
    }

    if (input2 && !state.cpuActive) {
      const active = input2.left || input2.right || input2.jump || input2.block
        || input2.light || input2.heavy || input2.special || input2.ranged;
      if (active) state.idleFramesP2 = 0;
      else state.idleFramesP2 += 1;
      if (cpuShouldTakeOver(state.idleFramesP2, CPU_IDLE_FRAMES)) {
        state.cpuActive = true;
        state.cpuPilot = createCpuPilot(createRandom(20261129));
      }
    }
    if (state.cpuActive) input2 = cpuDecide(state.cpuPilot, state.fighters[1], state.fighters[0]);
    if (!input1) input1 = emptyPlayerInput();
    if (!input2) input2 = emptyPlayerInput();

    if (state.hitstop > 0) {
      state.hitstop -= 1;
      updateCosmetics(dt);
      return events;
    }

    const timeScale = state.round.phase === 'ko' ? 0.35 : 1;
    const sdt = dt * timeScale;

    const [f1, f2] = state.fighters;
    f1.facing = f1.x <= f2.x ? 1 : -1;
    f2.facing = f2.x <= f1.x ? 1 : -1;

    tickInputBuffer(state.buffers[0]);
    tickInputBuffer(state.buffers[1]);
    stepFighter(f1, f2, input1, sdt);
    stepFighter(f2, f1, input2, sdt);

    events |= checkWeaponClash(state, f1, f2);
    events |= tryMeleeHit(state, f1, f2);
    events |= tryMeleeHit(state, f2, f1);
    events |= updateTideRush(state, f1, f2, sdt);
    events |= updateTideRush(state, f2, f1, sdt);
    events |= updateProjectiles(state, sdt);
    separateFighters(f1, f2);

    if (state.round.phase === ROUND_PHASE_FIGHT) {
      const loserIndex = state.fighters.findIndex((f) => f.hp <= 0);
      if (loserIndex >= 0) {
        declareKnockout(state.round, 1 - loserIndex);
        events |= EVENT_KO;
      }
    }

    updateCosmetics(dt);
    return events;
  }

  function updateCosmetics(dt) {
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    for (let i = state.sparks.length - 1; i >= 0; i -= 1) {
      state.sparks[i].life -= 1;
      if (state.sparks[i].life <= 0) state.sparks.splice(i, 1);
    }
    for (let i = state.damageNumbers.length - 1; i >= 0; i -= 1) {
      state.damageNumbers[i].life -= 1;
      if (state.damageNumbers[i].life <= 0) state.damageNumbers.splice(i, 1);
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.life -= 1;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
  }

  reset();
  return {
    state,
    reset,
    startMatch,
    startRound,
    endRoundWithWinner,
    step,
  };
}

export { createRandom, ROUND_TIME, STEP, MAX_HP, HITSTOP, EVENT_KO };
