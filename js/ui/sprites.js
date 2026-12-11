// Platzhalter-Figuren im Bilderbuch-Stil (Canvas). Alle Figuren stehen mit den Füßen auf y=0
// und schauen nach rechts. Gegner werden beim Zeichnen gespiegelt.
import { hasArt, drawArt, artBox } from './art.js';
const FLYERS = new Set(['fledermaus', 'irrlicht', 'frostgeist', 'aschegeist']);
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
    const plain = f >= 2 && !o.bear && artId === id;          // Form 2 ohne eigenes Bild: Leuchten wie bisher
    if (plain && !o.down) formAura(ctx, lx, y, t, f);
    if (!o.noShadow) groundShadow(ctx, lx, y, artShadowW(artId, 18));
    const pose = o.down ? 'boden' : o.pose || ((o.lunge || 0) > 0.25 ? 'angriff' : sh > 0.25 ? 'getroffen' : 'ruhe');
    drawArt(ctx, artId, pose, lx + (Math.random() - 0.5) * 5 * sh, y, { t, breathe: o.breathe, white: o.white ?? (sh > 0.6 ? (sh - 0.6) * 2.5 : 0) });
    if (plain && !o.down) formMarks(ctx, lx, y, t, f);
    return;
  }
  if (f < 2 || o.bear) return drawHeroBase(ctx, id, x, y, o);
  const t = o.t || 0, lx = x + (o.lunge || 0) * 16;
  if (!o.down) formAura(ctx, lx, y, t, f);
  ctx.save(); ctx.translate(lx, y); ctx.scale(1.1, 1.1); ctx.translate(-lx, -y);
  drawHeroBase(ctx, id, x, y, o);
  ctx.restore();
  if (!o.down) formMarks(ctx, lx, y, t, f);
}
// Form 2: goldenes Leuchten hinter dem Helden und aufsteigende Funken
function formAura(ctx, x, y, t, f) {
  ctx.save();
  const p = 0.85 + Math.sin(t * 2.2) * 0.15;
  const g = ctx.createRadialGradient(x, y - 30, 4, x, y - 30, 42);
  g.addColorStop(0, `rgba(255,226,140,${0.55 * p})`); g.addColorStop(0.6, `rgba(255,190,80,${0.22 * p})`); g.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - 30, 34, 44, 0, 0, Math.PI * 2); ctx.fill();
  // Lichtring am Boden
  ctx.strokeStyle = `rgba(255,214,110,${0.75 * p})`; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(x, y, 24, 6.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
function formMarks(ctx, x, y, t, f) {
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const k = (t * 0.45 + i / 5) % 1, sx = x + Math.sin(i * 2.4 + t * 1.3) * 22, sy = y - 6 - k * 62, r = 2.4 * (1 - k) + 0.6;
    ctx.globalAlpha = Math.sin(k * Math.PI);
    formStar(ctx, sx, sy, r, '#FFE38A');
  }
  ctx.globalAlpha = 1;
  // goldener Stern über dem Kopf = entwickelt
  const by = y - 74 + Math.sin(t * 2.4) * 1.5;
  formStar(ctx, x, by, 6, '#FFD23F', '#7A4B12');
  ctx.restore();
}
function formStar(ctx, x, y, r, fill, line) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  if (line) { ctx.lineWidth = 1.6; ctx.strokeStyle = line; ctx.stroke(); }
}
function drawHeroBase(ctx, id, x, y, o) {
  if (id === 'wren') return drawWren(ctx, x, y, o);
  if (id === 'fizzwick') return drawFizzwick(ctx, x, y, o);
  if (id === 'sela') return drawSela(ctx, x, y, o);
  if (id === 'nyx') return drawNyx(ctx, x, y, o);
  if (id === 'theo') return drawTheo(ctx, x, y, o);
  if (id === 'linde') return o.bear ? drawBear(ctx, x, y, o) : drawLinde(ctx, x, y, o);
  if (id === 'pip') return drawPip(ctx, x, y, o);
  return drawBruno(ctx, x, y, o);
}

// Bruno, der Krieger
function drawBruno(ctx, x, y, o) {
  const { t = 0, walking = false, lunge = 0, shake = 0, down = false, cheer = 0 } = o;
  ctx.save();
  ctx.translate(x + lunge * 16 + (Math.random() - 0.5) * 6 * shake, y);
  groundShadow(ctx, 0, 0, 20);
  if (down) { ctx.translate(-4, -6); ctx.rotate(-Math.PI / 2 * 0.92); ctx.translate(0, 8); }
  ink(ctx);
  const step = walking ? Math.sin(t * 10) * 4 : 0;
  const bob = walking ? -Math.abs(Math.sin(t * 10)) * 3 : Math.sin(t * 2.4) * 1 - cheer * 10;

  rr(ctx, -10 + step, -14, 8, 14, 3); fillStroke(ctx, '#6B4F3A');
  rr(ctx, 2 - step, -14, 8, 14, 3); fillStroke(ctx, '#6B4F3A');
  ctx.translate(0, bob);

  // Schwert
  ctx.save();
  ctx.translate(13, -22);
  ctx.rotate(0.35 + lunge * 1.1 - cheer * 0.5);
  rr(ctx, -3, -28, 6, 28, 2.5); fillStroke(ctx, '#E4E9EF');
  rr(ctx, -8, -3, 16, 5, 2.5); fillStroke(ctx, '#D9A441');
  rr(ctx, -2.5, 2, 5, 8, 2); fillStroke(ctx, '#7A5640');
  ctx.restore();

  // Körper
  rr(ctx, -13, -37, 26, 25, 10); fillStroke(ctx, '#4F7CAC');
  ctx.lineWidth = 2; rr(ctx, -13, -21, 26, 4, 1.5); fillStroke(ctx, '#7A5640'); ink(ctx);

  // Kopf
  circle(ctx, 1, -51, 15); fillStroke(ctx, '#F6D2B0');
  // Helm
  ctx.beginPath(); ctx.arc(1, -53, 16.5, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); fillStroke(ctx, '#B9C2CC');
  rr(ctx, -2, -76, 6, 9, 3); fillStroke(ctx, '#E07A5F');
  // Gesicht
  dot(ctx, 6, -48, 2.3); dot(ctx, 12, -48, 2.3);
  ctx.fillStyle = 'rgba(224,122,95,.45)'; ellipse(ctx, 3, -42, 3, 2); ctx.fill(); ellipse(ctx, 14, -42, 2.5, 2); ctx.fill();
  ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(9, -43, 2.5, 0.2, Math.PI - 0.2); ctx.stroke(); ink(ctx);

  // Schild
  circle(ctx, -7, -25, 11); fillStroke(ctx, '#E07A5F');
  circle(ctx, -7, -25, 4); fillStroke(ctx, '#F2C14E');
  ctx.restore();
}

