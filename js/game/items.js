// Ausrüstung: Teile würfeln und ihre Werte berechnen. Reine Logik.
import { TAC_ITEMS, TAC_ACTIONS, TAC_SETS, TAC_LEGENDARY, heroActionIds } from '../config/tactics.js';
import { rollSockets, gemStats } from './gems.js';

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
export function makeItem({ rarity, tier = 1, level, slot, hero, heroIds = Object.keys(TAC_ITEMS.weapons), extras }) {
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
  for (const e of pool.sort(() => Math.random() - 0.5).slice(0, extras ?? R.extras)) {
    const st = e.stat === 'element' ? pick(heroElements(hero)) : e.stat;
    add({ [st]: e.v }, e.flat ? 1 : k * R.extraMult);
  }
  const item = { id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), slot, rarity, tier, level, stats, isNew: true };
  const so = rollSockets(rarity); if (so) { item.sockets = so; item.gems = []; }
  if (slot === 'waffe') { item.hero = hero; item.name = TAC_ITEMS.weapons[item.hero][rarity >= 2 ? 1 : 0]; }
  else item.name = TAC_ITEMS.names[slot][Math.min(TAC_ITEMS.names[slot].length - 1, Math.max(0, rarity - 1))];
  return item;
}
// Set-Teil eines Gebiets (Helm, Rüstung oder Amulett)
export function makeSetItem(area, tier = area, slot) {
  const S = TAC_SETS[area]; if (!S) return null;
  slot ||= pick(Object.keys(S.items));
  const it = makeItem({ rarity: 3, tier, slot, extras: TAC_SETS.extras });
  it.set = area; it.name = S.items[slot];
  return it;
}
// Legendäre Waffe für einen Helden
export function makeLegendary(hero, tier = 6) {
  const L = TAC_LEGENDARY[hero]; if (!L) return null;
  const it = makeItem({ rarity: 4, tier, slot: 'waffe', hero });
  it.name = L.name; it.legend = hero;
  return it;
}
// Besondere Beute statt des normalen Teils: legendär (Boss im Drachenhort / Heldenmodus) oder Set-Teil (Elite/Boss)
export function specialDrop(type, area, hard, tier, heroIds) {
  if (type === 'boss') {
    const c = hard ? TAC_LEGENDARY.chance.hardBoss : area === 6 ? TAC_LEGENDARY.chance.boss6 : 0;
    if (Math.random() < c) return makeLegendary(pick(heroIds), tier);
  }
  const sc = (hard ? TAC_SETS.hardChance : TAC_SETS.chance)[type] || 0;
  return TAC_SETS[area] && Math.random() < sc ? makeSetItem(area, tier) : null;
}
// Set-Bonus eines Helden aus seinen angelegten Teilen: { stats, wards, sets: [{ area, n }] }
export function setBonus(items) {
  const n = {}, out = { stats: {}, wards: [], sets: [] };
  for (const it of items) if (it?.set) n[it.set] = (n[it.set] || 0) + 1;
  for (const [a, c] of Object.entries(n)) {
    const S = TAC_SETS[a]; out.sets.push({ area: +a, n: c });
    for (const k of [2, 3]) if (c >= k) for (const [st, v] of Object.entries(S[k])) {
      if (st === 'ward') out.wards.push(v); else out.stats[st] = (out.stats[st] || 0) + v;
    }
  }
  return out;
}
export const SET_TEXT = { hpPct: (v) => `+${P(v)} % Lebenspunkte` };
export const setLines = (b) => Object.entries(b).filter(([k]) => k !== 'ward').map(([k, v]) => (SET_TEXT[k] || STAT_INFO[k].text)(v));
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
export const legendText = (it) => (it.legend ? TAC_LEGENDARY[it.legend]?.text : null);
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
export { gemStats };
export const statText = (stats) => Object.entries(stats).filter(([k, v]) => v && STAT_INFO[k]).map(([k, v]) => STAT_INFO[k].text(v)).join(' · ');
// Grober Wert zum Vergleichen
const SP_SCORE = { boss: 60, critX: 40, elAll: 70, healAll: 40, execute: 60, partyArmor: 80, regen: 60, partyDmg: 80 };
const spScore = (it) => (it?.legend ? Object.entries(TAC_LEGENDARY[it.legend]?.sp || {}).reduce((a, [k, v]) => a + (SP_SCORE[k] || 0) * v * 3, 0) : 0);
export const itemScore = (it) => (it ? spScore(it) + (it.stats.dmg || 0) * 300 + (it.stats.hp || 0) * 2 + (it.stats.crit || 0) * 200 + (it.stats.armor || 0) * 250 + (it.stats.speed || 0) * 12 + (it.stats.leech || 0) * 250 + (it.stats.heal || 0) * 100 : 0);
