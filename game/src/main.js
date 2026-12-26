// Emberfall Vale — a complete original open-world game in one valley.
// Explore on foot or by horse cart, light lanterns, run deliveries, gather
// ember herbs, and watch the vale turn from dawn gold to lantern-lit night.
import {
  WORLD, VILLAGE, ROADS, BUILDINGS, LANDMARKS, NPCS, LANTERNS, HERBS, QUESTS,
  buildForest, buildCoins,
} from './world.js';
import {
  SQUASH, paintTerrain, drawTree, drawBuilding, drawCastle, drawLighthouse,
  drawWindmill, drawStones, drawShrine, drawPerson, drawCart, drawLantern,
} from './render.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';
// New world/render interfaces (combat, fishing, harbour…) arrive from the
// parallel art pass; namespace imports with fallbacks keep the game runnable
// either way, and light up automatically once those exports land.
import * as worldExtra from './world.js';
import * as renderExtra from './render.js';
const ENEMY_SPAWNS = worldExtra.ENEMY_SPAWNS ?? [];
const FISHING_SPOTS = worldExtra.FISHING_SPOTS ?? [];
const noop = () => {};
const drawEnemy = renderExtra.drawEnemy ?? noop;
const drawBoat = renderExtra.drawBoat ?? noop;
const drawGiantTree = renderExtra.drawGiantTree ?? noop;
const drawWaterfall = renderExtra.drawWaterfall ?? noop;
const drawBunting = renderExtra.drawBunting ?? noop;

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const VIEW = { w: 1280, h: 720 };
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const terrain = paintTerrain();
const trees = buildForest();
const coins = buildCoins();
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const player = {
  x: VILLAGE.x, y: VILLAGE.y + 90, face: 1, moving: false, phase: 0,
  cloak: '#3f6d8a', scarf: '#e8763a', hair: '#3a2a20', scale: 1.12,
  hp: 100, stamina: 100, coins: 12, xp: 0, level: 1, sword: true,
};
const cart = { x: 1390, y: 1360, face: 1, moving: false };
const npcs = NPCS.map((n, i) => ({ ...n, phase: i * 1.7, moving: false, tx: n.x, ty: n.y, wait: i * 900 }));
const lanternState = LANTERNS.map((l) => ({ ...l, lit: false }));
const herbState = HERBS.map((h) => ({ ...h, taken: false }));

const state = {
  started: false, paused: false, help: false, bigMap: false, muted: false,
  riding: false, time: 0, dayT: 0.32, // 0=midnight .25=dawn .5=noon .75=dusk
  weather: 'clear', weatherT: 70000, rain: [],
  toast: '', toastT: 0, dialog: null, dialogT: 0,
  questStage: {
    lanterns: 'available', parcel: 'locked', herbs: 'available',
    slimes: 'available', fish: 'available', shrine: 'locked',
  },
  herbsHeld: 0, potions: 1, fish: 0, fishCaught: 0, swordLv: 0, kills: 0,
  fishing: null, shop: false, swingT: -9999, attackCd: 0, hurtT: -9999,
  discovered: new Set(['Emberfall Village']),
  cam: { x: player.x, y: player.y }, zoom: 1.02,
  particles: [], floaters: [], drops: [], ambient: [], ambientT: 0,
  birds: [], stepT: 0, birdT: 3000,
};
const boat = { x: 2860, y: 1300, face: -1 };
const enemies = ENEMY_SPAWNS.map((s, i) => ({
  kind: s.kind, x: s.x, y: s.y, homeX: s.x, homeY: s.y,
  hp: s.kind === 'wolf' ? 55 : 30, maxHp: s.kind === 'wolf' ? 55 : 30,
  face: i % 2 ? 1 : -1, moving: false, hitT: -9999, atkCd: 0, deadT: 0, phase: i * 1.31,
}));

const keys = new Set();
let mouse = { x: VIEW.w / 2, y: VIEW.h / 2, down: false };

function toast(msg, ms = 4200) {
  state.toast = msg;
  state.toastT = state.time + ms;
}
function say(name, line, ms = 5200) {
  state.dialog = { name, line };
  state.dialogT = state.time + ms;
  sfx.talk();
}
function gainXp(n) {
  player.xp += n;
  const need = player.level * 100;
  if (player.xp >= need) {
    player.xp -= need;
    player.level++;
    player.hp = 100;
    toast(`Level up! You are now level ${player.level}.`);
    sfx.quest();
  }
}
function questById(id) { return QUESTS.find((v) => v.id === id); }
function questIntro(id, fallback) { return questById(id)?.intro || fallback; }
function floater(x, y, text, color = '#ffffff', big = false) {
  state.floaters.push({ x, y, text, color, big, born: state.time });
}
function completeQuest(id) {
  const q = questById(id);
  state.questStage[id] = 'done';
  const coins = q?.reward?.coins ?? 30;
  player.coins += coins;
  gainXp(q?.reward?.xp ?? 40);
  toast(`Quest complete: ${q?.title ?? id}  +${coins} coins`);
  sfx.quest();
  burst(player.x, player.y - 40, '#f2c14e', 26);
  if (id === 'lanterns' && state.questStage.parcel === 'locked') state.questStage.parcel = 'available';
  if (id === 'parcel' && state.questStage.shrine === 'locked') state.questStage.shrine = 'available';
}
function activeObjective() {
  const qs = state.questStage;
  const title = (id, fb) => questById(id)?.title || fb;
  if (qs.lanterns === 'active') {
    const next = lanternState.find((l) => !l.lit);
    if (next) return { x: next.x, y: next.y, title: title('lanterns', 'Village Lanterns'), label: `Light lanterns (${lanternState.filter((l) => l.lit).length}/5)` };
  }
  if (qs.slimes === 'active') {
    const t = title('slimes', 'Beasts of the Vale');
    if (state.kills >= 5) return { x: 1310, y: 1210, title: t, label: 'Return to Wren (5/5)' };
    const foe = nearest(enemies, 99999, (e) => e.hp > 0);
    const p = foe || { x: 1760, y: 2080 };
    return { x: p.x, y: p.y, title: t, label: `Drive off beasts (${state.kills}/5) — Space to attack` };
  }
  if (qs.parcel === 'active') {
    return { x: 2890, y: 1010, title: title('parcel', 'A Parcel for the Lighthouse'), label: 'Deliver parcel to Keeper Ansel' };
  }
  if (qs.shrine === 'active') {
    return { x: 1680, y: 430, title: title('shrine', 'The Pine Shrine'), label: 'Light the shrine brazier (E)' };
  }
  if (qs.herbs === 'active') {
    const t = title('herbs', 'Ember Herbs for Faye');
    if (state.herbsHeld >= 6) return { x: 1520, y: 1360, title: t, label: 'Return herbs to Faye (6/6)' };
    const next = herbState.find((h) => !h.taken);
    if (next) return { x: next.x, y: next.y, title: t, label: `Gather ember herbs (${state.herbsHeld}/6)` };
  }
  if (qs.fish === 'active') {
    const t = title('fish', 'Fish for the Bakery');
    if (state.fishCaught >= 1) return { x: 1580, y: 1090, title: t, label: 'Bring the fish to Tomas (1/1)' };
    const spot = nearest(FISHING_SPOTS, 99999) || { x: 2830, y: 1260 };
    return { x: spot.x, y: spot.y, title: t, label: `Catch a fish at a fishing spot (${Math.min(1, state.fishCaught)}/1)` };
  }
  if (qs.lanterns === 'available') return { x: 1450, y: 1010, title: 'New Quest', label: 'Speak with Elder Mira' };
  if (qs.slimes === 'available') return { x: 1310, y: 1210, title: 'New Quest', label: 'Speak with Wren the Smith' };
  if (qs.parcel === 'available') return { x: 1450, y: 1010, title: 'New Quest', label: 'Speak with Elder Mira' };
  if (qs.shrine === 'available') return { x: 1450, y: 1010, title: 'New Quest', label: 'Speak with Elder Mira' };
  if (qs.herbs === 'available') return { x: 1520, y: 1360, title: 'New Quest', label: 'Speak with Faye the Herbalist' };
  if (qs.fish === 'available') return { x: 1580, y: 1090, title: 'New Quest', label: 'Speak with Tomas the Baker' };
  return null;
}
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y, vx: (Math.random() - 0.5) * 130, vy: -Math.random() * 130 - 30,
      life: 900 + Math.random() * 700, born: state.time, color, r: 2 + Math.random() * 3,
    });
  }
}

// --- Input ---
addEventListener('keydown', (e) => {
  ensureAudio();
  const k = e.key.toLowerCase();
  keys.add(k);
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (!state.started && (k === 'enter' || k === ' ')) state.started = true;
  if (k === 'p') state.paused = !state.paused;
  if (k === 'h') state.help = !state.help;
  if (k === 'n') state.bigMap = !state.bigMap;
  if (k === 'm') { state.muted = toggleMute(); toast(state.muted ? 'Sound off' : 'Sound on', 1600); }
  if (k === 'e') interact();
  if (k === 'f') toggleCart();
  if (k === ' ' || k === 'j') attack();
  if (k === 'q') drinkPotion();
  if (k === 'b') openShop();
  if (k === 'v') sellFish();
  if (k === '1' && state.shop) buyPotion();
  if (k === '2' && state.shop) buySword();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - r.left) / r.width) * VIEW.w;
  mouse.y = ((e.clientY - r.top) / r.height) * VIEW.h;
});
canvas.addEventListener('pointerdown', () => {
  ensureAudio();
  mouse.down = true;
  if (!state.started) state.started = true;
});
addEventListener('pointerup', () => { mouse.down = false; });
canvas.addEventListener('wheel', (e) => {
  state.zoom = Math.max(0.72, Math.min(1.45, state.zoom - Math.sign(e.deltaY) * 0.07));
}, { passive: true });

function nearest(list, maxDist, filter = () => true) {
  let best = null, bestD = maxDist;
  for (const item of list) {
    if (!filter(item)) continue;
    const d = Math.hypot(item.x - player.x, item.y - player.y);
    if (d < bestD) { bestD = d; best = item; }
  }
  return best;
}

