# Emberfall Vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/jyb1105/emberfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/jyb1105/emberfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

A complete, original open-world game that plays offline in a desktop
browser from its own static files: **6 quests, 8 landmarks, 7 named
villagers, 10 buildings, 14 beasts (8 slimes, 6 wolves), 4 fishing
spots, 5 plaza lanterns, 6 ember herbs and 520 seeded trees** in one
hand-built 3200×2400 valley — a village, a castle, a lighthouse, a
windmill, a waterfall, a giant ember tree, old standing stones, a
pine shrine and a harbor with a sailboat — joined by 5 roads, a
river, a lake and one good bridge, under a full day/night/rain cycle
with combat, a merchant's shop and a horse cart.

## Play

- **WASD / arrow keys** — walk the vale (or hold the mouse to walk)
- **Shift** — sprint · **E** — talk, light lanterns, pick herbs, fish
- **Space / J** — swing your sword · **Q** — drink a potion
- **F** — ride or leave the horse cart by the stable
- **B** — shop with Sella the Merchant (potions, sword upgrades)
- **V** — sell fish to Sella · **Mouse wheel** — zoom
- **N** — big map · **H** — help · **P** — pause · **M** — sound

## Quests

1. **Light the Village Lanterns** — five plaza lanterns for Elder Mira.
2. **A Parcel for the Lighthouse** — east over the bridge to Keeper Ansel.
3. **Ember Herbs for Faye** — six glowing herbs by the Old Stones.
4. **Slimes in the Fields** — drive off five slimes and wolves for Wren.
5. **A Fish for the Inn** — catch a fish at a marked spot for Tomas.
6. **Offering at the Pine Shrine** — light the shrine brazier for Mira.

Fight slimes and wolves for coins and hearts, fish the lake, river,
waterfall pool and harbor dock, collect coins on the roads, gain
levels, discover every landmark, and watch dawn, dusk, night and
rain turn over the valley. Every sound is synthesised with WebAudio;
every picture is drawn by the game's own canvas code. No network
requests, no downloads, no libraries.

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