// Wren, die Bogenschützin. lunge = Sehne gespannt / Schuss
function drawWren(ctx, x, y, o) {
  const { t = 0, walking = false, lunge = 0, shake = 0, down = false, cheer = 0 } = o;
  ctx.save();
  ctx.translate(x - lunge * 4 + (Math.random() - 0.5) * 6 * shake, y);
  groundShadow(ctx, 0, 0, 17);
  if (down) { ctx.translate(-4, -6); ctx.rotate(-Math.PI / 2 * 0.92); ctx.translate(0, 8); }
  ink(ctx);
  const step = walking ? Math.sin(t * 10 + 1) * 4 : 0;
  const bob = walking ? -Math.abs(Math.sin(t * 10 + 1)) * 3 : Math.sin(t * 2.4 + 1) * 1 - cheer * 10;

  rr(ctx, -8 + step, -13, 7, 13, 3); fillStroke(ctx, '#5B4636');
  rr(ctx, 1 - step, -13, 7, 13, 3); fillStroke(ctx, '#5B4636');
  ctx.translate(0, bob);

  // Köcher auf dem Rücken
  ctx.save(); ctx.translate(-11, -38); ctx.rotate(-0.35);
  rr(ctx, -4, -6, 8, 22, 3); fillStroke(ctx, '#9C6B45');
  for (const dx of [-2, 1.5]) { ctx.beginPath(); ctx.moveTo(dx, -6); ctx.lineTo(dx, -13); ctx.stroke(); tri(ctx, dx - 2.5, -13, dx + 2.5, -13, dx, -17); fillStroke(ctx, '#E07A5F'); }
  ctx.restore();

  // Umhang & Körper
  ctx.beginPath(); ctx.moveTo(-12, -38); ctx.quadraticCurveTo(-17, -18, -13, -10); ctx.lineTo(9, -10); ctx.quadraticCurveTo(12, -26, 8, -38); ctx.closePath(); fillStroke(ctx, '#5E9450');
  rr(ctx, -9, -36, 17, 24, 7); fillStroke(ctx, '#7FB069');
  ctx.lineWidth = 2; rr(ctx, -9, -22, 17, 3.5, 1.5); fillStroke(ctx, '#7A5640'); ink(ctx);

  // Kopf mit Kapuze und Zopf
  rr(ctx, -16, -52, 7, 16, 3.5); fillStroke(ctx, '#C9733F');
  circle(ctx, 1, -50, 13); fillStroke(ctx, '#F6D2B0');
  ctx.beginPath(); ctx.arc(0, -51, 15, Math.PI * 0.95, Math.PI * 2.05); ctx.quadraticCurveTo(10, -72, -4, -70); ctx.closePath(); fillStroke(ctx, '#5E9450');
  ctx.fillStyle = '#C9733F'; ctx.beginPath(); ctx.ellipse(5, -58, 8, 3.5, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  dot(ctx, 5, -48, 2.1); dot(ctx, 11, -48, 2.1);
  ctx.fillStyle = 'rgba(224,122,95,.45)'; ellipse(ctx, 3, -43, 2.6, 1.8); ctx.fill(); ellipse(ctx, 13, -43, 2.2, 1.8); ctx.fill();
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(8.5, -44, 2, 0.2, Math.PI - 0.2); ctx.stroke(); ink(ctx);

  // Bogen vorne, Sehne wird beim Schuss gespannt
  const pull = Math.min(1, lunge) * 7;
  ctx.save(); ctx.translate(14, -28 - cheer * 4);
  ctx.lineWidth = 4.5; ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.arc(-6, 0, 18, -1.15, 1.15); ctx.stroke();
  ctx.lineWidth = 2.6; ctx.strokeStyle = '#B5835A';
  ctx.beginPath(); ctx.arc(-6, 0, 18, -1.15, 1.15); ctx.stroke();
  ctx.lineWidth = 1.2; ctx.strokeStyle = '#FBF3E0';
  const ex = -6 + Math.cos(1.15) * 18, ey = Math.sin(1.15) * 18;
  ctx.beginPath(); ctx.moveTo(ex, -ey); ctx.lineTo(-pull, 0); ctx.lineTo(ex, ey); ctx.stroke();
  ink(ctx, 2);
  circle(ctx, -pull - 1, 0, 3.5); fillStroke(ctx, '#F6D2B0');
  ctx.restore();
  ctx.restore();
}

// Fizzwick, der Gnom-Magier. lunge = Stab nach vorne, orb = Farbe der Stabkugel (Element)
function drawFizzwick(ctx, x, y, o) {
  const { t = 0, walking = false, lunge = 0, shake = 0, down = false, cheer = 0, orb = '#F39237' } = o;
  ctx.save();
  ctx.translate(x + lunge * 5 + (Math.random() - 0.5) * 6 * shake, y);
  groundShadow(ctx, 0, 0, 16);
  if (down) { ctx.translate(-4, -6); ctx.rotate(-Math.PI / 2 * 0.92); ctx.translate(0, 8); }
  ink(ctx);
  const step = walking ? Math.sin(t * 11 + 2) * 3 : 0;
  const bob = walking ? -Math.abs(Math.sin(t * 11 + 2)) * 3 : Math.sin(t * 2.4 + 2) * 1 - cheer * 9;

  // Schuhe (spitz)
  ctx.beginPath(); ctx.moveTo(-9 + step, 0); ctx.lineTo(-9 + step, -6); ctx.lineTo(-1 + step, -6); ctx.quadraticCurveTo(3 + step, -3, 1 + step, 0); ctx.closePath(); fillStroke(ctx, '#5B4636');
  ctx.beginPath(); ctx.moveTo(0 - step, 0); ctx.lineTo(0 - step, -6); ctx.lineTo(8 - step, -6); ctx.quadraticCurveTo(12 - step, -3, 10 - step, 0); ctx.closePath(); fillStroke(ctx, '#5B4636');
  ctx.translate(0, bob);

  // Stab hinter der Hand
  ctx.save(); ctx.translate(13, -20); ctx.rotate(0.12 + lunge * 0.55 - cheer * 0.3);
  rr(ctx, -2, -30, 4, 40, 2); fillStroke(ctx, '#8C6A4A');
  const glow = 0.55 + Math.sin(t * 4) * 0.15 + lunge * 0.4;
  const g = ctx.createRadialGradient(0, -34, 1, 0, -34, 14);
  g.addColorStop(0, orb); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = Math.min(1, glow); ctx.fillStyle = g; circle(ctx, 0, -34, 14); ctx.fill(); ctx.globalAlpha = 1;
  circle(ctx, 0, -34, 5.5); fillStroke(ctx, orb);
  dot(ctx, -1.6, -35.6, 1.6, 'rgba(255,255,255,.85)');
  ctx.restore();

  // Robe (Glocke)
  ctx.beginPath(); ctx.moveTo(-8, -33); ctx.quadraticCurveTo(-13, -14, -14, -5); ctx.lineTo(13, -5); ctx.quadraticCurveTo(11, -16, 8, -33); ctx.closePath(); fillStroke(ctx, '#6C58A8');
  ctx.fillStyle = '#F2C14E'; star(ctx, -5, -15, 3.2); ctx.fill(); star(ctx, 5, -22, 2.4); ctx.fill();
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -5); ctx.lineTo(13, -5); ctx.stroke(); ink(ctx);
  // Hand
  circle(ctx, 12, -21, 3.6); fillStroke(ctx, '#F6D2B0');

  // Kopf mit großer Nase und Bart
  circle(ctx, 1, -40, 10.5); fillStroke(ctx, '#F6D2B0');
  ctx.beginPath(); ctx.moveTo(-6, -37); ctx.quadraticCurveTo(-4, -20, 3, -18); ctx.quadraticCurveTo(12, -22, 11, -37); ctx.quadraticCurveTo(3, -33, -6, -37); ctx.closePath(); fillStroke(ctx, '#F4F1EA');
  ellipse(ctx, 9, -38, 4, 3.2); fillStroke(ctx, '#F0B497');
  dot(ctx, 4, -42.5, 1.9); dot(ctx, 10.5, -42.5, 1.7);
  // Brauen
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(2, -46.5); ctx.lineTo(6, -45.5); ctx.moveTo(9, -45.8); ctx.lineTo(12.5, -46.6); ctx.stroke(); ink(ctx);

  // Spitzhut mit Krempe und Mond
  ellipse(ctx, 1, -48.5, 15, 3.8); fillStroke(ctx, '#57479A');
  const tip = Math.sin(t * 1.8 + 1) * 2;
  ctx.beginPath(); ctx.moveTo(-9, -49); ctx.quadraticCurveTo(-3, -62, -6 + tip, -76); ctx.quadraticCurveTo(4, -64, 11, -49); ctx.closePath(); fillStroke(ctx, '#6C58A8');
  ctx.fillStyle = '#F2C14E'; ctx.beginPath(); ctx.arc(2, -57, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6C58A8'; ctx.beginPath(); ctx.arc(3.6, -58, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Sela, die Klerikerin: weiße Robe mit Goldsaum, Sonnen-Haube, Streitkolben mit Sonnenkopf
function drawSela(ctx, x, y, o) {
  const { t = 0, walking = false, lunge = 0, shake = 0, down = false, cheer = 0 } = o;
  ctx.save();
  ctx.translate(x + lunge * 8 + (Math.random() - 0.5) * 6 * shake, y);
  groundShadow(ctx, 0, 0, 17);
  if (down) { ctx.translate(-4, -6); ctx.rotate(-Math.PI / 2 * 0.92); ctx.translate(0, 8); }
  ink(ctx);
  const step = walking ? Math.sin(t * 10 + 3) * 3.5 : 0;
  const bob = walking ? -Math.abs(Math.sin(t * 10 + 3)) * 3 : Math.sin(t * 2.4 + 3) * 1 - cheer * 10;
  rr(ctx, -9 + step, -10, 7, 10, 3); fillStroke(ctx, '#B07A4F');
  rr(ctx, 2 - step, -10, 7, 10, 3); fillStroke(ctx, '#B07A4F');
  ctx.translate(0, bob);

  // Streitkolben
  ctx.save(); ctx.translate(13, -21); ctx.rotate(0.25 + lunge * 1.0 - cheer * 0.4);
  rr(ctx, -2, -26, 4, 30, 2); fillStroke(ctx, '#9C7A58');
  const glow = 0.45 + Math.sin(t * 3.2) * 0.12 + lunge * 0.5;
  const g = ctx.createRadialGradient(0, -30, 1, 0, -30, 15);
  g.addColorStop(0, 'rgba(255,243,176,.95)'); g.addColorStop(1, 'rgba(255,243,176,0)');
  ctx.globalAlpha = Math.min(1, glow); ctx.fillStyle = g; circle(ctx, 0, -30, 15); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#F2C14E'; star(ctx, 0, -30, 9); ctx.fill(); ctx.stroke();
  circle(ctx, 0, -30, 4); fillStroke(ctx, '#FFF3B0');
  ctx.restore();

  // Robe
  ctx.beginPath(); ctx.moveTo(-9, -36); ctx.quadraticCurveTo(-14, -18, -15, -8); ctx.lineTo(14, -8); ctx.quadraticCurveTo(12, -20, 9, -36); ctx.closePath(); fillStroke(ctx, '#FBF6EA');
  ctx.fillStyle = '#F2C14E'; rr(ctx, -15, -11, 29, 4, 2); ctx.fill(); ctx.stroke();
  rr(ctx, -2.5, -35, 5, 25, 2); ctx.fillStyle = '#F2C14E'; ctx.fill(); ctx.stroke();
  // Gürtel
  rr(ctx, -11, -24, 22, 4, 2); fillStroke(ctx, '#B07A4F');
  // Hand
  circle(ctx, 12, -22, 3.6); fillStroke(ctx, '#D9A27A');

  // Heiligenschein-artige Sonne hinter dem Kopf
  const pulse = 0.5 + Math.sin(t * 2) * 0.12;
  ctx.save(); ctx.globalAlpha = pulse;
  ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 2.2;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.95 + i * Math.PI * 0.9 / 8;
    ctx.beginPath(); ctx.moveTo(-1 + Math.cos(a) * 15, -46 + Math.sin(a) * 15); ctx.lineTo(-1 + Math.cos(a) * 20, -46 + Math.sin(a) * 20); ctx.stroke();
  }
  ctx.restore(); ink(ctx);
  // Schleier (hinten, fällt bis auf die Schultern)
  ctx.beginPath(); ctx.moveTo(-11, -48); ctx.quadraticCurveTo(-14, -34, -13, -28); ctx.lineTo(-3, -30); ctx.lineTo(-3, -48); ctx.closePath(); fillStroke(ctx, '#FBF6EA');
  // Gesicht
  circle(ctx, 1, -43, 10.5); fillStroke(ctx, '#D9A27A');
  // Haare: dunkler Pony unter dem Schleier
  ctx.beginPath(); ctx.moveTo(-6, -48); ctx.quadraticCurveTo(2, -45, 10, -49); ctx.lineTo(9, -52); ctx.lineTo(-6, -52); ctx.closePath(); ctx.fillStyle = '#4A3428'; ctx.fill();
  dot(ctx, 5, -43.5, 1.9); dot(ctx, 10.5, -43.5, 1.7);
  ctx.fillStyle = 'rgba(224,122,95,.35)'; circle(ctx, 7, -38.5, 2.6); ctx.fill();
  ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(8, -39.5, 2.4, 0.3, Math.PI - 0.3); ctx.stroke(); ink(ctx);
  // Schleier oben (Haube über dem Kopf)
  ctx.beginPath(); ctx.arc(0, -45, 12.5, Math.PI * 1.0, Math.PI * 1.9); ctx.quadraticCurveTo(4, -51, -12.5, -45); ctx.closePath(); fillStroke(ctx, '#FBF6EA');
  // goldener Reif mit Sonnenscheibe
  ctx.lineWidth = 2.2; ctx.strokeStyle = '#E2B33C'; ctx.beginPath(); ctx.arc(0, -45, 12.5, Math.PI * 1.08, Math.PI * 1.82); ctx.stroke(); ink(ctx);
  circle(ctx, 5, -55, 3.6); fillStroke(ctx, '#F2C14E');
  ctx.restore();
}

// Nyx, die Schurkin: dunkle Kapuze, türkiser Schal, zwei Dolche, leicht geduckt
function drawNyx(ctx, x, y, o) {
  const { t = 0, walking = false, lunge = 0, shake = 0, down = false, cheer = 0 } = o;
  ctx.save();
  ctx.translate(x + lunge * 20 + (Math.random() - 0.5) * 6 * shake, y);
  groundShadow(ctx, 0, 0, 16);
  if (down) { ctx.translate(-4, -6); ctx.rotate(-Math.PI / 2 * 0.92); ctx.translate(0, 8); }
  ink(ctx);
  const step = walking ? Math.sin(t * 11 + 1) * 4 : 0;
  const bob = walking ? -Math.abs(Math.sin(t * 11 + 1)) * 3 : Math.sin(t * 2.8 + 1) * 1 - cheer * 10;
  rr(ctx, -9 + step, -11, 7, 11, 3); fillStroke(ctx, '#3A3450');
  rr(ctx, 2 - step, -11, 7, 11, 3); fillStroke(ctx, '#3A3450');
  ctx.translate(0, bob);
  // hinterer Dolch (verkehrt gehalten)
  ctx.save(); ctx.translate(-11, -22); ctx.rotate(-0.5 - lunge * 0.4 + cheer * 0.6);
  rr(ctx, -1.8, -2, 3.6, 7, 1.5); fillStroke(ctx, '#5A4636');
  ctx.beginPath(); ctx.moveTo(-2.4, 5); ctx.lineTo(0, 17); ctx.lineTo(2.4, 5); ctx.closePath(); fillStroke(ctx, '#D9E2EA');
  ctx.restore();
  // Körper: enger Mantel
  ctx.beginPath(); ctx.moveTo(-9, -36); ctx.quadraticCurveTo(-12, -20, -12, -10); ctx.lineTo(11, -10); ctx.quadraticCurveTo(11, -22, 9, -36); ctx.closePath(); fillStroke(ctx, '#4A4560');
  ctx.fillStyle = '#5E5878'; ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(10, -12); ctx.lineTo(0, -12); ctx.closePath(); ctx.fill();
  rr(ctx, -10, -22, 21, 4, 2); fillStroke(ctx, '#6B4F3A');
  circle(ctx, 3, -20, 1.6); ctx.fillStyle = '#F2C14E'; ctx.fill();
  // Kopf
  circle(ctx, 2, -44, 10); fillStroke(ctx, '#E8B98F');
  // Maske über Mund und Nase (Schal)
  ctx.beginPath(); ctx.moveTo(-7, -41); ctx.quadraticCurveTo(3, -36, 12, -41); ctx.lineTo(11, -36); ctx.quadraticCurveTo(2, -31, -8, -35); ctx.closePath(); fillStroke(ctx, '#4FB3A9');
  // flatternder Schalzipfel
  const fl = Math.sin(t * 5) * 3;
  ctx.beginPath(); ctx.moveTo(-8, -37); ctx.quadraticCurveTo(-16, -38 + fl, -22, -33 + fl); ctx.quadraticCurveTo(-15, -33, -8, -33); ctx.closePath(); fillStroke(ctx, '#4FB3A9');
  dot(ctx, 6, -45, 1.8); dot(ctx, 11, -45, 1.6);
  ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(3.5, -49); ctx.lineTo(8, -48); ctx.stroke(); ink(ctx);
  // Kapuze
  ctx.beginPath(); ctx.moveTo(-11, -38); ctx.quadraticCurveTo(-14, -56, 0, -57); ctx.quadraticCurveTo(10, -58, 15, -50);
  ctx.quadraticCurveTo(8, -53, 3, -52); ctx.quadraticCurveTo(-5, -50, -6, -40); ctx.closePath(); fillStroke(ctx, '#4A4560');
  ctx.beginPath(); ctx.moveTo(-1, -57); ctx.quadraticCurveTo(-8, -62, -14, -56); ctx.quadraticCurveTo(-8, -55, -4, -54); ctx.closePath(); fillStroke(ctx, '#4A4560');
  // vorderer Dolch
  ctx.save(); ctx.translate(12, -22); ctx.rotate(0.9 + lunge * 1.2 - cheer * 1.6);
  circle(ctx, 0, 0, 3.4); fillStroke(ctx, '#E8B98F');
  rr(ctx, -1.6, -9, 3.2, 7, 1.5); fillStroke(ctx, '#5A4636');
  ctx.beginPath(); ctx.moveTo(-2.4, -9); ctx.lineTo(0, -22); ctx.lineTo(2.4, -9); ctx.closePath(); fillStroke(ctx, '#D9E2EA');
  ctx.strokeStyle = '#4FB3A9'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, -18); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// Gemeinsamer Anfang: Schatten, Umfallen, Beine, Wippen
function heroBase(ctx, x, y, o, { lungeK = 12, shadow = 18, phase = 0, leg = '#6B4F3A', legH = 12 } = {}) {
  const { t = 0, walking = false, lunge = 0, shake = 0, down = false, cheer = 0 } = o;
  ctx.save();
  ctx.translate(x + lunge * lungeK + (Math.random() - 0.5) * 6 * shake, y);
  groundShadow(ctx, 0, 0, shadow);
  if (down) { ctx.translate(-4, -6); ctx.rotate(-Math.PI / 2 * 0.92); ctx.translate(0, 8); }
  ink(ctx);
  const step = walking ? Math.sin(t * 10 + phase) * 4 : 0;
  const bob = walking ? -Math.abs(Math.sin(t * 10 + phase)) * 3 : Math.sin(t * 2.4 + phase) * 1 - cheer * 10;
  rr(ctx, -10 + step, -legH, 8, legH, 3); fillStroke(ctx, leg);
  rr(ctx, 2 - step, -legH, 8, legH, 3); fillStroke(ctx, leg);
  ctx.translate(0, bob);
  return { t, lunge, cheer };
}

// Theo, der Paladin: Plattenrüstung, roter Umhang, Turmschild mit Sonne, Streithammer
function drawTheo(ctx, x, y, o) {
  const { t, lunge, cheer } = heroBase(ctx, x, y, o, { lungeK: 14, shadow: 20, phase: 2, leg: '#8E9AA8', legH: 14 });
  // Umhang hinten
  const fl = Math.sin(t * 3) * 2;
  ctx.beginPath(); ctx.moveTo(-8, -38); ctx.quadraticCurveTo(-20, -24, -19 + fl, -9); ctx.lineTo(-6, -10); ctx.closePath(); fillStroke(ctx, '#D46A5A');
  // Streithammer
  ctx.save(); ctx.translate(13, -22); ctx.rotate(0.3 + lunge * 1.1 - cheer * 0.5);
  rr(ctx, -2, -28, 4, 32, 2); fillStroke(ctx, '#7A5A40');
  rr(ctx, -8, -36, 16, 10, 3); fillStroke(ctx, '#C9D3DD');
  ctx.fillStyle = '#F2C14E'; rr(ctx, -2.5, -36, 5, 10, 1); ctx.fill(); ctx.stroke();
  circle(ctx, 0, 0, 3.8); fillStroke(ctx, '#E8B98F');
  ctx.restore();
  // Rumpf: Rüstung + Wappenrock
  rr(ctx, -12, -38, 24, 28, 7); fillStroke(ctx, '#C9D3DD');
  ctx.beginPath(); ctx.moveTo(-7, -34); ctx.lineTo(7, -34); ctx.lineTo(8, -12); ctx.lineTo(0, -8); ctx.lineTo(-8, -12); ctx.closePath(); fillStroke(ctx, '#FBF6EA');
  ctx.fillStyle = '#F2C14E'; star(ctx, 0, -24, 5); ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke(); ink(ctx);
  rr(ctx, -12, -20, 24, 4, 2); fillStroke(ctx, '#7A5A40');
  // Schulterplatten
  ellipse(ctx, -10, -36, 6, 4.5); fillStroke(ctx, '#DDE5EC');
  ellipse(ctx, 10, -36, 6, 4.5); fillStroke(ctx, '#DDE5EC');
  // Kopf: blonde Locken, kurzer Bart
  circle(ctx, 1, -46, 10.5); fillStroke(ctx, '#E8B98F');
  ctx.beginPath(); ctx.moveTo(-9, -42); ctx.quadraticCurveTo(-1, -31, 11, -41); ctx.quadraticCurveTo(10, -37, 4, -35); ctx.quadraticCurveTo(-4, -34, -9, -42); ctx.closePath(); fillStroke(ctx, '#E0B252');
  ctx.beginPath(); ctx.moveTo(-10, -46); ctx.quadraticCurveTo(-12, -58, 0, -58); ctx.quadraticCurveTo(12, -59, 12, -50);
  ctx.quadraticCurveTo(6, -54, 0, -52); ctx.quadraticCurveTo(-5, -51, -7, -44); ctx.closePath(); fillStroke(ctx, '#E0B252');
  dot(ctx, 5, -47, 1.9); dot(ctx, 10, -47, 1.7);
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(3, -51.5); ctx.lineTo(7, -51); ctx.moveTo(9, -51); ctx.lineTo(12, -51.5); ctx.stroke(); ink(ctx);
  ctx.fillStyle = 'rgba(224,122,95,.35)'; circle(ctx, 7, -42.5, 2.4); ctx.fill();
  // Turmschild vorne (links vor dem Körper)
  ctx.save(); ctx.translate(-3, -22); ctx.rotate(-0.05 - cheer * 0.3);
  ctx.beginPath(); ctx.moveTo(-9, -14); ctx.lineTo(9, -14); ctx.lineTo(9, 4); ctx.quadraticCurveTo(0, 14, -9, 4); ctx.closePath(); fillStroke(ctx, '#FBF6EA');
  ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, -11); ctx.lineTo(6, -11); ctx.lineTo(6, 3); ctx.quadraticCurveTo(0, 10, -6, 3); ctx.closePath(); ctx.stroke(); ink(ctx);
  ctx.fillStyle = '#F2C14E'; star(ctx, 0, -3, 5); ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke(); ink(ctx);
  ctx.restore();
  ctx.restore();
}