// --- Combat ---
function attack() {
  if (!state.started || state.paused || state.riding || state.fishing) return;
  if (state.time < state.attackCd) return;
  state.attackCd = state.time + 380;
  state.swingT = state.time;
  sfx.swing();
  const base = 12 + state.swordLv * 7;
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    const dx = e.x - player.x, dy = e.y - player.y;
    if (Math.hypot(dx, dy) > 95 || dx * player.face < -18) continue;
    const crit = Math.random() < 0.15;
    const dmg = Math.round(base * (0.85 + Math.random() * 0.3) * (crit ? 1.6 : 1));
    e.hp -= dmg;
    e.hitT = state.time;
    const d = Math.max(1, Math.hypot(dx, dy));
    if (!blocked(e.x + (dx / d) * 22, e.y + (dy / d) * 22)) { e.x += (dx / d) * 22; e.y += (dy / d) * 22; }
    floater(e.x, e.y - 56, crit ? `${dmg}!` : `${dmg}`, crit ? '#ffd97a' : '#ffffff', crit);
    burst(e.x, e.y - 26, e.kind === 'wolf' ? '#c8c8d8' : '#8ad86a', 10);
    if (e.hp <= 0) killEnemy(e); else sfx.hit();
  }
}
function killEnemy(e) {
  e.deadT = state.time;
  sfx.kill();
  burst(e.x, e.y - 24, '#ffe9a0', 22);
  state.drops.push({ kind: 'coin', x: e.x, y: e.y, value: 3 + Math.floor(Math.random() * 5), born: state.time });
  if (Math.random() < 0.3) state.drops.push({ kind: 'heart', x: e.x + 26, y: e.y + 10, born: state.time });
  gainXp(e.kind === 'wolf' ? 30 : 18);
  if (state.questStage.slimes === 'active' && state.kills < 5) {
    state.kills++;
    toast(state.kills >= 5 ? 'Beasts driven off (5/5) — return to Wren' : `Beast driven off (${state.kills}/5)`, 2400);
  }
}
function hurtPlayer(dmg, fromX, fromY) {
  if (state.time - state.hurtT < 350) return;
  state.hurtT = state.time;
  player.hp -= dmg;
  sfx.hurt();
  floater(player.x, player.y - 84, `-${dmg}`, '#ff8a7a', true);
  const dx = player.x - fromX, dy = player.y - fromY;
  const d = Math.max(1, Math.hypot(dx, dy));
  if (!blocked(player.x + (dx / d) * 30, player.y + (dy / d) * 30)) {
    player.x += (dx / d) * 30; player.y += (dy / d) * 30;
  }
  if (player.hp <= 0) {
    const lost = Math.min(10, player.coins);
    player.coins -= lost;
    player.hp = 100;
    player.x = VILLAGE.x; player.y = VILLAGE.y + 90;
    state.riding = false;
    state.fishing = null;
    toast(`You wake in the village, ${lost} coins lighter.`, 4200);
    burst(player.x, player.y - 40, '#a8d8ff', 26);
  }
}

// --- Fishing & shop ---
function startFishing(spot) {
  state.fishing = { spot, phase: 'wait', at: state.time + 1500 + Math.random() * 1500 };
  player.face = spot.x >= player.x ? 1 : -1;
  sfx.fish();
  toast('Cast… wait for the bite, then press E!', 2400);
}
function reelIn() {
  const f = state.fishing;
  state.fishing = null;
  if (f.phase === 'bite') {
    state.fish++;
    state.fishCaught++;
    player.coins += 4;
    gainXp(12);
    sfx.fish();
    floater(player.x, player.y - 84, '+1 fish', '#a8e0ff', true);
    burst(f.spot.x, f.spot.y - 8, '#a8e0ff', 16);
    toast(state.questStage.fish === 'active'
      ? 'Caught a fish! Take it to Tomas at the bakery. +4 coins'
      : 'Caught a fish! +4 coins — sell it to the merchant (V).', 3000);
  } else {
    toast('Too soon — the fish slipped away…', 2200);
  }
}
function merchantNear() {
  const m = npcs.find((n) => n.id === 'merchant');
  return m && Math.hypot(m.x - player.x, m.y - player.y) < 140 ? m : null;
}
function openShop() {
  if (!state.started || state.paused) return;
  if (!merchantNear()) { toast('The merchant trades by the Market Hall.', 2200); return; }
  state.shop = !state.shop;
  if (state.shop) sfx.talk();
}
function buyPotion() {
  if (!merchantNear()) return;
  if (player.coins < 20) { toast('A potion costs 20 coins.', 2000); return; }
  player.coins -= 20;
  state.potions++;
  sfx.buy();
  floater(player.x, player.y - 84, '+1 potion', '#ff9ab0', true);
}
function buySword() {
  if (!merchantNear()) return;
  if (state.swordLv >= 3) { toast('Your sword is already master-forged (Lv 3).', 2200); return; }
  if (player.coins < 60) { toast('A sword upgrade costs 60 coins.', 2000); return; }
  player.coins -= 60;
  state.swordLv++;
  sfx.buy();
  burst(player.x, player.y - 50, '#ffe9a0', 24);
  toast(`Sword upgraded to Lv ${state.swordLv}! Damage up.`, 3000);
}
function sellFish() {
  if (!state.started || state.paused) return;
  if (!merchantNear()) { toast('Sell fish to the merchant by the Market Hall.', 2200); return; }
  if (state.fish < 1) { toast('No fish to sell — try a fishing spot (E).', 2200); return; }
  state.fish--;
  player.coins += 15;
  sfx.buy();
  floater(player.x, player.y - 84, '+15 coins', '#ffd97a', true);
}
function drinkPotion() {
  if (!state.started || state.paused) return;
  if (state.potions < 1) { toast('No potions — the merchant sells them for 20 coins (B).', 2400); return; }
  if (player.hp >= 100) { toast('Health is already full.', 1800); return; }
  state.potions--;
  player.hp = Math.min(100, player.hp + 50);
  sfx.drink();
  floater(player.x, player.y - 84, '+50', '#8ae08a', true);
  burst(player.x, player.y - 40, '#ff9ab0', 14);
}

function interact() {
  if (!state.started || state.paused) return;
  if (state.fishing) { reelIn(); return; }
  // Lanterns
  const lantern = nearest(lanternState, 86, (l) => !l.lit);
  if (lantern && state.questStage.lanterns === 'active') {
    lantern.lit = true;
    sfx.lantern();
    burst(lantern.x + 16, lantern.y - 44, '#ffcf7a', 16);
    const lit = lanternState.filter((l) => l.lit).length;
    if (lit >= 5) completeQuest('lanterns');
    else toast(`Lantern lit (${lit}/5)`, 2200);
    return;
  }
  // Herbs
  const herb = nearest(herbState, 72, (h) => !h.taken);
  if (herb && state.questStage.herbs === 'active' && state.herbsHeld < 6) {
    herb.taken = true;
    state.herbsHeld++;
    sfx.herb();
    burst(herb.x, herb.y - 16, '#ff9a4a', 14);
    toast(`Ember herb gathered (${state.herbsHeld}/6)`, 2200);
    return;
  }
  // Shrine brazier
  if (state.questStage.shrine === 'active' && Math.hypot(1680 - player.x, 430 - player.y) < 110) {
    sfx.lantern();
    burst(1680, 400, '#ffcf7a', 34);
    say('Pine Shrine', 'The brazier catches. Pine smoke curls over the north woods.');
    completeQuest('shrine');
    return;
  }
  // Fishing spots
  const spot = nearest(FISHING_SPOTS, 96);
  if (spot && !state.riding) { startFishing(spot); return; }
  // People
  const npc = nearest(npcs, 104);
  if (!npc) return;
  if (npc.id === 'merchant') {
    state.shop = true;
    say(npc.name, 'Potions, a keener blade, and I buy fresh fish. Press 1 or 2 to buy, V to sell a fish.');
  } else if (npc.id === 'wren') {
    if (state.questStage.slimes === 'available') {
      state.questStage.slimes = 'active';
      say(npc.name, questIntro('slimes', 'Slimes and wolves trouble the roads. Drive off five beasts — Space swings your sword.'));
    } else if (state.questStage.slimes === 'active' && state.kills >= 5) {
      say(npc.name, 'Five fewer beasts on my roads. The vale owes you, traveller.');
      completeQuest('slimes');
    } else if (state.questStage.slimes === 'active') {
      say(npc.name, `Keep at it — ${state.kills}/5. Watch for red dots on your map, and mind the wolves.`);
    } else say(npc.name, npc.line || 'A cart beats boots on the coast road.');
  } else if (npc.id === 'tomas') {
    if (state.questStage.fish === 'available') {
      state.questStage.fish = 'active';
      say(npc.name, questIntro('fish', 'The inn wants a fresh fish for supper. E to cast at a fishing spot, E again when it bites.'));
    } else if (state.questStage.fish === 'active' && state.fishCaught >= 1) {
      say(npc.name, 'A fine fresh catch! The inn supper is saved. Thank you, traveller.');
      state.fish = Math.max(0, state.fish - 1);
      completeQuest('fish');
    } else if (state.questStage.fish === 'active') {
      say(npc.name, 'Lake, river, harbour dock or waterfall pool — any spot will do. E to cast, E on the !');
    } else say(npc.name, npc.line || 'Fresh ember buns at dawn.');
  } else if (npc.id === 'mira') {
    if (state.questStage.lanterns === 'available') {
      state.questStage.lanterns = 'active';
      say(npc.name, questIntro('lanterns', 'Light the five plaza lanterns for me, traveller.'));
    } else if (state.questStage.lanterns === 'active') {
      say(npc.name, 'The plaza lanterns, traveller — press E beside each unlit post.');
    } else if (state.questStage.parcel === 'available') {
      state.questStage.parcel = 'active';
      say(npc.name, questIntro('parcel', 'Take this parcel east over the bridge to Keeper Ansel.'));
    } else if (state.questStage.shrine === 'available') {
      state.questStage.shrine = 'active';
      say(npc.name, questIntro('shrine', 'The Pine Shrine brazier has gone cold. North through the pines — light it with E.'));
    } else if (state.questStage.shrine === 'active') {
      say(npc.name, 'North to the Pine Shrine, traveller. The brazier waits for a spark.');
    } else if (state.questStage.parcel === 'done') {
      say(npc.name, 'The vale sleeps safer with you in it. Explore — the stones glow at night.');
    } else say(npc.name, 'East over the bridge, then follow the coast road to the light.');
  } else if (npc.id === 'keeper') {
    if (state.questStage.parcel === 'active') {
      say(npc.name, 'Mira’s parcel! Lamp oil and tea — you have saved the dawn watch. Thank you.');
      completeQuest('parcel');
    } else say(npc.name, 'Dawnspire has burned every night for ninety years. Mind the rocks below.');
  } else if (npc.id === 'faye') {
    if (state.questStage.herbs === 'available') {
      state.questStage.herbs = 'active';
      say(npc.name, questIntro('herbs', 'Ember herbs glow by the Old Stones. Bring me six, gently picked.'));
    } else if (state.questStage.herbs === 'active' && state.herbsHeld >= 6) {
      say(npc.name, 'Six, and not one bruised. These will keep the village warm all winter.');
      completeQuest('herbs');
    } else if (state.questStage.herbs === 'active') {
      say(npc.name, 'South to the Old Stones. They glow orange — you cannot miss them.');
    } else say(npc.name, 'The kettle is always on. Come back when the road makes you thirsty.');
  } else {
    say(npc.name, npc.line);
  }
}

function toggleCart() {
  if (!state.started || state.paused) return;
  if (state.riding) {
    state.riding = false;
    player.x = cart.x + 40;
    player.y = cart.y + 26;
    sfx.mount();
    toast('You hop down from the cart.', 1800);
  } else if (Math.hypot(cart.x - player.x, cart.y - player.y) < 130) {
    state.riding = true;
    sfx.mount();
    toast('Riding the horse cart — Shift to gallop, F to hop down.', 2800);
  }
}

