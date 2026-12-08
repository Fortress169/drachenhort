// Dorf Moosbrunn: Gebäude, Produktion, Upgrades, Boni. Reine Logik.
import { BALANCE as B } from '../config/balance.js';

const V = B.village;
export const BUILDING_IDS = ['dorfplatz', 'holzfaeller', 'farm', 'schmiede'];

export function level(state, id) { return state.village.buildings[id] || 0; }

// Fortschritt als Zahl: höchste Stufe, 11 wenn der Boss besiegt ist
function progressValue(state) {
  return state.progress.bossDefeated[0] ? 11 : state.progress.highestStage;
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
  if (id === 'dorfplatz') {
    const need = V.dorfplatz.needsStage[lvl + 1];
    if (progressValue(state) < need) {
      return { ok: false, gated: true, cost, reason: need > 10 ? 'Besiege erst Grunzbart' : `Erreiche erst Stufe ${need}` };
    }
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
  };
}

// Für den Punkt am Dorf-Tab
export function villageHasActions(state) {
  return Math.floor(state.village.stored.holz) >= Math.max(5, storageCap(state) * 0.1) ||
    BUILDING_IDS.some((id) => upgradeStatus(state, id).ok);
}
