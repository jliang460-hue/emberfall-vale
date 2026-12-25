// Emberfall Vale — an open world adventure in one valley.
// Walk or ride the horse-cart between eight landmarks, follow the roads,
// help the villagers, gather ember crystals, fight shadow wolves, and
// carry the lantern north to wake the vale.
//
// Controls: WASD / arrows move · Shift run · E talk / ride cart ·
// Space or click swing sword · M map · H help
import { WORLD_W, WORLD_H, LANDMARKS, NPCS, QUESTS, CART_START, buildDecor, buildCrystals, buildWolves, terrainAt } from './world.js';
import { drawWorld, drawMap, roundRect } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 1280, H = 720;
function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize); resize();

const state = {
  time: 0, clock: 0.32, started: false, won: false, showMap: false, showHelp: false,
  player: { x: 2350, y: 2620, hp: 10, maxHp: 10, moving: false, face: 1 },
  cart: { x: CART_START.x, y: CART_START.y, angle: -0.4 },
  riding: false,
  decor: buildDecor(), crystals: buildCrystals(), wolves: buildWolves(),
  npcs: NPCS.map(n => ({ ...n })),
  questIndex: -1, quest: null, questCount: 0, crystalsHeld: 0, wolvesDown: 0,
  dialog: null, toast: '', toastUntil: 0, swingUntil: 0, discovered: new Set(['Ember Village']),
};
const keys = new Set();
window.addEventListener('keydown', e => {
  keys.add(e.key.toLowerCase());
  if (e.key === ' ') { e.preventDefault(); swing(); }
  if (e.key.toLowerCase() === 'e') interact();
  if (e.key.toLowerCase() === 'm') state.showMap = !state.showMap;
  if (e.key.toLowerCase() === 'h') state.showHelp = !state.showHelp;
  if (!state.started && (e.key === 'Enter' || e.key === ' ')) state.started = true;
});
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', () => { if (!state.started) state.started = true; else swing(); });

function toast(msg) { state.toast = msg; state.toastUntil = state.time + 4; }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

function swing() {
  if (!state.started || state.riding) return;
  state.swingUntil = state.time + 0.22;
  for (const wf of state.wolves) {
    if (wf.alive && dist(state.player, wf) < 95) {
      wf.hp--; wf.x += (wf.x - state.player.x) * 0.25; wf.y += (wf.y - state.player.y) * 0.25;
      if (wf.hp <= 0) {
        wf.alive = false; state.wolvesDown++;
        toast(`Shadow wolf driven off! (${state.wolvesDown})`);
        if (state.quest?.id === 'wolves') advanceQuest();
      } else toast('Hit! The wolf snarls…');
    }
  }
}

function interact() {
  if (!state.started) { state.started = true; return; }
  if (state.riding) { state.riding = false; toast('You hop off the cart.'); return; }
  if (dist(state.player, state.cart) < 110) {
    state.riding = true; toast('Riding the horse-cart — WASD to drive, E to hop off.');
    return;
  }
  for (const n of state.npcs) {
    if (dist(state.player, n) < 110) { talkTo(n); return; }
  }
}

function talkTo(npc) {
  const next = QUESTS[state.questIndex + 1];
  if (state.quest && state.quest.giver === npc.id && questDone()) {
    state.quest = null;
    state.dialog = { name: npc.name, text: 'You did it! The vale breathes easier tonight.' };
    toast(`Quest complete: ${QUESTS[state.questIndex].title}`);
    if (state.questIndex >= QUESTS.length - 1) state.won = true;
    return;
  }
  if (!state.quest && next && next.giver === npc.id) {
    state.questIndex++;
    state.quest = next; state.questCount = 0;
    state.dialog = { name: npc.name, text: npc.lines.join(' ') };
    toast(`New quest: ${next.title}`);
    return;
  }
  state.dialog = { name: npc.name, text: npc.lines[0] };
}
function questDone() {
  const q = state.quest; if (!q) return false;
  if (q.kind === 'collect') return state.crystalsHeld >= q.need;
  if (q.kind === 'fight') return state.wolvesDown >= q.need;
  if (q.kind === 'reach') return dist(state.player, q.target) < 190;
  return false;
}
function advanceQuest() { if (questDone()) toast('Quest objective done — return to the quest giver (gold !).'); }