function blocked(x, y) {
  if (x < 50 || y < 60 || x > WORLD.w - 50 || y > WORLD.h - 40) return true;
  // River, except the bridge span
  const riverX = 2315 + Math.sin(y * 0.004) * 45;
  if (Math.abs(x - riverX) < 58 && !(y > 1064 && y < 1166)) return true;
  // Sea, except the harbour dock reaching out to the fishing spot
  const onDock = y > 1210 && y < 1390 && x < 3050;
  if (x > 2910 && y < 1500 && !onDock) return true;
  if (x > 3000 && !onDock) return true;
  if (Math.abs(x - boat.x) < 72 && Math.abs(y - boat.y) < 36) return true; // moored boat
  if (Math.hypot(x - 980, y - 560) < 60) return true; // the Great Tree
  // Lake
  if (((x - 520) / 285) ** 2 + ((y - 2050) / 170) ** 2 < 1) return true;
  // Fountain
  if (Math.hypot(x - VILLAGE.x, y - VILLAGE.y) < 52) return true;
  for (const b of BUILDINGS) {
    if (Math.abs(x - b.x) < b.w / 2 + 12 && Math.abs(y - b.y) < b.d / 2 + 8) return true;
  }
  if (Math.abs(x - 520) < 185 && Math.abs(y - 360) < 95) return true; // castle
  if (Math.hypot(x - 2960, y - 945) < 62) return true; // lighthouse rocks
  if (Math.hypot(x - 430, y - 1455) < 56) return true; // windmill
  return false;
}

function update(dt) {
  state.time += dt;
  if (!shotMode) state.dayT = (state.dayT + dt / 300000) % 1;
  // Weather turns every so often
  state.weatherT -= dt;
  if (state.weatherT <= 0 && !shotMode) {
    state.weather = state.weather === 'clear' ? 'rain' : 'clear';
    state.weatherT = 65000 + Math.random() * 50000;
    if (state.weather === 'rain') toast('Rain rolls over the vale…', 2600);
  }
  if (!state.started || state.paused) return;

  // Movement: WASD/arrows, or hold mouse to walk toward the pointer
  let dx = 0, dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  if (dx === 0 && dy === 0 && mouse.down) {
    const wx = state.cam.x + (mouse.x - VIEW.w / 2) / state.zoom;
    const wy = state.cam.y + (mouse.y - VIEW.h / 2) / (SQUASH * state.zoom);
    const d = Math.hypot(wx - player.x, wy - player.y);
    if (d > 26) { dx = (wx - player.x) / d; dy = (wy - player.y) / d; }
  }
  const len = Math.hypot(dx, dy);
  const sprint = keys.has('shift') && player.stamina > 1;
  player.moving = len > 0;
  cart.moving = false;
  if (len > 0) {
    dx /= len; dy /= len;
    if (dx !== 0) player.face = dx > 0 ? 1 : -1;
    const speed = state.riding ? (sprint ? 430 : 300) : (sprint ? 265 : 178);
    const nx = player.x + dx * speed * (dt / 1000);
    const ny = player.y + dy * speed * (dt / 1000);
    if (!blocked(nx, player.y)) player.x = nx;
    if (!blocked(player.x, ny)) player.y = ny;
    if (sprint && !state.riding) player.stamina = Math.max(0, player.stamina - dt * 0.03);
    state.stepT -= dt;
    if (state.stepT <= 0) {
      state.stepT = state.riding ? 300 : sprint ? 240 : 340;
      if (state.riding) sfx.hoof(); else sfx.step();
      if (state.riding) {
        state.particles.push({
          x: cart.x - cart.face * 40, y: cart.y + 6, vx: -cart.face * 30, vy: -18,
          life: 700, born: state.time, color: 'rgba(200,180,150,0.7)', r: 5,
        });
      }
    }
  } else {
    player.stamina = Math.min(100, player.stamina + dt * 0.045);
  }
  if (state.riding) {
    cart.x = player.x - player.face * 26;
    cart.y = player.y + 8;
    cart.face = player.face;
    cart.moving = player.moving;
    player.y -= 0; // rider drawn seated on the cart bench
  }
  // Camera eases after the player
  if (!shotMode) {
    state.cam.x += (player.x - state.cam.x) * Math.min(1, dt * 0.006);
    state.cam.y += (player.y - state.cam.y) * Math.min(1, dt * 0.006);
    state.cam.x = Math.max(520, Math.min(WORLD.w - 520, state.cam.x));
    state.cam.y = Math.max(380, Math.min(WORLD.h - 380, state.cam.y));
  }

  // NPCs amble around home (frozen in screenshot staging)
  for (const npc of shotMode ? [] : npcs) {
    npc.wait -= dt;
    const d = Math.hypot(npc.tx - npc.x, npc.ty - npc.y);
    if (d < 8) {
      npc.moving = false;
      if (npc.wait <= 0) {
        npc.tx = npc.home[0] + (Math.random() - 0.5) * 170;
        npc.ty = npc.home[1] + (Math.random() - 0.5) * 120;
        npc.wait = 1600 + Math.random() * 3200;
      }
    } else {
      npc.moving = true;
      npc.face = npc.tx > npc.x ? 1 : -1;
      npc.x += ((npc.tx - npc.x) / d) * 42 * (dt / 1000);
      npc.y += ((npc.ty - npc.y) / d) * 42 * (dt / 1000);
    }
  }
  // Coins
  for (const coin of coins) {
    if (!coin.taken && Math.hypot(coin.x - player.x, coin.y - player.y) < 44) {
      coin.taken = true;
      player.coins++;
      sfx.coin();
      burst(coin.x, coin.y - 18, '#f2c14e', 8);
    }
  }
  // Landmark discovery
  for (const lm of LANDMARKS) {
    if (!state.discovered.has(lm.name) && Math.hypot(lm.x - player.x, lm.y - player.y) < 300) {
      state.discovered.add(lm.name);
      toast(`Discovered: ${lm.name}`, 3400);
      gainXp(15);
    }
  }
  // Ambient birds by day, rain ticks in a shower
  state.birdT -= dt;
  if (state.birdT <= 0) {
    state.birdT = 2600 + Math.random() * 5200;
    if (state.weather === 'rain') sfx.rainTick();
    else if (nightAmount() < 0.4) sfx.bird();
  }
  state.particles = state.particles.filter((p) => state.time - p.born < p.life);
  state.floaters = state.floaters.filter((f) => shotMode || state.time - f.born < 1100);

  // Enemies: chase inside 240, bite on contact, respawn at home after 40 s
  if (!shotMode) {
    for (const e of enemies) {
      if (e.hp <= 0) {
        if (state.time - e.deadT > 40000) { e.hp = e.maxHp; e.x = e.homeX; e.y = e.homeY; }
        continue;
      }
      const dx = player.x - e.x, dy = player.y - e.y;
      const d = Math.hypot(dx, dy);
      e.moving = d < 240 && d > 36;
      if (e.moving) {
        e.face = dx > 0 ? 1 : -1;
        const sp = (e.kind === 'wolf' ? 128 : 62) * (dt / 1000);
        const hop = e.kind === 'slime' ? 0.55 + Math.abs(Math.sin(state.time * 0.008 + e.phase)) * 0.7 : 1;
        if (!blocked(e.x + (dx / d) * sp * hop, e.y)) e.x += (dx / d) * sp * hop;
        if (!blocked(e.x, e.y + (dy / d) * sp * hop)) e.y += (dy / d) * sp * hop;
      }
      e.atkCd -= dt;
      if (d < 44 && e.atkCd <= 0 && !state.riding) {
        e.atkCd = 950;
        hurtPlayer(e.kind === 'wolf' ? 13 : 8, e.x, e.y);
      }
    }
  }
  // Drops: coins and healing hearts
  state.drops = state.drops.filter((drop) => {
    if (Math.hypot(drop.x - player.x, drop.y - player.y) < 42) {
      if (drop.kind === 'coin') {
        player.coins += drop.value;
        sfx.coin();
        floater(drop.x, drop.y - 40, `+${drop.value}`, '#ffd97a');
      } else {
        player.hp = Math.min(100, player.hp + 25);
        sfx.drink();
        floater(drop.x, drop.y - 40, '+25', '#8ae08a', true);
      }
      burst(drop.x, drop.y - 16, drop.kind === 'coin' ? '#f2c14e' : '#ff8aa0', 8);
      return false;
    }
    return state.time - drop.born < 60000;
  });
  // Fishing timer: bite window, walking away cancels
  if (state.fishing && !shotMode) {
    const f = state.fishing;
    if (Math.hypot(f.spot.x - player.x, f.spot.y - player.y) > 120) {
      state.fishing = null;
      toast('You reel in and move on.', 1600);
    } else if (f.phase === 'wait' && state.time >= f.at) {
      f.phase = 'bite';
      f.at = state.time + 1100;
      sfx.fish();
    } else if (f.phase === 'bite' && state.time >= f.at) {
      state.fishing = null;
      toast('It got away… cast again with E.', 2200);
    }
  }
  if (state.shop && !merchantNear()) state.shop = false;
  // Ambient motes: fireflies by night, petals by day near village / Great Tree
  state.ambientT -= dt;
  if (state.ambientT <= 0) {
    state.ambientT = 260;
    const night = nightAmount();
    const nearBloom = Math.hypot(player.x - VILLAGE.x, player.y - VILLAGE.y) < 620
      || Math.hypot(player.x - 980, player.y - 560) < 520;
    if ((night > 0.4 || nearBloom) && state.ambient.length < 46) {
      state.ambient.push({
        kind: night > 0.4 ? 'firefly' : 'petal',
        x: player.x + (Math.random() - 0.5) * 900,
        y: player.y + (Math.random() - 0.5) * 620,
        phase: Math.random() * 6.28, born: state.time, life: 7000 + Math.random() * 5000,
      });
    }
  }
  state.ambient = state.ambient.filter((a) => state.time - a.born < a.life);
}

function nightAmount() {
  // Smooth darkness curve from the day fraction
  const t = state.dayT;
  const sun = Math.sin(((t - 0.25) / 0.5) * Math.PI); // 1 at noon, -1 at midnight
  return Math.max(0, Math.min(1, 0.62 - sun * 0.85));
}
function project(x, y, z = 0) {
  return [
    (x - state.cam.x) * state.zoom + VIEW.w / 2,
    (y - state.cam.y) * SQUASH * state.zoom + VIEW.h / 2 - z * state.zoom,
  ];
}

