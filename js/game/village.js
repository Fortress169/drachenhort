// Dorf: Schatztruhe (idle), Missionen mit freien Helden und Söldnern, Tempel, Kräuterhütte, Vorräte-Lager.
// Reine Logik auf dem Spielstand; alle Zeiten in ms (Date.now()).
import { TAC_VILLAGE as V, TAC_GROWTH as G, TAC_SUPPLIES, TAC_HEROES } from '../config/tactics.js';
import * as H from './heroes.js';
import { makeItem } from './items.js';

const HOUR = 3600e3;
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (l) => l[rnd(0, l.length - 1)];
export const level = (s, b) => s.village.levels[b] || 1;
export const upgradeCost = (s, b) => (level(s, b) >= V.maxLevel ? null : V.upgradeCost[level(s, b)]);
export function upgrade(s, b) {
  const c = upgradeCost(s, b);
  if (c == null || s.gold < c) return false;
  s.gold -= c; s.village.levels[b] = level(s, b) + 1;
  return true;
}

// ---------- Schatztruhe ----------
export const chestCapHours = (s) => V.chest.capHours + V.chest.capPerLevel * (level(s, 'truhe') - 1);
export function chestRates(s) {
  const k = (1 + V.chest.step * (level(s, 'truhe') - 1)) * (s.progress.bossKills > 0 ? V.chest.bossBonus : 1);
  return { gold: V.chest.gold * k, xp: V.chest.xp * k, herbs: V.chest.herbs * k };
}
export function chestHours(s, now = Date.now()) { return Math.min(chestCapHours(s), Math.max(0, (now - s.village.chestSince) / HOUR)); }
export function chestContent(s, now = Date.now()) {
  const t = chestHours(s, now), r = chestRates(s);
  return { gold: Math.floor(r.gold * t), xp: Math.floor(r.xp * t), herbs: Math.floor(r.herbs * t), hours: t, full: t >= chestCapHours(s) };
}
// Abholen: Gold und Kräuter ins Dorf, Erfahrung an die aktuelle Gruppe
export function collectChest(s, now = Date.now()) {
  const c = chestContent(s, now);
  if (!c.gold && !c.xp && !c.herbs) return null;
  s.gold += c.gold; s.stats.goldEarned += c.gold; s.herbs += c.herbs;
  const xpBy = c.xp ? H.grantXp(s, s.party, c.xp) : [];
  s.village.chestSince = now;
  return { ...c, xpBy };
}

// ---------- Missionen und Söldner ----------
export const missionSlots = (s) => V.mission.slots[level(s, 'taverne')];
export const mercMax = (s) => V.mercs.max[level(s, 'taverne')];
export function makeOffer(hours) {
  const kind = pick(Object.keys(V.mission.kinds));
  return { id: 'm' + Math.random().toString(36).slice(2, 8), kind, hours: hours ?? pick(V.mission.hours), place: pick(V.mission.places) };
}
export function ensureOffers(s) {
  const m = s.village.missions;
  while (m.offers.length < 3) m.offers.push(makeOffer(V.mission.hours[m.offers.length % 3]));
}
// Wer kann auf Mission? Helden außerhalb der Gruppe (und nicht im laufenden Lauf) plus Söldner, jeweils nicht schon unterwegs.
export function busy(s, who) { return s.village.missions.active.some((a) => a.who === who); }
export function freeWorkers(s) {
  const heroes = Object.keys(TAC_HEROES).filter((id) => !s.party.includes(id) && !busy(s, id));
  const mercs = s.village.mercs.filter((m) => !busy(s, m.id)).map((m) => m.id);
  return [...heroes, ...mercs];
}
export const workerName = (s, who) => s.village.mercs.find((m) => m.id === who)?.name;
const workerLevel = (s, who) => (s.heroes[who] ? s.heroes[who].level : 1);
export function missionReward(s, offer, who) {
  const k = V.mission.kinds[offer.kind], f = (1 + V.mission.heroBonus * (workerLevel(s, who) - 1)) * offer.hours;
  return { gold: Math.round(V.mission.gold * k.gold * f), herbs: Math.round(V.mission.herbs * k.herbs * f), itemChance: Math.min(0.9, k.item * offer.hours) };
}
export function startMission(s, offerId, who, now = Date.now()) {
  const m = s.village.missions, o = m.offers.find((x) => x.id === offerId);
  if (!o || m.active.length >= missionSlots(s) || !freeWorkers(s).includes(who)) return false;
  m.offers = m.offers.filter((x) => x !== o);
  m.active.push({ ...o, who, start: now, end: now + o.hours * HOUR, reward: missionReward(s, o, who) });
  ensureOffers(s);
  return true;
}
export const missionDone = (a, now = Date.now()) => now >= a.end;
export function collectMission(s, id, now = Date.now()) {
  const m = s.village.missions, a = m.active.find((x) => x.id === id);
  if (!a || !missionDone(a, now)) return null;
  m.active = m.active.filter((x) => x !== a);
  s.gold += a.reward.gold; s.stats.goldEarned += a.reward.gold; s.herbs += a.reward.herbs;
  let item = null;
  if (Math.random() < a.reward.itemChance) { item = makeItem({ rarity: a.hours >= 8 ? rnd(1, 2) : rnd(0, 1), heroIds: Object.keys(TAC_HEROES) }); s.items.push(item); }
  return { ...a.reward, item };
}
export function cancelMission(s, id) { const m = s.village.missions; m.active = m.active.filter((x) => x.id !== id); }
export function hireMerc(s) {
  const v = s.village;
  if (v.mercs.length >= mercMax(s) || s.gold < V.mercs.cost) return false;
  const used = v.mercs.map((m) => m.name), name = pick(V.mercs.names.filter((n) => !used.includes(n)));
  s.gold -= V.mercs.cost;
  v.mercs.push({ id: 'merc' + Date.now().toString(36), name });
  return true;
}