// Linde, die Druidin: Moosrobe, Blütenkranz, langer Kastanienzopf, Wurzelstab mit Blättern
function drawLinde(ctx, x, y, o) {
  const { t, lunge, cheer } = heroBase(ctx, x, y, o, { lungeK: 8, shadow: 17, phase: 4, leg: '#7A5A40', legH: 10 });
  // Zopf hinten
  const sw = Math.sin(t * 2.6) * 1.5;
  ctx.beginPath(); ctx.moveTo(-8, -48); ctx.quadraticCurveTo(-17 + sw, -36, -13 + sw, -22); ctx.quadraticCurveTo(-9, -24, -8, -30); ctx.quadraticCurveTo(-6, -40, -3, -46); ctx.closePath(); fillStroke(ctx, '#9A5632');
  // Stab
  ctx.save(); ctx.translate(13, -21); ctx.rotate(0.2 + lunge * 0.9 - cheer * 0.4);
  ctx.beginPath(); ctx.moveTo(-1.5, 4); ctx.quadraticCurveTo(-3, -14, 0, -28); ctx.quadraticCurveTo(3, -32, 1, -36); ctx.lineTo(3, -36); ctx.quadraticCurveTo(6, -30, 2.5, -27); ctx.quadraticCurveTo(0, -14, 2, 4); ctx.closePath(); fillStroke(ctx, '#7A5A40');
  const glow = 0.5 + Math.sin(t * 3) * 0.15 + lunge * 0.4;
  const g = ctx.createRadialGradient(1, -36, 1, 1, -36, 13); g.addColorStop(0, 'rgba(190,240,150,.9)'); g.addColorStop(1, 'rgba(190,240,150,0)');
  ctx.globalAlpha = Math.min(1, glow); ctx.fillStyle = g; circle(ctx, 1, -36, 13); ctx.fill(); ctx.globalAlpha = 1;
  ellipse(ctx, -5, -34, 5, 2.6, -0.6); fillStroke(ctx, '#7FB069');
  ellipse(ctx, 7, -38, 5, 2.6, 0.7); fillStroke(ctx, '#8FC078');
  ellipse(ctx, 1, -42, 2.6, 5, 0); fillStroke(ctx, '#7FB069');
  circle(ctx, 0, 0, 3.4); fillStroke(ctx, '#E8B98F');
  ctx.restore();
  // Robe
  ctx.beginPath(); ctx.moveTo(-9, -36); ctx.quadraticCurveTo(-14, -18, -15, -8); ctx.lineTo(14, -8); ctx.quadraticCurveTo(12, -20, 9, -36); ctx.closePath(); fillStroke(ctx, '#6E8B4E');
  ctx.fillStyle = '#5A7540';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-14 + i * 7.5, -8); ctx.lineTo(-10.5 + i * 7.5, -13); ctx.lineTo(-7 + i * 7.5, -8); ctx.closePath(); ctx.fill(); }
  rr(ctx, -11, -24, 22, 4, 2); fillStroke(ctx, '#A87B50');
  ellipse(ctx, 4, -21, 3, 1.8, 0.5); fillStroke(ctx, '#8FC078');
  // Gesicht
  circle(ctx, 1, -44, 10.5); fillStroke(ctx, '#E8B98F');
  ctx.fillStyle = '#B9734A'; for (const [a, b] of [[5, -40], [8, -41], [9.5, -39]]) { circle(ctx, a, b, 0.7); ctx.fill(); }
  dot(ctx, 5, -45, 1.9); dot(ctx, 10.5, -45, 1.7);
  ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(8, -40.5, 2.2, 0.3, Math.PI - 0.3); ctx.stroke(); ink(ctx);
  // Haare vorne (Pony)
  ctx.beginPath(); ctx.moveTo(-10, -44); ctx.quadraticCurveTo(-11, -57, 1, -56); ctx.quadraticCurveTo(11, -56, 12, -48);
  ctx.quadraticCurveTo(5, -52, -1, -50); ctx.quadraticCurveTo(-5, -48, -7, -42); ctx.closePath(); fillStroke(ctx, '#9A5632');
  // Blütenkranz
  const bl = [[-8, -52, '#F2A1C7'], [-3, -55.5, '#FBF6EA'], [3, -56, '#F2A1C7'], [8.5, -54, '#F2C14E'], [12, -50, '#F2A1C7']];
  for (const [a, b] of [[-6, -54], [5.5, -56], [10.5, -52.5]]) { ellipse(ctx, a, b, 2.8, 1.5, 0.4); fillStroke(ctx, '#7FB069'); }
  ctx.lineWidth = 1.6;
  for (const [a, b, c] of bl) { circle(ctx, a, b, 2.6); fillStroke(ctx, c); dot(ctx, a, b, 0.9, '#E2B33C'); }
  ink(ctx);
  ctx.restore();
}

// Linde als Bär: großer brauner Bär mit Blütenkranz
function drawBear(ctx, x, y, o) {
  const { t, lunge, cheer } = heroBase(ctx, x, y, o, { lungeK: 16, shadow: 24, phase: 4, leg: '#7A4E32', legH: 13 });
  const br = Math.sin(t * 2.2) * 1.2;
  // Körper
  ellipse(ctx, -2, -26, 19, 17 + br * 0.3); fillStroke(ctx, '#8B5A3C');
  ellipse(ctx, 2, -22, 10, 10); ctx.fillStyle = '#B98458'; ctx.fill();
  // Arm/Pranke vorne
  ctx.save(); ctx.translate(12, -26); ctx.rotate(0.5 - lunge * 1.4 - cheer * 0.8);
  rr(ctx, -5, -2, 10, 18, 5); fillStroke(ctx, '#7A4E32');
  ellipse(ctx, 0, 16, 6.5, 5); fillStroke(ctx, '#7A4E32');
  ctx.fillStyle = '#F7EBD6'; for (const k of [-3, 0, 3]) { tri(ctx, k - 1, 20, k + 1, 20, k, 23.5); ctx.fill(); }
  ctx.restore();
  // Kopf
  circle(ctx, 6, -48, 13); fillStroke(ctx, '#8B5A3C');
  circle(ctx, -4, -59, 5); fillStroke(ctx, '#8B5A3C'); circle(ctx, 15, -59, 5); fillStroke(ctx, '#8B5A3C');
  circle(ctx, -4, -59, 2.2); ctx.fillStyle = '#B98458'; ctx.fill(); circle(ctx, 15, -59, 2.2); ctx.fill();
  ellipse(ctx, 12, -44, 7, 5.5); fillStroke(ctx, '#C99B70');
  dot(ctx, 16, -46, 2.6); dot(ctx, 4, -51, 1.9); dot(ctx, 12, -51, 1.9);
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(14, -42, 2.4, 0.3, Math.PI - 0.6); ctx.stroke(); ink(ctx);
  // Blütenkranz (Linde bleibt erkennbar)
  ctx.lineWidth = 1.6;
  for (const [a, b, c] of [[-2, -58, '#F2A1C7'], [3, -61, '#FBF6EA'], [9, -61.5, '#F2A1C7'], [14, -59, '#F2C14E']]) { circle(ctx, a, b, 2.4); fillStroke(ctx, c); }
  ink(ctx);
  ctx.restore();
}

