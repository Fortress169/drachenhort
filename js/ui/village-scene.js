// Dorfszene aus KI-Bildern: Hintergrund je Epoche (dorf1 Dorf, dorf2 Stadt, dorf3 Burg),
// Gebäude mit 4 Ausbaustufen (haus-*), Bauplätze (bauplatz). Reine Darstellung.
import { ART_BACKS } from '../config/art.js';
import { drawArt, drawImageArt, artBox } from './art.js';
import { circle } from './sprites.js';

// Rasenflächen im Hintergrundbild (Anteil von Bildbreite/-höhe): x = Mitte, y = Fußpunkt des Gebäudes
export const SPOTS = {
  tempel:   { x: 0.285, y: 0.45 },
  taverne:  { x: 0.725, y: 0.365 },
  plot0:    { x: 0.27, y: 0.645 },
  plot1:    { x: 0.735, y: 0.55 },
  kraeuter: { x: 0.26, y: 0.85 },
  truhe:    { x: 0.745, y: 0.92 },
};
const HOUSE_W = 0.3;   // größte Ausbaustufe so breit wie (Anteil der Bildbreite)
const BACK = (epoch) => 'dorf' + Math.min(3, epoch + 1);
const SIZE = () => ART_BACKS.dorf1 || { w: 1125, h: 2000 };

// Bildstufe: Grundgebäude 1 → s1, 2 → s2, 3–4 → s3, 5 → s4; Schmiede/Turm (bis Stufe 3) ohne Baustelle
const SPECIAL = { schmiede: 1, turm: 1 };
export const stageOf = (k, lvl) => SPECIAL[k] ? 's' + Math.min(3, Math.max(1, lvl)) : 's' + (lvl >= 5 ? 4 : lvl >= 3 ? 3 : lvl >= 2 ? 2 : 1);

// Hintergrund zeichnen. focus (optional): { x, y, w, at } = Bildpunkt (Anteil) bei Höhe at·H, sichtbare Breite w (Anteil).
// Ohne focus füllt das Bild die Fläche (cover). Gibt die Abbildung { s, ox, oy } zurück.
export function drawVillageBack(ctx, W, H, epoch, focus) {
  const { w: iw, h: ih } = SIZE();
  let s, ox, oy;
  if (focus) { s = W / (iw * focus.w); ox = W / 2 - focus.x * iw * s; oy = H * focus.at - focus.y * ih * s; }
  else { s = Math.max(W / iw, H / ih); ox = (W - iw * s) / 2; oy = (H - ih * s) / 2; }
  ctx.fillStyle = '#8FBF6A'; ctx.fillRect(0, 0, W, H);
  drawImageArt(ctx, BACK(epoch), ox, oy, iw * s, ih * s);
  return { s, ox, oy, iw, ih };
}
export const spotXY = (L, k) => [L.ox + SPOTS[k].x * L.iw * L.s, L.oy + SPOTS[k].y * L.ih * L.s];