function drawWorld() {
  const z = state.zoom;
  const night = nightAmount();
  // Terrain blit (pre-painted, already squashed)
  const tw = WORLD.w * z, th = WORLD.h * SQUASH * z;
  const tx = VIEW.w / 2 - state.cam.x * z;
  const ty = VIEW.h / 2 - state.cam.y * SQUASH * z;
  g.fillStyle = '#5d8a4a';
  g.fillRect(0, 0, VIEW.w, VIEW.h);
  g.drawImage(terrain, tx, ty, tw, th);

  const inView = (x, y, m = 320) => {
    const [sx, sy] = project(x, y);
    return sx > -m && sx < VIEW.w + m && sy > -m - 160 && sy < VIEW.h + m;
  };
  // Coins
  for (const coin of coins) {
    if (coin.taken || !inView(coin.x, coin.y, 60)) continue;
    const [x, y] = project(coin.x, coin.y);
    const bob = Math.sin(state.time * 0.005 + coin.phase) * 4;
    const squash = Math.abs(Math.cos(state.time * 0.004 + coin.phase));
    g.fillStyle = 'rgba(60,50,20,0.3)';
    g.beginPath(); g.ellipse(x, y + 4, 9, 3.5, 0, 0, 6.29); g.fill();
    g.fillStyle = '#f2c14e';
    g.beginPath(); g.ellipse(x, y - 12 + bob, 4 + squash * 6, 10, 0, 0, 6.29); g.fill();
    g.fillStyle = '#ffe9a0';
    g.beginPath(); g.ellipse(x, y - 12 + bob, 2 + squash * 3.4, 6.4, 0, 0, 6.29); g.fill();
  }
  // Ember herbs
  for (const herb of herbState) {
    if (herb.taken || !inView(herb.x, herb.y, 80)) continue;
    const [x, y] = project(herb.x, herb.y);
    const pulse = 0.6 + Math.sin(state.time * 0.006 + herb.x) * 0.4;
    const grad = g.createRadialGradient(x, y - 12, 0, x, y - 12, 44);
    grad.addColorStop(0, `rgba(255,150,60,${0.4 * pulse})`);
    grad.addColorStop(1, 'rgba(255,150,60,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y - 12, 44, 0, 6.29); g.fill();
    g.strokeStyle = '#4d8a3f';
    g.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + i * 7, y - 16, x + i * 11, y - 26 - Math.abs(i) * -3);
      g.stroke();
    }
    g.fillStyle = '#ff9a4a';
    for (let i = -1; i <= 1; i++) {
      g.beginPath(); g.arc(x + i * 11, y - 28, 5, 0, 6.29); g.fill();
    }
  }

  // Fishing spots: ripple rings and a little wooden sign
  for (const spot of FISHING_SPOTS) {
    if (!inView(spot.x, spot.y, 120)) continue;
    const [x, y] = project(spot.x, spot.y);
    for (let i = 0; i < 3; i++) {
      const r = Math.max(0.1, ((state.time * 0.02 + i * 16) % 48)) * z;
      g.strokeStyle = `rgba(220,245,255,${0.5 - r / (110 * z)})`;
      g.lineWidth = 2;
      g.beginPath(); g.ellipse(x, y, r, r * 0.42, 0, 0, 6.29); g.stroke();
    }
    g.fillStyle = '#7a5a38';
    g.fillRect(x - 3 * z, y - 44 * z, 6 * z, 44 * z);
    g.fillStyle = '#a87c4c';
    roundRect(x - 17 * z, y - 62 * z, 34 * z, 22 * z, 4 * z); g.fill();
    g.strokeStyle = 'rgba(80,55,25,0.8)';
    g.lineWidth = 1.6;
    roundRect(x - 17 * z, y - 62 * z, 34 * z, 22 * z, 4 * z); g.stroke();
    // Fish glyph on the sign
    g.fillStyle = '#f6ecd4';
    g.beginPath(); g.ellipse(x - 3 * z, y - 51 * z, 8 * z, 4.6 * z, 0, 0, 6.29); g.fill();
    g.beginPath();
    g.moveTo(x + 4 * z, y - 51 * z); g.lineTo(x + 11 * z, y - 56 * z); g.lineTo(x + 11 * z, y - 46 * z);
    g.closePath(); g.fill();
    if (spot.name && Math.hypot(spot.x - player.x, spot.y - player.y) < 230) label(x, y - 84 * z, spot.name);
  }
  // Drops on the ground
  for (const drop of state.drops) {
    if (!inView(drop.x, drop.y, 80)) continue;
    const [x, y] = project(drop.x, drop.y);
    const bob = Math.sin(state.time * 0.006 + drop.x) * 4;
    if (drop.kind === 'coin') {
      g.fillStyle = '#f2c14e';
      g.beginPath(); g.ellipse(x, y - 12 + bob, 8, 10, 0, 0, 6.29); g.fill();
      g.fillStyle = '#ffe9a0';
      g.beginPath(); g.ellipse(x, y - 12 + bob, 4.4, 6, 0, 0, 6.29); g.fill();
    } else {
      g.fillStyle = '#e85a78';
      const s = z * 1.1;
      g.beginPath();
      g.moveTo(x, y - 6 + bob);
      g.bezierCurveTo(x - 14 * s, y - 20 * s + bob, x - 6 * s, y - 32 * s + bob, x, y - 22 * s + bob);
      g.bezierCurveTo(x + 6 * s, y - 32 * s + bob, x + 14 * s, y - 20 * s + bob, x, y - 6 + bob);
      g.fill();
    }
  }

  // Depth-sorted entities
  const drawables = [];
  for (const tree of trees) if (inView(tree.x, tree.y)) drawables.push({ y: tree.y, fn: () => drawTree(g, project, z, tree, state.time) });
  for (const b of BUILDINGS) if (inView(b.x, b.y, 420)) drawables.push({ y: b.y + b.d / 2, fn: () => drawBuilding(g, project, z, b, night) });
  drawables.push({ y: 430, fn: () => drawCastle(g, project, z, state.time, night) });
  drawables.push({ y: 980, fn: () => drawLighthouse(g, project, z, state.time, night) });
  drawables.push({ y: 1480, fn: () => drawWindmill(g, project, z, state.time) });
  drawables.push({ y: 2160, fn: () => drawStones(g, project, z, state.time, night) });
  drawables.push({ y: 470, fn: () => drawShrine(g, project, z) });
  drawables.push({ y: 600, fn: () => drawGiantTree(g, project, z, state.time) });
  drawables.push({ y: 620, fn: () => drawWaterfall(g, project, z, state.time) });
  drawables.push({ y: 1090, fn: () => drawBunting(g, project, z, state.time, night) });
  drawables.push({ y: boat.y + 10, fn: () => drawBoat(g, project, z, boat, state.time) });
  for (const e of enemies) {
    if (e.hp > 0 && inView(e.x, e.y, 200)) {
      drawables.push({ y: e.y, fn: () => drawEnemy(g, project, z, e, state.time) });
    }
  }
  for (const l of lanternState) drawables.push({ y: l.y, fn: () => drawLantern(g, project, z, l, l.lit, state.time, night) });
  for (const npc of npcs) {
    drawables.push({
      y: npc.y,
      fn: () => {
        drawPerson(g, project, z, npc, state.time);
        const [x, y] = project(npc.x, npc.y);
        if (state.started && Math.hypot(npc.x - player.x, npc.y - player.y) < 190) {
          label(x, y - 96 * z, npc.name);
          if (isQuestGiver(npc)) marker(x, y - 118 * z);
        }
      },
    });
  }
  drawables.push({ y: cart.y + 6, fn: () => drawCart(g, project, z, cart, state.time) });
  drawables.push({
    y: player.y + (state.riding ? 4 : 0),
    fn: () => {
      if (state.riding) {
        const seated = { ...player, x: cart.x - cart.face * 30, y: cart.y - 27, moving: false };
        drawPerson(g, project, z, seated, state.time);
      } else drawPerson(g, project, z, player, state.time);
    },
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  // Particles
  for (const p of state.particles) {
    const age = (state.time - p.born) / 1000;
    const [x, y] = project(p.x + p.vx * age, p.y + p.vy * age + 160 * age * age);
    g.globalAlpha = Math.max(0, 1 - (state.time - p.born) / p.life);
    g.fillStyle = p.color;
    g.beginPath(); g.arc(x, y, p.r, 0, 6.29); g.fill();
    g.globalAlpha = 1;
  }
  // Objective beacon
  const obj = state.started ? activeObjective() : null;
  if (obj) {
    const [x, y] = project(obj.x, obj.y);
    if (x > -40 && x < VIEW.w + 40 && y > -40 && y < VIEW.h + 40) {
      const pulse = Math.sin(state.time * 0.006) * 6;
      g.fillStyle = 'rgba(255,205,90,0.20)';
      g.beginPath();
      g.moveTo(x - 16, y); g.lineTo(x + 16, y); g.lineTo(x + 5, y - 150 - pulse); g.lineTo(x - 5, y - 150 - pulse);
      g.closePath(); g.fill();
      marker(x, y - 168 - pulse);
    }
  }
  drawSky(night);

  // Ambient motes above the night wash so fireflies actually glow
  for (const a of state.ambient) {
    const driftX = Math.sin(state.time * 0.0011 + a.phase) * 34;
    const driftY = Math.cos(state.time * 0.0009 + a.phase * 1.7) * 20
      + (a.kind === 'petal' ? ((state.time * 0.014 + a.phase * 40) % 90) - 45 : 0);
    const [x, y] = project(a.x + driftX, a.y + driftY);
    if (x < -20 || x > VIEW.w + 20 || y < -20 || y > VIEW.h + 20) continue;
    if (a.kind === 'firefly') {
      const glow = 0.35 + Math.abs(Math.sin(state.time * 0.003 + a.phase)) * 0.65;
      const grad = g.createRadialGradient(x, y, 0, x, y, 15);
      grad.addColorStop(0, `rgba(255,240,160,${0.75 * glow})`);
      grad.addColorStop(1, 'rgba(255,240,160,0)');
      g.fillStyle = grad;
      g.beginPath(); g.arc(x, y, 15, 0, 6.29); g.fill();
      g.fillStyle = '#fff6c8';
      g.beginPath(); g.arc(x, y, 2.2, 0, 6.29); g.fill();
    } else {
      g.save();
      g.translate(x, y);
      g.rotate(state.time * 0.002 + a.phase);
      g.fillStyle = 'rgba(255,205,220,0.85)';
      g.beginPath(); g.ellipse(0, 0, 6, 3.4, 0, 0, 6.29); g.fill();
      g.restore();
    }
  }
  // Sword swing arc
  const swingAge = state.time - state.swingT;
  if (swingAge < 210 || shotMode === 'night') {
    const [px, py] = project(player.x, player.y - 44);
    const prog = shotMode === 'night' ? 0.55 : swingAge / 210;
    const r = 86 * z;
    const a0 = player.face > 0 ? -1.25 + prog * 1.9 : Math.PI + 1.25 - prog * 1.9;
    g.save();
    g.globalAlpha = 0.85 * (1 - prog * 0.55);
    g.strokeStyle = '#eaf6ff';
    g.lineWidth = 13 * z;
    g.lineCap = 'round';
    g.beginPath(); g.arc(px, py, r, a0, a0 + player.face * 1.15, player.face < 0); g.stroke();
    g.strokeStyle = 'rgba(150,210,255,0.75)';
    g.lineWidth = 26 * z;
    g.beginPath(); g.arc(px, py, r - 8 * z, a0, a0 + player.face * 0.95, player.face < 0); g.stroke();
    g.restore();
  }
  // Fishing line, bobber and bite cue
  if (state.fishing) {
    const f = state.fishing;
    const [px, py] = project(player.x + player.face * 24, player.y - 58);
    const bobY = f.spot.y + Math.sin(state.time * 0.005) * 3;
    const [bx, by] = project(f.spot.x, bobY);
    g.strokeStyle = 'rgba(246,236,212,0.85)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(px, py);
    g.quadraticCurveTo((px + bx) / 2, Math.min(py, by) - 46, bx, by - 8);
    g.stroke();
    g.strokeStyle = '#7a5a38';
    g.lineWidth = 3.4;
    g.beginPath();
    g.moveTo(px - player.face * 16, py + 22);
    g.lineTo(px + player.face * 26, py - 30);
    g.stroke();
    g.fillStyle = '#e85a4a';
    g.beginPath(); g.arc(bx, by - 8, 6, 0, 6.29); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(bx, by - 11, 3.4, 0, 6.29); g.fill();
    if (f.phase === 'bite') {
      const bounce = Math.abs(Math.sin(state.time * 0.02)) * 12;
      g.fillStyle = '#ffd97a';
      g.strokeStyle = 'rgba(90,60,10,0.9)';
      g.lineWidth = 2;
      g.beginPath(); g.arc(bx, by - 52 - bounce, 17, 0, 6.29); g.fill(); g.stroke();
      g.fillStyle = '#5a3c0a';
      g.font = 'bold 24px Georgia, serif';
      g.textAlign = 'center';
      g.fillText('!', bx, by - 44 - bounce);
      g.textAlign = 'left';
    }
  }
  // Damage / pickup floaters
  for (const f of state.floaters) {
    const age = shotMode ? 320 : state.time - f.born;
    const [x, y] = project(f.x, f.y - age * 0.045);
    g.globalAlpha = Math.max(0, 1 - age / 1100);
    g.font = f.big ? '700 37px Georgia, serif' : '700 25px Georgia, serif';
    g.textAlign = 'center';
    g.lineWidth = 5.5;
    g.strokeStyle = 'rgba(20,24,20,0.8)';
    g.strokeText(f.text, x, y);
    g.fillStyle = f.color;
    g.fillText(f.text, x, y);
    g.globalAlpha = 1;
    g.textAlign = 'left';
  }
}

function isQuestGiver(npc) {
  const qs = state.questStage;
  if (npc.id === 'mira') return qs.lanterns === 'available' || qs.parcel === 'available' || qs.shrine === 'available';
  if (npc.id === 'faye') return qs.herbs === 'available' || (qs.herbs === 'active' && state.herbsHeld >= 6);
  if (npc.id === 'keeper') return qs.parcel === 'active';
  if (npc.id === 'wren') return qs.slimes === 'available' || (qs.slimes === 'active' && state.kills >= 5);
  if (npc.id === 'tomas') return qs.fish === 'available' || (qs.fish === 'active' && state.fishCaught >= 1);
  return false;
}
function marker(x, y) {
  g.fillStyle = '#f2c14e';
  g.strokeStyle = 'rgba(90,60,10,0.9)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x, y + 14); g.lineTo(x - 9, y - 4); g.lineTo(x + 9, y - 4);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#5a3c0a';
  g.font = 'bold 13px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('!', x, y + 3);
}
function label(x, y, text) {
  g.font = '600 14px Georgia, serif';
  const w = g.measureText(text).width + 18;
  g.fillStyle = 'rgba(24,28,24,0.62)';
  roundRect(x - w / 2, y - 13, w, 24, 12);
  g.fill();
  g.fillStyle = '#f6ecd4';
  g.textAlign = 'center';
  g.fillText(text, x, y + 4);
}
function roundRect(x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function drawSky(night) {
  // Golden dawn / dusk wash
  const t = state.dayT;
  const golden = Math.max(0, 1 - Math.abs(t - 0.27) / 0.09) + Math.max(0, 1 - Math.abs(t - 0.73) / 0.09);
  if (golden > 0) {
    g.fillStyle = `rgba(255,160,80,${Math.min(0.20, golden * 0.20)})`;
    g.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  if (night > 0) {
    g.fillStyle = `rgba(30,42,88,${night * 0.33})`;
    g.fillRect(0, 0, VIEW.w, VIEW.h);
    // Stars
    if (night > 0.45) {
      g.fillStyle = `rgba(255,255,240,${(night - 0.45) * 1.4})`;
      for (let i = 0; i < 110; i++) {
        const sx = (i * 173) % VIEW.w, sy = (i * 97) % 300;
        g.fillRect(sx, sy, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
      }
      // Moon
      g.fillStyle = '#f4ecd2';
      g.beginPath(); g.arc(1130, 84, 27, 0, 6.29); g.fill();
      g.fillStyle = 'rgba(30,42,88,0.9)';
      g.beginPath(); g.arc(1144, 76, 23, 0, 6.29); g.fill();
    }
    // Warm pools of light around lit lanterns and the player
    g.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, a) => {
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(255,190,100,${a})`);
      grad.addColorStop(1, 'rgba(255,190,100,0)');
      g.fillStyle = grad;
      g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill();
    };
    for (const l of lanternState) {
      if (!l.lit) continue;
      const [x, y] = project(l.x + 16, l.y - 44);
      glow(x, y, 155, 0.17 * night);
    }
    const [px, py] = project(player.x, player.y - 40);
    glow(px, py, 175, 0.12 * night);
    g.globalCompositeOperation = 'source-over';
  }
  // Rain
  if (state.weather === 'rain') {
    g.fillStyle = 'rgba(70,90,120,0.16)';
    g.fillRect(0, 0, VIEW.w, VIEW.h);
    g.strokeStyle = 'rgba(200,225,245,0.55)';
    g.lineWidth = 1.6;
    g.beginPath();
    for (let i = 0; i < 150; i++) {
      const rx = (i * 89 + state.time * 0.55) % (VIEW.w + 80) - 40;
      const ry = (i * 61 + state.time * 0.95) % (VIEW.h + 40) - 20;
      g.moveTo(rx, ry);
      g.lineTo(rx - 7, ry + 17);
    }
    g.stroke();
  }
  // Drifting cloud shadows
  g.fillStyle = 'rgba(40,60,50,0.10)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 430 + state.time * 0.012) % (VIEW.w + 520)) - 260;
    const cy = 90 + i * 150;
    g.beginPath(); g.ellipse(cx, cy, 230, 52, 0, 0, 6.29); g.fill();
  }
  // Vignette
  const vig = g.createRadialGradient(VIEW.w / 2, VIEW.h / 2, 420, VIEW.w / 2, VIEW.h / 2, 820);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(10,16,12,0.24)');
  g.fillStyle = vig;
  g.fillRect(0, 0, VIEW.w, VIEW.h);
}

function bar(x, y, w, frac, color, labelText) {
  g.fillStyle = 'rgba(18,22,18,0.66)';
  roundRect(x - 3, y - 3, w + 6, 18, 9); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(x, y, w, 12, 6); g.fill();
  g.fillStyle = color;
  if (frac > 0.01) { roundRect(x, y, Math.max(12, w * Math.min(1, frac)), 12, 6); g.fill(); }
  g.fillStyle = '#f6ecd4';
  g.font = '600 11px Georgia, serif';
  g.textAlign = 'left';
  g.fillText(labelText, x + 8, y + 10);
}

function drawMinimap(x, y, w, h, big = false) {
  g.fillStyle = 'rgba(20,30,24,0.55)';
  roundRect(x - 5, y - 5, w + 10, h + 10, 12); g.fill();
  g.strokeStyle = 'rgba(242,193,78,0.75)';
  g.lineWidth = 2;
  roundRect(x - 6, y - 6, w + 12, h + 12, 14); g.stroke();
  const mx = (wx) => x + (wx / WORLD.w) * w;
  const my = (wy) => y + (wy / WORLD.h) * h;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  // Terrain blocks mirroring paintTerrain: meadow gradient, north
  // forest + snow band, crop fields, lake, river, coast and sea.
  const sx = w / WORLD.w, sy = h / WORLD.h;
  const blob = (wx, wy, rx, ry, col) => {
    g.fillStyle = col; g.beginPath();
    g.ellipse(mx(wx), my(wy), Math.max(2, rx * sx), Math.max(1.6, ry * sy), 0, 0, 6.29); g.fill();
  };
  const meadow = g.createLinearGradient(x, y, x + w, y + h);
  meadow.addColorStop(0, '#5d9c4a'); meadow.addColorStop(0.55, '#93c258');
  meadow.addColorStop(1, '#c9cf74');
  g.fillStyle = meadow; g.fillRect(x, y, w, h);
  blob(1500, 360, 1550, 340, 'rgba(38,92,50,0.45)');
  blob(980, 560, 330, 235, 'rgba(196,132,52,0.45)');
  blob(700, 1980, 620, 330, 'rgba(70,130,66,0.35)');
  // Snow-capped north ridge
  g.fillStyle = '#8b93a0'; g.beginPath(); g.moveTo(x, my(310));
  for (let wx = 0; wx <= WORLD.w; wx += 200) {
    g.lineTo(mx(wx + 100), my(120 + ((wx * 7) % 90)));
    g.lineTo(mx(wx + 200), my(300));
  }
  g.lineTo(x + w, my(310)); g.closePath(); g.fill();
  g.fillStyle = 'rgba(244,248,252,0.9)';
  for (let wx = 100; wx < WORLD.w; wx += 200) blob(wx, 138 + ((wx * 7) % 90), 42, 26, 'rgba(244,248,252,0.75)');
  // Crop fields (same rects as the terrain painter)
  for (const [fx, fy, fw, fd, col] of [[560,1620,420,240,'#e3bc4e'],[1020,1660,360,220,'#a8c84e'],
    [600,1300,300,170,'#d9a83e'],[1960,1500,380,240,'#e0c25e'],[1060,1900,330,200,'#9abe54']]) {
    g.fillStyle = col; g.fillRect(mx(fx), my(fy), fw * sx, fd * sy);
    g.strokeStyle = 'rgba(96,68,40,0.7)'; g.lineWidth = 1;
    g.strokeRect(mx(fx), my(fy), fw * sx, fd * sy);
  }
  // Forest canopy dots from the real seeded trees
  g.fillStyle = 'rgba(34,86,44,0.55)';
  for (let i = 0; i < trees.length; i += 3) {
    g.beginPath(); g.arc(mx(trees[i].x), my(trees[i].y), big ? 3.4 : 1.9, 0, 6.29); g.fill();
  }
  // Castle hill + moat, waterfall pool
  blob(520, 390, 450, 310, 'rgba(116,146,78,0.55)');
  g.strokeStyle = '#4fa8c8'; g.lineWidth = Math.max(2, 38 * sx);
  g.beginPath(); g.ellipse(mx(520), my(408), 252 * sx, 84 * sy, 0, 0, 6.29); g.stroke();
  blob(2050, 628, 152, 72, '#4fa8c8');
  // Lake with sand rim
  blob(520, 2050, 330, 208, '#e8d49c');
  blob(520, 2050, 300, 185, '#3d94bc');
  blob(450, 1986, 150, 58, 'rgba(255,255,255,0.35)');
  // River: sand bank under a blue channel, same bezier as terrain
  const riverPath = () => {
    g.beginPath(); g.moveTo(mx(2330), y - 4);
    g.bezierCurveTo(mx(2260), my(500), mx(2400), my(850), mx(2315), my(1115));
    g.bezierCurveTo(mx(2240), my(1450), mx(2380), my(1900), mx(2300), y + h + 4);
  };
  g.lineCap = 'round';
  g.strokeStyle = '#e2cd96'; g.lineWidth = Math.max(3, 168 * sx); riverPath(); g.stroke();
  g.strokeStyle = '#4fa8c8'; g.lineWidth = Math.max(2.4, 122 * sx); riverPath(); g.stroke();
  g.strokeStyle = '#2f7fae'; g.lineWidth = Math.max(1.6, 64 * sx); riverPath(); g.stroke();
  // Coast, beach and sea (east), same shoreline curve as terrain
  const sea = g.createLinearGradient(mx(2740), y, x + w, y);
  sea.addColorStop(0, '#eed9a0'); sea.addColorStop(0.3, '#5fb8c9'); sea.addColorStop(1, '#1f6fa8');
  g.fillStyle = sea; g.beginPath(); g.moveTo(mx(2790), y);
  g.bezierCurveTo(mx(2860), my(600), mx(2780), my(1050), mx(2900), my(1500));
  g.bezierCurveTo(mx(2960), my(1900), mx(2920), my(2200), mx(2980), y + h);
  g.lineTo(x + w, y + h); g.lineTo(x + w, y); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = big ? 3 : 1.8;
  g.beginPath(); g.moveTo(mx(2862), y);
  g.bezierCurveTo(mx(2922), my(600), mx(2852), my(1050), mx(2962), my(1500));
  g.bezierCurveTo(mx(3022), my(1900), mx(2982), my(2200), mx(3042), y + h);
  g.stroke();
  // Village plaza + building roofs, stone circle
  blob(1450, 1150, 232, 164, '#d8c096');
  for (const b of BUILDINGS) {
    g.fillStyle = b.roof;
    g.fillRect(mx(b.x - b.w / 2), my(b.y - b.d / 2), Math.max(2.4, b.w * sx), Math.max(2, b.d * sy));
  }
  blob(1760, 2080, 205, 150, 'rgba(150,158,118,0.75)');
  g.strokeStyle = 'rgba(255,164,72,0.9)'; g.lineWidth = big ? 2.6 : 1.6;
  g.beginPath(); g.ellipse(mx(1760), my(2080), 150 * sx, 108 * sy, 0, 0, 6.29); g.stroke();
  g.strokeStyle = 'rgba(104,78,48,0.9)';
  g.lineWidth = big ? 5 : 3.4;
  for (const road of ROADS) {
    g.beginPath();
    road.forEach(([rx, ry], i) => (i ? g.lineTo(mx(rx), my(ry)) : g.moveTo(mx(rx), my(ry))));
    g.stroke();
  }
  g.strokeStyle = '#e8d7ae';
  g.lineWidth = big ? 3 : 2;
  for (const road of ROADS) {
    g.beginPath();
    road.forEach(([rx, ry], i) => (i ? g.lineTo(mx(rx), my(ry)) : g.moveTo(mx(rx), my(ry))));
    g.stroke();
  }
  // Route line to the objective
  const obj = activeObjective();
  if (obj) {
    g.strokeStyle = '#ffd97a';
    g.lineWidth = 2.4;
    g.setLineDash([6, 6]);
    g.lineDashOffset = -state.time * 0.03;
    g.beginPath();
    g.moveTo(mx(player.x), my(player.y));
    g.quadraticCurveTo(mx((player.x + obj.x) / 2), my(Math.min(player.y, obj.y) - 130), mx(obj.x), my(obj.y));
    g.stroke();
    g.setLineDash([]);
    const pulse = 4 + Math.sin(state.time * 0.008) * 1.6;
    g.fillStyle = '#f2c14e';
    g.beginPath(); g.arc(mx(obj.x), my(obj.y), pulse + 3, 0, 6.29); g.fill();
    g.fillStyle = '#5a3c0a';
    g.font = 'bold 11px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('!', mx(obj.x), my(obj.y) + 4);
  }
  for (const lm of LANDMARKS) {
    g.fillStyle = state.discovered.has(lm.name) ? '#ffffff' : 'rgba(255,255,255,0.45)';
    g.beginPath(); g.arc(mx(lm.x), my(lm.y), big ? 5 : 3.4, 0, 6.29); g.fill();
    if (big) {
      g.fillStyle = '#20301f';
      g.font = '600 14px Georgia, serif';
      const flip = lm.x > 2550;
      g.textAlign = flip ? 'right' : 'left';
      g.fillText(lm.name, mx(lm.x) + (flip ? -9 : 9), my(lm.y) + 5);
      g.textAlign = 'left';
    }
  }
  // Fishing spots, merchant and nearby beasts
  g.fillStyle = '#7ad8f2';
  for (const spot of FISHING_SPOTS) {
    g.beginPath(); g.arc(mx(spot.x), my(spot.y), big ? 5 : 3.2, 0, 6.29); g.fill();
  }
  const merchant = npcs.find((n) => n.id === 'merchant');
  if (merchant) {
    g.fillStyle = '#f2c14e';
    g.beginPath(); g.arc(mx(merchant.x), my(merchant.y), big ? 8 : 6, 0, 6.29); g.fill();
    g.fillStyle = '#5a3c0a';
    g.font = 'bold 10px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('$', mx(merchant.x), my(merchant.y) + 3.5);
    g.textAlign = 'left';
  }
  for (const e of enemies) {
    if (e.hp <= 0 || (!big && Math.hypot(e.x - player.x, e.y - player.y) > 760)) continue;
    g.fillStyle = '#e84a4a';
    g.beginPath(); g.arc(mx(e.x), my(e.y), big ? 4.6 : 3.4, 0, 6.29); g.fill();
  }
  g.fillStyle = '#f6ecd4';
  g.beginPath(); g.arc(mx(VILLAGE.x), my(VILLAGE.y), big ? 6 : 4, 0, 6.29); g.fill();
  if (big) {
    g.fillStyle = '#20301f';
    g.font = '600 14px Georgia, serif';
    g.fillText('Emberfall Village', mx(VILLAGE.x) + 10, my(VILLAGE.y) + 5);
  }
  // Player arrow
  g.save();
  g.translate(mx(player.x), my(player.y));
  g.rotate(player.face > 0 ? Math.PI / 2 : -Math.PI / 2);
  g.fillStyle = '#e8763a';
  g.strokeStyle = '#ffffff';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(0, 3); g.lineTo(-6, 7);
  g.closePath(); g.fill(); g.stroke();
  g.restore();
  g.restore();
  g.strokeStyle = 'rgba(242,193,78,0.55)'; g.lineWidth = 1.4;
  roundRect(x - 5, y - 5, w + 10, h + 10, 12); g.stroke();
  g.fillStyle = '#f6ecd4';
  g.font = '700 12px Georgia, serif';
  g.textAlign = 'left';
  g.fillText(big ? 'EMBERFALL VALE' : 'VALE MAP', x + 2, y - 11);
}

function drawAvatar(cx, cy, r) {
  const grad = g.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.2, cx, cy, r);
  grad.addColorStop(0, '#ffe9c8');
  grad.addColorStop(1, '#f2b98a');
  g.fillStyle = grad;
  g.beginPath(); g.arc(cx, cy, r, 0, 6.29); g.fill();
  // Hair cap and fringe
  g.fillStyle = player.hair;
  g.beginPath(); g.arc(cx, cy - r * 0.12, r * 0.98, Math.PI * 1.02, Math.PI * 1.98); g.fill();
  g.beginPath(); g.ellipse(cx, cy - r * 0.52, r * 0.92, r * 0.42, 0, 0, 6.29); g.fill();
  // Eyes and smile
  g.fillStyle = '#2c2018';
  g.beginPath(); g.arc(cx - r * 0.34, cy + r * 0.05, r * 0.09, 0, 6.29); g.fill();
  g.beginPath(); g.arc(cx + r * 0.34, cy + r * 0.05, r * 0.09, 0, 6.29); g.fill();
  g.strokeStyle = '#8a5a3a';
  g.lineWidth = 2.2;
  g.beginPath(); g.arc(cx, cy + r * 0.28, r * 0.34, 0.25, Math.PI - 0.25); g.stroke();
  // Scarf and cloak shoulders
  g.fillStyle = player.scarf;
  g.beginPath(); g.ellipse(cx, cy + r * 0.88, r * 0.78, r * 0.34, 0, 0, 6.29); g.fill();
  g.fillStyle = player.cloak;
  g.beginPath(); g.ellipse(cx, cy + r * 1.12, r * 0.95, r * 0.4, 0, 0, 6.29); g.fill();
  g.strokeStyle = '#f2c14e';
  g.lineWidth = 3;
  g.beginPath(); g.arc(cx, cy, r, 0, 6.29); g.stroke();
  // Level badge
  g.fillStyle = '#2c3a2c';
  g.beginPath(); g.arc(cx + r * 0.78, cy + r * 0.78, r * 0.42, 0, 6.29); g.fill();
  g.strokeStyle = '#f2c14e';
  g.lineWidth = 2;
  g.beginPath(); g.arc(cx + r * 0.78, cy + r * 0.78, r * 0.42, 0, 6.29); g.stroke();
  g.fillStyle = '#ffe9a0';
  g.font = '700 15px Georgia, serif';
  g.textAlign = 'center';
  g.fillText(`${player.level}`, cx + r * 0.78, cy + r * 0.78 + 5);
  g.textAlign = 'left';
}

function drawHotbar() {
  const slots = [
    { key: 'Space', count: state.swordLv ? `Lv${state.swordLv}` : '', kind: 'sword' },
    { key: 'Q', count: `${state.potions}`, kind: 'potion' },
    { key: '', count: `${state.fish}`, kind: 'fish' },
    { key: '', count: `${state.herbsHeld}`, kind: 'herb' },
    { key: '', count: `${player.coins}`, kind: 'coin' },
  ];
  const size = 46, gap = 7;
  const totalW = slots.length * size + (slots.length - 1) * gap;
  const x0 = VIEW.w / 2 - totalW / 2, y0 = VIEW.h - 94;
  g.fillStyle = 'rgba(16,22,18,0.42)';
  roundRect(x0 - 8, y0 - 8, totalW + 16, size + 16, 14); g.fill();
  slots.forEach((slot, i) => {
    const x = x0 + i * (size + gap), y = y0;
    g.fillStyle = 'rgba(246,236,212,0.13)';
    roundRect(x, y, size, size, 12); g.fill();
    g.strokeStyle = 'rgba(242,193,78,0.65)';
    g.lineWidth = 1.6;
    roundRect(x, y, size, size, 12); g.stroke();
    const cx = x + size / 2, cy = y + size / 2 - 2;
    if (slot.kind === 'sword') {
      g.strokeStyle = '#eaf2f8';
      g.lineWidth = 5;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx - 13, cy + 13); g.lineTo(cx + 14, cy - 14); g.stroke();
      g.strokeStyle = '#f2c14e';
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(cx - 15, cy + 5); g.lineTo(cx - 5, cy + 15); g.stroke();
      g.strokeStyle = '#7a5a38';
      g.beginPath(); g.moveTo(cx - 13, cy + 13); g.lineTo(cx - 18, cy + 18); g.stroke();
    } else if (slot.kind === 'potion') {
      g.fillStyle = '#e85a78';
      g.beginPath(); g.arc(cx, cy + 7, 13, 0, 6.29); g.fill();
      g.fillStyle = '#ffb0c0';
      g.beginPath(); g.arc(cx - 4, cy + 3, 4.5, 0, 6.29); g.fill();
      g.fillStyle = '#c8d8e0';
      g.fillRect(cx - 4, cy - 14, 8, 10);
      g.fillStyle = '#a87c4c';
      g.fillRect(cx - 5, cy - 18, 10, 6);
    } else if (slot.kind === 'fish') {
      g.fillStyle = '#7ab8d8';
      g.beginPath(); g.ellipse(cx - 3, cy, 15, 8.5, 0, 0, 6.29); g.fill();
      g.beginPath();
      g.moveTo(cx + 10, cy); g.lineTo(cx + 20, cy - 9); g.lineTo(cx + 20, cy + 9);
      g.closePath(); g.fill();
      g.fillStyle = '#20301f';
      g.beginPath(); g.arc(cx - 10, cy - 2, 2.2, 0, 6.29); g.fill();
    } else if (slot.kind === 'herb') {
      g.strokeStyle = '#5a9a4a';
      g.lineWidth = 3.4;
      for (let j = -1; j <= 1; j++) {
        g.beginPath();
        g.moveTo(cx, cy + 16);
        g.quadraticCurveTo(cx + j * 8, cy, cx + j * 12, cy - 14);
        g.stroke();
      }
      g.fillStyle = '#ff9a4a';
      for (let j = -1; j <= 1; j++) {
        g.beginPath(); g.arc(cx + j * 12, cy - 16, 5.5, 0, 6.29); g.fill();
      }
    } else {
      g.fillStyle = '#f2c14e';
      g.beginPath(); g.arc(cx, cy, 15, 0, 6.29); g.fill();
      g.fillStyle = '#ffe9a0';
      g.beginPath(); g.arc(cx, cy, 9, 0, 6.29); g.fill();
      g.fillStyle = '#b5772e';
      g.font = '700 14px Georgia, serif';
      g.textAlign = 'center';
      g.fillText('¢', cx, cy + 5);
      g.textAlign = 'left';
    }
    if (slot.key) {
      g.fillStyle = 'rgba(20,28,22,0.85)';
      const kw = g.measureText(slot.key).width + 12;
      g.font = '600 11px Georgia, serif';
      roundRect(x + 4, y + 4, Math.max(20, kw), 16, 8); g.fill();
      g.fillStyle = '#f6ecd4';
      g.fillText(slot.key, x + 9, y + 16);
    }
    if (slot.count) {
      g.font = '700 14px Georgia, serif';
      g.textAlign = 'right';
      g.lineWidth = 3.5;
      g.strokeStyle = 'rgba(20,24,20,0.8)';
      g.strokeText(slot.count, x + size - 7, y + size - 7);
      g.fillStyle = '#ffffff';
      g.fillText(slot.count, x + size - 7, y + size - 7);
      g.textAlign = 'left';
    }
  });
}

function drawShop() {
  const x = VIEW.w / 2 - 230, y = VIEW.h / 2 - 150;
  g.fillStyle = 'rgba(22,28,22,0.94)';
  roundRect(x, y, 460, 252, 18); g.fill();
  g.strokeStyle = 'rgba(242,193,78,0.9)';
  g.lineWidth = 2;
  roundRect(x, y, 460, 252, 18); g.stroke();
  g.fillStyle = '#f2c14e';
  g.font = '700 24px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('Merchant’s Stall', VIEW.w / 2, y + 42);
  g.font = '600 18px Georgia, serif';
  g.fillStyle = '#f6ecd4';
  g.textAlign = 'left';
  g.fillText(`1 — Healing potion (+50 HP)`, x + 42, y + 92);
  g.fillText(`2 — Sword upgrade (now Lv ${state.swordLv}/3)`, x + 42, y + 132);
  g.fillText(`V — Sell a fish (you hold ${state.fish})`, x + 42, y + 172);
  g.textAlign = 'right';
  g.fillStyle = '#ffd97a';
  g.fillText('20¢', x + 418, y + 92);
  g.fillText('60¢', x + 418, y + 132);
  g.fillText('+15¢', x + 418, y + 172);
  g.textAlign = 'center';
  g.fillStyle = '#cfd8c8';
  g.font = '16px Georgia, serif';
  g.fillText(`Your purse: ${player.coins} coins · B or walk away to close`, VIEW.w / 2, y + 218);
  g.textAlign = 'left';
}

function drawHUD() {
  // Hurt vignette: red edges flash when bitten
  const hurtAge = shotMode ? 500 : state.time - state.hurtT;
  if (hurtAge < 650) {
    const a = 0.42 * (1 - hurtAge / 650);
    const grad = g.createRadialGradient(VIEW.w / 2, VIEW.h / 2, 300, VIEW.w / 2, VIEW.h / 2, 760);
    grad.addColorStop(0, 'rgba(200,40,30,0)');
    grad.addColorStop(1, `rgba(200,40,30,${a})`);
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  // Status panel with avatar portrait
  g.fillStyle = 'rgba(20,28,22,0.48)';
  roundRect(14, 12, 262, 90, 14); g.fill();
  g.strokeStyle = 'rgba(242,193,78,0.45)';
  g.lineWidth = 1.4;
  roundRect(14, 12, 262, 90, 14); g.stroke();
  drawAvatar(47, 55, 25);
  g.fillStyle = '#f6ecd4';
  g.font = '700 16px Georgia, serif';
  g.textAlign = 'left';
  g.fillText(`Traveller · Lv ${player.level}`, 84, 34);
  bar(84, 42, 176, player.hp / 100, '#c45a4a', `Health ${Math.round(player.hp)}`);
  bar(84, 62, 176, player.stamina / 100, '#7ab657', 'Stamina');
  bar(84, 82, 176, player.xp / (player.level * 100), '#8a7ad8', `XP ${player.xp}/${player.level * 100}`);
  // Clock and weather
  const hours = Math.floor(state.dayT * 24);
  const mins = Math.floor((state.dayT * 24 - hours) * 60);
  const clock = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  g.fillStyle = 'rgba(20,28,22,0.48)';
  roundRect(14, 110, 134, 26, 13); g.fill();
  g.fillStyle = nightAmount() > 0.5 ? '#cfd8ff' : '#ffd97a';
  g.beginPath(); g.arc(32, 123, 7, 0, 6.29); g.fill();
  g.fillStyle = '#f6ecd4';
  g.font = '600 14px Georgia, serif';
  g.fillText(`${clock}  ${state.weather === 'rain' ? 'Rain' : 'Clear'}`, 46, 128);

  drawMinimap(VIEW.w - 186, 40, 164, 123);

  // Quest tracker with the quest title
  const obj = activeObjective();
  if (obj) {
    g.fillStyle = 'rgba(20,28,22,0.52)';
    roundRect(14, 144, 262, 64, 12); g.fill();
    g.strokeStyle = 'rgba(242,193,78,0.45)';
    roundRect(14, 144, 262, 64, 12); g.stroke();
    g.fillStyle = '#f2c14e';
    g.font = '700 14px Georgia, serif';
    g.fillText(obj.title || 'Quest', 28, 166);
    const dist = Math.round(Math.hypot(obj.x - player.x, obj.y - player.y) / 10);
    g.fillStyle = '#cfd8c8';
    g.font = '13px Georgia, serif';
    g.textAlign = 'right';
    g.fillText(`${dist} m`, 262, 166);
    g.textAlign = 'left';
    g.fillStyle = '#f6ecd4';
    g.font = '600 15px Georgia, serif';
    wrapText(obj.label, 28, 189, 234, 18);
  }
  drawHotbar();
  // Context prompt above the hotbar
  const prompt = contextPrompt();
  if (prompt) {
    g.font = '600 16px Georgia, serif';
    const w = g.measureText(prompt).width + 40;
    g.fillStyle = 'rgba(20,28,22,0.66)';
    roundRect(VIEW.w / 2 - w / 2, VIEW.h - 140, w, 36, 18); g.fill();
    g.strokeStyle = 'rgba(242,193,78,0.8)';
    roundRect(VIEW.w / 2 - w / 2, VIEW.h - 140, w, 36, 18); g.stroke();
    g.fillStyle = '#f6ecd4';
    g.textAlign = 'center';
    g.fillText(prompt, VIEW.w / 2, VIEW.h - 117);
    g.textAlign = 'left';
  }
  // Controls strip
  g.fillStyle = 'rgba(16,22,18,0.42)';
  roundRect(VIEW.w / 2 - 320, VIEW.h - 38, 640, 28, 14); g.fill();
  g.fillStyle = '#e8e0c8';
  g.font = '14px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('WASD move · Space attack · E talk / use · Q potion · F cart · N map · H help', VIEW.w / 2, VIEW.h - 19);
  g.textAlign = 'left';

  if (state.toast && state.time < state.toastT) banner(state.toast, 86);
  if (state.dialog && state.time < state.dialogT) {
    g.fillStyle = 'rgba(22,26,22,0.82)';
    roundRect(VIEW.w / 2 - 340, VIEW.h - 232, 680, 74, 14); g.fill();
    g.strokeStyle = 'rgba(242,193,78,0.85)';
    g.lineWidth = 2;
    roundRect(VIEW.w / 2 - 340, VIEW.h - 232, 680, 74, 14); g.stroke();
    g.fillStyle = '#f2c14e';
    g.font = '700 16px Georgia, serif';
    g.fillText(state.dialog.name, VIEW.w / 2 - 314, VIEW.h - 208);
    g.fillStyle = '#f6ecd4';
    g.font = '17px Georgia, serif';
    wrapText(state.dialog.line, VIEW.w / 2 - 314, VIEW.h - 184, 628, 22);
  }
  if (state.shop) drawShop();
  if (state.bigMap) {
    g.fillStyle = 'rgba(10,16,14,0.72)';
    g.fillRect(0, 0, VIEW.w, VIEW.h);
    drawMinimap(190, 110, 900, 540, true);
  }
  if (state.help) drawHelp();
  if (state.paused) banner('Paused — press P to continue', VIEW.h / 2);
}
function contextPrompt() {
  if (!state.started) return '';
  if (state.fishing) return state.fishing.phase === 'bite' ? 'E — reel it in!' : 'Fishing… wait for the !';
  if (state.riding) return 'F — hop down from the cart';
  if (merchantNear()) return 'E / B — merchant’s stall · V — sell fish (15¢)';
  const lantern = nearest(lanternState, 86, (l) => !l.lit);
  if (lantern && state.questStage.lanterns === 'active') return 'E — light this lantern';
  if (state.questStage.shrine === 'active' && Math.hypot(1680 - player.x, 430 - player.y) < 110) {
    return 'E — light the shrine brazier';
  }
  const herb = nearest(herbState, 72, (h) => !h.taken);
  if (herb && state.questStage.herbs === 'active') return 'E — pick ember herb';
  const spot = nearest(FISHING_SPOTS, 96);
  if (spot) return `E — fish${spot.name ? ` at ${spot.name}` : ''}`;
  if (Math.hypot(cart.x - player.x, cart.y - player.y) < 130) return 'F — ride the horse cart';
  const foe = nearest(enemies, 150, (e) => e.hp > 0);
  if (foe) return 'Space — swing your sword!';
  const npc = nearest(npcs, 104);
  if (npc) return `E — talk to ${npc.name}`;
  return '';
}
function banner(text, y) {
  g.font = '700 22px Georgia, serif';
  const w = g.measureText(text).width + 56;
  g.fillStyle = 'rgba(22,28,22,0.85)';
  roundRect(VIEW.w / 2 - w / 2, y - 28, w, 46, 23); g.fill();
  g.strokeStyle = 'rgba(242,193,78,0.9)';
  g.lineWidth = 2;
  roundRect(VIEW.w / 2 - w / 2, y - 28, w, 46, 23); g.stroke();
  g.fillStyle = '#f6ecd4';
  g.textAlign = 'center';
  g.fillText(text, VIEW.w / 2, y + 3);
  g.textAlign = 'left';
}
function wrapText(text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, yy);
      line = word;
      yy += lineH;
    } else line = test;
  }
  if (line) g.fillText(line, x, yy);
}
function drawHelp() {
  g.fillStyle = 'rgba(10,16,14,0.78)';
  g.fillRect(0, 0, VIEW.w, VIEW.h);
  g.fillStyle = 'rgba(24,32,26,0.96)';
  roundRect(320, 84, 640, 552, 20); g.fill();
  g.strokeStyle = 'rgba(242,193,78,0.85)';
  g.lineWidth = 2;
  roundRect(320, 84, 640, 552, 20); g.stroke();
  g.fillStyle = '#f2c14e';
  g.font = '700 30px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('How to play', VIEW.w / 2, 134);
  g.fillStyle = '#f6ecd4';
  g.font = '19px Georgia, serif';
  const lines = [
    'WASD / arrows — walk the vale (or hold the mouse)',
    'Shift — sprint (watch your stamina)',
    'Space / J — swing your sword at slimes and wolves',
    'E — talk, light lanterns, pick herbs, cast a line',
    'Fishing — E to cast, E again when the ! pops',
    'Q — drink a potion (+50 HP)',
    'B — merchant’s stall: 1 potion · 2 sword · V sell fish',
    'F — ride or leave the horse cart by the stable',
    'Mouse wheel — zoom · N — big map · P — pause',
    'M — sound on/off · H — this help',
    '',
    'Six quests thread the vale: lanterns, beasts, a parcel,',
    'herbs, fish and the cold Pine Shrine. Follow the golden',
    'route on the map; red dots are beasts, blue are fishing.',
  ];
  lines.forEach((line, i) => g.fillText(line, VIEW.w / 2, 182 + i * 31));
  g.textAlign = 'left';
}

function drawTitle() {
  const grad = g.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, 'rgba(18,26,34,0.42)');
  grad.addColorStop(0.55, 'rgba(18,26,34,0.10)');
  grad.addColorStop(1, 'rgba(12,18,16,0.62)');
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW.w, VIEW.h);
  g.textAlign = 'center';
  g.fillStyle = 'rgba(20,24,20,0.45)';
  g.font = '700 96px Georgia, serif';
  g.fillText('EMBERFALL VALE', VIEW.w / 2 + 4, 178);
  const titleGrad = g.createLinearGradient(0, 90, 0, 190);
  titleGrad.addColorStop(0, '#ffe9a0');
  titleGrad.addColorStop(0.55, '#f2a541');
  titleGrad.addColorStop(1, '#c45a2e');
  g.fillStyle = titleGrad;
  g.fillText('EMBERFALL VALE', VIEW.w / 2, 172);
  g.fillStyle = '#f6ecd4';
  g.font = 'italic 25px Georgia, serif';
  g.fillText('One valley. Six quests. A road to the dawn.', VIEW.w / 2, 220);
  // Quantified feature chips — every count is real world.js data:
  // 6 quests, 8 landmarks, 7 NPCs, 10 buildings, 14 beasts
  // (8 slimes + 6 wolves), 4 fishing spots, 520 seeded trees.
  const chipRows = [
    ['6 quests', '8 landmarks', '7 villagers', '10 buildings'],
    ['14 beasts', '4 fishing spots', 'Horse cart', 'Day · night · rain'],
  ];
  g.font = '600 16px Georgia, serif';
  chipRows.forEach((chips, row) => {
    const chipsW = chips.reduce((sum, c) => sum + g.measureText(c).width + 30, 0) + (chips.length - 1) * 12;
    let cx = VIEW.w / 2 - chipsW / 2;
    for (const chip of chips) {
      const w = g.measureText(chip).width + 30;
      g.fillStyle = 'rgba(20,28,22,0.66)';
      roundRect(cx, 244 + row * 42, w, 34, 17); g.fill();
      g.strokeStyle = 'rgba(242,193,78,0.7)';
      roundRect(cx, 244 + row * 42, w, 34, 17); g.stroke();
      g.fillStyle = '#f6ecd4';
      g.fillText(chip, cx + w / 2, 266 + row * 42);
      cx += w + 12;
    }
  });
  const pulse = 0.75 + Math.sin(state.time * 0.005) * 0.25;
  g.fillStyle = `rgba(246,236,212,${pulse})`;
  g.font = '700 27px Georgia, serif';
  g.fillText('Press Enter or click to begin', VIEW.w / 2, 642);
  g.font = '17px Georgia, serif';
  g.fillStyle = 'rgba(246,236,212,0.85)';
  g.fillText('WASD move · Space attack · E talk / fish · F ride the cart · N map · H help', VIEW.w / 2, 676);
  g.textAlign = 'left';
}

// --- Screenshot staging: deterministic scenes rendered by the game itself ---
function stageShot(name) {
  state.time = 42000;
  state.started = name !== 'cover';
  // A lived-in traveller so every HUD element reads well in frame
  Object.assign(player, { hp: 82, stamina: 76, coins: 86, xp: 45, level: 3, sword: true });
  state.potions = 3;
  state.fish = 2;
  state.herbsHeld = 2;
  state.swordLv = 1;
  lanternState.forEach((l) => { l.lit = true; });
  ['Ember Castle', 'River Bridge', 'Old Ember Stones'].forEach((n) => state.discovered.add(n));
  // Seed ambient motes around the camera for every scene
  const seedAmbient = (cx, cy, kind, n) => {
    for (let i = 0; i < n; i++) {
      state.ambient.push({
        kind, x: cx + ((i * 173) % 900) - 450, y: cy + ((i * 211) % 560) - 280,
        phase: i * 1.37, born: state.time - 1000, life: 60000,
      });
    }
  };
  if (name === 'cover') {
    // Golden dusk over the whole vale: castle, Great Tree, village,
    // road and river bridge in one frame under the title
    state.dayT = 0.66;
    state.zoom = 0.5;
    player.x = 1450; player.y = 1245; player.face = 1;
    state.cam.x = 1340; state.cam.y = 830;
    seedAmbient(1340, 830, 'petal', 22);
  } else if (name === 'market') {
    // Bright midday market, no dialog box: fountain plaza, stalls and
    // villagers spread out so name labels never overlap — the life systems.
    state.dayT = 0.46;
    state.zoom = 0.9;
    state.questStage.lanterns = 'done';
    state.questStage.fish = 'active';
    player.x = 1565; player.y = 1385; player.face = 1;
    state.cam.x = 1480; state.cam.y = 1230;
    const spread = { faye: [1420, 1345], pip: [1470, 1240] };
    for (const npc of npcs) {
      if (spread[npc.id]) { npc.x = spread[npc.id][0]; npc.y = spread[npc.id][1]; }
    }
    cart.x = 1330; cart.y = 1405; cart.face = 1;
    seedAmbient(1480, 1230, 'petal', 18);
    toast('Market day in Emberfall Village', 60000);
  } else if (name === 'route') {
    // Dusk cart ride on the coast road, lighthouse ahead, parcel in hand
    state.dayT = 0.72;
    state.zoom = 0.6;
    state.questStage.lanterns = 'done';
    state.questStage.parcel = 'active';
    player.x = 2480; player.y = 1096; player.face = 1;
    cart.x = player.x - 26; cart.y = player.y + 8; cart.face = 1; cart.moving = true;
    state.riding = true;
    state.cam.x = 2134; state.cam.y = 1030;
    seedAmbient(2400, 1030, 'petal', 14);
    toast('Quest: A Parcel for the Lighthouse', 60000);
  } else if (name === 'night') {
    // Combat at the Old Stones, camera in close on open ground west of the
    // river: six beasts closing in mid-swing, damage flying, no tree cover.
    state.dayT = 0.05;
    state.zoom = 1.38;
    state.questStage.lanterns = 'done';
    state.questStage.slimes = 'active';
    state.kills = 4;
    player.x = 1780; player.y = 2200; player.face = 1; player.hp = 74;
    state.cam.x = 1740; state.cam.y = 2110;
    state.swingT = state.time;
    state.hurtT = state.time;
    const staged = [
      { kind: 'slime', dx: 72, dy: 30, hp: 12 },
      { kind: 'slime', dx: 126, dy: -52, hp: 30 },
      { kind: 'slime', dx: -24, dy: 108, hp: 21 },
      { kind: 'wolf', dx: -168, dy: 96, hp: 55 },
      { kind: 'wolf', dx: 156, dy: 82, hp: 38 },
      { kind: 'slime', dx: 44, dy: -112, hp: 26 },
    ];
    staged.forEach((s, i) => {
      const e = enemies[i] || { phase: i };
      Object.assign(e, {
        kind: s.kind, x: player.x + s.dx, y: player.y + s.dy,
        hp: s.hp, maxHp: s.kind === 'wolf' ? 55 : 30,
        face: s.dx > 0 ? -1 : 1, moving: true, hitT: state.time,
      });
      if (!enemies[i]) enemies.push(e);
    });
    floater(player.x + 82, player.y - 30, '18!', '#ffd97a', true);
    floater(player.x + 132, player.y - 96, '12', '#ffffff', true);
    floater(player.x - 4, player.y - 92, '-9', '#ff8a7a', true);
    state.drops.push({ kind: 'coin', x: player.x + 46, y: player.y + 64, value: 5, born: state.time });
    state.drops.push({ kind: 'heart', x: player.x - 58, y: player.y + 78, born: state.time });
    seedAmbient(1740, 2050, 'firefly', 34);
    toast('Drive off the beasts (4/5)', 60000);
  }
}
if (shotMode) stageShot(shotMode);

let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(50, now - last));
  last = now;
  update(dt);
  drawWorld();
  if (state.started) drawHUD();
  else drawTitle();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
