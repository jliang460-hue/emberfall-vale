// Drawing Emberfall Vale: terrain, landmarks, characters, HUD, maps.
// Everything is painted with canvas shapes — no images, no network.
import { WORLD_W, WORLD_H, LANDMARKS, roadPoints, RIVER, terrainAt } from './world.js';

const TERRAIN = { grass: '#79a85b', forest: '#4e7d46', mountain: '#8d8fa3', sand: '#e3cf9e', water: '#3d7ea6', sea: '#2e6b94' };

export function drawWorld(ctx, view, state) {
  const { camX, camY, w, h } = view;
  // Terrain in tiles, shaded by a soft checker so the ground has texture.
  const T = 120;
  const x0 = Math.max(0, Math.floor(camX / T) * T), y0 = Math.max(0, Math.floor(camY / T) * T);
  for (let y = y0; y < camY + h + T; y += T) {
    for (let x = x0; x < camX + w + T; x += T) {
      const t = terrainAt(x + T / 2, y + T / 2);
      ctx.fillStyle = TERRAIN[t];
      ctx.fillRect(x - camX, y - camY, T + 1, T + 1);
      if (((x / T) + (y / T)) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.045)';
        ctx.fillRect(x - camX, y - camY, T, T);
      }
    }
  }
  // Roads: the route that stitches the landmarks together.
  ctx.lineCap = 'round';
  for (const [a, b] of roadPoints) {
    ctx.strokeStyle = '#c9b083'; ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(a.x - camX, a.y - camY);
    ctx.quadraticCurveTo((a.x + b.x) / 2 + 90 - camX, (a.y + b.y) / 2 - 60 - camY, b.x - camX, b.y - camY); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,220,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([16, 22]);
    ctx.beginPath(); ctx.moveTo(a.x - camX, a.y - camY);
    ctx.quadraticCurveTo((a.x + b.x) / 2 + 90 - camX, (a.y + b.y) / 2 - 60 - camY, b.x - camX, b.y - camY); ctx.stroke();
    ctx.setLineDash([]);
  }
  // River over the roads where they cross, with a bridge at the village.
  ctx.strokeStyle = '#4a90b8'; ctx.lineWidth = 62;
  ctx.beginPath();
  RIVER.forEach(([x, y], i) => i ? ctx.lineTo(x - camX, y - camY) : ctx.moveTo(x - camX, y - camY));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 5;
  ctx.beginPath();
  RIVER.forEach(([x, y], i) => i ? ctx.lineTo(x - 12 - camX, y - camY) : ctx.moveTo(x - 12 - camX, y - camY));
  ctx.stroke();
  drawBridge(ctx, 2320 - camX, 2450 - camY);

  const { decor } = state;
  for (const f of decor.flowers) if (onScreen(f, view, 20)) { ctx.fillStyle = f.c; dot(ctx, f.x - camX, f.y - camY, 3); }
  for (const r of decor.rocks) if (onScreen(r, view, 60)) drawRock(ctx, r.x - camX, r.y - camY, r.s);
  for (const hs of decor.houses) if (onScreen(hs, view, 90)) drawHouse(ctx, hs.x - camX, hs.y - camY, hs.roof);
  for (const lm of LANDMARKS) if (onScreen(lm, view, 340)) drawLandmark(ctx, lm, lm.x - camX, lm.y - camY, state.time);
  for (const c of state.crystals) if (!c.taken && onScreen(c, view, 60)) drawCrystal(ctx, c.x - camX, c.y - camY + Math.sin(state.time * 2 + c.bob) * 5);
  for (const t of decor.trees) if (onScreen(t, view, 70)) drawTree(ctx, t.x - camX, t.y - camY, t.s, t.pine);
  drawCart(ctx, state.cart.x - camX, state.cart.y - camY, state.cart.angle, state.riding);
  for (const n of state.npcs) if (onScreen(n, view, 80)) drawPerson(ctx, n.x - camX, n.y - camY, n.color, n.name, state.time, true);
  for (const wf of state.wolves) if (wf.alive && onScreen(wf, view, 80)) drawWolf(ctx, wf.x - camX, wf.y - camY, state.time + wf.phase);
  if (!state.riding) drawPerson(ctx, state.player.x - camX, state.player.y - camY, '#f4a261', 'You', state.time, false, state.player.moving);
  // Quest beacon: a pillar of light on the current objective.
  const q = state.quest;
  if (q && q.target) drawBeacon(ctx, q.target.x - camX, q.target.y - camY, state.time);
  // Day tint: dawn gold to dusk violet as the clock turns.
  const tint = dayTint(state.clock);
  if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, w, h); }
}

