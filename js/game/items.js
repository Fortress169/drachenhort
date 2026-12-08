// Ausrüstung: Erzeugen, Werte, Vergleich, Anlegen, Zerlegen, Verbessern. Reine Logik.
import { BALANCE as B } from '../config/balance.js';
import { SLOTS, SLOT_IDS, AFFIXES, LEGENDARIES, HEROES } from '../config/content.js';
import { roster } from '../core/roster.js';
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

// Waffen gehören einem Helden (item.for), alle anderen Teile passen allen
function slotInfo(item) {
  return item.slot === 'weapon' ? HEROES[item.for || 'bruno'].weapon : SLOTS[item.slot];
}

function nounFor(item) {
  const n = slotInfo(item).nouns;
  return n[Math.min(n.length - 1, Math.floor((item.ilvl - 1) / 4))];
}

export function canUse(item, heroId) {
  return item.slot !== 'weapon' || (item.for || 'bruno') === heroId;
}

// Für wen ist ein Teil gedacht? Bei Waffen fest, sonst die Heldin / der Held, dem es am meisten bringt
export function bestHeroFor(state, item) {
  if (item.slot === 'weapon') return item.for || 'bruno';
  let best = roster(state)[0], bd = -Infinity;
  for (const id of roster(state)) {
    const d = powerDelta(state, item, id);
    if (d > bd) { bd = d; best = id; }
  }
  return best;
}

function adjective(stem, gender) {
  return stem + ({ m: 'er', f: 'e', n: 'es', p: 'e' })[gender];
}

export function itemName(item) {
  if (item.legendary) return LEGENDARIES[item.legendary].name;
  const g = slotInfo(item).gender;
  const noun = nounFor(item);
  if (item.rarity === 0) return `${adjective('Rostig', g)} ${noun}`;
  const top = item.affixes[0];
  return `${adjective(AFFIXES[top.stat].stem, g)} ${noun}`;
}

export function makeItem(state, ilvl, rarity, slot = pick(SLOT_IDS), legendary = null, forHero = pick(roster(state))) {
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
  if (slot === 'weapon') item.for = forHero;
  item.name = itemName(item);
  return item;
}

export function baseValue(item) {
  const b = L.base[item.slot];
  const v = b.value * Math.pow(b.growth, item.ilvl - 1) * L.rarityMult[item.rarity];
  return v * (1 + item.plus * L.plusBonus);
}

// Zusatzeigenschaft inkl. Verbesserungsstufe
export function affixValue(item, a) {
  return a.value * (1 + item.plus * L.affixPlusBonus);
}