// Bild-Gebäude mit gemeinsamem Maßstab aller Stufen (größte Stufe passt in maxW × maxH), Fußpunkt-Mitte bei (x, y)
function fit(id) {
  let w = 0, h = 0;
  for (const p of ['s1', 's2', 's3', 's4', 'bau', 'gesperrt', 'frei']) { const b = artBox(id, p); if (b) { w = Math.max(w, b.r - b.l); h = Math.max(h, -b.t); } }
  return { w: w || 1, h: h || 1 };
}
function place(ctx, id, pose, x, y, k) {
  const b = artBox(id, pose); if (!b) return;
  ctx.save(); ctx.translate(x - ((b.l + b.r) / 2) * k, y - b.b * k * 0.5); ctx.scale(k, k);
  drawArt(ctx, id, pose, 0, 0, { breathe: false });
  ctx.restore();
}
// Gebäude k (oder 'plot') zeichnen. Gibt die Oberkante zurück.
export function drawHouse(ctx, k, lvl, x, y, maxW, maxH, t, o = {}) {
  const id = k === 'plot' ? 'bauplatz' : 'haus-' + k, pose = k === 'plot' ? (o.locked ? 'gesperrt' : 'frei') : stageOf(k, lvl);
  const f = fit(id), sc = Math.min(maxW / f.w, maxH / f.h) * (k === 'plot' ? 0.8 : 1);
  ctx.fillStyle = 'rgba(40,52,30,.22)'; ctx.beginPath(); ctx.ellipse(x, y - 2, f.w * sc * 0.42, f.w * sc * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  place(ctx, id, pose, x, y, sc);
  const b = artBox(id, pose), top = y + (b ? b.t * sc : -maxH * 0.6);
  // kleine Lebenszeichen
  if (k === 'truhe' && o.full) sparkle(ctx, t, x, y - (y - top) * 0.45, (y - top) * 0.5, '255,226,120');
  if (k === 'tempel' && o.freeHeal) { const g = 0.5 + Math.sin(t * 3) * 0.25; ctx.fillStyle = `rgba(255,236,160,${0.35 * g})`; circle(ctx, x, top + (y - top) * 0.35, (y - top) * 0.45); ctx.fill(); sparkle(ctx, t, x, top + (y - top) * 0.4, (y - top) * 0.5, '255,246,200'); }
  if (k === 'plot' && o.ready) { const g = 0.5 + Math.sin(t * 3) * 0.5; ctx.fillStyle = `rgba(255,236,150,${0.28 * g})`; circle(ctx, x, y - f.h * sc * 0.35, f.w * sc * 0.4); ctx.fill(); }
  return top;
}
function sparkle(ctx, t, x, y, r, rgb) {
  for (let i = 0; i < 5; i++) {
    const k = (t * 0.7 + i / 5) % 1, a = i * 2.4;
    ctx.fillStyle = `rgba(${rgb},${1 - k})`;
    circle(ctx, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.3 - k * r * 0.6, 2 + (1 - k) * 1.5); ctx.fill();
  }
}

// Deko ohne Funktion (Anteil von Bildbreite/-höhe, w = Breite)
const DECOR = [{ id: 'bauplatz', pose: 'brunnen', x: 0.6, y: 0.775, w: 0.15, maxEpoch: 1 }]; // Burg-Bild hat schon einen Brunnen
function drawDecor(ctx, L, d, t) {
  const b = artBox(d.id, d.pose); if (!b) return;
  const x = L.ox + d.x * L.iw * L.s, y = L.oy + d.y * L.ih * L.s, k = (d.w * L.iw * L.s) / (b.r - b.l);
  ctx.fillStyle = 'rgba(40,52,30,.22)'; ctx.beginPath(); ctx.ellipse(x, y - 2, (b.r - b.l) * k * 0.45, (b.r - b.l) * k * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  place(ctx, d.id, d.pose, x, y, k);
  // ab und zu glitzert das Wasser
  if (Math.sin(t * 0.9) > 0.6) sparkle(ctx, t * 0.6, x, y + b.t * k * 0.45, -b.t * k * 0.35, '200,235,255');
}

// Ganze Dorfszene: Hintergrund + Gebäude/Bauplätze. items: [{ spot, k, lvl, o }]. Gibt die Abbildung zurück.
export function drawVillage(ctx, W, H, t, epoch, items) {
  const L = drawVillageBack(ctx, W, H, epoch);
  const maxW = HOUSE_W * L.iw * L.s, maxH = 0.175 * L.ih * L.s;
  // Aushang am Weg neben der Taverne
  const ab = artBox('bauplatz', 'aushang');
  if (ab) place(ctx, 'bauplatz', 'aushang', L.ox + 0.46 * L.iw * L.s, L.oy + 0.335 * L.ih * L.s, (0.1 * L.iw * L.s) / (ab.r - ab.l));
  // Gebäude und Deko von hinten nach vorne
  const all = [...items.map((it) => ({ y: SPOTS[it.spot].y, it })), ...DECOR.filter((d) => !d.maxEpoch || epoch <= d.maxEpoch).map((d) => ({ y: d.y, d }))];
  for (const { it, d } of all.sort((a, b) => a.y - b.y)) {
    if (d) { drawDecor(ctx, L, d, t); continue; }
    const [x, y] = spotXY(L, it.spot);
    drawHouse(ctx, it.k, it.lvl, x, y, maxW, maxH, t + SPOTS[it.spot].x * 3, it.o);
  }
  return L;
}

// Innenansicht oben: Ausschnitt um das Gebäude (view = Gebäude, 'plot' oder 'epoch')
export function drawVillageBanner(ctx, W, H, t, epoch, spot, k, lvl, o) {
  if (!spot) { drawVillageBack(ctx, W, H, epoch, { x: 0.5, y: 0, w: 1, at: 0 }); return; }
  const sp = SPOTS[spot], vw = 0.62, L = drawVillageBack(ctx, W, H, epoch, { x: Math.min(1 - vw / 2, Math.max(vw / 2, sp.x)), y: sp.y, w: vw, at: 0.9 });
  drawHouse(ctx, k, lvl, spotXY(L, spot)[0], H * 0.9, HOUSE_W * L.iw * L.s, H * 0.84, t, o);
}
