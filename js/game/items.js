// Ausrüstung: Teile würfeln und ihre Werte berechnen. Reine Logik.
import { TAC_ITEMS, TAC_ACTIONS, heroActionIds } from '../config/tactics.js';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (l) => l[rnd(0, l.length - 1)];
function weightedIndex(odds) {
  let r = Math.random() * odds.reduce((s, n) => s + n, 0);
  for (let i = 0; i < odds.length; i++) { r -= odds[i]; if (r < 0) return i; }
  return odds.length - 1;
}
const round = (k, v) => (k === 'hp' || k === 'speed' ? Math.round(v) : Math.round(v * 1000) / 1000);
// Elemente, die ein Held (in irgendeiner Form) nutzt; Heiler
const elCache = {};
export const heroElements = (id) => (elCache[id] ||= [...new Set([1, 2].flatMap((f) => heroActionIds(id, f)).map((a) => TAC_ACTIONS[a]?.element).filter((e) => TAC_ITEMS.elements.includes(e)))]);
export const isHealer = (id) => [1, 2].flatMap((f) => heroActionIds(id, f)).some((a) => TAC_ACTIONS[a]?.heal);

// Ein Teil erzeugen. heroIds: wer eine Waffe bekommen kann (die Gruppe).
export const levelRange = (tier) => TAC_ITEMS.levelRange[tier] || TAC_ITEMS.levelRange[Math.max(...Object.keys(TAC_ITEMS.levelRange).map(Number))];
export function makeItem({ rarity, tier = 1, level, slot, hero, heroIds = Object.keys(TAC_ITEMS.weapons) }) {
  slot ||= pick(TAC_ITEMS.slotOrder);
  const [lo, hi] = levelRange(tier);
  level ??= rnd(lo, hi);
  const R = TAC_ITEMS.rarities[rarity], k = R.mult * (1 + TAC_ITEMS.levelStep * (level - 1));
  const stats = {};
  const add = (vals, f) => { for (const [s, v] of Object.entries(vals)) stats[s] = round(s, (stats[s] || 0) + v * f); };
  add(TAC_ITEMS.main[slot], k);
  if (slot === 'waffe') hero ||= pick(heroIds);
  const pool = TAC_ITEMS.extras.filter((e) => rarity >= (e.min || 0) && (e.stat !== 'element' || (slot === 'waffe' && heroElements(hero).length))
    && (e.stat !== 'heal' || slot !== 'waffe' || isHealer(hero)) && !TAC_ITEMS.main[slot][e.stat]);
  for (const e of pool.sort(() => Math.random() - 0.5).slice(0, R.extras)) {
    const st = e.stat === 'element' ? pick(heroElements(hero)) : e.stat;
    add({ [st]: e.v }, e.flat ? 1 : k * R.extraMult);
  }
  const item = { id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), slot, rarity, tier, level, stats, isNew: true };
  if (slot === 'waffe') { item.hero = hero; item.name = TAC_ITEMS.weapons[item.hero][rarity >= 2 ? 1 : 0]; }
  else item.name = TAC_ITEMS.names[slot][Math.min(TAC_ITEMS.names[slot].length - 1, Math.max(0, rarity - 1))];
  return item;
}
// Beute nach einem Raum (oder null)
export function rollDrop(type, heroIds, tier = 1, table = TAC_ITEMS.drops) {
  const d = table[type];
  if (!d || Math.random() >= d.chance) return null;
  return makeItem({ rarity: weightedIndex(d.odds), tier, heroIds });
}
// Mindest-Stufe zum Anlegen (ältere Teile ohne Stufe: unteres Ende ihres Gebiets)
export const reqLevel = (item) => item.level ?? levelRange(item.tier || 1)[0];
export const fits = (item, heroId) => item.slot !== 'waffe' || item.hero === heroId;
export const sellValue = (item) => TAC_ITEMS.rarities[item.rarity].sell * item.tier;
// Werte als Text, z. B. „+6 % Schaden · +3 LP“
const P = (v) => Math.round(v * 100);
export const EL_NAME = { feuer: 'Feuer', eis: 'Eis', blitz: 'Blitz', licht: 'Licht', schatten: 'Schatten' };
// Werte eines Teils als Liste: { k, ico, text, main } – Hauptwerte zuerst
export const STAT_INFO = {
  dmg:   { ico: 'schaden', text: (v) => `+${P(v)} % Schaden` },
  hp:    { ico: 'lp', text: (v) => `+${v} Lebenspunkte` },
  crit:  { ico: 'krit', text: (v) => `+${P(v)} % Krit-Chance` },
  armor: { ico: 'schutz', text: (v) => `−${P(v)} % erlittener Schaden` },
  speed: { ico: 'tempo', text: (v) => `+${v} Tempo` },
  leech: { ico: 'lebensraub', text: (v) => `+${P(v)} % Lebensraub` },
  heal:  { ico: 'heilkraft', text: (v) => `+${P(v)} % Heilkraft` },
  ...Object.fromEntries(Object.entries(EL_NAME).map(([k, n]) => [k, { ico: 'e-' + k, text: (v) => `+${P(v)} % ${n}schaden` }])),
};
export function statList(it) {
  const main = TAC_ITEMS.main[it.slot] || {};
  return Object.entries(it.stats).filter(([k, v]) => v && STAT_INFO[k]).map(([k, v]) => ({ k, v, ico: STAT_INFO[k].ico, text: STAT_INFO[k].text(v), main: k in main }))
    .sort((a, b) => b.main - a.main);
}
export const statText = (stats) => Object.entries(stats).filter(([k, v]) => v && STAT_INFO[k]).map(([k, v]) => STAT_INFO[k].text(v)).join(' · ');
// Grober Wert zum Vergleichen
export const itemScore = (it) => (it ? (it.stats.dmg || 0) * 300 + (it.stats.hp || 0) * 2 + (it.stats.crit || 0) * 200 + (it.stats.armor || 0) * 250 + (it.stats.speed || 0) * 12 + (it.stats.leech || 0) * 250 + (it.stats.heal || 0) * 100 : 0);