// Summe aller Ausrüstungswerte (für heroStats)
export function gearTotals(equipped) {
  const t = { atk: 0, armor: 0, hp: 0, crit: 0, atkPct: 0, hpPct: 0, critDmg: 0, speed: 0, goldPct: 0, xpPct: 0, kochtopf: false, steinherz: false, glitzerschuppe: false };
  for (const slot of SLOT_IDS) {
    const it = equipped[slot];
    if (!it) continue;
    t[L.base[slot].stat] += baseValue(it);
    for (const a of it.affixes) t[a.stat] += affixValue(it, a);
    if (it.legendary) t[it.legendary] = true;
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
        const key = Object.keys(LEGENDARIES).find((k) => LEGENDARIES[k].boss === enemy.key) || 'kochtopf';
        drops.push(makeItem(state, enemy.ilvl, 4, LEGENDARIES[key].slot, key));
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
      if (it.rarity >= 4 && !inv.autoSalvage[4]) continue; // Legendäres bleibt, außer Auto-Zerlegen ist dafür an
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
  const d = Math.max(...roster(state).map((id) => powerDelta(state, item, id)));
  return d + item.rarity * 0.001 + item.ilvl * 0.0001;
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

// Anlegen aus dem Rucksack. Ein Teil, das schon ein anderer Held trägt, wird umgehängt.
export function equip(state, id, heroId = null) {
  const inv = state.inventory;
  let item = null;
  const i = inv.bag.findIndex((x) => x.id === id);
  if (i >= 0) item = inv.bag[i];
  else {
    const owner = ownerOf(state, id);
    if (!owner) return false;
    item = inv.equipped[owner][findSlot(state, owner, id)];
  }
  heroId = heroId || bestHeroFor(state, item);
  if (!canUse(item, heroId)) return false;
  const eq = inv.equipped[heroId];
  if (eq[item.slot] === item) return false;
  if (i >= 0) inv.bag.splice(i, 1);
  else inv.equipped[ownerOf(state, id)][item.slot] = null;
  const old = eq[item.slot];
  eq[item.slot] = item;
  if (old) inv.bag.push(old);
  return true;
}

function findSlot(state, heroId, id) {
  return SLOT_IDS.find((s) => state.inventory.equipped[heroId][s]?.id === id);
}

// Wer trägt das Teil? (null = im Rucksack)
export function ownerOf(state, id) {
  for (const [hid, eq] of Object.entries(state.inventory.equipped)) {
    if (SLOT_IDS.some((s) => eq[s]?.id === id)) return hid;
  }
  return null;
}

// ---------- Vergleich ----------
// Kampfkraft mit hypothetischer Ausrüstung; nutzt heroStats über einen Rückruf, um Kreisimporte zu vermeiden
let statsFn = null;
let powerFn = null;
export function setPowerFns(stats, power) { statsFn = stats; powerFn = power; }

export function powerWith(state, item, heroId) {
  const eq = { ...state.inventory.equipped[heroId], [item.slot]: item };
  return powerFn(statsFn(state, heroId, eq));
}

export function powerDelta(state, item, heroId = bestHeroFor(state, item)) {
  if (!canUse(item, heroId)) return -1;
  const now = powerFn(statsFn(state, heroId));
  return powerWith(state, item, heroId) / now - 1;
}

// Verbesserung für irgendein Gruppenmitglied?
export function isUpgrade(state, item) {
  return roster(state).some((id) => canUse(item, id) && powerDelta(state, item, id) > 0.004);
}

// Bestes Teil je Held und Platz: [{ it, hero }]
export function bestUpgrades(state) {
  const best = {};
  for (const hero of roster(state)) {
    for (const it of state.inventory.bag) {
      if (!canUse(it, hero)) continue;
      const d = powerDelta(state, it, hero);
      const k = hero + it.slot;
      if (d > 0.004 && (!best[k] || d > best[k].d)) best[k] = { it, hero, d };
    }
  }
  return Object.values(best).sort((a, b) => b.d - a.d);
}

export function equipBest(state) {
  let n = 0;
  for (let guard = 0; guard < 40; guard++) {
    const ups = bestUpgrades(state);
    if (!ups.length) return n;
    equip(state, ups[0].it.id, ups[0].hero); n++;
  }
  return n;
}

// Alle Teile im Rucksack, die keine Verbesserung sind. Legendäres nur, wenn ausdrücklich gewünscht.
export function junk(state, withLegendary = false) {
  return state.inventory.bag.filter((it) => (withLegendary || it.rarity < 4) && !isUpgrade(state, it));
}

export function salvageJunk(state, withLegendary = false) {
  let staub = 0;
  for (const it of junk(state, withLegendary)) staub += salvage(state, it.id);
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
  return inv.bag.find((x) => x.id === id) || allEquipped(state).find((x) => x.id === id) || null;
}

export function allEquipped(state) {
  return Object.values(state.inventory.equipped).flatMap((eq) => SLOT_IDS.map((s) => eq[s]).filter(Boolean));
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
    roster(state).some((h) => SLOT_IDS.some((s) => state.inventory.equipped[h][s] && itemUpgradeStatus(state, state.inventory.equipped[h][s]).ok));
}
