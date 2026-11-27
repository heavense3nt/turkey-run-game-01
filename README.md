[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/competitions/turkey-run-game-01) [![rank](https://make.fun/badge/turkey-run-game-01/heavense3nt/turkey-run-game-01/rank.svg)](https://make.fun/competitions/turkey-run-game-01/leaderboard) [![reward](https://make.fun/badge/turkey-run-game-01/heavense3nt/turkey-run-game-01/reward.svg)](https://make.fun/competitions/turkey-run-game-01)

# Turkey Run — The Great Thanksgiving Escape

Thanksgiving is coming. The farmer has the oven hot and the carving knife
sharpened. You are Gobbles, the turkey. Run 2,000 metres from the farmyard,
through the cornfield and the kitchen, to the forest — or become dinner.

A complete 2D canvas runner, played with keyboard and mouse, in plain static
files under `game/` — no build step, no network requests, all art drawn in
code and all sound synthesised with WebAudio.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with
`node serve.ts` and open http://localhost:8080).

- **SPACE / ↑ / W / click (upper half)** — jump. Press again mid-air for a
  double jump.
- **↓ / S / click (lower half)** — slide under the swinging carving knife.
- **P** — pause. **M** — mute. **ENTER** — confirm.

Dodge hay bales, fences, scarecrows, corn stalks, ovens, boiling pots and
rolling pins. Grab corn for points (combos pay extra), pumpkin pie for an
extra life, and a golden feather for a 3-second shield. Every hit costs a
life and the farmer lunges closer behind you — three hits and you're caught.
Reach the forest at 2,000 m and you escape.

## What is in the game

- Title screen, HUD (score, distance, stage, lives, farmer-proximity meter,
  combo), pause, caught and escaped end screens, restart.
- Four stages that get faster and throw new dangers: the farmyard, the
  cornfield, the kitchen, the great escape.
- A farmer who chases, lunges closer on every hit and drifts back while you
  run clean.
- Particles (dust, feathers, sparks, splashes, confetti), drifting autumn
  leaves, parallax hills, barn and corn rows, screen shake, squash-and-stretch.
- Synthesised sound: jump, gobble, pickup chimes, hit thud, stage fanfares,
  a plucky background loop — no audio files.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with `buildDossier`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/index.html` — the page (1280×720 canvas).
- `game/src/config.js` — tuning constants and the obstacle catalogue.
- `game/src/random.js` — seeded RNG for reproducible runs.
- `game/src/audio.js` — WebAudio sound effects and music.
- `game/src/world.js` — rules: physics, spawning, collisions, stages, scoring.
- `game/src/render.js` — all canvas drawing: scenery, actors, HUD, screens.
- `game/src/input.js` — keyboard and mouse input.
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=...`).
- `game/src/main.js` — the game loop and screen flow.
- `screenshots/` — 4 real renders of the game itself: title, gameplay,
  caught, escaped.
- `serve.ts` — a tiny static server for local play.

## Entry

Built for the make.fun bounty
[turkey-run-game-01](https://make.fun/competitions/turkey-run-game-01)
("Make the best turkey escape game", $250, top 20 entries share the prize).
License: MIT.