function update(dt) {
  state.time += dt;
  state.clock = (state.clock + dt / 240) % 1;
  if (!state.started) return;
  const run = keys.has('shift');
  let dx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  let dy = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
  state.player.moving = !!(dx || dy);
  if (dx) state.player.face = Math.sign(dx);
  const speed = state.riding ? 640 : run ? 410 : 270; // cart is the fast way across
  const mover = state.riding ? state.cart : state.player;
  const nx = Math.max(60, Math.min(WORLD_W - 60, mover.x + dx * speed * dt));
  const ny = Math.max(60, Math.min(WORLD_H - 60, mover.y + dy * speed * dt));
  const terr = terrainAt(nx, ny);
  if (terr !== 'sea' && !(terr === 'water' && Math.hypot(nx - 1450, (ny - 1150) * 1.5) < 300)) {
    mover.x = nx; mover.y = ny;
  }
  if (state.riding) {
    state.player.x = state.cart.x; state.player.y = state.cart.y;
    if (dx || dy) state.cart.angle = Math.atan2(dy, dx);
  }
  // Discover landmarks by arriving
  for (const lm of LANDMARKS) {
    if (!state.discovered.has(lm.name) && dist(state.player, lm) < 330) {
      state.discovered.add(lm.name);
      toast(`Discovered: ${lm.name} — ${lm.blurb}`);
    }
  }
  // Gather crystals
  for (const c of state.crystals) {
    if (!c.taken && dist(state.player, c) < 55) {
      c.taken = true; state.crystalsHeld++;
      toast(`Ember crystal gathered (${state.crystalsHeld})`);
      if (state.quest?.id === 'crystals') advanceQuest();
    }
  }
  // Wolves hunt when you are close, bite, then circle
  for (const wf of state.wolves) {
    if (!wf.alive) continue;
    const d = dist(state.player, wf);
    if (d < 420 && d > 46) {
      wf.x += ((state.player.x - wf.x) / d) * 150 * dt;
      wf.y += ((state.player.y - wf.y) / d) * 150 * dt;
    } else if (d <= 46 && !state.riding && state.time > (wf.biteAt || 0)) {
      wf.biteAt = state.time + 1.1;
      state.player.hp = Math.max(1, state.player.hp - 1);
      toast('A shadow wolf bites! Swing with Space.');
    }
  }
  if (state.quest?.id === 'lantern' && questDone() && !state.won) {
    state.won = true;
    toast('The lantern wakes the Crystal Cave — the vale glows again!');
  }
  if (state.dialog && (dx || dy)) state.dialog = null;
}

function draw() {
  const camX = Math.max(0, Math.min(WORLD_W - W, state.player.x - W / 2));
  const camY = Math.max(0, Math.min(WORLD_H - H, state.player.y - H / 2));
  drawWorld(ctx, { camX, camY, w: W, h: H }, state);
  // Sword swing arc
  if (state.time < state.swingUntil && !state.riding) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(state.player.x - camX, state.player.y - camY, 62,
      state.player.face > 0 ? -1.1 : Math.PI - 1.1, state.player.face > 0 ? 0.7 : Math.PI + 0.7);
    ctx.stroke();
  }
  drawHud();
  if (!state.started) drawTitle();
  if (state.showMap) drawBigMap();
  if (state.showHelp) drawHelp();
  if (state.won && state.started) drawWin();
}

