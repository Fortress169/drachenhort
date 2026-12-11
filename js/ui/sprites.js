// Figuren aus den Sprite-Bildern (assets/sprites). Alle stehen mit den Füßen auf y=0.
// Dazu kleine Zeichen-Helfer, die Dorf, Hintergründe und Ereignis-Dinge noch nutzen.
import { hasArt, drawArt, artBox } from './art.js';
const FLYERS = new Set(['fledermaus', 'irrlicht', 'frostgeist', 'aschegeist', 'drachling']);
import { ART_SPRITES } from '../config/art.js';
export const INK = '#3B2A2F';

if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
}

function ink(ctx, w = 2.5) {
  ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
}
function fillStroke(ctx, fill) { ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
function ellipse(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
function tri(ctx, ax, ay, bx, by, cx, cy) { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.closePath(); }
function dot(ctx, x, y, r, c = INK) { circle(ctx, x, y, r); ctx.fillStyle = c; ctx.fill(); }
export { ink, fillStroke, rr, circle, ellipse, tri, dot };

// Weicher Kontaktschatten: dunkler Kern direkt unter den Füßen, nach außen auslaufend (Figur „steht“ auf dem Boden)
export function groundShadow(ctx, x, y, w) {
  ctx.save(); ctx.translate(x, y + 1); ctx.scale(1, 0.3);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w);
  g.addColorStop(0, 'rgba(14,10,20,.55)'); g.addColorStop(0.55, 'rgba(14,10,20,.32)'); g.addColorStop(1, 'rgba(14,10,20,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// Schattenbreite passend zum Bild (Fußbreite der Ruhe-Pose)
export function artShadowW(id, min = 16, pose = 'ruhe') { const b = artBox(id, pose); return b ? Math.max(min, (b.r - b.l) * 0.42) : min; }

// ---------- Helden ----------
// Entwicklungs-Form je Held (setzt main.js aus dem Spielstand, damit nicht jede Stelle sie durchreichen muss)
export const heroForms = {};
// Bild-Id eines Helden (Form, Bär) oder null, wenn er (noch) kein Bild hat
export function heroArtId(id, o = {}) {
  const f = o.form ?? heroForms[id] ?? 1, a = o.bear ? (f >= 2 && hasArt('baer2') ? 'baer2' : 'baer') : f >= 2 && hasArt(id + '2') ? id + '2' : id;
  return hasArt(a) ? a : null;
}
export function drawHero(ctx, id, x, y, o = {}) {
  const f = o.form ?? heroForms[id] ?? 1;
  const artId = o.bear ? (f >= 2 && hasArt('baer2') ? 'baer2' : 'baer') : f >= 2 && hasArt(id + '2') ? id + '2' : id;
  if (hasArt(artId)) {
    const t = o.t || 0, lx = x + (o.lunge || 0) * 14, sh = o.shake || 0;
    if (!o.noShadow) groundShadow(ctx, lx, y, artShadowW(artId, 18));
    const pose = o.down ? 'boden' : o.pose || ((o.lunge || 0) > 0.25 ? 'angriff' : sh > 0.25 ? 'getroffen' : 'ruhe');
    drawArt(ctx, artId, pose, lx + (Math.random() - 0.5) * 5 * sh, y, { t, breathe: o.breathe, white: o.white ?? (sh > 0.6 ? (sh - 0.6) * 2.5 : 0) });
  }
}


// ---------- Gegner ----------
export function drawEnemy(ctx, key, x, y, o) {
  const { t = 0, shake = 0, scale = 1, elite = false, alpha = 1, stunned = false, skin = false, slowed = false } = o;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + (Math.random() - 0.5) * 7 * shake, y);
  if (hasArt(key)) {
    groundShadow(ctx, 0, 0, artShadowW(key) * scale * (FLYERS.has(key) ? 0.7 : 1));
    const m = ART_SPRITES[key], sh = o.shake || 0;
    ctx.scale(scale, scale);
    if (elite) { ctx.shadowColor = 'rgba(242,193,78,.95)'; ctx.shadowBlur = 14; }
    let pose = o.dead ? (m.poses.includes('boden') ? 'boden' : 'getroffen') : o.pose || ((o.lunge || 0) > 0.25 ? 'angriff' : sh > 0.25 ? 'getroffen' : 'ruhe');
    if (pose === 'ruhe' && o.charging && m.poses.includes('ausholen')) pose = 'ausholen';
    // Flieger schweben etwas über dem Boden (am Boden liegen sie flach)
    const hover = FLYERS.has(key) && pose !== 'boden' ? -(12 + Math.sin(t * 3.2) * 3) : 0;
    drawArt(ctx, key, pose, (o.lunge || 0) * -12, hover, { t, white: o.white ?? (sh > 0.6 ? (sh - 0.6) * 2.5 : 0), breathe: !o.dead });
  }
  ctx.restore();
  if (skin) {
    // Steinhaut: grauer Schimmer mit Steinsplittern
    ctx.save(); ctx.translate(x, y - 34 * scale);
    ctx.globalAlpha = 0.55 + Math.sin(t * 6) * 0.15;
    const sc = typeof skin === 'string' ? skin : '#C9D1D9';
    ctx.strokeStyle = sc; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, 30 * scale, 36 * scale, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    for (let i = 0; i < 4; i++) {
      const a = t * 1.5 + i * Math.PI / 2;
      ctx.fillStyle = typeof skin === 'string' ? '#F1ECE0' : '#9AA3AE'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      rr(ctx, Math.cos(a) * 30 * scale - 4, Math.sin(a) * 34 * scale - 3, 8, 6, 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  if (slowed) {
    // Eis: bläulicher Raureif am Boden und eine Schneeflocke
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(142,202,230,.45)'; ellipse(ctx, 0, -2, 22 * scale, 6 * scale); ctx.fill();
    ctx.translate(-16 * scale, -58 * scale); ctx.rotate(t * 0.8);
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.2;
    ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.moveTo(Math.cos(a) * -6, Math.sin(a) * -6); ctx.lineTo(Math.cos(a) * 6, Math.sin(a) * 6); } ctx.stroke();
    ctx.strokeStyle = '#8ECAE6'; ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  if (stunned) {
    ctx.save();
    ctx.translate(x, y - 66 * scale);
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + i * 2.1;
      ctx.fillStyle = '#F2C14E'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      star(ctx, Math.cos(a) * 14, Math.sin(a) * 4, 4.5); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
}

export function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
}

