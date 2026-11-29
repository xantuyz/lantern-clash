[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/xantuyz/lantern-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/xantuyz/lantern-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Built for the make.fun bounty: https://make.fun/bounty/best-two-player-fighting-game-20261129-1200

# LANTERN CLASH — Duel of the Last Lights

A complete two-player fighting game that runs offline in a desktop browser
from its own static files. Two fighters duel on a lantern-lit pier:
**Koba, the Ember Smith** (slow, long reach, armoured heavy swings) versus
**Sari, the Tide Dancer** (fast, short reach, chained hits and a dashing
special). Best of 3 rounds, 60 seconds a round, first to 2 round wins.

Repo: https://github.com/xantuyz/lantern-clash

## How to play

Open `game/index.html` through any static server (for example
`node serve.ts`, then http://localhost:8080) and press Enter.

- **Player 1 (Koba):** `A` / `D` move, `W` jump, `S` block, `F` light,
  `G` heavy, `H` special (needs a full meter), `R` ember toss.
- **Player 2 (Sari):** `←` / `→` move, `↑` jump, `↓` block, `,` light,
  `.` heavy, `/` special (needs a full meter), `M` tide lash.
- **Everyone:** `Enter` start, `P` pause, `R` rematch after a match,
  `U` mute.

Leave player 2 alone for five seconds and the CPU takes over, so the game
also plays solo.

## The match-up

- **Koba** hits far and hard: his Ember Arc reaches 120 px for 12 damage,
  and his Ember Quake shockwave rolls both ways for 20. Light hits cannot
  stagger him mid-swing (armour). He is slow, and his big swings recover
  slowly — punish them.
- **Sari** is fast and chains: hits landed inside a short window add
  damage (up to +3), and her Tide Rush dashes through the opponent with
  brief invulnerability, landing up to three slashes. She must get close:
  her kick only reaches 55 px.
- Meter builds when you land hits, take hits, or block. Blocking takes
  1 chip damage. Hitstop freezes the action briefly on every clean hit;
  simultaneous weapon swings clash in a big spark and shove both
  fighters apart.

## Screenshots

The four screenshots in `screenshots/` are real renders of this code,
staged deterministically (`game/src/shots.js`, seed 7): open the game at
`?shot=clash&seed=7` (and `versus`, `special`, `ko`) and capture the frame
once `window.__shotReady` is true.

## Files

- `game/index.html` + `game/src/` — the whole game, no libraries, no
  network: `config.js` constants, `random.js` seeded RNG, `fighters.js`
  the two fighters, `input.js` keyboard + input buffer, `combat.js`
  hitboxes and hits, `round.js` the round state machine,
  `world.js` the match, `ai.js` the CPU pilot, `audio.js` synthesised
  sound, `render.js` all drawing, `shots.js` screenshot staging,
  `main.js` boot and the fixed-step loop.
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`,
  writes `dossier.json`).
- `shots.json` — the four staged screenshots: `?shot=clash|versus|special|ko`
  with `&seed=7`.