function onScreen(p, v, m) { return p.x > v.camX - m && p.x < v.camX + v.w + m && p.y > v.camY - m && p.y < v.camY + v.h + m; }
function dot(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function dayTint(clock) {
  const t = (Math.sin((clock - 0.25) * Math.PI * 2) + 1) / 2; // 0 night, 1 noon
  if (t > 0.75) return null;
  return `rgba(24,20,64,${(0.75 - t) * 0.42})`;
}

function drawBridge(ctx, x, y) {
  ctx.fillStyle = '#9a6b4f'; ctx.fillRect(x - 70, y - 22, 140, 44);
  ctx.fillStyle = '#7c543e';
  for (let i = -3; i <= 3; i++) ctx.fillRect(x + i * 20 - 3, y - 22, 6, 44);
  ctx.fillRect(x - 70, y - 28, 140, 7); ctx.fillRect(x - 70, y + 21, 140, 7);
}
function drawRock(ctx, x, y, s) {
  ctx.fillStyle = '#767a8c';
  ctx.beginPath(); ctx.moveTo(x - 22 * s, y + 12 * s); ctx.lineTo(x - 8 * s, y - 20 * s);
  ctx.lineTo(x + 14 * s, y - 14 * s); ctx.lineTo(x + 24 * s, y + 12 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#eef1f6';
  ctx.beginPath(); ctx.moveTo(x - 8 * s, y - 20 * s); ctx.lineTo(x + 2 * s, y - 8 * s); ctx.lineTo(x - 14 * s, y - 6 * s); ctx.closePath(); ctx.fill();
}
function drawTree(ctx, x, y, s, pine) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x + 6 * s, y + 14 * s, 20 * s, 7 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#6b4a33'; ctx.fillRect(x - 3 * s, y, 6 * s, 16 * s);
  if (pine) {
    ctx.fillStyle = '#2f5d3a';
    for (let i = 0; i < 3; i++) {
      const wdt = (30 - i * 7) * s, yy = y - i * 20 * s;
      ctx.beginPath(); ctx.moveTo(x - wdt, yy); ctx.lineTo(x, yy - 34 * s); ctx.lineTo(x + wdt, yy); ctx.closePath(); ctx.fill();
    }
  } else {
    ctx.fillStyle = '#4c8a4f'; dot(ctx, x, y - 22 * s, 24 * s);
    ctx.fillStyle = '#5da35f'; dot(ctx, x - 13 * s, y - 12 * s, 16 * s); dot(ctx, x + 14 * s, y - 14 * s, 15 * s);
    ctx.fillStyle = '#79bd74'; dot(ctx, x - 6 * s, y - 30 * s, 12 * s);
  }
}
function drawHouse(ctx, x, y, roof) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x - 34, y + 20, 76, 10);
  ctx.fillStyle = '#f2e4c9'; ctx.fillRect(x - 36, y - 18, 72, 42);
  ctx.fillStyle = roof;
  ctx.beginPath(); ctx.moveTo(x - 44, y - 16); ctx.lineTo(x, y - 52); ctx.lineTo(x + 44, y - 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b4a33'; ctx.fillRect(x - 8, y + 2, 16, 22);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(x - 28, y - 8, 12, 12); ctx.fillRect(x + 16, y - 8, 12, 12);
}
function drawCrystal(ctx, x, y) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, 34);
  g.addColorStop(0, 'rgba(255,170,60,0.55)'); g.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = g; dot(ctx, x, y, 34);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x + 11, y); ctx.lineTo(x, y + 20); ctx.lineTo(x - 11, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe3ae';
  ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x + 11, y); ctx.lineTo(x, y + 4); ctx.closePath(); ctx.fill();
}
export function drawPerson(ctx, x, y, color, name, time, isNpc, moving) {
  const bob = moving ? Math.abs(Math.sin(time * 10)) * 3 : Math.sin(time * 2) * 1.2;
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + 18, 15, 5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x - 12, y + 16 - bob); ctx.lineTo(x - 7, y - 12 - bob);
  ctx.lineTo(x + 7, y - 12 - bob); ctx.lineTo(x + 12, y + 16 - bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f6cfa5'; dot(ctx, x, y - 20 - bob, 9);
  ctx.fillStyle = isNpc ? '#5b3a29' : '#264653';
  ctx.beginPath(); ctx.arc(x, y - 23 - bob, 9.5, Math.PI, 0); ctx.fill();
  if (isNpc) {
    ctx.fillStyle = '#ffd166'; dot(ctx, x, y - 46 - bob, 7);
    ctx.fillStyle = '#7a4a12'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('!', x, y - 42 - bob);
  }
  ctx.font = '600 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(13,21,38,0.55)';
  const tw = ctx.measureText(name).width;
  ctx.fillRect(x - tw / 2 - 6, y + 22, tw + 12, 18);
  ctx.fillStyle = '#fff7e6'; ctx.fillText(name, x, y + 35);
}
function drawWolf(ctx, x, y, t) {
  const run = Math.sin(t * 9) * 4;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + 14, 24, 6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#33384d';
  ctx.beginPath(); ctx.ellipse(x, y, 26, 13, 0, 0, 7); ctx.fill();
  dot(ctx, x + 26, y - 8, 11);
  ctx.beginPath(); ctx.moveTo(x + 20, y - 16); ctx.lineTo(x + 24, y - 28); ctx.lineTo(x + 30, y - 15); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#33384d'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 24, y - 4); ctx.quadraticCurveTo(x - 40, y - 14 + run, x - 46, y - 4); ctx.stroke();
  ctx.lineWidth = 5;
  for (const [lx, ph] of [[-16, 0], [-6, 3], [12, 3], [20, 0]]) {
    ctx.beginPath(); ctx.moveTo(x + lx, y + 8); ctx.lineTo(x + lx + Math.sin(t * 9 + ph) * 6, y + 20); ctx.stroke();
  }
  ctx.fillStyle = '#ff5964'; dot(ctx, x + 30, y - 10, 2.6);
}
function drawCart(ctx, x, y, angle, riding) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(4, 16, 52, 10, 0, 0, 7); ctx.fill();
  // Horse
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath(); ctx.ellipse(52, 0, 30, 14, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(84, -10, 15, 8, -0.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const [lx, ly] of [[36, 10], [48, 12], [64, 10], [72, 12]]) {
    ctx.beginPath(); ctx.moveTo(lx, ly - 4); ctx.lineTo(lx, ly + 14); ctx.stroke();
  }
  ctx.strokeStyle = '#5b3a29'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(24, -6); ctx.quadraticCurveTo(8, -2, 6, 12); ctx.stroke();
  // Cart with a canvas hood and lanterns
  ctx.fillStyle = '#a9744f'; ctx.fillRect(-46, -20, 62, 40);
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath(); ctx.arc(-15, -18, 32, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c9b083';
  ctx.beginPath(); ctx.arc(-15, -18, 32, Math.PI, 0); ctx.lineTo(17, -18); ctx.lineTo(-47, -18); ctx.closePath();
  ctx.globalAlpha = 0.25; ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#5b3a29';
  dot(ctx, -34, 24, 13); dot(ctx, 6, 24, 13);
  ctx.fillStyle = '#d9c39a'; dot(ctx, -34, 24, 5); dot(ctx, 6, 24, 5);
  ctx.fillStyle = '#ffd166'; dot(ctx, 20, -24, 5); dot(ctx, -50, -24, 5);
  if (riding) { ctx.fillStyle = '#f4a261'; dot(ctx, -8, -34, 10); ctx.fillStyle = '#f6cfa5'; dot(ctx, -8, -46, 8); }
  ctx.restore();
}
function drawBeacon(ctx, x, y, time) {
  const g = ctx.createLinearGradient(x, y - 260, x, y);
  g.addColorStop(0, 'rgba(255,209,102,0)'); g.addColorStop(1, 'rgba(255,209,102,0.5)');
  ctx.fillStyle = g; ctx.fillRect(x - 14, y - 260, 28, 260);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y, 34 + Math.sin(time * 3) * 6, 12, 0, 0, 7); ctx.stroke();
}

