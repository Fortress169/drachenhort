// Hintergrund je Gebiet (Kampf und Startseite): Himmel, Deko, Boden. G = Höhe der Bodenlinie.
import { AREAS } from '../config/content.js';
import { INK, circle, ellipse } from './sprites.js';
import { drawBackArt, backGroundY } from './art.js';
// Bodenlinie, auf der Figuren stehen: bei Bild-Hintergrund dessen echter Boden, sonst G
export const areaGround = (area, W, H, G) => backGroundY((AREAS[area] || AREAS[1]).id, W, H, G) ?? G;

export function drawAreaBackdrop(ctx, area, W, H, G, t = 0, o = {}) {
  const A = AREAS[area] || AREAS[1], pal = A.palette;
  if (drawBackArt(ctx, A.id, W, H, G)) return;
  const g = ctx.createLinearGradient(0, 0, 0, G);
  g.addColorStop(0, pal.skyTop); g.addColorStop(1, pal.skyBottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(59,42,47,.5)'; ctx.lineJoin = 'round';
  const big = o.small ? 0.55 : 1;
  if (A.graveyard) graveyard(ctx, pal, W, G, t, big);
  else if (A.steppe) steppe(ctx, pal, W, G, t, big);
  else if (A.frost) frost(ctx, pal, W, G, t, big);
  else if (A.volcano) volcano(ctx, pal, W, G, t, big);
  else cave(ctx, pal, W, G, big);
  ctx.restore();
  ctx.fillStyle = pal.ground; ctx.fillRect(0, G, W, H - G);
  ctx.fillStyle = pal.groundTop; ctx.fillRect(0, G, W, 5);
}

function cave(ctx, pal, W, G, k) {
  ctx.fillStyle = pal.far;
  for (let i = 0; i < 9; i++) {
    const x = (i + 0.5) * W / 9, l = (22 + ((i * 37) % 5) * 9) * k;
    ctx.beginPath(); ctx.moveTo(x - 14, 0); ctx.lineTo(x, l); ctx.lineTo(x + 14, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = pal.crystal;
  for (const cx of [0.08, 0.92]) {
    const x = W * cx;
    for (let j = -1; j <= 1; j++) { ctx.beginPath(); ctx.moveTo(x + j * 9 - 4, G); ctx.lineTo(x + j * 9, G - (26 - Math.abs(j) * 9) * k); ctx.lineTo(x + j * 9 + 4, G); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  }
}

function graveyard(ctx, pal, W, G, t, k) {
  // Mond
  ctx.fillStyle = pal.moon; circle(ctx, W * 0.82, G * 0.22, 18 * k + 4); ctx.fill();
  ctx.fillStyle = 'rgba(93,90,142,.35)'; circle(ctx, W * 0.82 + 7, G * 0.22 - 4, 5 * k + 1); ctx.fill();
  // kahle Bäume und Hügel
  ctx.fillStyle = pal.far; ctx.beginPath(); ctx.moveTo(0, G);
  for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, G - 30 * k - Math.sin(x / 60) * 10 * k);
  ctx.lineTo(W, G); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = pal.trunk; ctx.lineWidth = 3;
  for (const bx of [0.12, 0.9]) {
    const x = W * bx, y = G - 26 * k;
    ctx.beginPath(); ctx.moveTo(x, G); ctx.lineTo(x, y - 30 * k); ctx.moveTo(x, y - 14 * k); ctx.lineTo(x - 12 * k, y - 26 * k); ctx.moveTo(x, y - 20 * k); ctx.lineTo(x + 10 * k, y - 34 * k); ctx.stroke();
  }
  // Grabsteine
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(59,42,47,.6)';
  for (const [gx, s] of [[0.22, 1], [0.34, 0.8], [0.66, 0.9], [0.78, 1.1]]) {
    const x = W * gx, w = 12 * s * k + 4, hh = 18 * s * k + 5;
    ctx.fillStyle = pal.stone;
    ctx.beginPath(); ctx.moveTo(x - w / 2, G); ctx.lineTo(x - w / 2, G - hh + w / 2); ctx.arc(x, G - hh + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w / 2, G); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // Nebelschwaden
  for (let i = 0; i < 4; i++) {
    const x = ((t * 8 + i * W / 3) % (W + 120)) - 60;
    ctx.fillStyle = 'rgba(244,241,255,.22)'; ellipse(ctx, x, G - 6 - (i % 2) * 8, 60 * k + 20, 9 * k + 3); ctx.fill();
  }
}

function steppe(ctx, pal, W, G, t, k) {
  // Sonne
  ctx.fillStyle = pal.sun; circle(ctx, W * 0.2, G * 0.3, 22 * k + 6); ctx.fill();
  // Tafelberge
  ctx.fillStyle = pal.far;
  for (const [mx, mw, mh] of [[0.62, 0.3, 46], [0.88, 0.22, 34], [0.05, 0.18, 28]]) {
    const x = W * mx, w = W * mw, hh = mh * k;
    ctx.beginPath(); ctx.moveTo(x - w / 2, G); ctx.lineTo(x - w / 2 + 10, G - hh); ctx.lineTo(x + w / 2 - 10, G - hh); ctx.lineTo(x + w / 2, G); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // Zelt
  const tx = W * 0.8, th = 26 * k + 6;
  ctx.fillStyle = pal.tent; ctx.beginPath(); ctx.moveTo(tx - th * 0.8, G); ctx.lineTo(tx, G - th); ctx.lineTo(tx + th * 0.8, G); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(tx - 4, G); ctx.lineTo(tx, G - th * 0.45); ctx.lineTo(tx + 4, G); ctx.closePath(); ctx.fill();
  // Grasbüschel, die im Wind wippen
  ctx.strokeStyle = pal.grass; ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const x = (i + 0.3) * W / 12, sw = Math.sin(t * 2 + i) * 2;
    ctx.beginPath(); ctx.moveTo(x, G); ctx.lineTo(x - 3 + sw, G - 9 * k - 2); ctx.moveTo(x, G); ctx.lineTo(x + 3 + sw, G - 7 * k - 2); ctx.stroke();
  }
  // Staubwolke
  ctx.fillStyle = 'rgba(255,240,210,.3)';
  const dx = ((t * 14) % (W + 100)) - 50; ellipse(ctx, dx, G - 4, 34 * k + 10, 6); ctx.fill();
}

function frost(ctx, pal, W, G, t, k) {
  // Schneegipfel
  for (const [mx, mw, mh, c] of [[0.25, 0.55, 70, pal.far], [0.72, 0.6, 88, pal.far], [0.5, 0.42, 52, pal.mid]]) {
    const x = W * mx, w = W * mw, hh = mh * k + 10;
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - w / 2, G); ctx.lineTo(x, G - hh); ctx.lineTo(x + w / 2, G); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = pal.snow; ctx.beginPath(); ctx.moveTo(x - w * 0.12, G - hh * 0.72); ctx.lineTo(x, G - hh); ctx.lineTo(x + w * 0.12, G - hh * 0.72);
    ctx.lineTo(x + w * 0.05, G - hh * 0.66); ctx.lineTo(x - w * 0.02, G - hh * 0.74); ctx.closePath(); ctx.fill();
  }
  // Tannen
  for (const [bx, s] of [[0.07, 1], [0.15, 0.75], [0.9, 1.1], [0.97, 0.8]]) {
    const x = W * bx, hh = (30 * s) * k + 8;
    ctx.fillStyle = pal.trunk; ctx.fillRect(x - 2, G - 6, 4, 6);
    ctx.fillStyle = pal.pine; ctx.beginPath(); ctx.moveTo(x - hh * 0.38, G - 5); ctx.lineTo(x, G - hh); ctx.lineTo(x + hh * 0.38, G - 5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = pal.snow; ctx.beginPath(); ctx.moveTo(x - hh * 0.14, G - hh * 0.64); ctx.lineTo(x, G - hh); ctx.lineTo(x + hh * 0.14, G - hh * 0.64); ctx.closePath(); ctx.fill();
  }
  // Eiskristalle am Boden
  ctx.fillStyle = pal.ice;
  for (const cx of [0.3, 0.62]) {
    const x = W * cx;
    for (let j = -1; j <= 1; j++) { ctx.beginPath(); ctx.moveTo(x + j * 7 - 3, G); ctx.lineTo(x + j * 7, G - (18 - Math.abs(j) * 7) * k - 3); ctx.lineTo(x + j * 7 + 3, G); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  }
  // Schneeflocken
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 18; i++) {
    const x = ((i * 53 + t * 9 + Math.sin(t + i) * 8) % (W + 10)), y = ((i * 37 + t * (14 + (i % 4) * 4)) % (G + 10));
    circle(ctx, x, y, (i % 3) * 0.6 + 1.2); ctx.fill();
  }
}

function volcano(ctx, pal, W, G, t, k) {
  // Vulkan mit glühendem Krater und Rauch
  const vx = W * 0.68, vw = W * 0.7, vh = 96 * k + 12;
  ctx.fillStyle = pal.far; ctx.beginPath(); ctx.moveTo(vx - vw / 2, G); ctx.lineTo(vx - vw * 0.1, G - vh); ctx.lineTo(vx + vw * 0.1, G - vh); ctx.lineTo(vx + vw / 2, G); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = pal.lava; ctx.beginPath(); ctx.moveTo(vx - vw * 0.1, G - vh); ctx.lineTo(vx - vw * 0.05, G - vh * 0.6); ctx.lineTo(vx, G - vh * 0.75); ctx.lineTo(vx + vw * 0.04, G - vh * 0.45); ctx.lineTo(vx + vw * 0.1, G - vh); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const p = ((t * 0.25 + i / 3) % 1), r = (10 + p * 26) * k + 4;
    ctx.fillStyle = `rgba(80,64,70,${0.55 * (1 - p)})`; circle(ctx, vx + Math.sin(t + i) * 8 + p * 20, G - vh - p * 60 * k - 8, r); ctx.fill();
  }
  // niedrige Felsen vorn
  ctx.fillStyle = pal.mid;
  for (const [mx, mw, mh] of [[0.12, 0.34, 40], [0.95, 0.26, 30]]) {
    const x = W * mx, w = W * mw, hh = mh * k + 6;
    ctx.beginPath(); ctx.moveTo(x - w / 2, G); ctx.lineTo(x - w * 0.15, G - hh); ctx.lineTo(x + w * 0.2, G - hh * 0.8); ctx.lineTo(x + w / 2, G); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // Lavarinnen am Boden
  ctx.fillStyle = pal.lava;
  for (const [cx, cw] of [[0.3, 0.16], [0.78, 0.12]]) { ellipse(ctx, W * cx, G - 1, W * cw / 2, 3 * k + 1.5); ctx.fill(); }
  ctx.fillStyle = pal.lavaLight;
  for (const [cx, cw] of [[0.3, 0.16], [0.78, 0.12]]) { ellipse(ctx, W * cx, G - 1, W * cw / 5, 1.5 * k + 0.8); ctx.fill(); }
  // aufsteigende Funken
  ctx.fillStyle = pal.lavaLight;
  for (let i = 0; i < 12; i++) {
    const x = (i * 61 + Math.sin(t * 1.5 + i) * 10) % W, y = G - ((i * 29 + t * (18 + (i % 3) * 6)) % (G + 10));
    circle(ctx, x, y, (i % 3) * 0.5 + 1); ctx.fill();
  }
}
