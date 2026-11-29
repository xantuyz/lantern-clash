[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/xantuyz/lantern-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/xantuyz/lantern-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Built for the make.fun bounty: https://make.fun/bounty/best-two-player-fighting-game-20261129-1200

# LANTERN CLASH — Two-Player Fighting Game

A browser-based, two-player fighting game with AI opponents, keyboard controls, and LAN multiplayer.

## Features

- **Local 2P:** Player 1 (WASD + F/G) vs Player 2 (Arrows + ,/.)
- **AI Opponent:** Choose between three difficulty levels: Easy, Medium, or Hard
- **LAN Multiplayer:** Host or join over your local network
- **Game Modes:** Best of 3 or Best of 5 rounds
- **Game Controls:** Jump, punch, kick, block, dash, and special moves
- **Real-time Combat:** Health bars, timer, round system, and damage numbers
- **Audio:** Procedurally generated sound effects
- **Retro Visuals:** Pixel-art inspired lantern-lit arena

## How to Play

### Local 2-Player

1. Open `index.html` in your browser (or run the server below)
2. Click **"Player vs Player"**
3. Fight!

### Controls

| Player 1 | Player 2 |
|----------|----------|
| Move: A/D | Move: ←/→ |
| Jump: W | Jump: ↑ |
| Punch: F | Punch: , |
| Kick: G | Kick: . |
| Block: S | Block: ↓ |
| Dash: E | Dash: / |
| Special: Q | Special: RShift |

### AI Opponent

1. Click **"Player vs AI"**
2. Select difficulty: Easy, Medium, or Hard
3. Fight the AI!

### LAN Multiplayer

1. Run the server: `deno run -A main.ts`
2. Share your local IP with a friend
3. One player clicks **"Host Game"**, the other clicks **"Join Game"** and enters the host's code

## Tech Stack

- **Frontend:** HTML5 Canvas, CSS, JavaScript
- **Backend:** Deno, TypeScript, WebSockets
- **Audio:** Web Audio API

## Project Structure

```
├── game/          # Game engine and logic
├── screenshots/   # Game screenshots
├── vendor/        # Third-party libraries
├── index.html     # Main entry point
├── main.ts        # Deno server for LAN play
├── serve.ts       # Static file server
└── shots.json     # Screenshot metadata
```

## Development

```bash
# Start the server
deno run -A main.ts

# Or serve statically
deno run -A serve.ts
```

## License

MIT