// Pip, der Barde: Federhut, gestreiftes Wams, Laute
function drawPip(ctx, x, y, o) {
  const { t, lunge, cheer } = heroBase(ctx, x, y, o, { lungeK: 8, shadow: 16, phase: 5, leg: '#3E7C78', legH: 11 });
  // Körper: Wams in Orange mit Streifen
  rr(ctx, -10, -36, 20, 26, 6); fillStroke(ctx, '#F39237');
  ctx.save(); ctx.beginPath(); ctx.roundRect(-10, -36, 20, 26, 6); ctx.clip();
  ctx.fillStyle = '#F7C27A'; for (let i = 0; i < 3; i++) { ctx.fillRect(-6 + i * 6, -36, 2.6, 26); }
  ctx.restore(); ink(ctx); rr(ctx, -10, -36, 20, 26, 6); ctx.stroke();
  // Kragen
  ctx.beginPath(); ctx.moveTo(-8, -36); ctx.lineTo(0, -31); ctx.lineTo(8, -36); ctx.lineTo(0, -38); ctx.closePath(); fillStroke(ctx, '#FBF6EA');
  rr(ctx, -10, -20, 20, 4, 2); fillStroke(ctx, '#6B4F3A');
  // Laute vor dem Bauch
  const strum = Math.sin(t * 6) * (cheer ? 2 : 0.6) + lunge * 2;
  ctx.save(); ctx.translate(2, -22); ctx.rotate(-0.55 - lunge * 0.2);
  rr(ctx, 6, -2.5, 20, 5, 2); fillStroke(ctx, '#7A5A40');
  rr(ctx, 24, -3.5, 6, 7, 2); fillStroke(ctx, '#5A4636');
  ellipse(ctx, 0, 0, 9, 8); fillStroke(ctx, '#C98A4B');
  circle(ctx, 1, 0, 2.6); ctx.fillStyle = '#5A4636'; ctx.fill();
  ctx.strokeStyle = '#FBF6EA'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-5, -1); ctx.lineTo(27, -1); ctx.moveTo(-5, 1); ctx.lineTo(27, 1); ctx.stroke(); ink(ctx);
  ctx.restore();
  circle(ctx, 4 + strum, -18, 3.4); fillStroke(ctx, '#F0C9A0');
  circle(ctx, 14, -31, 3.4); fillStroke(ctx, '#F0C9A0');
  // Noten, wenn er jubelt oder spielt
  if (lunge > 0.1 || cheer > 0.1) { ctx.fillStyle = INK; ctx.font = 'bold 10px sans-serif'; ctx.fillText('♪', 16, -46 - lunge * 8); ctx.fillText('♫', 22, -38 - cheer * 6); }
  // Kopf
  circle(ctx, 1, -45, 10); fillStroke(ctx, '#F0C9A0');
  ctx.beginPath(); ctx.moveTo(-9, -42); ctx.quadraticCurveTo(-12, -50, -7, -52); ctx.lineTo(-4, -44); ctx.closePath(); fillStroke(ctx, '#6B3E2A');
  dot(ctx, 5, -46, 1.8); dot(ctx, 10.5, -46, 1.6);
  ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(7.5, -41.5, 2.6, 0.2, Math.PI - 0.2); ctx.stroke(); ink(ctx);
  ctx.fillStyle = 'rgba(224,122,95,.4)'; circle(ctx, 8, -40.5, 2.2); ctx.fill();
  // Federhut
  ctx.beginPath(); ctx.moveTo(-12, -51); ctx.quadraticCurveTo(0, -48, 14, -52); ctx.quadraticCurveTo(10, -55, 8, -55); ctx.quadraticCurveTo(4, -64, -6, -60); ctx.quadraticCurveTo(-9, -57, -9, -54); ctx.closePath(); fillStroke(ctx, '#3E7C78');
  rr(ctx, -9, -56, 17, 3, 1.5); fillStroke(ctx, '#F2C14E');
  const fw = Math.sin(t * 3) * 0.08;
  ctx.save(); ctx.translate(-6, -57); ctx.rotate(-0.9 + fw);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-4, -10, 0, -20); ctx.quadraticCurveTo(5, -10, 0, 0); ctx.closePath(); fillStroke(ctx, '#E07A5F');
  ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -18); ctx.stroke(); ink(ctx);
  ctx.restore();
  ctx.restore();
}

// ---------- Gegner ----------
const DRAW = { goblin, wolf, pilzling, skelett, grunzbart, goblinKrieger, fledermaus, schleim, schamane, brockenbauch,
  klapperskelett, skelettBogner, irrlicht, grabwichtel, rasselbein,
  orkRaufbold, wargReiter, orkSchamane, steingolem, grimmzahn,
  eiskobold, frostwolf, yeti, frostgeist, glitzerkralle,
  glutsalamander, feuerkobold, lavagolem, aschegeist, glutmaul };

