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
  hp: 100, stamina: 100, coins: 12, xp: 0, level: 1,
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
  questStage: { lanterns: 'available', parcel: 'locked', herbs: 'available' },
  herbsHeld: 0, discovered: new Set(['Emberfall Village']),
  cam: { x: player.x, y: player.y }, zoom: 1.02,
  particles: [], birds: [], stepT: 0, birdT: 3000,
};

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
function completeQuest(id) {
  const q = QUESTS.find((v) => v.id === id);
  state.questStage[id] = 'done';
  player.coins += q.reward.coins;
  gainXp(q.reward.xp);
  toast(`Quest complete: ${q.title}  +${q.reward.coins} coins`);
  sfx.quest();
  burst(player.x, player.y - 40, '#f2c14e', 26);
  if (id === 'lanterns') state.questStage.parcel = 'available';
}
function activeObjective() {
  if (state.questStage.lanterns === 'active') {
    const next = lanternState.find((l) => !l.lit);
    if (next) return { x: next.x, y: next.y, label: `Light lanterns (${lanternState.filter((l) => l.lit).length}/5)` };
  }
  if (state.questStage.parcel === 'active') {
    return { x: 2890, y: 1010, label: 'Deliver parcel to Keeper Ansel' };
  }
  if (state.questStage.herbs === 'active') {
    if (state.herbsHeld >= 6) return { x: 1520, y: 1360, label: 'Return herbs to Faye (6/6)' };
    const next = herbState.find((h) => !h.taken);
    if (next) return { x: next.x, y: next.y, label: `Gather ember herbs (${state.herbsHeld}/6)` };
  }
  if (state.questStage.lanterns === 'available') return { x: 1450, y: 1010, label: 'Speak with Elder Mira' };
  if (state.questStage.parcel === 'available') return { x: 1450, y: 1010, label: 'Speak with Elder Mira' };
  if (state.questStage.herbs === 'available') return { x: 1520, y: 1360, label: 'Speak with Faye the Herbalist' };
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

function interact() {
  if (!state.started || state.paused) return;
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
  // People
  const npc = nearest(npcs, 104);
  if (!npc) return;
  if (npc.id === 'mira') {
    if (state.questStage.lanterns === 'available') {
      state.questStage.lanterns = 'active';
      say(npc.name, QUESTS[0].intro);
    } else if (state.questStage.lanterns === 'active') {
      say(npc.name, 'The plaza lanterns, traveller — press E beside each unlit post.');
    } else if (state.questStage.parcel === 'available') {
      state.questStage.parcel = 'active';
      say(npc.name, QUESTS[1].intro);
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
      say(npc.name, QUESTS[2].intro);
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
  // Sea
  if (x > 2910 && y < 1500) return true;
  if (x > 3000) return true;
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
  state.cam.x += (player.x - state.cam.x) * Math.min(1, dt * 0.006);
  state.cam.y += (player.y - state.cam.y) * Math.min(1, dt * 0.006);
  state.cam.x = Math.max(520, Math.min(WORLD.w - 520, state.cam.x));
  state.cam.y = Math.max(380, Math.min(WORLD.h - 380, state.cam.y));

  // NPCs amble around home
  for (const npc of npcs) {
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

  // Depth-sorted entities
  const drawables = [];
  for (const tree of trees) if (inView(tree.x, tree.y)) drawables.push({ y: tree.y, fn: () => drawTree(g, project, z, tree, state.time) });
  for (const b of BUILDINGS) if (inView(b.x, b.y, 420)) drawables.push({ y: b.y + b.d / 2, fn: () => drawBuilding(g, project, z, b, night) });
  drawables.push({ y: 430, fn: () => drawCastle(g, project, z, state.time, night) });
  drawables.push({ y: 980, fn: () => drawLighthouse(g, project, z, state.time, night) });
  drawables.push({ y: 1480, fn: () => drawWindmill(g, project, z, state.time) });
  drawables.push({ y: 2160, fn: () => drawStones(g, project, z, state.time, night) });
  drawables.push({ y: 470, fn: () => drawShrine(g, project, z) });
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
}

function isQuestGiver(npc) {
  if (npc.id === 'mira') return state.questStage.lanterns === 'available' || state.questStage.parcel === 'available';
  if (npc.id === 'faye') return state.questStage.herbs === 'available' || (state.questStage.herbs === 'active' && state.herbsHeld >= 6);
  if (npc.id === 'keeper') return state.questStage.parcel === 'active';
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
    g.fillStyle = `rgba(16,24,64,${night * 0.46})`;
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
      g.fillStyle = 'rgba(16,24,64,0.9)';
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
      glow(x, y, 100, 0.08 * night);
    }
    const [px, py] = project(player.x, player.y - 40);
    glow(px, py, 120, 0.05 * night);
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
  vig.addColorStop(1, 'rgba(10,16,12,0.34)');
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
  g.fillStyle = 'rgba(20,30,24,0.78)';
  roundRect(x - 6, y - 6, w + 12, h + 12, 14); g.fill();
  g.strokeStyle = 'rgba(242,193,78,0.75)';
  g.lineWidth = 2;
  roundRect(x - 6, y - 6, w + 12, h + 12, 14); g.stroke();
  const mx = (wx) => x + (wx / WORLD.w) * w;
  const my = (wy) => y + (wy / WORLD.h) * h;
  g.fillStyle = '#7fae5c';
  g.fillRect(x, y, w, h);
  g.fillStyle = '#4d8a4a';
  g.fillRect(x, y, w, h * 0.3);
  g.fillStyle = '#5aa7c4';
  g.fillRect(mx(2260), y, w * 0.045, h);
  g.fillStyle = '#3d8fb8';
  g.fillRect(mx(2860), y, w * 0.14, h);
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
      g.textAlign = 'left';
      g.fillText(lm.name, mx(lm.x) + 9, my(lm.y) + 5);
    }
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
  g.fillStyle = '#f6ecd4';
  g.font = '700 13px Georgia, serif';
  g.textAlign = 'left';
  g.fillText(big ? 'EMBERFALL VALE' : 'VALE MAP', x + 2, y - 12);
}

function drawHUD() {
  // Status panel
  g.fillStyle = 'rgba(20,28,22,0.62)';
  roundRect(16, 14, 258, 104, 16); g.fill();
  g.strokeStyle = 'rgba(242,193,78,0.55)';
  g.lineWidth = 1.6;
  roundRect(16, 14, 258, 104, 16); g.stroke();
  g.fillStyle = '#f6ecd4';
  g.font = '700 19px Georgia, serif';
  g.textAlign = 'left';
  g.fillText(`Traveller  ·  Lv ${player.level}`, 32, 42);
  bar(32, 52, 220, player.hp / 100, '#c45a4a', `Health ${Math.round(player.hp)}`);
  bar(32, 76, 220, player.stamina / 100, '#7ab657', 'Stamina');
  // Coins and clock
  g.fillStyle = '#f2c14e';
  g.beginPath(); g.arc(42, 140, 10, 0, 6.29); g.fill();
  g.fillStyle = '#ffe9a0';
  g.beginPath(); g.arc(42, 140, 5.5, 0, 6.29); g.fill();
  g.fillStyle = '#ffffff';
  g.font = '700 19px Georgia, serif';
  g.fillText(`${player.coins}`, 60, 147);
  const hours = Math.floor(state.dayT * 24);
  const mins = Math.floor((state.dayT * 24 - hours) * 60);
  const clock = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  g.fillStyle = 'rgba(20,28,22,0.62)';
  roundRect(112, 124, 150, 32, 16); g.fill();
  g.fillStyle = nightAmount() > 0.5 ? '#cfd8ff' : '#ffd97a';
  g.beginPath(); g.arc(132, 140, 8, 0, 6.29); g.fill();
  g.fillStyle = '#f6ecd4';
  g.font = '600 16px Georgia, serif';
  g.fillText(`${clock}  ${state.weather === 'rain' ? 'Rain' : 'Clear'}`, 148, 146);

  drawMinimap(VIEW.w - 224, 48, 196, 147);

  // Quest tracker
  const obj = activeObjective();
  if (obj) {
    g.fillStyle = 'rgba(20,28,22,0.66)';
    roundRect(16, 168, 300, 64, 14); g.fill();
    g.strokeStyle = 'rgba(242,193,78,0.55)';
    roundRect(16, 168, 300, 64, 14); g.stroke();
    g.fillStyle = '#f2c14e';
    g.font = '700 13px Georgia, serif';
    g.fillText('QUEST', 32, 190);
    g.fillStyle = '#f6ecd4';
    g.font = '600 17px Georgia, serif';
    g.fillText(obj.label, 32, 214);
    const dist = Math.round(Math.hypot(obj.x - player.x, obj.y - player.y) / 10);
    g.fillStyle = '#cfd8c8';
    g.font = '14px Georgia, serif';
    g.textAlign = 'right';
    g.fillText(`${dist} m`, 300, 190);
    g.textAlign = 'left';
  }
  // Context prompt
  const prompt = contextPrompt();
  if (prompt) {
    g.font = '600 17px Georgia, serif';
    const w = g.measureText(prompt).width + 44;
    g.fillStyle = 'rgba(20,28,22,0.78)';
    roundRect(VIEW.w / 2 - w / 2, VIEW.h - 104, w, 40, 20); g.fill();
    g.strokeStyle = 'rgba(242,193,78,0.8)';
    roundRect(VIEW.w / 2 - w / 2, VIEW.h - 104, w, 40, 20); g.stroke();
    g.fillStyle = '#f6ecd4';
    g.textAlign = 'center';
    g.fillText(prompt, VIEW.w / 2, VIEW.h - 78);
    g.textAlign = 'left';
  }
  // Controls strip
  g.fillStyle = 'rgba(16,22,18,0.55)';
  roundRect(VIEW.w / 2 - 330, VIEW.h - 48, 660, 34, 17); g.fill();
  g.fillStyle = '#e8e0c8';
  g.font = '15px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('WASD move · Shift sprint · E talk / use · F cart · N map · H help · M sound', VIEW.w / 2, VIEW.h - 26);
  g.textAlign = 'left';

  if (state.toast && state.time < state.toastT) banner(state.toast, 86);
  if (state.dialog && state.time < state.dialogT) {
    g.fillStyle = 'rgba(22,26,22,0.88)';
    roundRect(VIEW.w / 2 - 380, VIEW.h - 196, 760, 82, 16); g.fill();
    g.strokeStyle = 'rgba(242,193,78,0.85)';
    g.lineWidth = 2;
    roundRect(VIEW.w / 2 - 380, VIEW.h - 196, 760, 82, 16); g.stroke();
    g.fillStyle = '#f2c14e';
    g.font = '700 17px Georgia, serif';
    g.fillText(state.dialog.name, VIEW.w / 2 - 352, VIEW.h - 166);
    g.fillStyle = '#f6ecd4';
    g.font = '18px Georgia, serif';
    wrapText(state.dialog.line, VIEW.w / 2 - 352, VIEW.h - 140, 704, 23);
  }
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
  if (state.riding) return 'F — hop down from the cart';
  if (Math.hypot(cart.x - player.x, cart.y - player.y) < 130) return 'F — ride the horse cart';
  const lantern = nearest(lanternState, 86, (l) => !l.lit);
  if (lantern && state.questStage.lanterns === 'active') return 'E — light this lantern';
  const herb = nearest(herbState, 72, (h) => !h.taken);
  if (herb && state.questStage.herbs === 'active') return 'E — pick ember herb';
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
  roundRect(340, 120, 600, 470, 20); g.fill();
  g.strokeStyle = 'rgba(242,193,78,0.85)';
  g.lineWidth = 2;
  roundRect(340, 120, 600, 470, 20); g.stroke();
  g.fillStyle = '#f2c14e';
  g.font = '700 30px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('How to play', VIEW.w / 2, 172);
  g.fillStyle = '#f6ecd4';
  g.font = '19px Georgia, serif';
  const lines = [
    'WASD / arrows — walk the vale (or hold the mouse)',
    'Shift — sprint (watch your stamina)',
    'E — talk, light lanterns, pick herbs',
    'F — ride or leave the horse cart by the stable',
    'Mouse wheel — zoom · N — big map · P — pause',
    'M — sound on/off · H — this help',
    '',
    'Follow the golden route on the map to your quest.',
    'Cross the river by the bridge; the coast road',
    'runs east to Dawnspire Lighthouse. Night falls,',
    'rain comes and goes — the lanterns will guide you.',
  ];
  lines.forEach((line, i) => g.fillText(line, VIEW.w / 2, 222 + i * 32));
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
  g.fillText('One valley. Five lanterns. A road to the dawn.', VIEW.w / 2, 220);
  // Feature chips
  const chips = ['Open world', '3 quests', 'Horse cart', 'Day & night', 'Rain'];
  g.font = '600 16px Georgia, serif';
  let cx = VIEW.w / 2 - 330;
  for (const chip of chips) {
    const w = g.measureText(chip).width + 30;
    g.fillStyle = 'rgba(20,28,22,0.66)';
    roundRect(cx, 248, w, 34, 17); g.fill();
    g.strokeStyle = 'rgba(242,193,78,0.7)';
    roundRect(cx, 248, w, 34, 17); g.stroke();
    g.fillStyle = '#f6ecd4';
    g.fillText(chip, cx + w / 2, 270);
    cx += w + 14;
  }
  const pulse = 0.75 + Math.sin(state.time * 0.005) * 0.25;
  g.fillStyle = `rgba(246,236,212,${pulse})`;
  g.font = '700 27px Georgia, serif';
  g.fillText('Press Enter or click to begin', VIEW.w / 2, 642);
  g.font = '17px Georgia, serif';
  g.fillStyle = 'rgba(246,236,212,0.85)';
  g.fillText('WASD move · E talk · F ride the cart · N map · H help', VIEW.w / 2, 676);
  g.textAlign = 'left';
}

// --- Screenshot staging: deterministic scenes rendered by the game itself ---
function stageShot(name) {
  state.started = name !== 'cover';
  if (name === 'cover') {
    state.dayT = 0.35;
    state.zoom = 0.9;
    player.x = 1450; player.y = 1245; player.face = 1;
    state.cam.x = 1420; state.cam.y = 1080;
    lanternState.forEach((l) => { l.lit = true; });
  } else if (name === 'village') {
    state.dayT = 0.42;
    state.questStage.lanterns = 'active';
    lanternState.forEach((l, i) => { l.lit = i < 2; });
    player.x = 1368; player.y = 1236; player.face = 1;
    state.cam.x = 1450; state.cam.y = 1130;
    say('Elder Mira', QUESTS[0].intro, 60000);
  } else if (name === 'route') {
    state.dayT = 0.55;
    state.questStage.lanterns = 'done';
    state.questStage.parcel = 'active';
    lanternState.forEach((l) => { l.lit = true; });
    state.discovered.add('River Bridge');
    player.x = 2385; player.y = 1112; player.face = 1;
    cart.x = player.x - 26; cart.y = player.y + 8; cart.face = 1;
    state.riding = true;
    state.cam.x = 2470; state.cam.y = 1060;
    toast('Quest: A Parcel for the Lighthouse', 60000);
  } else if (name === 'night') {
    state.dayT = 0.02;
    state.questStage.lanterns = 'done';
    lanternState.forEach((l) => { l.lit = true; });
    player.x = 1436; player.y = 1208; player.face = -1;
    state.cam.x = 1450; state.cam.y = 1120;
    toast('The plaza lanterns burn against the night', 60000);
  }
  state.time = 42000;
}
if (shotMode) stageShot(shotMode);

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  update(dt);
  drawWorld();
  if (state.started) drawHUD();
  else drawTitle();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
