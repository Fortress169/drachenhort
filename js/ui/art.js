// Bild-Grafik (KI-Sprites aus tools/sprites.py). Solange ein Bild noch lädt, wird es einfach nicht gezeichnet.
import { ART_SPRITES, ART_BACKS } from '../config/art.js';

const BASE = './assets/';
// Platzhalter, bis eigene Bilder da sind: Gegner leiht sich ein vorhandenes Bild (pose: Posen-Umbenennung)
const ALIAS = {};
for (const [id, a] of Object.entries(ALIAS)) if (!ART_SPRITES[id] && ART_SPRITES[a.src]) {
  const m = ART_SPRITES[a.src], back = Object.fromEntries(Object.entries(a.pose || {}).map(([k, v]) => [v, k]));
  ART_SPRITES[id] = { ...m, src: a.src, poses: m.poses.map((p) => back[p] || p) };
}
const imgs = {}, flash = {};
let readyT = 0;

function load(id) {
  if (imgs[id] !== undefined) return imgs[id];
  const im = new Image();
  imgs[id] = null;
  im.onload = () => { imgs[id] = im; flash[id] = whiteCopy(im); clearTimeout(readyT); readyT = setTimeout(() => dispatchEvent(new Event('art-ready')), 150); };
  im.src = BASE + (ART_SPRITES[id] ? 'sprites/' + (ART_SPRITES[id].src || id) + '.png' : 'bg/' + id + '.jpg');
  return null;
}
// weiße Silhouette für den Treffer-Blitz
function whiteCopy(im) {
  const m = ART_SPRITES[im.src.split('/').pop().replace('.png', '')];
  if (!m || !m.poses.includes('getroffen')) return null;
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, c.width, c.height);
  return c;
}
export function preloadArt() { for (const id of [...Object.keys(ART_SPRITES), ...Object.keys(ART_BACKS)]) load(id); }

// Ereignis-Ding: in welchem Sammelblatt (id beginnt mit „dinge-“) steckt diese Pose?
const PROP_SHEET = {};
for (const [id, m] of Object.entries(ART_SPRITES)) if (id.startsWith('dinge-')) for (const p of m.poses) PROP_SHEET[p] = id;
export const propArt = (kind) => { const id = PROP_SHEET[kind]; return id && hasArt(id) ? id : null; };
export const hasArt = (id) => !!ART_SPRITES[id] && !!load(id);
// Umriss einer Pose in Spiel-Einheiten relativ zum Fußpunkt: { l, t, r, b }
export function artBox(id, pose = 'ruhe') {
  const m = ART_SPRITES[id]; if (!m) return null;
  const b = m.box[Math.max(0, m.poses.indexOf(pose))], s = m.scale;
  return { l: b[0] * s, t: b[1] * s, r: b[2] * s, b: b[3] * s };
}
export const artHeight = (id) => ART_SPRITES[id] ? ART_SPRITES[id].ay * ART_SPRITES[id].scale : 0;

// Figur an Fußpunkt (x, y) zeichnen. pose: Name aus ART_SPRITES[id].poses, sonst 'ruhe'.
// o: { t, breathe, alpha, white (0–1 Blitz), lean }
export function drawArt(ctx, id, pose, x, y, o = {}) {
  const m = ART_SPRITES[id], im = load(id);
  if (!m || !im) return false;
  const i = Math.max(0, m.poses.indexOf(pose));
  const s = m.scale, t = o.t || 0;
  const br = pose === 'boden' || o.breathe === false ? 0 : Math.sin(t * 2.6) * 0.018;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (1 - br * 0.5), s * (1 + br));
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, i * m.cw, 0, m.cw, m.ch, -m.ax, -m.ay, m.cw, m.ch);
  if (o.white > 0 && flash[id]) {
    ctx.globalAlpha *= Math.min(1, o.white);
    ctx.drawImage(flash[id], i * m.cw, 0, m.cw, m.ch, -m.ax, -m.ay, m.cw, m.ch);
  }
  ctx.restore();
  return true;
}

// Hintergrund als Bild: Bodenlinie des Bildes liegt auf G. Gibt false zurück, wenn es keins gibt.
function backFit(m, W, H, G) {
  const gy = m.h * m.ground;
  const s = Math.max(W / m.w, G / gy, H / m.h);
  const w = m.w * s, h = m.h * s;
  let y = G - gy * s;
  if (y + h < H) y = H - h;          // Bild muss bis unten reichen → Bodenlinie rutscht nach unten
  y = Math.min(0, y);
  return { s, w, h, y, ground: y + gy * s };
}
export function drawBackArt(ctx, id, W, H, G) {
  const m = ART_BACKS[id];
  if (!m) return false;
  const im = load(id);
  if (!im) return false;
  const f = backFit(m, W, H, G);
  ctx.drawImage(im, (W - f.w) / 2, f.y, f.w, f.h);
  return true;
}
// Wo liegt die Bodenlinie des Bildes wirklich (bei hohen Szenen tiefer als gewünscht)? null = kein Bild
export function backGroundY(id, W, H, G) {
  const m = ART_BACKS[id];
  return m ? backFit(m, W, H, G).ground : null;
}
// Hintergrundbild frei platziert (Dorf, Weltkarte). Gibt false zurück, solange es lädt.
export function drawImageArt(ctx, id, x, y, w, h) {
  const im = ART_BACKS[id] && load(id);
  if (!im) return false;
  ctx.drawImage(im, x, y, w, h);
  return true;
}

// Kleines Vorschaubild einer Pose als <canvas> (z. B. Ereignis-Ding in der Karte). null, solange es lädt.
export function artThumb(id, pose, size = 72) {
  const m = ART_SPRITES[id], im = m && load(id);
  if (!im) return null;
  const b = m.box[Math.max(0, m.poses.indexOf(pose))];
  const w = b[2] - b[0], hh = b[3] - b[1], k = size / Math.max(w, hh) * 0.92, d = Math.min(2, devicePixelRatio || 1);
  const c = document.createElement('canvas'); c.width = c.height = Math.round(size * d);
  c.style.width = c.style.height = size + 'px'; c.className = 'art-thumb';
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.scale(d * k, d * k); g.translate(size / 2 / k - (b[0] + w / 2), size / 2 / k - (b[1] + hh / 2));
  g.drawImage(im, Math.max(0, m.poses.indexOf(pose)) * m.cw, 0, m.cw, m.ch, -m.ax, -m.ay, m.cw, m.ch);
  return c;
}
