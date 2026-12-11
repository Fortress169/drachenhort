// Schmiede-Werkstatt: Teile zu Erz zerlegen, gezielt schmieden, Set-Teile aus Boss-Siegeln. Reine Logik.
import { TAC_FORGE as F, TAC_SETS, TAC_ITEMS, TAC_GEMS } from '../config/tactics.js';
import { makeItem, makeSetItem } from './items.js';
import { returnGems } from './gems.js';

// Schmiede-Stufe (ohne village.js, damit keine Kreis-Abhängigkeit entsteht)
const level = (s) => ((s.village?.built || []).includes('schmiede') ? s.village.levels?.schmiede || 1 : 0);
const wearer = (s, itemId) => Object.keys(s.equip || {}).find((id) => Object.values(s.equip[id]).includes(itemId)) || null;

export function normalize(s) {
  s.ore ||= 0;
  s.seals ||= {};
}
export const seals = (s, a) => s.seals?.[a] || 0;
export function addSeals(s, map) { for (const [a, n] of Object.entries(map || {})) (s.seals ||= {})[a] = seals(s, a) + n; }

// ---------- Zerlegen ----------
export const oreOf = (it) => (F.ore[Math.min(it.rarity, F.ore.length - 1)] || 0) + (it.plus || 0);
export const canSalvage = (s, it) => !!it && !it.legend && !wearer(s, it.id);
export function salvage(s, itemId) {
  const it = s.items.find((x) => x.id === itemId);
  if (!canSalvage(s, it)) return 0;
  s.items = s.items.filter((x) => x !== it); returnGems(s, it);
  const n = oreOf(it); s.ore = (s.ore || 0) + n;
  return n;
}
export function salvageMany(s, items) { let n = 0; for (const it of items) n += salvage(s, it.id); return n; }

// ---------- Schmieden ----------
export const maxRarity = (s) => F.maxRarity[level(s)] || 0;
export const craftCost = (rarity, area) => ({ ore: F.craft[rarity].ore, gold: Math.round(F.craft[rarity].gold * area) });
export function canCraft(s, rarity, area) {
  const c = F.craft[rarity]; if (!c || rarity > maxRarity(s)) return false;
  const k = craftCost(rarity, area);
  return (s.ore || 0) >= k.ore && s.gold >= k.gold;
}
export function craft(s, { rarity, area, slot, hero }) {
  if (!canCraft(s, rarity, area)) return null;
  const k = craftCost(rarity, area);
  const it = makeItem({ rarity, tier: area, slot, hero, heroIds: hero ? [hero] : undefined });
  if (level(s) >= F.socketAt && rarity >= 2 && !it.sockets) { it.sockets = 1; it.gems = []; }
  s.ore -= k.ore; s.gold -= k.gold;
  it.src = { k: 'forge', a: area };
  s.items.push(it);
  return it;
}

// ---------- Set-Teile aus Siegeln ----------
export const setOpen = (s) => level(s) >= F.set.level;
export const setCost = (area) => ({ seals: F.set.seals, ore: F.set.ore, gold: Math.round(F.set.gold * area) });
export function canCraftSet(s, area) {
  if (!setOpen(s) || !TAC_SETS[area]) return false;
  const c = setCost(area);
  return seals(s, area) >= c.seals && (s.ore || 0) >= c.ore && s.gold >= c.gold;
}
export function craftSet(s, area, slot) {
  if (!canCraftSet(s, area)) return null;
  const c = setCost(area), it = makeSetItem(area, area, slot);
  if (!it) return null;
  s.seals[area] -= c.seals; s.ore -= c.ore; s.gold -= c.gold;
  it.src = { k: 'forge', a: area };
  s.items.push(it);
  return it;
}
export const sealDrop = (boss, hard) => (boss ? (hard ? F.seals.hard : F.seals.boss) : 0);
