// Wiederverwendbare Bedienelemente: Porträt, Umschalter (Segment), Wischen.
import { drawHero, heroForms, heroArtId } from './sprites.js';
import { h, setText } from './dom.js';

// Heldenfarben (wie die Kleidung) für Schadensanzeige und Markierungen
export const HERO_COLORS = { bruno: '#5E9FD6', wren: '#7FB069', fizzwick: '#9B84C9', sela: '#E2B33C', nyx: '#4FB3A9', theo: '#D46A5A', linde: '#D987B8', pip: '#F39237' };

// Kleines Porträt (Kopf und Schultern) aus der Kampffigur
const portraitCache = {};
export function avatar(id, size = 34) {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const key = id + size + dpr + 'f' + (heroForms[id] || 1) + heroArtId(id);
  const c = h('canvas', { class: 'avatar avatar-' + id, width: Math.round(size * dpr), height: Math.round(size * dpr), 'aria-hidden': 'true' });
  c.style.width = c.style.height = size + 'px';
  const ctx = c.getContext('2d');
  if (!portraitCache[key]) {
    const src = document.createElement('canvas');
    src.width = src.height = Math.round(size * dpr);
    const g = src.getContext('2d');
    const k = size / 40 * dpr;
    g.setTransform(k, 0, 0, k, 0, 0);
    // Fußpunkt so verschieben, dass der Kopf mittig sitzt
    drawHero(g, id, 13, 71, { t: 0 });
    portraitCache[key] = src;
  }
  ctx.drawImage(portraitCache[key], 0, 0);
  return c;
}

// Umschalter mit gleitender Markierung.
// options: [{ id, label, sub?, avatar? }], onPick(id). Rückgabe: { el, update({ selected, visible, counts, subs }) }
export function segmented(options, onPick, { className = '' } = {}) {
  const thumb = h('span', { class: 'seg-thumb', 'aria-hidden': 'true' });
  const btns = {};
  const el = h('div', { class: 'seg2 ' + className, role: 'tablist' }, thumb,
    options.map((o) => {
      const count = h('span', { class: 'seg-count' });
      const sub = h('small', { class: 'seg-sub' }, o.sub || '');
      const b = h('button', { role: 'tab', onClick: () => onPick(o.id) },
        o.avatar ? avatar(o.id, 30) : o.dot ? h('span', { class: 'seg-dot', style: `background:${o.dot}` }) : null,
        h('span', { class: 'seg-text' }, h('span', { class: 'seg-label' }, o.short ? [h('span', { class: 'lbl-long' }, o.label), h('span', { class: 'lbl-short' }, o.short)] : o.label), sub),
        count);
      btns[o.id] = { b, count, sub };
      return b;
    }));
  let last = '';
  function update({ selected, visible = options.map((o) => o.id), counts = {}, subs = {} }) {
    el.hidden = visible.length < 2;
    for (const o of options) {
      const x = btns[o.id];
      x.b.hidden = !visible.includes(o.id);
      x.b.classList.toggle('active', o.id === selected);
      x.b.setAttribute('aria-selected', o.id === selected);
      const n = counts[o.id] || 0;
      setText(x.count, n ? String(n) : '');
      x.count.hidden = !n;
      if (subs[o.id] != null) setText(x.sub, subs[o.id]);
    }
    const k = selected + visible.join();
    if (k !== last) {
      last = k;
      const i = visible.indexOf(selected);
      el.style.setProperty('--n', visible.length);
      el.classList.toggle('n3', visible.length >= 3);
      el.classList.toggle('n4', visible.length >= 4);
      el.classList.toggle('n5', visible.length >= 5);
      el.style.setProperty('--i', Math.max(0, i));
    }
  }
  return { el, update };
}

// Waagerechtes Wischen (für Einhand-Bedienung): fn(+1) nach links gewischt, fn(-1) nach rechts
export function onSwipe(el, fn) {
  let x0 = 0, y0 = 0, t0 = 0, active = false;
  el.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    active = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
  }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (!active) return;
    active = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - x0, dy = t.clientY - y0;
    if (Date.now() - t0 < 600 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.8) fn(dx < 0 ? 1 : -1);
  }, { passive: true });
}
