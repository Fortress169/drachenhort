// Gemalte Symbole (assets/icons, aus tools/sprites.py): als <img> für Knöpfe/Listen, als Bild für Canvas-Szenen.
import { h } from './dom.js';
import { ART_ICONS } from '../config/art.js';

const SRC = (name) => `./assets/icons/${name}.png`;
export const ico = (name, cls = '') => h('img', { class: 'ico ' + cls, src: SRC(name), alt: '', draggable: 'false' });
const HAVE = new Set(ART_ICONS);
export const hasIco = (name) => HAVE.has(name);
// Bild, falls es das Symbol schon gibt, sonst das Emoji
export const icoOr = (name, emoji, cls = '') => (HAVE.has(name) ? ico(name, cls) : emoji);
const slug = (s) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-');
export const actIco = (id, emoji, cls = '') => icoOr('a-' + id, emoji, cls);          // Fähigkeit
export const itemIco = (it, emoji, cls = '') => icoOr('i-' + slug(it.name || ''), emoji, cls); // Ausrüstungsteil
// Name des Bildes eines Teils (für Canvas)
export const itemIcoName = (it) => 'i-' + slug(it.name || '');
export const supIco = (kind) => (kind === 'gold' ? 'gold' : 's-' + kind);              // Vorrat
// Raum-Typ der Lauf-Karte → Symbol
export const ROOM_ICO = { fight: 'kampf', elite: 'elite', chest: 'truhe', rest: 'rast', event: 'ereignis', boss: 'boss' };

const cache = {};
// Symbol mittig bei (x, y) mit Kantenlänge size zeichnen. false, solange es lädt.
export function drawIco(ctx, name, x, y, size) {
  let im = cache[name];
  if (!im) { im = cache[name] = new Image(); im.src = SRC(name); }
  if (!im.complete || !im.naturalWidth) return false;
  ctx.drawImage(im, x - size / 2, y - size / 2, size, size);
  return true;
}
