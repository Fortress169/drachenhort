// Dorf Moosbrunn: Gebäude, Produktion, Upgrades, Boni. Reine Logik.
import { BALANCE as B } from '../config/balance.js';
import { AREAS, ENEMIES } from '../config/content.js';
import { recruit } from './hero.js';

const V = B.village;
export const BUILDING_IDS = ['dorfplatz', 'holzfaeller', 'farm', 'schmiede', 'taverne'];

export function level(state, id) { return state.village.buildings[id] || 0; }

// Fortschritt als Zahl: je Gebiet 11 Schritte (Stufe 1–10, Boss besiegt = 11)
export function progressValue(state) {
  const p = state.progress;
  let v = 0;
  p.highest.forEach((h, a) => { v = Math.max(v, a * 11 + (p.bossDefeated[a] ? 11 : h)); });
  return v;
}

// Fortschrittswert als lesbarer Text („Stufe 4 in den Goblin-Höhlen“)
export function describeProgress(need) {
  const a = Math.floor((need - 1) / 11), st = need - a * 11;
  const area = AREAS[a];
  if (!area) return 'Später im Spiel';
  if (st === 11) return `Besiege erst ${ENEMIES[area.boss].name}`;
  return a === 0 ? `Erreiche erst Stufe ${st}` : `Erreiche erst Stufe ${st} in: ${area.name}`;
}

export function isUnlocked(state, id) {
  return progressValue(state) >= (V[id].unlockStage || 0);
}

export function maxLevel(state, id) {
  if (id === 'dorfplatz') return V.dorfplatz.maxLevel;
  return level(state, 'dorfplatz') * V.dorfplatz.capPerLevel;
}

export function upgradeCost(id, lvl) {
  const c = V[id].cost;
  return {
    gold: Math.round(c.gold[0] * Math.pow(c.gold[1], lvl)),
    holz: Math.round(c.holz[0] * Math.pow(c.holz[1], lvl)),
  };
}

// Prüft, ob ein Upgrade möglich ist, und nennt sonst den Grund
export function upgradeStatus(state, id) {
  const lvl = level(state, id);
  if (!isUnlocked(state, id)) return { ok: false, locked: true, reason: `Ab Stufe ${V[id].unlockStage} im Flüsterwald` };
  if (lvl >= maxLevel(state, id)) {
    return { ok: false, max: true, reason: id === 'dorfplatz' ? 'Höchste Stufe erreicht' : 'Dorfplatz ausbauen für höhere Stufen' };
  }
  const cost = upgradeCost(id, lvl);
  const need = V[id].needsStage?.[lvl + 1];
  if (need && progressValue(state) < need) {
    return { ok: false, gated: true, cost, reason: describeProgress(need) };
  }
  const ok = state.gold >= cost.gold && state.resources.holz >= cost.holz;
  return { ok, cost, reason: '' };
}

export function upgrade(state, id) {
  const st = upgradeStatus(state, id);
  if (!st.ok) return false;
  state.gold -= st.cost.gold;
  state.resources.holz -= st.cost.holz;
  state.village.buildings[id] = level(state, id) + 1;
  const joins = id === 'taverne' && V.taverne.recruit[level(state, id)];
  if (joins) recruit(state, joins);
  return true;
}

// Holz pro Sekunde
export function holzPerSecond(state, lvl = level(state, 'holzfaeller')) {
  if (lvl <= 0) return 0;
  return V.holzfaeller.perHour * Math.pow(V.holzfaeller.perHourGrowth, lvl - 1) / 3600;
}

export function storageCap(state) {
  return Math.round(holzPerSecond(state) * V.storageHours * 3600);
}

export function updateVillage(state, dt) {
  const s = state.village.stored;
  s.holz = Math.min(storageCap(state), s.holz + holzPerSecond(state) * dt);
}

export function collect(state) {
  const amount = Math.floor(state.village.stored.holz);
  state.village.stored.holz -= amount;
  state.resources.holz += amount;
  return { holz: amount };
}

export function bonuses(state) {
  return {
    hpMult: 1 + level(state, 'farm') * V.farm.hpBonus,
    atkMult: 1 + level(state, 'schmiede') * V.schmiede.atkBonus,
    goldMult: 1 + (level(state, 'dorfplatz') - 1) * V.dorfplatz.goldBonus,
    xpBonus: Math.max(0, level(state, 'taverne') - 2) * V.taverne.xpBonus,
  };
}

// Für den Punkt am Dorf-Tab
export function villageHasActions(state) {
  return Math.floor(state.village.stored.holz) >= Math.max(5, storageCap(state) * 0.1) ||
    BUILDING_IDS.some((id) => upgradeStatus(state, id).ok);
}
