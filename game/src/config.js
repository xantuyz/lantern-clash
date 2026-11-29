// LANTERN CLASH — shared constants: arena, timing, frame data, colours.
// One place for every number the combat, world and renderer agree on.

export const STEP = 1 / 60;
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const GROUND_Y = 600;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const GRAVITY = 2100;

export const MAX_HP = 100;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const METER_MAX = 100;
export const METER_ON_HIT = 6;
export const METER_ON_TAKEN = 3;
export const METER_ON_BLOCK = 2;
export const CHIP_DAMAGE = 1;
export const INPUT_BUFFER_FRAMES = 6;
export const CPU_IDLE_FRAMES = 300;

export const BEST_KEY = 'lantern-clash-best';

// Hitstop (frozen frames) per hit strength, screen shake in pixels.
export const HITSTOP = { light: 4, heavy: 7, special: 10, ko: 14 };
export const SHAKE = { light: 3, heavy: 7, special: 12 };

export const COLOURS = {
  skyTop: '#160d2e',
  skyMid: '#3a1e52',
  skyLow: '#0d0a1f',
  moon: '#ffe9b8',
  pierDark: '#4a2f1d',
  pierLight: '#6b4423',
  pierEdge: '#8a5a30',
  koba: '#e8491d',
  kobaDark: '#8f2a0c',
  kobaSkin: '#e8b48a',
  sari: '#19b8d8',
  sariDark: '#0b5f7a',
  sariSkin: '#f2c9a0',
  spark: '#ffd94a',
  ember: '#ff7a2a',
  tide: '#4ad8ff',
  hudBack: '#101018',
  hudEdge: '#f5e9c8',
};

export const ROUND_INTRO_SECONDS = 1.5;
export const FIGHT_BANNER_SECONDS = 0.7;
export const ROUND_END_SECONDS = 2.4;
export const KO_SLOWMO_SECONDS = 1.2;
export const KO_SLOWMO_SCALE = 0.35;

// Weapon-clash chip damage: both fighters lose a little health when their
// weapons meet, so the clash visibly marks both health bars.
export const CLASH_DAMAGE = 2;
export const CLASH_HITSTOP_FRAMES = 10;