function drawLandmark(ctx, lm, x, y, time) {
  ctx.save(); ctx.translate(x, y);
  if (lm.kind === 'windmill') {
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.moveTo(-30, 70); ctx.lineTo(-16, -90); ctx.lineTo(16, -90); ctx.lineTo(30, 70); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b5523c';
    ctx.beginPath(); ctx.moveTo(-22, -88); ctx.lineTo(0, -128); ctx.lineTo(22, -88); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(0, -78); ctx.rotate(time * 0.35);
    ctx.fillStyle = '#f6ecd4';
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(-7, -118, 14, 112); }
    ctx.restore();
    ctx.fillStyle = '#6b4a33'; ctx.fillRect(-10, 34, 20, 36); dot(ctx, 0, -78, 9);
  } else if (lm.kind === 'castle') {
    ctx.fillStyle = '#9aa0b4'; ctx.fillRect(-95, -60, 190, 130);
    ctx.fillStyle = '#7e8499';
    for (const tx of [-95, 55]) { ctx.fillRect(tx, -150, 42, 220); }
    ctx.fillStyle = '#5b6076';
    for (const tx of [-102, 48]) { ctx.beginPath(); ctx.moveTo(tx, -148); ctx.lineTo(tx + 28, -196); ctx.lineTo(tx + 56, -148); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#8d93a8';
    for (let i = 0; i < 6; i++) ctx.fillRect(-95 + i * 32, -78, 18, 20);
    ctx.fillStyle = '#3c4054'; ctx.fillRect(-24, 6, 48, 64);
    ctx.beginPath(); ctx.arc(0, 6, 24, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(-82, -120, 14, 20); ctx.fillRect(68, -120, 14, 20);
    ctx.strokeStyle = '#e76f51'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(76, -196); ctx.lineTo(76, -232); ctx.stroke();
    ctx.fillStyle = '#e76f51';
    ctx.beginPath(); ctx.moveTo(76, -232); ctx.lineTo(112 + Math.sin(time * 4) * 4, -222); ctx.lineTo(76, -212); ctx.closePath(); ctx.fill();
  } else if (lm.kind === 'shrine') {
    ctx.fillStyle = '#e9e2d0';
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * 44 - 9, -96, 18, 130);
    ctx.fillStyle = '#c96f4a'; ctx.fillRect(-128, -128, 256, 26);
    ctx.beginPath(); ctx.moveTo(-146, -126); ctx.lineTo(0, -176); ctx.lineTo(146, -126); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d8cdb2'; ctx.fillRect(-110, 34, 220, 16); ctx.fillRect(-88, 50, 176, 14);
    const g = ctx.createRadialGradient(0, -60, 4, 0, -60, 90);
    g.addColorStop(0, 'rgba(255,209,102,0.85)'); g.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = g; dot(ctx, 0, -60, 90);
    ctx.fillStyle = '#ffd166'; dot(ctx, 0, -60, 17);
  } else if (lm.kind === 'cave') {
    ctx.fillStyle = '#6e7285';
    ctx.beginPath(); ctx.moveTo(-170, 90); ctx.lineTo(-90, -120); ctx.lineTo(30, -170); ctx.lineTo(150, -70); ctx.lineTo(180, 90); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#565b6e';
    ctx.beginPath(); ctx.moveTo(-90, -120); ctx.lineTo(30, -170); ctx.lineTo(60, -40); ctx.lineTo(-30, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#141824';
    ctx.beginPath(); ctx.ellipse(0, 42, 58, 66, 0, Math.PI, 0); ctx.lineTo(58, 92); ctx.lineTo(-58, 92); ctx.closePath(); ctx.fill();
    for (const [cx, cy, s] of [[-86, 66, 1], [92, 58, 1.3], [66, 84, 0.8], [-58, 88, 0.7]]) drawCrystal(ctx, cx, cy - 10 * s);
    ctx.fillStyle = '#eef1f6';
    ctx.beginPath(); ctx.moveTo(-24, -148); ctx.lineTo(30, -170); ctx.lineTo(66, -128); ctx.lineTo(8, -116); ctx.closePath(); ctx.fill();
  } else if (lm.kind === 'harbor') {
    ctx.fillStyle = '#9a6b4f'; ctx.fillRect(-300, 60, 600, 26);
    for (let i = -5; i <= 5; i++) ctx.fillRect(i * 56 - 5, 60, 10, 62);
    for (const [bx, by, sail] of [[-210, 150, '#f6ecd4'], [-40, 185, '#ef476f'], [150, 150, '#f6ecd4'], [300, 195, '#ffd166']]) {
      ctx.fillStyle = '#7c543e';
      ctx.beginPath(); ctx.moveTo(bx - 52, by); ctx.lineTo(bx + 52, by); ctx.lineTo(bx + 34, by + 26); ctx.lineTo(bx - 34, by + 26); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5b3a29'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 92); ctx.stroke();
      ctx.fillStyle = sail;
      ctx.beginPath(); ctx.moveTo(bx + 4, by - 90); ctx.lineTo(bx + 46, by - 12); ctx.lineTo(bx + 4, by - 12); ctx.closePath(); ctx.fill();
    }
    // Lighthouse with a sweeping beam
    ctx.fillStyle = '#f2e4c9'; ctx.fillRect(392, -120, 44, 190);
    ctx.fillStyle = '#c0392b'; ctx.fillRect(392, -84, 44, 30); ctx.fillRect(392, -18, 44, 30);
    ctx.fillStyle = '#33384d'; ctx.fillRect(386, -146, 56, 28);
    const beam = Math.sin(time * 0.7) * 0.5;
    const g = ctx.createRadialGradient(414, -132, 6, 414, -132, 340);
    g.addColorStop(0, 'rgba(255,236,170,0.5)'); g.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(414, -132);
    ctx.lineTo(414 + Math.cos(beam) * 340, -132 + Math.sin(beam) * 340 - 60);
    ctx.lineTo(414 + Math.cos(beam) * 340, -132 + Math.sin(beam) * 340 + 60);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; dot(ctx, 414, -132, 13);
  } else if (lm.kind === 'falls') {
    ctx.fillStyle = '#7e8499';
    ctx.beginPath(); ctx.moveTo(-190, 120); ctx.lineTo(-120, -160); ctx.lineTo(120, -160); ctx.lineTo(190, 120); ctx.closePath(); ctx.fill();
    const grad = ctx.createLinearGradient(0, -160, 0, 130);
    grad.addColorStop(0, '#bfe6f5'); grad.addColorStop(1, '#4a90b8');
    ctx.fillStyle = grad; ctx.fillRect(-42, -160, 84, 290);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-34 + i * 16, -160 + ((time * 160 + i * 57) % 280), 6, 42);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(0, 138, 110, 24, 0, 0, 7); ctx.fill();
  } else if (lm.kind === 'lake') {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(Math.sin(i * 2.3) * 190, Math.cos(i * 1.7) * 90, 60 + (i % 3) * 30, 7, 0, 0, 7);
      ctx.fill();
    }
  } else if (lm.kind === 'village') {
    // Well and lantern posts at the village heart
    ctx.fillStyle = '#8d93a8'; ctx.beginPath(); ctx.ellipse(0, 10, 34, 16, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#2e6b94'; ctx.beginPath(); ctx.ellipse(0, 6, 26, 11, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6b4a33'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-30, 4); ctx.lineTo(-30, -52); ctx.moveTo(30, 4); ctx.lineTo(30, -52); ctx.stroke();
    ctx.fillStyle = '#b5523c';
    ctx.beginPath(); ctx.moveTo(-46, -50); ctx.lineTo(0, -82); ctx.lineTo(46, -50); ctx.closePath(); ctx.fill();
    for (const lx of [-150, 150, -90, 90]) {
      ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(lx, 30); ctx.lineTo(lx, -34); ctx.stroke();
      const g = ctx.createRadialGradient(lx, -44, 2, lx, -44, 42);
      g.addColorStop(0, 'rgba(255,180,80,0.8)'); g.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = g; dot(ctx, lx, -44, 42);
      ctx.fillStyle = '#ffb347'; dot(ctx, lx, -44, 8);
    }
  }
  // Name plate
  ctx.font = '700 21px Georgia, serif'; ctx.textAlign = 'center';
  const tw = ctx.measureText(lm.name).width;
  ctx.fillStyle = 'rgba(13,21,38,0.62)';
  roundRect(ctx, -tw / 2 - 12, 96, tw + 24, 30, 9); ctx.fill();
  ctx.fillStyle = '#fff3d6'; ctx.fillText(lm.name, 0, 118);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// The full map (M key) and the corner minimap share this painter.
export function drawMap(ctx, x, y, w, h, state, big) {
  const sx = w / WORLD_W, sy = h / WORLD_H;
  ctx.save();
  ctx.fillStyle = '#79a85b'; roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#2e6b94'; ctx.fillRect(x, y + 3350 * sy, w, h);
  ctx.fillStyle = '#4e7d46'; ctx.fillRect(x, y, 260 * sx, h); ctx.fillRect(x + 3950 * sx, y, w, h);
  ctx.fillStyle = '#8d8fa3'; ctx.fillRect(x, y, w, 560 * sy);
  ctx.fillStyle = '#3d7ea6';
  ctx.beginPath(); ctx.ellipse(x + 1450 * sx, y + 1150 * sy, 330 * sx, 220 * sy, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4a90b8'; ctx.lineWidth = Math.max(2, 40 * sx);
  ctx.beginPath(); RIVER.forEach(([px, py], i) => i ? ctx.lineTo(x + px * sx, y + py * sy) : ctx.moveTo(x + px * sx, y + py * sy)); ctx.stroke();
  ctx.strokeStyle = '#e8d9ae'; ctx.lineWidth = Math.max(1.6, 22 * sx); ctx.lineCap = 'round';
  for (const [a, b] of roadPoints) {
    ctx.beginPath(); ctx.moveTo(x + a.x * sx, y + a.y * sy); ctx.lineTo(x + b.x * sx, y + b.y * sy); ctx.stroke();
  }
  for (const lm of LANDMARKS) {
    ctx.fillStyle = '#fff3d6'; dot(ctx, x + lm.x * sx, y + lm.y * sy, big ? 6 : 3.4);
    ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x + lm.x * sx, y + lm.y * sy, big ? 6 : 3.4, 0, 7); ctx.stroke();
    if (big) {
      ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(13,21,38,0.75)';
      const tw = ctx.measureText(lm.name).width;
      ctx.fillRect(x + lm.x * sx - tw / 2 - 5, y + lm.y * sy + 9, tw + 10, 22);
      ctx.fillStyle = '#fff3d6'; ctx.fillText(lm.name, x + lm.x * sx, y + lm.y * sy + 25);
    }
  }
  const q = state.quest;
  if (q && q.target) {
    ctx.fillStyle = '#ffd166';
    const qx = x + q.target.x * sx, qy = y + q.target.y * sy;
    ctx.beginPath(); ctx.moveTo(qx, qy - 13); ctx.lineTo(qx + 9, qy); ctx.lineTo(qx, qy + 13); ctx.lineTo(qx - 9, qy); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e63946'; dot(ctx, x + state.player.x * sx, y + state.player.y * sy, big ? 7 : 4.5);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + state.player.x * sx, y + state.player.y * sy, big ? 7 : 4.5, 0, 7); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,243,214,0.85)'; ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}
