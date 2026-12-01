# Mothlight — a lantern-moth arcade game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/juzfamilys/best-arcade-game-20261201-2000-nonton/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/juzfamilys/best-arcade-game-20261201-2000-nonton/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Entry for the make.fun competition **best-arcade-game-20261201-2000** ("Make the best
arcade game", $100). Built for the @nonton account.

## The game

You are **Luma**, a lantern moth in a night garden. Thorn wasps drift down from the dark,
darters dive at you from wave 3, and glowing pollen falls like slow rain. Gather the
pollen, burst the wasps with light pulses, and chain pickups into a combo worth up to x5.

- **Move:** arrows / WASD, or steer with the mouse
- **Fire:** Space, Z, or click (hold to keep firing)
- **Pause:** P or Esc — **Mute:** M
- **Score:** pollen +10 × combo (combo grows with each pickup, resets when you are hit),
  wasp +50, darter +75, wave clear +100
- **Lives:** 3 hearts. A hit costs one life and your combo; a Bloom shield (every 2nd wave)
  absorbs one hit, Twin Light doubles your fire for 10 seconds
- **Waves:** each wave sends more wasps, faster, and from wave 2 the wasps shoot stings
  back at you. Game over shows your final score, best score and wave reached; Space
  restarts instantly

Everything is original: hand-drawn canvas art, synthesized WebAudio sounds, no copied
names, characters or levels. The game is static files under `game/` with no build step and
no network request — it plays offline in a desktop browser.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/index.html` — the page, one canvas
- `game/src/config.js` — all tuning numbers and colours
- `game/src/random.js` — seeded RNG (same seed, same game)
- `game/src/world.js` — rules and state: moth, pulses, wasps, pollen, waves, combo, lives
- `game/src/input.js` — keyboard and pointer input
- `game/src/audio.js` — synthesized sound effects (WebAudio, no audio files)
- `game/src/render.js` — canvas drawing: garden, entities, HUD, title / pause / game-over
- `game/src/shots.js` — the autopilot that stages the screenshot scenes
- `game/src/main.js` — boot and the fixed-step game loop
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to `/output` and
  writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — 3 real renders of the game (title, play, game over)

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=rjw8f9z8&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
