// Magierturm: Forschung (eine zur Zeit, mit echter Wartezeit) und Runen zum Verzaubern von Waffen. Reine Logik.
import { TAC_RESEARCH as R, TAC_RUNES as RU } from '../config/tactics.js';

const HOUR = 3600e3;
const level = (s) => ((s.village?.built || []).includes('turm') ? s.village.levels?.turm || 1 : 0);
export const TOPICS = Object.keys(R.topics);

export function normalize(s) {
  s.research ||= { ranks: {}, active: null };
  s.research.ranks ||= {};
  s.runes ||= {};
}
// Fertige Forschung übernehmen (gibt das Thema zurück, falls gerade fertig geworden)
export function resolve(s, now = Date.now()) {
  const a = s.research?.active;
  if (!a || now < a.end) return null;
  s.research.ranks[a.k] = (s.research.ranks[a.k] || 0) + 1;
  s.research.active = null;
  return a.k;
}
// Rang zählt sofort, wenn die Zeit um ist – auch bevor resolve() lief
export function rank(s, k, now = Date.now()) {
  const r = s.research?.ranks?.[k] || 0, a = s.research?.active;
  return r + (a && a.k === k && now >= a.end ? 1 : 0);
}
// Summe des Bonus für einen Wert (dmg, hpPct, elAll, gold, xp)
export function bonus(s, stat, now = Date.now()) {
  let v = 0;
  for (const [k, T] of Object.entries(R.topics)) if (T.stat === stat) v += T.v * rank(s, k, now);
  return v;
}
export const maxRank = (s) => R.maxRank[level(s)] || 0;
export const topicMax = () => R.hours.length;
export const cost = (r) => R.gold[r - 1];              // r = Rang, der erforscht wird
export const hours = (r) => R.hours[r - 1];
export const active = (s) => s.research?.active || null;
export function canStart(s, k, now = Date.now()) {
  if (!level(s) || active(s) && now < active(s).end) return false;
  const r = rank(s, k, now) + 1;
  return r <= maxRank(s) && r <= topicMax() && s.gold >= cost(r);
}
export function start(s, k, now = Date.now()) {
  resolve(s, now);
  if (!canStart(s, k, now)) return false;
  const r = rank(s, k, now) + 1;
  s.gold -= cost(r);
  s.research.active = { k, start: now, end: now + hours(r) * HOUR, gold: cost(r) };
  return true;
}
// Abbrechen: Gold kommt zurück
export function cancel(s, now = Date.now()) {
  const a = active(s); if (!a || now >= a.end) return false;
  s.gold += a.gold || 0; s.research.active = null;
  return true;
}

// ---------- Runen ----------
export const runeCount = (s, el) => s.runes?.[el] || 0;
export function addRunes(s, map) { for (const [el, n] of Object.entries(map || {})) (s.runes ||= {})[el] = runeCount(s, el) + n; }
export function rollRune(type, hard) {
  const c = (RU.drops[type] || 0) * (hard ? RU.drops.hard : 1);
  return Math.random() < c ? RU.elements[Math.floor(Math.random() * RU.elements.length)] : null;
}
export const runePower = (s) => RU.v[level(s)] || 0;
export const enchantCost = (it) => Math.round(RU.gold * (it.tier || 1));
export const canEnchant = (s, it, el) => !!it && it.slot === 'waffe' && level(s) > 0 && runeCount(s, el) > 0 && s.gold >= enchantCost(it);
export function enchant(s, itemId, el) {
  const it = s.items.find((x) => x.id === itemId);
  if (!canEnchant(s, it, el)) return false;
  s.gold -= enchantCost(it); s.runes[el] -= 1;
  it.rune = { el, v: runePower(s) };   // eine neue Rune ersetzt die alte
  return true;
}
