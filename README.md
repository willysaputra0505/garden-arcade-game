# Sprout Siege — an arcade gardening game

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/willysaputra0505/garden-arcade-game/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/willysaputra0505/garden-arcade-game/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

**Sprout Siege** is an original arcade gardening game, built for the
[best-gardening-game-20261201-2200](https://make.fun/c/best-gardening-game-20261201-2200)
bounty on make.fun. No libraries, no network requests, no build step —
just static files under `game/` that open in desktop Chrome.

**v2** (resubmit): the game now plays fully by touch — every button,
seed card and bed answers a tap, the watering can and trowel buttons
are tappable (in v1 they only answered the keyboard), and the game
reflows to a real phone layout (720×1280, beds 2×3, toolbar in two
rows) with `?portrait=1`. The cover was re-shot with bigger crops,
labelled SOIL moisture bars and no clipped popups; shot 2 is the phone
layout in play.

## How to play

You are the gardener of six beds. Plant seeds, keep them watered, and
harvest before the pests do. Mouse, keyboard and touch all work: tap a
tool, then tap a bed — tap a pest to squash it.

- **1 / 2 / 3** — pick a seed (Carrot, Tomato, Pumpkin), then click an
  empty bed to plant it. Each crop pays on a different schedule: carrots
  are fast and cheap, pumpkins are slow and worth 60 points.
- **4 or W** — watering can. Click a bed to water it; crops only grow
  while their soil is wet. The can holds 10 — click the barrel to refill.
- **5 or H** — trowel. Click a ripe crop to harvest it.
- **Click a pest** — squash aphids, slugs and beetles before they reach a
  bed. A pest that eats a crop costs one of your three lives.
- **N** — end the day early. **P** — pause. **M** — sound on/off.
  **R** — restart (or tap the PLAY AGAIN button). Arrow keys move a bed
  cursor; Space uses the tool. On touch there is no keyboard: tap a seed
  card, the WATER or PICK button, the barrel or END DAY — all of them
  answer a tap, and tapping anywhere restarts after game over.

Scoring pays for risk: quick harvests and squashes in a row build a
combo (up to ×5), and each season doubles one crop — Spring loves
carrots, Summer loves tomatoes, Autumn loves pumpkins. The season
calendar across the top shows all 21 days, so the smart plant changes
as the year turns.

## Running it

Serve `game/` with any static server and open `index.html`:

```sh
cd game && python3 -m http.server 8080
```

Screenshots of the game can be staged deterministically with
`?shot=start|play|cover|mobile|end&seed=1` — `mobile` stages the
phone layout, so load it with `?shot=mobile&portrait=1`.

## Layout

- `game/index.html` — the page and canvas
- `game/src/config.js` — tuning, crops, seasons, pests
- `game/src/layout.js` — every screen position, desktop + phone layouts
- `game/src/state.js` — game state and the season calendar
- `game/src/crops.js` — planting, watering, growing, harvesting
- `game/src/pests.js` — pest spawning, crawling, eating, squashing
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/render.js` — every pixel on screen
- `game/src/audio.js` — synthesised WebAudio sound effects
- `game/src/shots.js` — staged scenes for the screenshots
- `game/src/main.js` — entry point and game loop
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library

## License

MIT — see [LICENSE](LICENSE).
