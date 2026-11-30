# EMBERFALL — Survive the Long Night

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/kitulaja7/emberfall/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/kitulaja7/emberfall/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

A top-down 2D survival game for the [make.fun best survival game bounty](https://make.fun/c/best-survival-game-20261130-2200). Gather by day, build a fire, survive the wolves after dark.

**Play it:** serve `game/` with any static server and open `game/index.html`
in desktop Chrome — no build step, no network requests.

## How to play

- **WASD / arrows** — move (Shift to run), **click** — gather a resource or
  strike a wolf (click a distant tree and Asha walks over to it).
- **Gather:** trees → wood, rocks → stone, berry bushes → berries,
  grass → fiber.
- **Build & craft:** `C` campfire (light + warmth, wolves fear it, cooks meat),
  `F` wood wall, `T` torch, `V` spear, `Q` eat a berry, `E` eat meat.
- **Survive:** hunger always falls; an empty belly eats your health. At night
  the pack hunts — stay near firelight or fight with the spear. Each dawn
  survived is one more night on your count.

## Layout

- `game/index.html` — the page, a 1280×720 canvas.
- `game/src/config.js` — all tunables and crafting recipes.
- `game/src/random.js` — seeded RNG (deterministic world & screenshots).
- `game/src/world.js` — island generation: trees, rocks, bushes, grass, ponds.
- `game/src/player.js` — movement, health / hunger / stamina, inventory.
- `game/src/wolves.js` — the night threat: stalk, chase, bite, fear of fire.
- `game/src/crafting.js` — gather / craft / build rules.
- `game/src/render.js` — the world, day/night light, HUD, panels.
- `game/src/input.js` — keyboard + mouse.
- `game/src/audio.js` — synthesized WebAudio effects, no audio files.
- `game/src/shots.js` — staged deterministic scenes for the screenshots.
- `game/src/main.js` — boot, game loop, day/night clock, camera.
- `main.ts` — the make.fun entrypoint: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with `vendor/makefun-game.ts`.
- `screenshots/` — the four judged frames, real renders of this code.

## License

MIT — see [LICENSE](LICENSE).