export function drawEnemy(ctx, key, x, y, o) {
  const { t = 0, shake = 0, scale = 1, elite = false, alpha = 1, stunned = false, skin = false, slowed = false } = o;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + (Math.random() - 0.5) * 7 * shake, y);
  if (!hasArt(key)) groundShadow(ctx, 0, 0, 20 * scale);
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
  } else {
  ctx.scale(-scale, scale); // nach links schauen
  if (elite) { ctx.shadowColor = 'rgba(242,193,78,.95)'; ctx.shadowBlur = 14; }
  ink(ctx, 2.5 / Math.sqrt(scale));
  (DRAW[key] || goblin)(ctx, t);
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

function goblin(ctx, t, opts = {}) {
  const b = Math.sin(t * 5) * 1.2;
  rr(ctx, -8, -12, 6, 12, 3); fillStroke(ctx, '#6FA046');
  rr(ctx, 2, -12, 6, 12, 3); fillStroke(ctx, '#6FA046');
  ctx.translate(0, b);
  // Speer / Keule
  if (opts.club) {
    ctx.save(); ctx.translate(14, -20); ctx.rotate(-0.4);
    rr(ctx, -4, -30, 9, 30, 4); fillStroke(ctx, '#9C7A58'); ctx.restore();
  } else if (opts.staff) {
    rr(ctx, 12, -50, 4, 50, 2); fillStroke(ctx, '#7A5640');
    ctx.fillStyle = '#8EE3E0'; ctx.beginPath(); ctx.moveTo(14, -64); ctx.lineTo(20, -56); ctx.lineTo(14, -48); ctx.lineTo(8, -56); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (opts.sword) {
    ctx.save(); ctx.translate(14, -18); ctx.rotate(-0.3);
    rr(ctx, -2.5, -24, 5, 24, 2); fillStroke(ctx, '#D5DCE3');
    rr(ctx, -6, -2, 12, 4, 2); fillStroke(ctx, '#7A5640'); ctx.restore();
  } else {
    rr(ctx, 12, -44, 4, 40, 2); fillStroke(ctx, '#9C7A58');
    tri(ctx, 10, -44, 18, -44, 14, -56); fillStroke(ctx, '#C9D1D9');
  }
  rr(ctx, -10, -27, 20, 17, 7); fillStroke(ctx, '#A47E5B');
  // Ohren
  tri(ctx, -9, -42, -27, -50, -10, -33); fillStroke(ctx, '#8DBF5A');
  tri(ctx, 9, -42, 25, -50, 10, -33); fillStroke(ctx, '#8DBF5A');
  circle(ctx, 0, -39, 14); fillStroke(ctx, '#8DBF5A');
  if (opts.pot) {
    ctx.beginPath(); ctx.moveTo(-15, -46); ctx.lineTo(15, -46); ctx.lineTo(12, -60); ctx.lineTo(-12, -60); ctx.closePath(); fillStroke(ctx, '#8D96A3');
    rr(ctx, -17, -49, 34, 5, 2.5); fillStroke(ctx, '#A9B2BE');
    rr(ctx, 12, -58, 9, 4, 2); fillStroke(ctx, '#6B4F3A');
  }
  if (opts.helmet) {
    ctx.beginPath(); ctx.arc(0, -42, 15, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); fillStroke(ctx, '#8D96A3');
    rr(ctx, -2, -60, 4, 6, 2); fillStroke(ctx, '#E07A5F');
  }
  if (opts.feathers) {
    for (const [dx, c] of [[-8, '#E07A5F'], [0, '#F2C14E'], [8, '#8ECAE6']]) { ellipse(ctx, dx, -58, 3.5, 9, dx * 0.04); fillStroke(ctx, c); }
    rr(ctx, -14, -53, 28, 5, 2.5); fillStroke(ctx, '#9C7A58');
  }
  if (opts.beard) { tri(ctx, -4, -30, 14, -30, 4, -14); fillStroke(ctx, '#7A5640'); }
  circle(ctx, 4, -40, 4); fillStroke(ctx, '#F7E68A'); dot(ctx, 5.5, -40, 1.8);
  circle(ctx, 11, -40, 3.5); fillStroke(ctx, '#F7E68A'); dot(ctx, 12.2, -40, 1.6);
  if (!opts.beard) { ctx.fillStyle = '#fff'; tri(ctx, 6, -31, 10, -31, 8, -27); ctx.fill(); ctx.stroke(); }
}

function grunzbart(ctx, t) { goblin(ctx, t, { pot: true, beard: true, club: true }); }

function goblinKrieger(ctx, t) {
  goblin(ctx, t, { helmet: true, sword: true });
  // Holzschild vorne
  circle(ctx, 6, -20, 10); fillStroke(ctx, '#B5835A');
  circle(ctx, 6, -20, 3); fillStroke(ctx, '#8D96A3');
}

function schamane(ctx, t) {
  goblin(ctx, t, { feathers: true, staff: true });
  // Knochenkette
  for (let i = -2; i <= 2; i++) { ellipse(ctx, i * 4, -25 + Math.abs(i), 2, 1.3); fillStroke(ctx, '#F1ECE0'); }
}

function fledermaus(ctx, t) {
  const flap = Math.sin(t * 14);
  ctx.translate(0, -48 + Math.sin(t * 3) * 5);
  for (const side of [-1, 1]) {
    ctx.save(); ctx.scale(side, 1); ctx.rotate(flap * 0.35 * side);
    ctx.beginPath(); ctx.moveTo(4, -2); ctx.quadraticCurveTo(18, -16 - flap * 4, 30, -6);
    ctx.quadraticCurveTo(24, -2, 22, 4); ctx.quadraticCurveTo(16, 0, 12, 6); ctx.quadraticCurveTo(8, 2, 4, 4); ctx.closePath();
    fillStroke(ctx, '#7A6890'); ctx.restore();
  }
  ellipse(ctx, 0, 0, 10, 11); fillStroke(ctx, '#8E7CA6');
  tri(ctx, -7, -7, -3, -9, -8, -18); fillStroke(ctx, '#8E7CA6');
  tri(ctx, 7, -7, 3, -9, 8, -18); fillStroke(ctx, '#8E7CA6');
  dot(ctx, 3, -2, 2.4, '#F7E68A'); dot(ctx, 8, -2, 2.2, '#F7E68A');
  ctx.fillStyle = '#fff'; tri(ctx, 4, 4, 6, 4, 5, 7.5); ctx.fill();
}

function schleim(ctx, t) {
  const w = Math.sin(t * 5) * 2;
  ctx.beginPath();
  ctx.moveTo(-20 - w, 0);
  ctx.quadraticCurveTo(-22 - w, -26 + w, 0, -32 + w);
  ctx.quadraticCurveTo(22 + w, -26 + w, 20 + w, 0);
  ctx.closePath();
  ctx.globalAlpha *= 0.92; fillStroke(ctx, '#7FD1B9'); ctx.globalAlpha /= 0.92;
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ellipse(ctx, -9, -22 + w, 4, 6, -0.5); ctx.fill();
  circle(ctx, 3, -18 + w, 4.5); fillStroke(ctx, '#FBF3E0'); dot(ctx, 4.5, -18 + w, 2);
  circle(ctx, 13, -17 + w, 4); fillStroke(ctx, '#FBF3E0'); dot(ctx, 14.2, -17 + w, 1.8);
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(9, -10 + w, 3, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.fillStyle = 'rgba(59,42,47,.18)'; circle(ctx, -4, -8, 2.5); ctx.fill(); circle(ctx, -12, -12, 1.8); ctx.fill();
}

function brockenbauch(ctx, t) {
  const b = Math.sin(t * 2.5) * 1.5;
  rr(ctx, -16, -16, 12, 16, 5); fillStroke(ctx, '#7B8A80');
  rr(ctx, 4, -16, 12, 16, 5); fillStroke(ctx, '#7B8A80');
  ctx.translate(0, b);
  // Keule aus Tropfstein
  ctx.save(); ctx.translate(22, -30); ctx.rotate(-0.5);
  ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(-8, -30); ctx.quadraticCurveTo(0, -40, 8, -30); ctx.lineTo(4, 6); ctx.closePath(); fillStroke(ctx, '#A9A39A');
  ctx.restore();
  // Bauch
  ellipse(ctx, 0, -32, 24, 22); fillStroke(ctx, '#8C9A8E');
  ellipse(ctx, 3, -27, 15, 13); fillStroke(ctx, '#B3BDB2');
  // Moos und Steinflecken
  ctx.fillStyle = '#6E8F5E'; ellipse(ctx, -14, -46, 7, 4, -0.4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(59,42,47,.25)'; circle(ctx, -12, -28, 2.5); ctx.fill(); circle(ctx, 14, -40, 2); ctx.fill();
  // Arm
  rr(ctx, 10, -40, 11, 22, 5); fillStroke(ctx, '#8C9A8E');
  // Kopf (klein im Vergleich)
  circle(ctx, 6, -58, 11); fillStroke(ctx, '#8C9A8E');
  ctx.fillStyle = '#FBF3E0'; tri(ctx, 4, -52, 8, -52, 6, -46); ctx.fill(); ctx.stroke(); tri(ctx, 12, -52, 15, -52, 14, -47); ctx.fill(); ctx.stroke();
  dot(ctx, 7, -61, 2); dot(ctx, 13, -61, 2);
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(3, -66); ctx.lineTo(10, -64); ctx.moveTo(12, -64); ctx.lineTo(17, -66); ctx.stroke();
}

function wolf(ctx, t, c = { tail: '#8A939E', leg: '#7D8691', body: '#9AA3AE', light: '#C9CFD6' }) {
  const run = Math.sin(t * 8) * 2;
  ctx.save();
  ctx.translate(-20, -22); ctx.rotate(-0.6 + Math.sin(t * 6) * 0.2);
  ellipse(ctx, -6, 0, 10, 5); fillStroke(ctx, c.tail); ctx.restore();
  for (const [lx, ph] of [[-14, 0], [-6, 1], [6, 0], [13, 1]]) {
    rr(ctx, lx - 2.5, -12 + (ph ? run : -run) * 0.5, 6, 12, 3); fillStroke(ctx, c.leg);
  }
  ellipse(ctx, 0, -19, 21, 11); fillStroke(ctx, c.body);
  ctx.fillStyle = c.light; ellipse(ctx, 2, -14, 12, 4); ctx.fill();
  tri(ctx, 10, -38, 14, -48, 19, -36); fillStroke(ctx, c.body);
  circle(ctx, 17, -29, 10); fillStroke(ctx, c.body);
  tri(ctx, 18, -37, 24, -46, 26, -34); fillStroke(ctx, c.body);
  ellipse(ctx, 27, -25, 7, 4.5); fillStroke(ctx, c.light);
  dot(ctx, 33, -26, 2); dot(ctx, 20, -31, 2);
}

function pilzling(ctx, t) {
  const sq = 1 + Math.sin(t * 4) * 0.04;
  ctx.scale(1, sq);
  rr(ctx, -9, -6, 7, 6, 3); fillStroke(ctx, '#E9D8B8');
  rr(ctx, 2, -6, 7, 6, 3); fillStroke(ctx, '#E9D8B8');
  rr(ctx, -11, -27, 22, 23, 9); fillStroke(ctx, '#F4E7CF');
  ctx.beginPath(); ctx.ellipse(0, -26, 24, 18, 0, Math.PI, 0); ctx.closePath(); fillStroke(ctx, '#E07A5F');
  ctx.fillStyle = '#FBF3E0';
  for (const [dx, dy, r] of [[-12, -32, 4], [2, -38, 5], [13, -30, 3.5]]) { circle(ctx, dx, dy, r); ctx.fill(); }
  dot(ctx, 1, -16, 2.2); dot(ctx, 7, -16, 2.2);
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(4, -11, 2, Math.PI + 0.3, -0.3); ctx.stroke();
}

function skelett(ctx, t) {
  const b = Math.sin(t * 6) * 1;
  ink(ctx, 2.2);
  rr(ctx, -7, -14, 5, 14, 2.5); fillStroke(ctx, '#EDE6D6');
  rr(ctx, 2, -14, 5, 14, 2.5); fillStroke(ctx, '#EDE6D6');
  ctx.translate(0, b);
  rr(ctx, 10, -34, 4, 16, 2); fillStroke(ctx, '#EDE6D6');
  // Schwert
  rr(ctx, 9, -50, 5, 18, 2); fillStroke(ctx, '#B8B0A0');
  rr(ctx, -9, -34, 18, 20, 6); fillStroke(ctx, '#F1ECE0');
  ctx.beginPath(); ctx.moveTo(-6, -28); ctx.lineTo(6, -28); ctx.moveTo(-6, -22); ctx.lineTo(6, -22); ctx.stroke();
  circle(ctx, 1, -46, 12.5); fillStroke(ctx, '#F7F3E9');
  rr(ctx, -3, -38, 11, 6, 2.5); fillStroke(ctx, '#F7F3E9');
  dot(ctx, 3, -47, 3.4); dot(ctx, 10, -47, 3);
  dot(ctx, 3.6, -47.5, 1.2, '#9FE5C8'); dot(ctx, 10.4, -47.5, 1, '#9FE5C8');
}

// ---------- Nebelfriedhof ----------
// Skelett-Grundform mit Varianten: Schild, Bogen, Krone (Boss)
function boneBody(ctx, t, o = {}) {
  const b = Math.sin(t * 6) * 1;
  ink(ctx, 2.2);
  rr(ctx, -7, -14, 5, 14, 2.5); fillStroke(ctx, '#EDE6D6');
  rr(ctx, 2, -14, 5, 14, 2.5); fillStroke(ctx, '#EDE6D6');
  ctx.translate(0, b);
  if (o.cape) { ctx.beginPath(); ctx.moveTo(-9, -34); ctx.quadraticCurveTo(-20, -14, -15, -4); ctx.lineTo(4, -8); ctx.lineTo(8, -34); ctx.closePath(); fillStroke(ctx, '#6C58A8'); }
  rr(ctx, -9, -34, 18, 20, 6); fillStroke(ctx, '#F1ECE0');
  ctx.beginPath(); ctx.moveTo(-6, -28); ctx.lineTo(6, -28); ctx.moveTo(-6, -22); ctx.lineTo(6, -22); ctx.stroke();
  circle(ctx, 1, -46, 12.5); fillStroke(ctx, '#F7F3E9');
  rr(ctx, -3, -38, 11, 6, 2.5); fillStroke(ctx, '#F7F3E9');
  ctx.beginPath(); ctx.moveTo(0, -35); ctx.lineTo(0, -32); ctx.moveTo(3, -35); ctx.lineTo(3, -32); ctx.moveTo(6, -35); ctx.lineTo(6, -32); ctx.stroke();
  dot(ctx, 3, -47, 3.4); dot(ctx, 10, -47, 3);
  const glow = o.eyes || '#9FE5C8';
  dot(ctx, 3.6, -47.5, 1.3, glow); dot(ctx, 10.4, -47.5, 1.1, glow);
}

function klapperskelett(ctx, t) {
  boneBody(ctx, t);
  // rostiges Schwert vorne
  ctx.save(); ctx.translate(12, -26); ctx.rotate(0.5 + Math.sin(t * 3) * 0.1);
  rr(ctx, -2.5, -22, 5, 22, 2); fillStroke(ctx, '#C9B79A'); rr(ctx, -6, -2, 12, 4, 2); fillStroke(ctx, '#8C6A4A'); ctx.restore();
  // Holzschild hinten
  ctx.save(); ctx.translate(-10, -25);
  ellipse(ctx, 0, 0, 8, 10); fillStroke(ctx, '#9C7A58');
  ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-6, -3); ctx.lineTo(6, -3); ctx.moveTo(-6, 3); ctx.lineTo(6, 3); ctx.stroke(); ctx.restore();
}

function skelettBogner(ctx, t) {
  boneBody(ctx, t);
  // Kapuze
  ctx.beginPath(); ctx.arc(1, -47, 14, Math.PI * 0.95, Math.PI * 2.05); ctx.quadraticCurveTo(6, -66, -6, -64); ctx.closePath(); fillStroke(ctx, '#6E6898');
  // Bogen vorne
  ctx.save(); ctx.translate(14, -28);
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(-6, 0, 16, -1.15, 1.15); ctx.stroke();
  ctx.lineWidth = 2.2; ctx.strokeStyle = '#C9B79A'; ctx.beginPath(); ctx.arc(-6, 0, 16, -1.15, 1.15); ctx.stroke();
  const pull = (Math.sin(t * 2.5) * 0.5 + 0.5) * 5;
  ctx.lineWidth = 1.1; ctx.strokeStyle = '#EDE6D6';
  const ex = -6 + Math.cos(1.15) * 16, ey = Math.sin(1.15) * 16;
  ctx.beginPath(); ctx.moveTo(ex, -ey); ctx.lineTo(-pull, 0); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.restore(); ink(ctx, 2.2);
}

function irrlicht(ctx, t) {
  // schwebender Geist mit Flammenschweif, mint leuchtend, halb durchsichtig
  const fy = -44 + Math.sin(t * 2.6) * 5;
  ctx.save(); ctx.translate(0, fy);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  g.addColorStop(0, 'rgba(159,229,200,.7)'); g.addColorStop(1, 'rgba(159,229,200,0)');
  ctx.fillStyle = g; circle(ctx, 0, 0, 30); ctx.fill();
  ctx.globalAlpha *= 0.88;
  ctx.beginPath(); ctx.moveTo(-13, 2);
  ctx.quadraticCurveTo(-14, -16, 0, -17); ctx.quadraticCurveTo(14, -16, 13, 2);
  const w = Math.sin(t * 7) * 3;
  ctx.quadraticCurveTo(8, 10, 2 + w, 9); ctx.quadraticCurveTo(-4, 20 + w, -12 - w, 24); ctx.quadraticCurveTo(-10, 12, -13, 2);
  ctx.closePath(); fillStroke(ctx, '#C8F4E2');
  ctx.globalAlpha /= 0.88;
  dot(ctx, 2, -6, 2.6); dot(ctx, 8.5, -6, 2.3);
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(5.5, -1, 2.2, 0.1, Math.PI - 0.1); ctx.stroke();
  ctx.restore();
}

function grabwichtel(ctx, t) {
  const b = Math.abs(Math.sin(t * 9)) * -2;
  ink(ctx, 2.2);
  rr(ctx, -6, -9, 5, 9, 2); fillStroke(ctx, '#4A4262');
  rr(ctx, 1, -9, 5, 9, 2); fillStroke(ctx, '#4A4262');
  ctx.translate(0, b);
  // Schaufel
  ctx.save(); ctx.translate(-8, -18); ctx.rotate(-0.4);
  rr(ctx, -1.5, -20, 3, 26, 1.5); fillStroke(ctx, '#8C6A4A');
  ctx.beginPath(); ctx.moveTo(-5, 6); ctx.lineTo(5, 6); ctx.lineTo(4, 14); ctx.quadraticCurveTo(0, 17, -4, 14); ctx.closePath(); fillStroke(ctx, '#9AA3AE');
  ctx.restore();
  // Körper (Lumpenmantel)
  ctx.beginPath(); ctx.moveTo(-9, -8); ctx.quadraticCurveTo(-10, -24, 0, -27); ctx.quadraticCurveTo(10, -24, 9, -8); ctx.closePath(); fillStroke(ctx, '#6E7F74');
  // Kopf grau-grün mit großen Ohren
  tri(ctx, -9, -34, -17, -40, -8, -29); fillStroke(ctx, '#A9C2B0');
  circle(ctx, 1, -33, 9); fillStroke(ctx, '#A9C2B0');
  dot(ctx, 3, -34, 2.2, '#9FE5C8'); dot(ctx, 8, -34, 2, '#9FE5C8');
  ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(2, -28.5); ctx.lineTo(8, -28.5); ctx.stroke(); ink(ctx, 2.2);
  // Zipfelmütze
  ctx.beginPath(); ctx.moveTo(-8, -38); ctx.quadraticCurveTo(0, -46, 10, -38); ctx.quadraticCurveTo(2, -52, -10, -54); ctx.closePath(); fillStroke(ctx, '#57527E');
  // Laterne
  ctx.save(); ctx.translate(11, -16 + Math.sin(t * 4) * 1.5);
  const lg = ctx.createRadialGradient(0, 0, 1, 0, 0, 12); lg.addColorStop(0, 'rgba(159,229,200,.8)'); lg.addColorStop(1, 'rgba(159,229,200,0)');
  ctx.fillStyle = lg; circle(ctx, 0, 0, 12); ctx.fill();
  rr(ctx, -3.5, -4, 7, 8, 2); fillStroke(ctx, '#C8F4E2'); ctx.restore();
}

function rasselbein(ctx, t) {
  boneBody(ctx, t, { cape: true, eyes: '#B8A1D9' });
  // Krone
  ctx.beginPath(); ctx.moveTo(-9, -56); ctx.lineTo(-9, -66); ctx.lineTo(-4, -61); ctx.lineTo(1, -69); ctx.lineTo(6, -61); ctx.lineTo(11, -66); ctx.lineTo(11, -56); ctx.closePath(); fillStroke(ctx, '#F2C14E');
  dot(ctx, 1, -60, 1.8, '#9B7FD1');
  // Zepter mit Schädel
  ctx.save(); ctx.translate(14, -26); ctx.rotate(0.2 + Math.sin(t * 2) * 0.08);
  rr(ctx, -1.8, -34, 3.6, 40, 1.8); fillStroke(ctx, '#7A5640');
  circle(ctx, 0, -38, 6); fillStroke(ctx, '#F7F3E9'); dot(ctx, -2, -38.5, 1.4); dot(ctx, 2, -38.5, 1.4);
  const g = ctx.createRadialGradient(0, -38, 1, 0, -38, 14); g.addColorStop(0, 'rgba(184,161,217,.55)'); g.addColorStop(1, 'rgba(184,161,217,0)');
  ctx.fillStyle = g; circle(ctx, 0, -38, 14); ctx.fill();
  ctx.restore();
}

// ---------- Ork-Steppe ----------
const ORK = '#7E9C5B', ORK_LIGHT = '#94B26E';
// Ork-Körper: breiter als Goblins, mit Hauern. o: helm, horns, mask, cape, big
function orkBody(ctx, t, o = {}) {
  const b = Math.sin(t * 4.2) * 1.3;
  rr(ctx, -11, -13, 8, 13, 3); fillStroke(ctx, '#6B4F3A');
  rr(ctx, 3, -13, 8, 13, 3); fillStroke(ctx, '#6B4F3A');
  ctx.translate(0, b);
  if (o.cape) { ctx.beginPath(); ctx.moveTo(-12, -40); ctx.quadraticCurveTo(-24, -20, -20, -8); ctx.lineTo(-6, -12); ctx.closePath(); fillStroke(ctx, '#8C4A3C'); }
  // Rumpf mit Lederrüstung
  rr(ctx, -14, -38, 28, 27, 9); fillStroke(ctx, ORK);
  rr(ctx, -12, -32, 24, 19, 6); fillStroke(ctx, '#8C6A4A');
  ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-12, -24); ctx.lineTo(12, -24); ctx.stroke(); ink(ctx);
  // Schulterplatte
  ellipse(ctx, -9, -36, 8, 5.5, -0.2); fillStroke(ctx, '#8D96A3');
  if (o.collar) for (let i = -3; i <= 1; i++) { circle(ctx, i * 5 - 1, -37, 4.4); fillStroke(ctx, '#B89270'); }
  // Kopf
  circle(ctx, 3, -48, 12.5); fillStroke(ctx, ORK_LIGHT);
  // Unterkiefer mit Hauern
  rr(ctx, -3, -43, 17, 8, 4); fillStroke(ctx, ORK_LIGHT);
  ctx.fillStyle = '#FBF3E0'; tri(ctx, 1, -42, 4.5, -42, 2.6, -49); ctx.fill(); ctx.stroke(); tri(ctx, 9, -42, 12.5, -42, 10.8, -49); ctx.fill(); ctx.stroke();
  // Augen (böse Brauen)
  dot(ctx, 6, -52, 2); dot(ctx, 12.5, -52, 1.8);
  ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(3, -57); ctx.lineTo(8.5, -55); ctx.moveTo(11, -55.5); ctx.lineTo(15, -57.5); ctx.stroke(); ink(ctx);
  // Ohr
  tri(ctx, -8, -52, -17, -56, -8, -45); fillStroke(ctx, ORK_LIGHT);
  if (o.helm) {
    ctx.beginPath(); ctx.arc(2, -56, 12, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); fillStroke(ctx, '#8D96A3');
    rr(ctx, -11, -58, 26, 4, 2); fillStroke(ctx, '#A9B2BE');
  }
  if (o.horns) {
    ctx.beginPath(); ctx.moveTo(-6, -62); ctx.quadraticCurveTo(-17, -66, -15, -80); ctx.quadraticCurveTo(-10, -70, -1, -66); ctx.closePath(); fillStroke(ctx, '#F1ECE0');
    ctx.beginPath(); ctx.moveTo(9, -64); ctx.quadraticCurveTo(19, -70, 16, -84); ctx.quadraticCurveTo(12, -72, 4, -66); ctx.closePath(); fillStroke(ctx, '#F1ECE0');
  }
  if (o.mask) {
    for (const [dx, c] of [[-6, '#E07A5F'], [2, '#F2C14E'], [10, '#7FB069']]) { ellipse(ctx, dx, -65, 3.2, 8, dx * 0.05); fillStroke(ctx, c); }
    rr(ctx, -10, -61, 26, 5, 2.5); fillStroke(ctx, '#F1ECE0');
    dot(ctx, -4, -58.5, 1.2); dot(ctx, 3, -58.5, 1.2); dot(ctx, 10, -58.5, 1.2);
  }
}

function axe(ctx, x, y, rot, size = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(size, size);
  rr(ctx, -2.5, -34, 5, 40, 2.5); fillStroke(ctx, '#7A5640');
  ctx.beginPath(); ctx.moveTo(2, -34); ctx.quadraticCurveTo(16, -36, 15, -22); ctx.quadraticCurveTo(8, -26, 2, -22); ctx.closePath(); fillStroke(ctx, '#C9D1D9');
  ctx.restore();
}

function orkRaufbold(ctx, t) {
  axe(ctx, 17, -24, -0.35 + Math.sin(t * 3) * 0.05);
  orkBody(ctx, t, { helm: true });
  circle(ctx, 15, -25, 4.5); fillStroke(ctx, ORK_LIGHT);
}

function wargReiter(ctx, t) {
  const run = Math.sin(t * 9) * 2.2;
  // Warg (großer brauner Wolf)
  ctx.save(); ctx.translate(-24, -26); ctx.rotate(-0.5 + Math.sin(t * 7) * 0.2); ellipse(ctx, -6, 0, 11, 5); fillStroke(ctx, '#6E4A33'); ctx.restore();
  for (const [lx, ph] of [[-16, 0], [-7, 1], [7, 0], [15, 1]]) { rr(ctx, lx - 3, -14 + (ph ? run : -run) * 0.5, 7, 14, 3); fillStroke(ctx, '#5E3E2B'); }
  ellipse(ctx, 0, -22, 24, 12); fillStroke(ctx, '#7A5238');
  ctx.fillStyle = '#9C7258'; ellipse(ctx, 3, -16, 14, 4); ctx.fill();
  tri(ctx, 14, -42, 17, -52, 22, -40); fillStroke(ctx, '#7A5238');
  circle(ctx, 22, -33, 11); fillStroke(ctx, '#7A5238');
  ellipse(ctx, 32, -28, 8, 5); fillStroke(ctx, '#9C7258');
  ctx.fillStyle = '#FBF3E0'; tri(ctx, 30, -24, 33, -24, 31.5, -20); ctx.fill(); ctx.stroke();
  dot(ctx, 39, -30, 2); dot(ctx, 25, -36, 2.2, '#F2C14E'); dot(ctx, 25.5, -36, 1);
  // kleiner Ork-Reiter mit Speer
  ctx.save(); ctx.translate(-4, -26); ctx.scale(0.74, 0.74);
  rr(ctx, 12, -62, 4, 54, 2); fillStroke(ctx, '#9C7A58');
  tri(ctx, 10, -62, 18, -62, 14, -76); fillStroke(ctx, '#C9D1D9');
  rr(ctx, -12, -36, 24, 22, 8); fillStroke(ctx, ORK);
  circle(ctx, 2, -46, 12); fillStroke(ctx, ORK_LIGHT);
  ctx.fillStyle = '#FBF3E0'; tri(ctx, 4, -40, 7, -40, 5.5, -46); ctx.fill(); ctx.stroke();
  dot(ctx, 5, -49, 2.2); dot(ctx, 11, -49, 2);
  rr(ctx, -10, -60, 24, 6, 3); fillStroke(ctx, '#E07A5F');
  ctx.restore();
}

function orkSchamane(ctx, t) {
  // Totemstab mit Flamme
  rr(ctx, 15, -64, 4.5, 64, 2); fillStroke(ctx, '#7A5640');
  circle(ctx, 17, -66, 6); fillStroke(ctx, '#F1ECE0'); dot(ctx, 15.5, -67, 1.3); dot(ctx, 18.8, -67, 1.3);
  const f = Math.sin(t * 9) * 1.5;
  ctx.fillStyle = '#F39237'; ctx.beginPath(); ctx.moveTo(12, -71); ctx.quadraticCurveTo(17, -86 + f, 22, -71); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#F2C14E'; ctx.beginPath(); ctx.moveTo(14.5, -71); ctx.quadraticCurveTo(17, -79 + f, 19.5, -71); ctx.closePath(); ctx.fill();
  orkBody(ctx, t, { mask: true });
  // Knochenkette
  for (let i = -2; i <= 2; i++) { ellipse(ctx, i * 4.5, -35 + Math.abs(i) * 1.5, 2.2, 1.4); fillStroke(ctx, '#F1ECE0'); }
  circle(ctx, 16, -26, 4.5); fillStroke(ctx, ORK_LIGHT);
}

function steingolem(ctx, t) {
  const b = Math.sin(t * 2) * 1;
  const STONE = '#B08A68', DARK = '#8F6D52';
  rr(ctx, -17, -16, 13, 16, 4); fillStroke(ctx, DARK);
  rr(ctx, 4, -16, 13, 16, 4); fillStroke(ctx, DARK);
  ctx.translate(0, b);
  // Rumpf aus Blöcken
  ctx.beginPath(); ctx.moveTo(-20, -16); ctx.lineTo(-24, -44); ctx.lineTo(-8, -54); ctx.lineTo(14, -52); ctx.lineTo(24, -38); ctx.lineTo(20, -16); ctx.closePath(); fillStroke(ctx, STONE);
  ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-22, -32); ctx.lineTo(-4, -30); ctx.lineTo(4, -40); ctx.moveTo(-4, -30); ctx.lineTo(0, -16); ctx.moveTo(4, -40); ctx.lineTo(22, -30); ctx.stroke(); ink(ctx);
  // leuchtende Rune
  const glow = 0.6 + Math.sin(t * 3) * 0.3;
  ctx.globalAlpha = glow; ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(6, -24); ctx.lineTo(10, -32); ctx.lineTo(14, -24); ctx.moveTo(8, -28); ctx.lineTo(12, -28); ctx.stroke();
  ctx.globalAlpha = 1; ink(ctx);
  // Arme
  rr(ctx, 16, -44, 12, 30, 5); fillStroke(ctx, DARK);
  rr(ctx, 15, -18, 15, 10, 4); fillStroke(ctx, STONE);
  // Kopf: kleiner Block mit Augen
  rr(ctx, -6, -66, 20, 15, 4); fillStroke(ctx, STONE);
  dot(ctx, 4, -59, 2.2, '#F2C14E'); dot(ctx, 10, -59, 2, '#F2C14E');
  // Moosbüschel
  ctx.fillStyle = '#8CA35A'; ellipse(ctx, -12, -50, 6, 3, -0.4); ctx.fill(); ctx.stroke();
}

function grimmzahn(ctx, t) {
  // riesige Doppelaxt hinten
  ctx.save(); ctx.translate(18, -28); ctx.rotate(-0.3 + Math.sin(t * 2.4) * 0.06);
  rr(ctx, -3, -46, 6, 56, 3); fillStroke(ctx, '#6B4F3A');
  ctx.beginPath(); ctx.moveTo(3, -46); ctx.quadraticCurveTo(22, -50, 20, -30); ctx.quadraticCurveTo(10, -34, 3, -30); ctx.closePath(); fillStroke(ctx, '#C9D1D9');
  ctx.beginPath(); ctx.moveTo(-3, -46); ctx.quadraticCurveTo(-22, -50, -20, -30); ctx.quadraticCurveTo(-10, -34, -3, -30); ctx.closePath(); fillStroke(ctx, '#C9D1D9');
  ctx.restore();
  orkBody(ctx, t, { helm: true, horns: true, cape: true, collar: true });
  // Narbe
  ctx.strokeStyle = '#5E7A44'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(10, -58); ctx.lineTo(14, -48); ctx.stroke(); ink(ctx);
  circle(ctx, 16, -25, 5); fillStroke(ctx, ORK_LIGHT);
}

// ---------- Frostgipfel ----------
const ICE = '#BFE6F5', ICE_D = '#8ECAE6';

function eiskobold(ctx, t) {
  const b = Math.abs(Math.sin(t * 7)) * -2;
  ctx.translate(0, b);
  rr(ctx, -8, -10, 6, 10, 3); fillStroke(ctx, '#6FA3C4');
  rr(ctx, 2, -10, 6, 10, 3); fillStroke(ctx, '#6FA3C4');
  // Eisspeer hinten
  ctx.save(); ctx.translate(12, -20); ctx.rotate(0.15 + Math.sin(t * 3) * 0.08);
  rr(ctx, -1.5, -26, 3, 34, 1.5); fillStroke(ctx, '#6B4F3A');
  tri(ctx, -4, -26, 4, -26, 0, -40); fillStroke(ctx, ICE);
  ctx.restore();
  ellipse(ctx, 0, -20, 11, 12); fillStroke(ctx, '#9FD3EA');
  ctx.fillStyle = '#D6EEF8'; ellipse(ctx, 2, -17, 6, 7); ctx.fill();
  // Kopf mit spitzen Ohren und Frosthaar
  tri(ctx, -10, -40, -20, -48, -7, -34); fillStroke(ctx, '#9FD3EA');
  tri(ctx, 13, -40, 22, -48, 9, -34); fillStroke(ctx, '#9FD3EA');
  circle(ctx, 2, -38, 11); fillStroke(ctx, '#9FD3EA');
  ctx.fillStyle = '#FFFFFF';
  for (const [x0, h] of [[-6, 8], [-1, 11], [4, 9], [9, 7]]) { tri(ctx, x0 - 3, -46, x0 + 3, -46, x0, -46 - h); ctx.fill(); ctx.stroke(); }
  dot(ctx, 5, -39, 2.2); dot(ctx, 11, -39, 2);
  ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(4, -32); ctx.lineTo(7, -33.5); ctx.lineTo(10, -32); ctx.stroke(); ink(ctx);
  circle(ctx, 11, -20, 3.4); fillStroke(ctx, '#9FD3EA');
}

function frostwolf(ctx, t) {
  wolf(ctx, t, { tail: '#D6EEF8', leg: '#B7D3E3', body: '#E6F3FA', light: '#FFFFFF' });
  // Eiszapfen am Rücken
  ctx.fillStyle = ICE;
  for (const [x0, h] of [[-12, 7], [-5, 9], [2, 7]]) { tri(ctx, x0 - 3, -28, x0 + 3, -28, x0, -28 - h); ctx.fill(); ctx.stroke(); }
  dot(ctx, 20, -31, 2, '#3B7FA8');
}

function yeti(ctx, t) {
  const sw = Math.sin(t * 2.2) * 0.08;
  rr(ctx, -15, -14, 12, 14, 5); fillStroke(ctx, '#E9F2F7');
  rr(ctx, 4, -14, 12, 14, 5); fillStroke(ctx, '#E9F2F7');
  // hinterer Arm
  ctx.save(); ctx.translate(-16, -42); ctx.rotate(0.25 - sw);
  rr(ctx, -6, 0, 12, 34, 6); fillStroke(ctx, '#DCE9F0'); ctx.restore();
  // Körper mit Fellzacken
  ctx.beginPath(); ctx.moveTo(-22, -12);
  for (let i = 0; i <= 8; i++) { const a = Math.PI + i * Math.PI / 8; ctx.lineTo(Math.cos(a) * 23 + (i % 2 ? 0 : Math.cos(a) * 3), -34 + Math.sin(a) * 26 * (i % 2 ? 1 : 1.08)); }
  ctx.lineTo(22, -12); ctx.closePath(); fillStroke(ctx, '#F4F9FC');
  ctx.fillStyle = '#BFD7E6'; ellipse(ctx, 4, -26, 11, 10); ctx.fill();
  // Gesicht
  ellipse(ctx, 10, -52, 10, 9); fillStroke(ctx, '#8EB4CC');
  dot(ctx, 9, -55, 2); dot(ctx, 16, -55, 2);
  ctx.fillStyle = '#FFFFFF'; tri(ctx, 9, -48, 12, -48, 10.5, -45); ctx.fill(); tri(ctx, 14, -48, 17, -48, 15.5, -45); ctx.fill();
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, -48); ctx.lineTo(18, -48); ctx.stroke(); ink(ctx);
  // vorderer Arm mit Faust
  ctx.save(); ctx.translate(16, -42); ctx.rotate(-0.25 + sw);
  rr(ctx, -6, 0, 12, 30, 6); fillStroke(ctx, '#F4F9FC');
  circle(ctx, 0, 32, 7); fillStroke(ctx, '#8EB4CC'); ctx.restore();
}

