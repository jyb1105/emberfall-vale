// Emberfall Vale — entry hand-in (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html plus its ES modules, no library,
// no network request). This program copies game/ and screenshots/ beside
// this file to /output and writes /output/dossier.json, the summary the
// judge reads, with the vendored make.fun library.
//
// Emberfall Vale is a complete original open-world game: one hand-built
// valley with a village, castle, lighthouse, windmill, stone circle and
// shrine, joined by roads and a river bridge. Walk or ride a horse cart,
// light the five plaza lanterns, deliver a parcel to the lighthouse
// keeper, gather ember herbs, collect coins, gain levels, and watch a
// full day/night cycle with rain roll over the vale.
//
// Serve it locally with `node serve.ts`, then open the local address it
// prints. Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in
// for /output:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('Emberfall Vale handed in: game/, screenshots/ and dossier.json written.');