// ---------- Tempel ----------
export const injuryHours = (s) => Math.max(1, G.injuryHours - V.temple.injuryCut * (level(s, 'tempel') - 1));
export const templeHealCost = (s, id) => Math.round(H.healCost(s, id) * (1 - V.temple.costCut * (level(s, 'tempel') - 1)));
const today = (now) => new Date(now).toDateString();
export const freeHealReady = (s, now = Date.now()) => s.village.freeHealDay !== today(now);
export function templeHeal(s, id, now = Date.now()) {
  if (!H.injured(s, id, now)) return false;
  if (freeHealReady(s, now)) s.village.freeHealDay = today(now);
  else { const c = templeHealCost(s, id); if (s.gold < c) return false; s.gold -= c; }
  s.heroes[id].injuredUntil = 0;
  return true;
}

// ---------- Kräuterhütte / Lager ----------
export function recipeCost(s, k) { const r = V.recipes[k]; return { herbs: Math.max(1, r.herbs - V.herbCut[level(s, 'kraeuter')]), gold: r.gold }; }
export function brew(s, k) {
  const c = recipeCost(s, k);
  if (!TAC_SUPPLIES[k] || s.herbs < c.herbs || s.gold < c.gold) return false;
  s.herbs -= c.herbs; s.gold -= c.gold; s.stock[k] = (s.stock[k] || 0) + 1;
  return true;
}
// Rucksack aus dem Lager nehmen bzw. Übriges zurücklegen
export function takeSupplies(s, sup) { for (const [k, n] of Object.entries(sup)) s.stock[k] = Math.max(0, (s.stock[k] || 0) - n); }
export function returnSupplies(s, sup) { for (const [k, n] of Object.entries(sup || {})) if (n > 0) s.stock[k] = (s.stock[k] || 0) + n; }

// Was ist zu tun? (für Abzeichen)
export function todo(s, now = Date.now()) {
  return {
    chest: chestContent(s, now).hours >= 1,
    missions: s.village.missions.active.filter((a) => missionDone(a, now)).length,
    idle: s.village.missions.active.length < missionSlots(s) && freeWorkers(s).length > 0,
  };
}
// Debug: Zeit vorspulen
export function skipTime(s, ms) {
  s.village.chestSince -= ms;
  for (const a of s.village.missions.active) { a.start -= ms; a.end -= ms; }
  for (const h of Object.values(s.heroes)) if (h.injuredUntil) h.injuredUntil -= ms;
}
