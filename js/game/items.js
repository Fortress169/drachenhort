// Ausrüstung: Erzeugen, Werte, Vergleich, Anlegen, Zerlegen, Verbessern. Reine Logik.
import { BALANCE as B } from '../config/balance.js';
import { SLOTS, SLOT_IDS, AFFIXES, LEGENDARIES } from '../config/content.js';
import { level } from './village.js';

const L = B.loot;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function weighted(weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0) return i; }
  return 0;
}

export function rollRarity(rank) { return weighted(L.rarityWeights[rank]); }

function nounFor(slot, ilvl) {
  const n = SLOTS[slot].nouns;
  return n[Math.min(n.length - 1, Math.floor((ilvl - 1) / 4))];
}

function adjective(stem, gender) {
  return stem + ({ m: 'er', f: 'e', n: 'es' })[gender];
}

export function itemName(item) {
  if (item.legendary) return LEGENDARIES[item.legendary].name;
  const g = SLOTS[item.slot].gender;
  const noun = nounFor(item.slot, item.ilvl);
  if (item.rarity === 0) return `${adjective('Rostig', g)} ${noun}`;
  const top = item.affixes[0];
  return `${adjective(AFFIXES[top.stat].stem, g)} ${noun}`;
}

export function makeItem(state, ilvl, rarity, slot = pick(SLOT_IDS), legendary = null) {
  const inv = state.inventory;
  const stats = Object.keys(L.affixes);
  const affixes = [];
  const am = L.affixRarityMult[rarity];
  const pool = [...stats];
  for (let i = 0; i < L.affixCount[rarity]; i++) {
    const stat = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const [lo, hi] = L.affixes[stat];
    let value = rand(lo, hi) * am;
    if (stat === 'armor') value *= Math.pow(1.1, ilvl - 1);
    affixes.push({ stat, value: Math.round(value * 1000) / 1000 });
  }
  const item = { id: inv.nextId++, slot, rarity, ilvl, plus: 0, affixes, legendary };
  item.name = itemName(item);
  return item;
}

export function baseValue(item) {
  const b = L.base[item.slot];
  const v = b.value * Math.pow(b.growth, item.ilvl - 1) * L.rarityMult[item.rarity];
  return v * (1 + item.plus * L.plusBonus);
}

// Summe aller Ausrüstungswerte (für heroStats)
export function gearTotals(equipped) {
  const t = { atk: 0, armor: 0, hp: 0, crit: 0, atkPct: 0, hpPct: 0, critDmg: 0, speed: 0, goldPct: 0, xpPct: 0, kochtopf: false };
  for (const slot of SLOT_IDS) {
    const it = equipped[slot];
    if (!it) continue;
    t[L.base[slot].stat] += baseValue(it);
    for (const a of it.affixes) t[a.stat] += a.value;
    if (it.legendary === 'kochtopf') t.kochtopf = true;
  }
  return t;
}

// ---------- Beute ----------
export function rollDrops(state, enemy) {
  const chance = L.dropChance[enemy.rank];
  const drops = [];
  if (enemy.rank === 'boss') {
    const inv = state.inventory;
    inv.bossesSinceLegendary = (inv.bossesSinceLegendary || 0) + 1;
    for (let i = 0; i < L.bossDrops; i++) {
      let rarity = rollRarity('boss');
      if (i === 0 && inv.bossesSinceLegendary >= L.legendaryPity) rarity = 4;
      if (rarity === 4) {
        inv.bossesSinceLegendary = 0;
        drops.push(makeItem(state, enemy.ilvl, 4, LEGENDARIES.kochtopf.slot, 'kochtopf'));
      } else drops.push(makeItem(state, enemy.ilvl, rarity));
    }
  } else if (Math.random() < chance) {
    drops.push(makeItem(state, enemy.ilvl, rollRarity(enemy.rank)));
  }
  return drops;
}

export function salvageValue(item) {
  const extra = item.plus * 2;
  return Math.round(L.salvage[item.rarity] * (1 + item.ilvl / 10)) + extra;
}

// Neues Teil in den Rucksack – oder automatisch zerlegen (Filter / voller Rucksack)
export function receive(state, item) {
  const inv = state.inventory;
  const auto = inv.autoSalvage[item.rarity] && level(state, 'schmiede') > 0 && !isUpgrade(state, item);
  if (auto) return salvageNew(state, item, 'auto');
  if (inv.bag.length >= L.bagSize) {
    // Voller Rucksack: das schlechteste Teil (nie Legendäres) weicht, wenn das neue besser ist
    let worst = null, worstScore = Infinity;
    for (const it of inv.bag) {
      if (it.rarity >= 4) continue;
      const sc = itemScore(state, it);
      if (sc < worstScore) { worst = it; worstScore = sc; }
    }
    if (!worst || itemScore(state, item) <= worstScore) return salvageNew(state, item, 'full');
    const staub = salvage(state, worst.id);
    inv.bag.push(item);
    return { kept: true, staub, replaced: worst };
  }
  inv.bag.push(item);
  return { kept: true };
}

