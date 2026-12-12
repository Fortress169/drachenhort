// Edelsteine: Sockel-Fenster eines Teils, Beutel in der Tasche, Schleifen in der Schmiede.
import { TAC_GEMS } from '../config/tactics.js';
import * as GM from '../game/gems.js';
import { STAT_INFO, SET_TEXT } from '../game/items.js';
import { h } from './dom.js';
import { ico, icoOr } from './ico.js';
import { openModal, toast } from './modal.js';

export const gemIco = (k, cls = '') => icoOr('gem-' + k, '', cls);
export const gemText = (k) => { const { stat, v } = GM.gemStat(k); return (SET_TEXT[stat] || STAT_INFO[stat].text)(v); };
const QNAME = ['Splitter', 'Stein', 'Edel', 'Strahlend'];

// Zeilen für die Detail-Karte: eingesetzte Steine + leere Sockel
export function socketRows(it) {
  const out = [];
  for (let i = 0; i < (it.sockets || 0); i++) {
    const k = it.gems?.[i];
    out.push(k ? h('div', { class: 'icard-stat gem' }, gemIco(k, 'icard-sico'), h('span', {}, gemText(k)))
      : h('div', { class: 'icard-stat socket' }, icoOr('sockel', '', 'icard-sico'), h('span', {}, 'Leerer Sockel')));
  }
  return out;
}

// Fenster: Steine einsetzen / herausnehmen / Sockel bohren. done() speichert und zeichnet neu.
export function openSockets(s, it, done) {
  const reopen = () => { m.close(); done(); setTimeout(() => openSockets(s, it, done), 200); };
  const bag = GM.owned(s);
  const rows = [];
  for (let i = 0; i < (it.sockets || 0); i++) {
    const k = it.gems?.[i];
    if (k) rows.push(h('div', { class: 'sock-row' }, gemIco(k, 'sock-ico'),
      h('div', { class: 'sock-mid' }, h('b', {}, GM.gemName(k)), h('small', {}, gemText(k))),
      h('button', { class: 'btn btn-secondary btn-small', disabled: s.gold < GM.pullCost(k), onClick: () => { if (GM.pull(s, it, i)) { toast(`${GM.gemName(k)} zurück im Beutel`); reopen(); } } },
        icoOr('zange', '', 'in-btn'), `${GM.pullCost(k)} G`)));
    else {
      // Antippen wählt den Stein und zeigt seine Wirkung, „Einsetzen“ setzt ihn ein
      const mid = h('div', { class: 'sock-mid' });
      let sel = null;
      const paint = () => mid.replaceChildren(h('b', {}, 'Leerer Sockel'),
        bag.length ? h('div', { class: 'sock-pick' }, bag.map(([g, n]) => h('button', { class: 'gem-chip' + (g === sel ? ' sel' : ''), onClick: () => { sel = g === sel ? null : g; paint(); } },
          gemIco(g, 'gem-chip-ico'), h('small', {}, `×${n}`))))
          : h('small', { class: 'muted' }, 'Keine Edelsteine im Beutel – sie fallen in Läufen.'),
        bag.length ? (sel ? h('div', { class: 'gem-info' }, h('div', {}, h('b', {}, GM.gemName(sel)), h('small', {}, gemText(sel))),
          h('button', { class: 'btn btn-primary btn-small', onClick: () => { if (GM.insert(s, it, i, sel)) { toast(`${GM.gemName(sel)} eingesetzt`); reopen(); } } }, 'Einsetzen'))
          : h('small', { class: 'muted' }, 'Stein antippen für seine Wirkung.')) : null);
      paint();
      rows.push(h('div', { class: 'sock-row empty' }, icoOr('sockel', '', 'sock-ico'), mid));
    }
  }
  const drillBtn = GM.canDrill(s, it) ? h('button', { class: 'btn btn-secondary', disabled: s.gold < GM.drillCost(it), onClick: () => { if (GM.drill(s, it)) { toast('Sockel gebohrt'); reopen(); } } },
    ico('werkzeug', 'in-btn'), `Sockel bohren · ${GM.drillCost(it)} Gold`)
    : (it.sockets || 0) < GM.maxSockets(it) ? h('p', { class: 'small muted' }, 'Mit einer Schmiede kannst du hier einen Sockel bohren.') : null;
  const m = openModal({
    title: [icoOr('sockel', '', 'h3-ico'), ` Sockel · ${it.name}`],
    body: h('div', { class: 'sock-list' }, rows.length ? rows : h('p', { class: 'muted small' }, 'Dieses Teil hat keinen Sockel.'), drillBtn,
      h('p', { class: 'small muted' }, 'Einsetzen ist kostenlos. Herausnehmen kostet etwas Gold, der Stein bleibt erhalten.')),
    buttons: [{ label: 'Schließen' }],
  });
}

// Edelstein antippen: Wirkung + Schleifen
export function openGem(s, k, done) {
  const { q } = GM.parse(k), n = GM.count(s, k), nk = q < 4 ? k.replace(/\d$/, q + 1) : null;
  const need = q < 4 ? GM.cutNeed(q) : 0, lv = GM.forgeLevel(s);
  let cutLine = null;
  if (nk) {
    const why = !lv ? 'Schleifen geht in der Schmiede.' : lv < need ? `Dafür braucht die Schmiede Stufe ${need}.` : n < TAC_GEMS.combine ? `Dafür brauchst du ${TAC_GEMS.combine} Stück.` : s.gold < GM.cutCost(q) ? 'Zu wenig Gold.' : '';
    cutLine = h('div', { class: 'gem-cut' },
      h('div', { class: 'gem-cut-row' }, gemIco(k, 'gem-cut-ico'), h('b', {}, `${TAC_GEMS.combine} ×`), h('span', {}, '→'), gemIco(nk, 'gem-cut-ico big'), h('small', {}, GM.gemName(nk), h('br'), gemText(nk))),
      h('button', { class: 'btn btn-primary', disabled: !!why, onClick: () => { const r = GM.cut(s, k); if (r) { toast(`${GM.gemName(r)} geschliffen`); m.close(); done(); } } },
        icoOr('schleifstein', '', 'in-btn'), `Schleifen · ${GM.cutCost(q)} Gold`),
      why ? h('small', { class: 'muted' }, why) : null);
  }
  const m = openModal({
    title: [gemIco(k, 'h3-ico'), ` ${GM.gemName(k)}`],
    body: h('div', { class: 'gem-info' }, h('p', {}, h('b', {}, gemText(k)), ` · ${QNAME[q - 1]} · im Beutel: ${n}`),
      h('p', { class: 'small muted' }, 'In ein Teil mit Sockel einsetzen: Teil antippen → Sockel.'), cutLine),
    buttons: [{ label: 'Schließen' }],
  });
}

// Beutel-Karte für die Tasche (null, wenn es nichts zu zeigen gibt)
export function gemPouch(s, done) {
  const bag = GM.owned(s);
  if (!bag.length && !s.items.some((it) => it.sockets)) return null;
  return h('div', { class: 'card gem-pouch' }, h('h3', {}, icoOr('gem-beutel', '', 'h3-ico'), ' Edelsteine'),
    bag.length ? h('div', { class: 'gem-grid' }, bag.map(([k, n]) => h('button', { class: 'gem-chip big', onClick: () => openGem(s, k, done) },
      gemIco(k, 'gem-chip-ico'), h('small', {}, `×${n}`))))
      : h('p', { class: 'muted small' }, 'Noch keine – Edelsteine fallen in Läufen.'));
}
