# Emberfall Vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/jyb1105/emberfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/jyb1105/emberfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

A complete, original open-world game that plays offline in a desktop
browser from its own static files. One hand-built valley — a village,
a castle, a lighthouse, a windmill, old standing stones and a pine
shrine — joined by roads, a river and one good bridge.

## Play

- **WASD / arrow keys** — walk the vale (or hold the mouse to walk)
- **Shift** — sprint · **E** — talk, light lanterns, pick herbs
- **F** — ride or leave the horse cart by the stable
- **Mouse wheel** — zoom · **N** — big map · **H** — help
- **P** — pause · **M** — sound on/off

## Quests

1. **Light the Village Lanterns** — five plaza lanterns for Elder Mira.
2. **A Parcel for the Lighthouse** — east over the bridge to Keeper Ansel.
3. **Ember Herbs for Faye** — six glowing herbs by the Old Stones.

Collect coins on the roads, gain levels, discover every landmark, and
watch dawn, dusk, night and rain turn over the valley. Every sound is
synthesised with WebAudio; every picture is drawn by the game's own
canvas code. No network requests, no downloads, no libraries.

## Run it

```sh
node serve.ts
# then open the local address it prints in a desktop browser
```

Hand-in (writes `game/`, `screenshots/` and `dossier.json` to the
output directory):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Entered for the make.fun bounty
["Make the best open world game"](https://make.fun/bounty/best-open-world-game-20261224-0000).
