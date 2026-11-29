// LANTERN CLASH — boot and the one loop: input is read every frame, the
// world advances in fixed 1/60 s steps, and the renderer paints what is
// there. Screens: title -> versus -> fight -> round end -> match end.
// ?seed=N fixes the lanterns and sparks. ?shot=clash|versus|special|ko
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_KO, EVENT_MATCH_END, EVENT_ROUND_END, EVENT_ROUND_START } from './world.js';
import { EVENT_BLOCK, EVENT_CLASH, EVENT_HIT, EVENT_SPECIAL } from './combat.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_REMATCH, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_FIGHT, SCREEN_MATCH_END, SCREEN_PAUSED, SCREEN_TITLE, SCREEN_VERSUS } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

// Exposed for play-testing from the console or automation: read hp, phase,
// round number and drive scripted inputs without touching the keyboard.
window.__world = world;

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    audio.unlock();
    world.startMatch();
    screen = SCREEN_VERSUS;
    announce('Round 1. Koba versus Sari. Fight!');
  }

  function playEventSounds(events) {
    if (events & EVENT_HIT) audio.playHit('light');
    if (events & EVENT_BLOCK) audio.playBlock();
    if (events & EVENT_CLASH) audio.playClash();
    if (events & EVENT_SPECIAL) audio.playSpecial();
    if (events & EVENT_KO) audio.playKo();
    if (events & EVENT_ROUND_START) audio.playRoundStart();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_PAUSE && (screen === SCREEN_FIGHT || screen === SCREEN_VERSUS)) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
      screen = world.state.phase === 'versus' ? SCREEN_VERSUS : SCREEN_FIGHT;
      announce('Playing.');
      return;
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startMatch();
      else if (screen === SCREEN_MATCH_END) startMatch();
      return;
    }
    if (actions & ACTION_REMATCH && screen === SCREEN_MATCH_END) {
      startMatch();
    }
  }

  function step() {
    const events = world.step(STEP, input.playerInput(0), input.playerInput(1));
    input.endStep();
    playEventSounds(events);
    const phase = world.state.phase;
    if (events & EVENT_MATCH_END) {
      screen = SCREEN_MATCH_END;
      const winner = world.state.fighters[world.state.matchWinner];
      announce(`${winner.def.name} wins the match. Press R for a rematch.`);
    } else if (events & EVENT_ROUND_END) {
      const winner = world.state.fighters[world.state.round.winner];
      announce(`${winner.def.name} takes round ${world.state.round.number}.`);
    } else if (phase === 'versus' && screen !== SCREEN_VERSUS && screen !== SCREEN_PAUSED) {
      screen = SCREEN_VERSUS;
    } else if (phase === 'fight' && screen !== SCREEN_FIGHT && screen !== SCREEN_PAUSED) {
      screen = SCREEN_FIGHT;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      world.step(STEP, input.playerInput(0), input.playerInput(1));
      input.endStep();
    } else if (screen === SCREEN_FIGHT || screen === SCREEN_VERSUS) {
      while (accumulator >= STEP && (screen === SCREEN_FIGHT || screen === SCREEN_VERSUS)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      input.endStep();
    }
    renderer.draw(world.state, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (screen === SCREEN_FIGHT || screen === SCREEN_VERSUS)) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Lantern Clash. Press Enter to fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
