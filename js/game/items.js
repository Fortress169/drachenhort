// Ausrüstung: Teile würfeln und ihre Werte berechnen. Reine Logik.
import { TAC_ITEMS } from '../config/tactics.js';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (l) => l[rnd(0, l.length - 1)];
function weightedIndex(odds) {
  let r = Math.random() * odds.reduce((s, n) => s + n, 0);
  for (let i = 0; i < odds.length; i++) { r -= odds[i]; if (r < 0) return i; }
  return odds.length - 1;
}
const round = (k, v) => (k === 'hp' ? Math.round(v) : Math.round(v * 1000) / 1000);

// Ein Teil erzeugen. heroIds: wer eine Waffe bekommen kann (die Gruppe).
export function makeItem({ rarity, tier = 1, slot, hero, heroIds = Object.keys(TAC_ITEMS.weapons) }) {
  slot ||= pick(TAC_ITEMS.slotOrder);
  const R = TAC_ITEMS.rarities[rarity], k = R.mult * (1 + TAC_ITEMS.tierStep * (tier - 1));
  const stats = {};
  const add = (vals, f) => { for (const [s, v] of Object.entries(vals)) stats[s] = round(s, (stats[s] || 0) + v * f); };
  add(TAC_ITEMS.main[slot], k);
  const extras = [...TAC_ITEMS.extras].sort(() => Math.random() - 0.5).slice(0, R.extras);
  for (const e of extras) add(e, k * 0.8);
  const item = { id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), slot, rarity, tier, stats };
  if (slot === 'waffe') { item.hero = hero || pick(heroIds); item.name = TAC_ITEMS.weapons[item.hero][rarity >= 2 ? 1 : 0]; }
  else item.name = TAC_ITEMS.names[slot][Math.min(TAC_ITEMS.names[slot].length - 1, Math.max(0, rarity - 1))];
  return item;
}
// Beute nach einem Raum (oder null)
export function rollDrop(type, heroIds, tier = 1, table = TAC_ITEMS.drops) {
  const d = table[type];
  if (!d || Math.random() >= d.chance) return null;
  return makeItem({ rarity: weightedIndex(d.odds), tier, heroIds });
}
// Mindest-Stufe eines Teils und wie stark es auf einer Stufe wirkt (1 = voll)
export const reqLevel = (item) => TAC_ITEMS.tierLevel[item.tier] ?? TAC_ITEMS.tierLevel[Math.max(...Object.keys(TAC_ITEMS.tierLevel).map(Number))];
export const itemFactor = (item, level) => Math.max(TAC_ITEMS.underLevel.min, 1 - TAC_ITEMS.underLevel.per * Math.max(0, reqLevel(item) - level));
// „ab Stufe 12“ bzw. „ab Stufe 12 · wirkt nur zu 70 %“ (wenn level angegeben und zu niedrig)
export function levelNote(item, level) {
  const r = reqLevel(item), f = level == null ? 1 : itemFactor(item, level);
  if (r <= 1) return '';
  return f < 1 ? `⚠ ab Stufe ${r} · wirkt nur zu ${Math.round(f * 100)} %` : `ab Stufe ${r}`;
}
export const fits = (item, heroId) => item.slot !== 'waffe' || item.hero === heroId;
export const sellValue = (item) => TAC_ITEMS.rarities[item.rarity].sell * item.tier;
// Werte als Text, z. B. „+6 % Schaden · +3 LP“
const LABEL = { dmg: (v) => `+${Math.round(v * 100)} % Schaden`, hp: (v) => `+${v} LP`, crit: (v) => `+${Math.round(v * 100)} % Krit`, armor: (v) => `−${Math.round(v * 100)} % erlittener Schaden` };
export const statText = (stats) => Object.entries(stats).filter(([, v]) => v).map(([k, v]) => LABEL[k](v)).join(' · ');
// Grober Wert zum Vergleichen
export const itemScore = (it) => (it ? (it.stats.dmg || 0) * 300 + (it.stats.hp || 0) * 2 + (it.stats.crit || 0) * 200 + (it.stats.armor || 0) * 250 : 0);