function frostgeist(ctx, t) {
  const fy = -46 + Math.sin(t * 2.4) * 5;
  ctx.save(); ctx.translate(0, fy);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  g.addColorStop(0, 'rgba(191,230,245,.75)'); g.addColorStop(1, 'rgba(191,230,245,0)');
  ctx.fillStyle = g; circle(ctx, 0, 0, 30); ctx.fill();
  ctx.globalAlpha *= 0.9;
  ctx.beginPath(); ctx.moveTo(-13, 2);
  ctx.quadraticCurveTo(-14, -16, 0, -17); ctx.quadraticCurveTo(14, -16, 13, 2);
  const w = Math.sin(t * 6) * 3;
  ctx.quadraticCurveTo(8, 10, 2 + w, 9); ctx.quadraticCurveTo(-4, 20 + w, -12 - w, 24); ctx.quadraticCurveTo(-10, 12, -13, 2);
  ctx.closePath(); fillStroke(ctx, '#E6F6FC');
  ctx.globalAlpha /= 0.9;
  // Eiskrone
  ctx.fillStyle = ICE;
  for (const [x0, h] of [[-7, 6], [0, 9], [7, 6]]) { tri(ctx, x0 - 3, -15, x0 + 3, -15, x0, -15 - h); ctx.fill(); ctx.stroke(); }
  dot(ctx, 2, -6, 2.6, '#3B7FA8'); dot(ctx, 8.5, -6, 2.3, '#3B7FA8');
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(5.5, 0, 2.2, Math.PI + 0.3, -0.3); ctx.stroke();
  ctx.restore();
}