function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(13,21,38,0.72)';
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}
function drawHud() {
  // Hearts, crystals, wolves
  panel(18, 16, 300, 74);
  ctx.font = '24px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#ff5964';
  ctx.fillText('♥'.repeat(Math.ceil(state.player.hp / 2)), 34, 50);
  ctx.fillStyle = '#ffe3ae'; ctx.font = '700 19px Georgia, serif';
  ctx.fillText(`◆ ${state.crystalsHeld} crystals   🐺 ${state.wolvesDown} wolves`, 34, 78);
  // Quest tracker
  const q = state.quest;
  panel(W - 372, 16, 354, q ? 96 : 58);
  ctx.fillStyle = '#ffd166'; ctx.font = '700 19px Georgia, serif';
  ctx.fillText(q ? `Quest: ${q.title}` : 'Explore Emberfall Vale', W - 350, 46);
  ctx.fillStyle = '#fff7e6'; ctx.font = '16px Georgia, serif';
  if (q) {
    const prog = q.kind === 'collect' ? `${Math.min(state.crystalsHeld, q.need)}/${q.need}`
      : q.kind === 'fight' ? `${Math.min(state.wolvesDown, q.need)}/${q.need}` : 'follow the light';
    ctx.fillText(`${q.text}  (${prog})`, W - 350, 72);
    ctx.fillStyle = '#cfe3ff';
    ctx.fillText(`→ ${q.target.label} · ${Math.round(dist(state.player, q.target))}m`, W - 350, 96);
  } else {
    ctx.fillText('Find a villager with a gold !  ·  M = map', W - 350, 70);
  }
  // Minimap
  drawMap(ctx, W - 252, H - 202, 234, 176, state, false);
  ctx.fillStyle = '#fff3d6'; ctx.font = '700 14px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('EMBERFALL VALE', W - 135, H - 208);
  // Controls hint
  panel(18, H - 58, 560, 42);
  ctx.fillStyle = '#e8f0ff'; ctx.font = '16px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('WASD move · Shift run · E talk/ride · Space sword · M map · H help', 34, H - 31);
  // Dialog
  if (state.dialog) {
    panel(W / 2 - 380, H - 190, 760, 104);
    ctx.fillStyle = '#ffd166'; ctx.font = '700 21px Georgia, serif';
    ctx.fillText(state.dialog.name, W / 2 - 348, H - 152);
    ctx.fillStyle = '#fff7e6'; ctx.font = '19px Georgia, serif';
    wrapText(state.dialog.text, W / 2 - 348, H - 122, 700, 25);
  } else if (state.time < state.toastUntil) {
    ctx.font = '700 22px Georgia, serif'; ctx.textAlign = 'center';
    const tw = ctx.measureText(state.toast).width;
    panel(W / 2 - tw / 2 - 22, 104, tw + 44, 46);
    ctx.fillStyle = '#fff3d6'; ctx.fillText(state.toast, W / 2, 135);
  }
  // Nearby prompt
  const near = state.dialog ? null : nearestPrompt();
  if (near && state.started) {
    ctx.font = '700 19px Georgia, serif'; ctx.textAlign = 'center';
    const tw = ctx.measureText(near).width;
    panel(W / 2 - tw / 2 - 18, H - 128, tw + 36, 40);
    ctx.fillStyle = '#ffd166'; ctx.fillText(near, W / 2, H - 101);
  }
}
function nearestPrompt() {
  if (state.riding) return 'E — hop off the cart';
  if (dist(state.player, state.cart) < 110) return 'E — ride the horse-cart (fast travel)';
  for (const n of state.npcs) if (dist(state.player, n) < 110) return `E — talk to ${n.name}`;
  return null;
}
function wrapText(text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW) { ctx.fillText(line, x, yy); yy += lh; line = ''; }
    line += word + ' ';
  }
  ctx.fillText(line, x, yy);
}
function drawTitle() {
  ctx.fillStyle = 'rgba(10,16,34,0.45)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '700 84px Georgia, serif';
  ctx.fillText('EMBERFALL VALE', W / 2, H * 0.30);
  ctx.fillStyle = '#fff7e6'; ctx.font = 'italic 27px Georgia, serif';
  ctx.fillText('An open world adventure — eight landmarks, one valley to wake', W / 2, H * 0.30 + 52);
  panel(W / 2 - 430, H * 0.30 + 92, 860, 168);
  ctx.fillStyle = '#e8f0ff'; ctx.font = '21px Georgia, serif';
  const lines = [
    'Cross the valley on foot or by horse-cart, follow the roads,',
    'help the villagers, gather ember crystals, fight shadow wolves,',
    'and carry the lantern north to the Crystal Cave.',
    '',
    'WASD move · Shift run · E talk / ride · Space sword · M map',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W / 2, H * 0.30 + 132 + i * 30));
  ctx.fillStyle = '#ffd166'; ctx.font = '700 30px Georgia, serif';
  if (Math.sin(state.time * 3) > -0.3) ctx.fillText('Press Enter or click to begin', W / 2, H * 0.30 + 322);
}
function drawBigMap() {
  ctx.fillStyle = 'rgba(10,16,34,0.72)'; ctx.fillRect(0, 0, W, H);
  const mh = Math.min(H - 170, 1060 * (WORLD_H / WORLD_W)), mw = mh * (WORLD_W / WORLD_H);
  ctx.fillStyle = '#ffd166'; ctx.font = '700 34px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Map of Emberfall Vale', W / 2, 58);
  drawMap(ctx, (W - mw) / 2, 78, mw, mh, state, true);
  ctx.fillStyle = '#fff7e6'; ctx.font = '18px Georgia, serif';
  ctx.fillText('Red dot: you · Gold diamond: quest · Roads link every landmark · M to close', W / 2, 92 + mh);
}
function drawHelp() {
  panel(W / 2 - 360, H / 2 - 220, 720, 440);
  ctx.fillStyle = '#ffd166'; ctx.font = '700 32px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('How to play', W / 2, H / 2 - 168);
  ctx.fillStyle = '#fff7e6'; ctx.font = '20px Georgia, serif'; ctx.textAlign = 'left';
  const lines = [
    'WASD / arrows — walk the valley (Shift to run)',
    'E — talk to villagers, ride or leave the horse-cart',
    'Space / click — swing your sword at shadow wolves',
    'M — full map with roads, landmarks and your quest',
    'H — this help',
    '',
    'Follow the pillar of light to your quest objective.',
    'Discover all 8 landmarks: harbor, village, windmill,',
    'keep, lake, shrine, falls and the Crystal Cave.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W / 2 - 310, H / 2 - 118 + i * 34));
}
function drawWin() {
  panel(W / 2 - 420, 150, 840, 120);
  ctx.fillStyle = '#ffd166'; ctx.font = '700 38px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('✦ The Vale Is Awake ✦', W / 2, 205);
  ctx.fillStyle = '#fff7e6'; ctx.font = '20px Georgia, serif';
  ctx.fillText(`Landmarks discovered: ${state.discovered.size}/8 · Crystals: ${state.crystalsHeld} · Wolves driven off: ${state.wolvesDown}`, W / 2, 242);
}

// Screenshot presets: real scenes of the game itself, posed for the camera.
// ?shot=title|village|road|map
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'village' || shot === 'road' || shot === 'map') {
  state.started = true;
  state.questIndex = 0; state.quest = QUESTS[0]; state.crystalsHeld = 2;
  if (shot === 'village') { state.player.x = 2350; state.player.y = 2560; state.dialog = { name: 'Mira the Keeper', text: NPCS[0].lines.join(' ') }; }
  if (shot === 'road') {
    state.riding = true; state.cart.x = 3050; state.cart.y = 2120; state.cart.angle = -0.5;
    state.player.x = 3050; state.player.y = 2120;
    state.questIndex = 1; state.quest = QUESTS[1]; state.wolvesDown = 1;
    state.discovered = new Set(['Ember Village', 'Lantern Harbor', 'Old Windmill', 'Thornwatch Keep']);
  }
  if (shot === 'map') { state.player.x = 2600; state.player.y = 1900; state.showMap = true; }
}
if (shot === 'title') { state.player.x = 2350; state.player.y = 2700; }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
