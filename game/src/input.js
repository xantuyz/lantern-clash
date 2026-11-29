// LANTERN CLASH — keyboard for two players on one keyboard, plus the
// input buffer that makes attacks come out when the player meant them.
// Keys are spread across different matrix rows so 4-6 keys at once still
// read on a cheap keyboard. Mute is U: M is already P2's ranged poke.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_REMATCH = 8;

export const PLAYER_KEYS = [
  {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    light: 'KeyF', heavy: 'KeyG', special: 'KeyH', ranged: 'KeyR',
  },
  {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    light: 'Comma', heavy: 'Period', special: 'Slash', ranged: 'KeyM',
  },
];

const PREVENTED = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Slash']);

/** A snapshot of one player's intent for a single fixed step. */
export function emptyPlayerInput() {
  return {
    left: false, right: false, jump: false, block: false,
    light: false, heavy: false, special: false, ranged: false,
  };
}

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();

  function onKeyDown(event) {
    if (PREVENTED.has(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onBlur() {
    held.clear();
  }

  function onPointerDown() {
    pressed.add('Pointer');
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);

  /** Menu-level actions pressed since the last call; consumes only those keys. */
  function takeActions() {
    let actions = 0;
    if (pressed.has('Enter') || pressed.has('NumpadEnter') || pressed.has('Space') || pressed.has('Pointer')) {
      actions |= ACTION_CONFIRM;
      pressed.delete('Enter');
      pressed.delete('NumpadEnter');
      pressed.delete('Space');
      pressed.delete('Pointer');
    }
    if (pressed.has('KeyP')) { actions |= ACTION_PAUSE; pressed.delete('KeyP'); }
    if (pressed.has('KeyU')) { actions |= ACTION_MUTE; pressed.delete('KeyU'); }
    if (pressed.has('KeyR')) { actions |= ACTION_REMATCH; pressed.delete('KeyR'); }
    return actions;
  }

  /** This step's held + edge-pressed keys for one player (keys, edge). */
  function playerInput(index) {
    const keys = PLAYER_KEYS[index];
    const snap = emptyPlayerInput();
    snap.left = held.has(keys.left);
    snap.right = held.has(keys.right);
    snap.block = held.has(keys.block);
    snap.jump = pressed.has(keys.jump);
    snap.light = pressed.has(keys.light);
    snap.heavy = pressed.has(keys.heavy);
    snap.special = pressed.has(keys.special);
    snap.ranged = pressed.has(keys.ranged);
    return snap;
  }

  /** Did this player press anything at all since the last step? */
  function playerActive(index) {
    const keys = PLAYER_KEYS[index];
    return Object.values(keys).some((code) => pressed.has(code) || held.has(code));
  }

  /** Clear edge presses after the world has read them for this step. */
  function endStep() {
    pressed.clear();
  }

  return { takeActions, playerInput, playerActive, endStep };
}

/**
 * A short input buffer: an attack pressed a few frames before the fighter
 * can act is remembered and fired as soon as the fighter is free, instead
 * of being dropped. One buffer per fighter, kept in the world.
 */
export function createInputBuffer() {
  return [];
}

export function bufferInput(buffer, action, frames) {
  if (buffer.length >= 3) buffer.shift();
  buffer.push({ action, framesLeft: frames });
}

export function tickInputBuffer(buffer) {
  for (let i = buffer.length - 1; i >= 0; i -= 1) {
    buffer[i].framesLeft -= 1;
    if (buffer[i].framesLeft <= 0) buffer.splice(i, 1);
  }
}

export function consumeBufferedInput(buffer) {
  if (buffer.length === 0) return null;
  return buffer.shift().action;
}