// Glitzerkralle, die Frostwyrm: langer Hals, Kristallzacken, Flügel
function glitzerkralle(ctx, t) {
  const breath = Math.sin(t * 1.8);
  const wing = Math.sin(t * 2.2) * 0.12;
  // Schwanz
  ctx.beginPath(); ctx.moveTo(-18, -20); ctx.quadraticCurveTo(-42, -16, -48, -32 + breath * 2); ctx.quadraticCurveTo(-40, -22, -16, -12); ctx.closePath(); fillStroke(ctx, '#A8D8EE');
  tri(ctx, -48, -32 + breath * 2, -56, -40, -44, -38); fillStroke(ctx, ICE);
  // hinterer Flügel
  ctx.save(); ctx.translate(-6, -44); ctx.rotate(-0.25 + wing);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-26, -34); ctx.quadraticCurveTo(-20, -22, -30, -18); ctx.quadraticCurveTo(-18, -14, -24, -6); ctx.quadraticCurveTo(-12, -6, -10, 4); ctx.closePath(); fillStroke(ctx, '#7FB6D4');
  ctx.restore();
  // Beine
  rr(ctx, -16, -16, 10, 16, 4); fillStroke(ctx, '#8FC6E0');
  rr(ctx, 6, -16, 10, 16, 4); fillStroke(ctx, '#8FC6E0');
  ctx.fillStyle = '#FFFFFF'; for (const fx of [-14, -10, 8, 12]) { tri(ctx, fx, 0, fx + 3, 0, fx + 4, 3); ctx.fill(); }
  // Körper
  ellipse(ctx, 0, -28, 24, 17); fillStroke(ctx, '#A8D8EE');
  ctx.fillStyle = '#E6F6FC'; ellipse(ctx, 6, -22, 14, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(59,42,47,.35)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-2 + i * 5, -16); ctx.lineTo(0 + i * 5, -29); ctx.stroke(); }
  ink(ctx);
  // Hals
  ctx.beginPath(); ctx.moveTo(8, -40); ctx.quadraticCurveTo(20, -54, 18, -68 + breath); ctx.lineTo(30, -66 + breath); ctx.quadraticCurveTo(30, -48, 20, -30); ctx.closePath(); fillStroke(ctx, '#A8D8EE');
  // Rückenkristalle
  ctx.fillStyle = ICE;
  for (const [x0, y0, h] of [[-14, -42, 9], [-5, -45, 11], [4, -44, 9], [14, -56, 8], [17, -66, 7]]) { tri(ctx, x0 - 3.5, y0, x0 + 3.5, y0, x0 - 1, y0 - h); ctx.fill(); ctx.stroke(); }
  // Kopf
  ctx.save(); ctx.translate(26, -72 + breath);
  ellipse(ctx, 0, 0, 13, 9); fillStroke(ctx, '#A8D8EE');
  rr(ctx, 6, -2, 16, 9, 4); fillStroke(ctx, '#A8D8EE');
  ctx.beginPath(); ctx.moveTo(-6, -6); ctx.quadraticCurveTo(-14, -16, -20, -14); ctx.quadraticCurveTo(-12, -10, -8, -2); ctx.closePath(); fillStroke(ctx, '#E6F6FC');
  dot(ctx, 5, -2, 2.6, '#3B7FA8'); ctx.fillStyle = '#FFFFFF'; circle(ctx, 5.8, -2.8, 0.9); ctx.fill();
  dot(ctx, 19, 0, 1.2);
  ctx.fillStyle = '#FFFFFF'; tri(ctx, 12, 7, 15, 7, 13.5, 10); ctx.fill(); tri(ctx, 17, 7, 20, 7, 18.5, 10); ctx.fill();
  ctx.restore();
  // vorderer Flügel
  ctx.save(); ctx.translate(-2, -42); ctx.rotate(-0.1 - wing);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-18, -40); ctx.quadraticCurveTo(-12, -26, -24, -22); ctx.quadraticCurveTo(-10, -18, -18, -8); ctx.quadraticCurveTo(-6, -8, -6, 4); ctx.closePath(); fillStroke(ctx, '#BFE6F5');
  ctx.strokeStyle = 'rgba(59,42,47,.4)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-24, -22); ctx.moveTo(0, 0); ctx.lineTo(-18, -8); ctx.stroke(); ink(ctx);
  ctx.restore();
  // Glitzer
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; const r = 0.5 + 0.5 * Math.sin(t * 5 + i * 2); star(ctx, -10 + i * 12, -34 + Math.sin(a) * 4, 2.5 * r + 0.5); ctx.fill(); }
}

