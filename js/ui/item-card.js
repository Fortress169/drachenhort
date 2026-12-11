// Detail-Karte eines Ausrüstungsteils (wie ein Tooltip in Rollenspielen): Name in Seltenheitsfarbe, Werte mit Vergleich, Herkunft.
import { ELEMENTS } from '../config/content.js';
import { TAC_ITEMS, TAC_AREAS, TAC_SETS } from '../config/tactics.js';
import { HEROES, ENEMIES } from '../config/content.js';
import * as H from '../game/heroes.js';
import { statList, STAT_INFO, reqLevel, sellValue, legendText, setLines } from '../game/items.js';
import { bossKey } from '../game/tactics.js';
import { h } from './dom.js';
import { ico, icoOr, itemIco } from './ico.js';
import { socketRows } from './gem-ui.js';

const SLOT_ICO = { waffe: 'p-waffe', helm: 'p-helm', ruestung: 'p-ruestung', amulett: 'p-amulett' };
export const slotIco = (slot, cls = '') => icoOr(SLOT_ICO[slot], '', cls);
const PCT = new Set(['dmg', 'crit', 'armor', 'leech', 'heal', 'feuer', 'eis', 'blitz', 'licht', 'schatten']);
const num = (k, v) => (PCT.has(k) ? Math.round(v * 100) : Math.round(v));
const signed = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '±0');

// Woher stammt das Teil?
export function originText(it) {
  const src = it.src || {}, a = src.a || (it.tier <= 6 ? it.tier : null), area = TAC_AREAS[a]?.name || '';
  const hard = src.hard ? ' (Heldenmodus)' : '';
  switch (src.k) {
    case 'boss': return `Beute von ${ENEMIES[bossKey(a)]?.name || 'einem Boss'} · ${area}${hard}`;
    case 'elite': return `Von einem Elite-Gegner · ${area}${hard}`;
    case 'chest': return `Aus einer Truhe · ${area}${hard}`;
    case 'first': return `Belohnung für den ersten Sieg · ${area}${hard}`;
    case 'mission': return `Von einer Mission mitgebracht · ${area}`;
    case 'daily': return 'Belohnung für die Tagesaufgaben';
    case 'forge': return `In der Schmiede geschmiedet · ${area}`;
    case 'trader': return `Vom Wanderhändler gekauft · ${area}`;
    case 'gift': return 'Tagesgeschenk aus der Schatztruhe';
    case 'fight': return `Nach einem Kampf gefunden · ${area}${hard}`;
    default: return area ? `Herkunft: ${area}` : '';
  }
}

// Verzauberung (Magierturm)
export const runeText = (r) => `${ELEMENTS[r.el].name}-Rune: +${Math.round(r.v * 100)} % Schaden, gegen anfällige Gegner mehr`;
export const runeBox = (r) => h('div', { class: 'icard-legend rune' }, icoOr('rune-' + r.el, '', 'icard-sico'), h('span', {}, runeText(r)));
// Set-Kasten: Teile (grün = angelegt beim Helden) und Boni ab 2/3 Teilen (aktiv = hell)
export function setBox(s, area, who) {
  const S = TAC_SETS[area]; if (!S) return null;
  const worn = new Set((who ? H.equipped(s, who) : []).filter((x) => x?.set === area).map((x) => x.slot)), n = worn.size;
  return h('div', { class: 'icard-set' },
    h('div', { class: 'icard-set-head' }, icoOr('set', '', 'icard-sico'), h('b', {}, S.name), h('span', {}, ` (${n}/3)`)),
    h('div', { class: 'icard-set-items' }, Object.entries(S.items).map(([slot, name]) => h('span', { class: worn.has(slot) ? 'on' : '' }, name))),
    ...[2, 3].map((k) => h('div', { class: 'icard-set-bonus' + (n >= k ? ' on' : '') }, h('i', {}, `(${k})`),
      h('span', {}, [...setLines(S[k]), ...(S[k].ward ? [S.wardText] : [])].join(' · ')))));
}

// Karte bauen. hero: für wen verglichen wird (dessen angelegtes Teil im selben Platz).
export function itemCard(s, it, { hero = null, gain = null } = {}) {
  const R = TAC_ITEMS.rarities[it.rarity], req = reqLevel(it);
  const cur = hero ? H.equipped(s, hero)[TAC_ITEMS.slotOrder.indexOf(it.slot)] : null;
  const cmp = cur && cur.id !== it.id ? cur : null;
  const tooLow = hero && !H.canWear(s, hero, it);
  const rows = statList(it).map((r) => {
    const d = cmp ? num(r.k, r.v) - num(r.k, cmp.stats[r.k] || 0) : 0;
    return h('div', { class: 'icard-stat' + (r.main ? ' main' : ' extra') }, icoOr(r.ico, '', 'icard-sico'), h('span', {}, r.text),
      cmp && d ? h('i', { class: 'icard-d ' + (d > 0 ? 'up' : 'down') }, signed(d)) : null);
  });
  // Werte, die das angelegte Teil hat und dieses nicht: gehen verloren
  if (cmp) for (const [k, v] of Object.entries(cmp.stats)) if (v && !it.stats[k] && STAT_INFO[k]) rows.push(
    h('div', { class: 'icard-stat lost' }, icoOr(STAT_INFO[k].ico, '', 'icard-sico'), h('span', {}, STAT_INFO[k].text(v)), h('i', { class: 'icard-d down' }, signed(-num(k, v)))));
  const wearer = H.wearer(s, it.id), origin = originText(it);
  return h('div', { class: 'icard r' + it.rarity, style: `--rc:${R.color}` },
    h('div', { class: 'icard-head' },
      h('span', { class: 'icard-ico' }, itemIco(it, slotIco(it.slot))),
      h('div', { class: 'icard-title' }, h('b', { class: 'icard-name' }, it.name),
        h('small', {}, `${R.name}${it.set ? ' · Set' : ''} · ${TAC_ITEMS.slots[it.slot].name}`),
        it.hero ? h('small', { class: 'icard-who' }, `nur für ${HEROES[it.hero].name}`) : null)),
    h('div', { class: 'icard-req' + (tooLow ? ' bad' : '') }, `Benötigt Stufe ${req}`),
    h('div', { class: 'icard-stats' }, rows, socketRows(it)),
    legendText(it) ? h('div', { class: 'icard-legend' }, icoOr('set-bonus', '', 'icard-sico'), h('span', {}, legendText(it))) : null,
    it.rune ? runeBox(it.rune) : null,
    it.set ? setBox(s, it.set, H.wearer(s, it.id) || hero) : null,
    cmp ? h('div', { class: 'icard-vs' }, 'verglichen mit ', h('b', { style: `color:${TAC_ITEMS.rarities[cmp.rarity].color}` }, cmp.name)) : null,
    gain != null && !tooLow ? h('div', { class: 'icard-pow ' + (gain > 0 ? 'up' : gain < 0 ? 'down' : '') }, ico('staerke', 'icard-sico'), h('span', {}, 'Stärke'), h('b', {}, signed(gain))) : null,
    wearer ? h('div', { class: 'icard-wear' }, `Angelegt von ${HEROES[wearer].name}`) : null,
    origin ? h('div', { class: 'icard-src' }, ico('herkunft', 'icard-sico'), h('em', {}, origin)) : null,
    h('div', { class: 'icard-sell' }, 'Verkaufswert ', h('b', {}, String(sellValue(it))), ico('gold', 'icard-gold')));
}