function salvageNew(state, item, reason) {
  const staub = salvageValue(item);
  state.resources.staub += staub;
  return { kept: false, staub, reason };
}

// Bewertung für „was ist am wenigsten wert“: Kampfkraft-Gewinn, bei Gleichstand Seltenheit
function itemScore(state, item) {
  return powerDelta(state, item) + item.rarity * 0.001 + item.ilvl * 0.0001;
}

export function salvage(state, id) {
  const inv = state.inventory;
  const i = inv.bag.findIndex((x) => x.id === id);
  if (i < 0) return 0;
  const [item] = inv.bag.splice(i, 1);
  const staub = salvageValue(item);
  state.resources.staub += staub;
  return staub;
}

export function equip(state, id) {
  const inv = state.inventory;
  const i = inv.bag.findIndex((x) => x.id === id);
  if (i < 0) return false;
  const [item] = inv.bag.splice(i, 1);
  const old = inv.equipped[item.slot];
  inv.equipped[item.slot] = item;
  if (old) inv.bag.push(old);
  return true;
}

// ---------- Vergleich ----------
// Kampfkraft mit hypothetischer Ausrüstung; nutzt heroStats über einen Rückruf, um Kreisimporte zu vermeiden
let statsFn = null;
let powerFn = null;
export function setPowerFns(stats, power) { statsFn = stats; powerFn = power; }

export function powerWith(state, item) {
  const eq = { ...state.inventory.equipped, [item.slot]: item };
  return powerFn(statsFn(state, eq));
}

export function powerDelta(state, item) {
  const now = powerFn(statsFn(state));
  return powerWith(state, item) / now - 1;
}

export function isUpgrade(state, item) { return powerDelta(state, item) > 0.004; }

export function bestUpgrades(state) {
  const best = {};
  for (const it of state.inventory.bag) {
    const d = powerDelta(state, it);
    if (d > 0.004 && (!best[it.slot] || d > best[it.slot].d)) best[it.slot] = { it, d };
  }
  return Object.values(best).map((x) => x.it);
}

export function equipBest(state) {
  let n = 0;
  for (;;) {
    const ups = bestUpgrades(state);
    if (!ups.length) return n;
    equip(state, ups[0].id); n++;
  }
}

// Alle Teile im Rucksack, die keine Verbesserung sind (Legendäres bleibt)
export function junk(state) {
  return state.inventory.bag.filter((it) => it.rarity < 4 && !isUpgrade(state, it));
}

export function salvageJunk(state) {
  let staub = 0;
  for (const it of junk(state)) staub += salvage(state, it.id);
  return staub;
}

// ---------- Verbessern (Schmiede) ----------
export function maxPlus(state) { return Math.min(L.maxPlus, level(state, 'schmiede')); }

export function upgradeItemCost(item) {
  const f = 1 + item.ilvl / 10;
  return {
    gold: Math.round(L.upgradeCost.gold[0] * Math.pow(L.upgradeCost.gold[1], item.plus) * f),
    staub: Math.round(L.upgradeCost.staub[0] * Math.pow(L.upgradeCost.staub[1], item.plus) * f),
  };
}

export function findItem(state, id) {
  const inv = state.inventory;
  return inv.bag.find((x) => x.id === id) || SLOT_IDS.map((s) => inv.equipped[s]).find((x) => x && x.id === id) || null;
}

export function itemUpgradeStatus(state, item) {
  if (level(state, 'schmiede') <= 0) return { ok: false, reason: 'Baue erst die Schmiede' };
  if (item.plus >= maxPlus(state)) {
    return { ok: false, max: true, reason: item.plus >= L.maxPlus ? 'Maximal verbessert' : `Schmiede ausbauen für +${item.plus + 1}` };
  }
  const cost = upgradeItemCost(item);
  return { ok: state.gold >= cost.gold && state.resources.staub >= cost.staub, cost };
}

export function upgradeItem(state, id) {
  const item = findItem(state, id);
  if (!item) return false;
  const st = itemUpgradeStatus(state, item);
  if (!st.ok) return false;
  state.gold -= st.cost.gold;
  state.resources.staub -= st.cost.staub;
  item.plus++;
  return true;
}

export function lootHasActions(state) {
  return bestUpgrades(state).length > 0 ||
    SLOT_IDS.some((s) => state.inventory.equipped[s] && itemUpgradeStatus(state, state.inventory.equipped[s]).ok);
}