// ---------- Glutschlund ----------
const LAVA = '#F39237', LAVA_L = '#FFD166', BASALT = '#4A3B3F', BASALT_L = '#6B5A5C';
// kleine flackernde Flamme (Spitze nach oben)
function flame(ctx, x, y, h, t, k = 0) {
  const w = Math.sin(t * 9 + k) * 2;
  ctx.beginPath(); ctx.moveTo(x - h * 0.35, y); ctx.quadraticCurveTo(x - h * 0.4, y - h * 0.6, x + w, y - h);
  ctx.quadraticCurveTo(x + h * 0.4, y - h * 0.6, x + h * 0.35, y); ctx.closePath(); fillStroke(ctx, LAVA);
  ctx.fillStyle = LAVA_L; ctx.beginPath(); ctx.moveTo(x - h * 0.15, y); ctx.quadraticCurveTo(x, y - h * 0.5, x + w * 0.5, y - h * 0.6); ctx.quadraticCurveTo(x + h * 0.15, y - h * 0.3, x + h * 0.15, y); ctx.fill();
}

function glutsalamander(ctx, t) {
  const sw = Math.sin(t * 6) * 0.15;
  // Schwanz mit Flamme
  ctx.save(); ctx.translate(-14, -12); ctx.rotate(sw);
  ctx.beginPath(); ctx.moveTo(0, -5); ctx.quadraticCurveTo(-16, -6, -24, -16); ctx.quadraticCurveTo(-14, -2, 0, 5); ctx.closePath(); fillStroke(ctx, '#D9573B');
  flame(ctx, -24, -14, 12, t);
  ctx.restore();
  // Beine
  for (const [x0, k] of [[-12, 0], [-4, 1], [6, 2], [14, 3]]) { const st = Math.sin(t * 8 + k * 1.6) * 2; rr(ctx, x0 - 2.5, -9 + st * 0.3, 5, 9, 2); fillStroke(ctx, '#B8452F'); }
  // Körper
  ellipse(ctx, 0, -14, 20, 8); fillStroke(ctx, '#E0633F');
  ctx.fillStyle = LAVA_L; for (const [x0, y0, r] of [[-10, -17, 2.4], [-2, -19, 2], [6, -17, 2.4]]) { circle(ctx, x0, y0, r); ctx.fill(); }
  ctx.fillStyle = '#F7A072'; ellipse(ctx, 2, -9, 14, 3); ctx.fill();
  // Kopf
  ellipse(ctx, 22, -18, 9, 6.5); fillStroke(ctx, '#E0633F');
  dot(ctx, 24, -21, 2.2); ctx.fillStyle = '#FFFFFF'; circle(ctx, 24.7, -21.8, 0.8); ctx.fill();
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(23, -15); ctx.quadraticCurveTo(27, -14, 30, -16); ctx.stroke(); ink(ctx);
  // Funken
  ctx.fillStyle = LAVA_L; for (let i = 0; i < 2; i++) { const y0 = -24 - ((t * 20 + i * 9) % 18); circle(ctx, -6 + i * 10, y0, 1.4); ctx.fill(); }
}

function feuerkobold(ctx, t) {
  const b = Math.abs(Math.sin(t * 7)) * -2;
  ctx.translate(0, b);
  rr(ctx, -8, -10, 6, 10, 3); fillStroke(ctx, '#8C3B2E');
  rr(ctx, 2, -10, 6, 10, 3); fillStroke(ctx, '#8C3B2E');
  ellipse(ctx, 0, -20, 11, 12); fillStroke(ctx, '#D9573B');
  ctx.fillStyle = '#F7A072'; ellipse(ctx, 2, -17, 6, 7); ctx.fill();
  // Ohren + Kopf
  tri(ctx, -10, -40, -20, -46, -7, -34); fillStroke(ctx, '#D9573B');
  tri(ctx, 13, -40, 22, -46, 9, -34); fillStroke(ctx, '#D9573B');
  circle(ctx, 2, -38, 11); fillStroke(ctx, '#D9573B');
  // Flammenhaar
  flame(ctx, -4, -46, 12, t, 0); flame(ctx, 3, -47, 15, t, 1.5); flame(ctx, 9, -46, 10, t, 3);
  dot(ctx, 5, -39, 2.2, '#FFD166'); dot(ctx, 11, -39, 2, '#FFD166');
  ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(4, -32); ctx.quadraticCurveTo(7, -30, 10, -32); ctx.stroke(); ink(ctx);
  // Hand mit Feuerball
  circle(ctx, 13, -22, 3.4); fillStroke(ctx, '#D9573B');
  const g = ctx.createRadialGradient(17, -28, 1, 17, -28, 9); g.addColorStop(0, '#FFF3B0'); g.addColorStop(0.5, LAVA); g.addColorStop(1, 'rgba(243,146,55,0)');
  ctx.fillStyle = g; circle(ctx, 17, -28, 9 + Math.sin(t * 8)); ctx.fill();
}

function lavagolem(ctx, t) {
  const sw = Math.sin(t * 1.8) * 0.06;
  rr(ctx, -17, -14, 13, 14, 4); fillStroke(ctx, BASALT);
  rr(ctx, 4, -14, 13, 14, 4); fillStroke(ctx, BASALT);
  ctx.save(); ctx.translate(-20, -46); ctx.rotate(0.2 - sw); rr(ctx, -7, 0, 14, 30, 5); fillStroke(ctx, BASALT_L); ctx.restore();
  // Rumpf aus Brocken
  ctx.beginPath(); ctx.moveTo(-22, -12); ctx.lineTo(-25, -40); ctx.lineTo(-12, -54); ctx.lineTo(10, -56); ctx.lineTo(24, -42); ctx.lineTo(21, -12); ctx.closePath(); fillStroke(ctx, BASALT_L);
  // glühende Risse
  const glow = 0.7 + Math.sin(t * 3) * 0.3;
  ctx.save(); ctx.strokeStyle = `rgba(255,170,60,${glow})`; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14, -46); ctx.lineTo(-6, -36); ctx.lineTo(-10, -24); ctx.moveTo(-6, -36); ctx.lineTo(6, -32); ctx.lineTo(12, -20); ctx.moveTo(6, -32); ctx.lineTo(14, -44); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = `rgba(255,209,102,${glow})`; circle(ctx, 0, -28, 5); ctx.fill();
  // Kopf
  rr(ctx, 2, -68, 18, 14, 4); fillStroke(ctx, BASALT);
  dot(ctx, 10, -62, 2.4, LAVA_L); dot(ctx, 16, -62, 2.2, LAVA_L);
  // vorderer Arm mit Magmafaust
  ctx.save(); ctx.translate(20, -46); ctx.rotate(-0.2 + sw); rr(ctx, -7, 0, 14, 28, 5); fillStroke(ctx, BASALT_L);
  circle(ctx, 0, 30, 8); fillStroke(ctx, '#C4472F'); ctx.fillStyle = LAVA_L; circle(ctx, 0, 30, 3.5); ctx.fill(); ctx.restore();
}

function aschegeist(ctx, t) {
  const fy = -46 + Math.sin(t * 2.4) * 5;
  ctx.save(); ctx.translate(0, fy);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  g.addColorStop(0, 'rgba(243,146,55,.45)'); g.addColorStop(1, 'rgba(243,146,55,0)');
  ctx.fillStyle = g; circle(ctx, 0, 0, 30); ctx.fill();
  ctx.globalAlpha *= 0.92;
  ctx.beginPath(); ctx.moveTo(-13, 2);
  ctx.quadraticCurveTo(-14, -16, 0, -17); ctx.quadraticCurveTo(14, -16, 13, 2);
  const w = Math.sin(t * 6) * 3;
  ctx.quadraticCurveTo(8, 10, 2 + w, 9); ctx.quadraticCurveTo(-4, 20 + w, -12 - w, 24); ctx.quadraticCurveTo(-10, 12, -13, 2);
  ctx.closePath(); fillStroke(ctx, '#A49A99');
  ctx.globalAlpha /= 0.92;
  // Glutpunkte im Rauch
  ctx.fillStyle = LAVA_L; for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2; circle(ctx, -6 + i * 5 + Math.sin(a) * 2, 4 + Math.cos(a) * 3, 1.3); ctx.fill(); }
  dot(ctx, 2, -6, 2.6, '#F39237'); dot(ctx, 8.5, -6, 2.3, '#F39237');
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(5.5, 1, 2.2, Math.PI + 0.3, -0.3); ctx.stroke();
  ctx.restore();
}

// Glutmaul, der Lavariese: Basalt-Körper, Lava-Bauch, Hörner, glühendes Maul
function glutmaul(ctx, t) {
  const sw = Math.sin(t * 1.6) * 0.07, glow = 0.75 + Math.sin(t * 2.5) * 0.25;
  rr(ctx, -20, -16, 15, 16, 5); fillStroke(ctx, BASALT);
  rr(ctx, 5, -16, 15, 16, 5); fillStroke(ctx, BASALT);
  ctx.save(); ctx.translate(-24, -58); ctx.rotate(0.25 - sw); rr(ctx, -8, 0, 16, 38, 6); fillStroke(ctx, BASALT_L);
  circle(ctx, 0, 40, 9); fillStroke(ctx, BASALT); ctx.restore();
  // Körper
  ctx.beginPath(); ctx.moveTo(-26, -14); ctx.quadraticCurveTo(-34, -50, -14, -66); ctx.quadraticCurveTo(8, -74, 24, -60); ctx.quadraticCurveTo(34, -40, 24, -14); ctx.closePath(); fillStroke(ctx, BASALT_L);
  // Lava-Bauch
  const g = ctx.createRadialGradient(2, -32, 2, 2, -32, 18); g.addColorStop(0, '#FFF3B0'); g.addColorStop(0.5, LAVA); g.addColorStop(1, '#C4472F');
  ctx.fillStyle = g; ctx.globalAlpha *= glow; ellipse(ctx, 2, -32, 15, 16); ctx.fill(); ctx.globalAlpha /= glow; ellipse(ctx, 2, -32, 15, 16); ctx.stroke();
  // Basaltplatten
  ctx.fillStyle = BASALT;
  for (const [x0, y0] of [[-18, -52], [-8, -62], [6, -64], [18, -54]]) { rr(ctx, x0 - 5, y0 - 4, 10, 8, 2); ctx.fill(); ctx.stroke(); }
  // Kopf
  ctx.save(); ctx.translate(8, -78);
  rr(ctx, -12, -10, 24, 20, 7); fillStroke(ctx, BASALT_L);
  tri(ctx, -10, -8, -18, -24, -4, -10); fillStroke(ctx, '#2E2427');
  tri(ctx, 8, -9, 16, -26, 12, -6); fillStroke(ctx, '#2E2427');
  dot(ctx, 0, -2, 2.6, LAVA_L); dot(ctx, 7, -2, 2.4, LAVA_L);
  ctx.fillStyle = `rgba(243,146,55,${glow})`; rr(ctx, -4, 3, 14, 5, 2); ctx.fill(); ctx.stroke();
  ctx.restore();
  flame(ctx, -6, -86, 10, t, 0); flame(ctx, 14, -88, 8, t, 2);
  // vorderer Arm
  ctx.save(); ctx.translate(24, -58); ctx.rotate(-0.25 + sw); rr(ctx, -8, 0, 16, 36, 6); fillStroke(ctx, BASALT_L);
  circle(ctx, 0, 38, 9); fillStroke(ctx, '#C4472F'); ctx.fillStyle = LAVA_L; circle(ctx, 0, 38, 4); ctx.fill(); ctx.restore();
}
