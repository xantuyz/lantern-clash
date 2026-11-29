// LANTERN CLASH — the round state machine: one round's life, in the open.
// intro (fighters announced) -> fight (timer runs) -> ko / time-up / draw
// -> end (banner, winner's pip) -> the next round, or the match winner.
// The world owns the fighters; this file owns only the round's phase and
// its transitions, so the flow reads top to bottom in the dossier outline.

import {
  FIGHT_BANNER_SECONDS,
  KO_SLOWMO_SECONDS,
  ROUND_END_SECONDS,
  ROUND_INTRO_SECONDS,
  ROUND_TIME,
  ROUNDS_TO_WIN,
} from './config.js';

export const ROUND_PHASE_INTRO = 'intro';
export const ROUND_PHASE_FIGHT = 'fight';
export const ROUND_PHASE_KO = 'ko';
export const ROUND_PHASE_END = 'end';

export function createRound(number) {
  return {
    number,
    phase: ROUND_PHASE_INTRO,
    phaseTime: 0,
    timeLeft: ROUND_TIME,
    winner: -1,
    draw: false,
    byKnockout: false,
    slowmoLeft: 0,
  };
}

/** Announce the round and hold the fighters until FIGHT. */
export function startRoundIntro(round) {
  round.phase = ROUND_PHASE_INTRO;
  round.phaseTime = 0;
  round.timeLeft = ROUND_TIME;
  round.winner = -1;
  round.draw = false;
  round.byKnockout = false;
  round.slowmoLeft = 0;
}

/** The intro banner has played: the round is live. */
export function beginRoundFight(round) {
  round.phase = ROUND_PHASE_FIGHT;
  round.phaseTime = 0;
}

/**
 * A fighter's health hit zero: slow motion, the K.O. banner, then the end
 * phase. Returns the winner's index.
 */
export function declareKnockout(round, winnerIndex) {
  round.phase = ROUND_PHASE_KO;
  round.phaseTime = 0;
  round.winner = winnerIndex;
  round.byKnockout = true;
  round.slowmoLeft = KO_SLOWMO_SECONDS;
  return winnerIndex;
}

/** The timer ran out: the fighter with more health takes the round. */
export function declareTimeUp(round, winnerIndex) {
  round.phase = ROUND_PHASE_END;
  round.phaseTime = 0;
  round.winner = winnerIndex;
  round.byKnockout = false;
  round.slowmoLeft = 0;
  return winnerIndex;
}

/** Equal health at time: nobody takes the round; it is replayed. */
export function declareRoundDraw(round) {
  round.phase = ROUND_PHASE_END;
  round.phaseTime = 0;
  round.winner = -1;
  round.draw = true;
  round.byKnockout = false;
}

/**
 * Advance one fixed step of round time. Returns 'fight' when the intro
 * ends, 'ko-end' when the slow-motion KO finishes, 'round-over' when the
 * end banner has played, 'timeout' when the clock hits zero, else null.
 */
export function updateRound(round, dt) {
  round.phaseTime += dt;
  if (round.phase === ROUND_PHASE_INTRO) {
    if (round.phaseTime >= ROUND_INTRO_SECONDS + FIGHT_BANNER_SECONDS) {
      beginRoundFight(round);
      return 'fight';
    }
    return null;
  }
  if (round.phase === ROUND_PHASE_FIGHT) {
    round.timeLeft -= dt;
    if (round.timeLeft <= 0) {
      round.timeLeft = 0;
      return 'timeout';
    }
    return null;
  }
  if (round.phase === ROUND_PHASE_KO) {
    round.slowmoLeft -= dt;
    if (round.slowmoLeft <= 0) {
      round.phase = ROUND_PHASE_END;
      round.phaseTime = 0;
      return 'ko-end';
    }
    return null;
  }
  if (round.phase === ROUND_PHASE_END) {
    if (round.phaseTime >= ROUND_END_SECONDS) return 'round-over';
    return null;
  }
  return null;
}

/** Has this round's winner already taken enough rounds to win the match? */
export function roundWinnerTakesMatch(wins) {
  return wins >= ROUNDS_TO_WIN;
}

/** Banner text for the round's current phase. */
export function roundBannerText(round) {
  if (round.phase === ROUND_PHASE_INTRO) {
    return round.phaseTime < ROUND_INTRO_SECONDS ? `ROUND ${round.number}` : 'FIGHT!';
  }
  if (round.phase === ROUND_PHASE_KO) return 'K.O.!';
  if (round.phase === ROUND_PHASE_END) {
    if (round.draw) return 'DRAW';
    if (round.byKnockout) return 'K.O.!';
    return 'TIME UP';
  }
  return '';
}
