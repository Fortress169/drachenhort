// Gemalte Symbole (assets/icons, aus tools/sprites.py): als <img> für Knöpfe/Listen, als Bild für Canvas-Szenen.
import { h } from './dom.js';

const SRC = (name) => `./assets/icons/${name}.png`;
export const ico = (name, cls = '') => h('img', { class: 'ico ' + cls, src: SRC(name), alt: '', draggable: 'false' });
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
