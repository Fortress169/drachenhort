// Heldenwerte, Erfahrung, Skills, Training. Reine Logik.
import { BALANCE as B } from '../config/balance.js';
import { SKILLS } from '../config/content.js';

export function heroStats(state) {
  const L = state.hero.level;
  const t = state.training;
  const h = B.hero;
  return {
    maxHp: Math.round(h.hp * Math.pow(h.hpGrowth, L - 1) * (1 + t.armor * B.training.armor.bonus)),
    atk: h.atk * Math.pow(h.atkGrowth, L - 1) * (1 + t.blade * B.training.blade.bonus),
    armor: Math.round(h.armor + h.armorPerLevel * (L - 1)),
    interval: h.interval,
    crit: h.crit,
    critMult: h.critMult,
  };
}

// Kampfkraft als grobe Vergleichsgröße (Leben × Schaden pro Sekunde)
export function heroPower(stats) {
  return stats.maxHp * (stats.atk / stats.interval);
}

export function xpToNext(level) { return B.xpToNext(level); }

export function gainXp(state, amount) {
  const h = state.hero;
  h.xp += amount;
  let levels = 0;
  while (h.xp >= xpToNext(h.level)) {
    h.xp -= xpToNext(h.level);
    h.level++;
    h.skillPoints += B.hero.skillPointsPerLevel;
    levels++;
  }
  return levels;
}

export function skillValues(id, rank) {
  const s = B.skills[id];
  const r = Math.max(1, rank) - 1;
  switch (id) {
    case 'schildstoss': return { cooldown: s.cooldown, dmg: s.dmg + s.dmgPerRank * r, stun: s.stun };
    case 'wirbelhieb':  return { cooldown: s.cooldown, dmg: s.dmg + s.dmgPerRank * r };
    case 'eiserner':    return { cooldown: s.cooldown, heal: s.heal + s.healPerRank * r, threshold: s.threshold };
  }
  return {};
}

export function canLearnSkill(state, id) {
  const def = SKILLS[id];
  const rank = state.hero.skills[id] || 0;
  return state.hero.skillPoints > 0 && state.hero.level >= def.unlock && rank < def.maxRank;
}

export function learnSkill(state, id) {
  if (!canLearnSkill(state, id)) return false;
  state.hero.skills[id] = (state.hero.skills[id] || 0) + 1;
  state.hero.skillPoints--;
  return true;
}

export function trainingCost(id, level) {
  const t = B.training[id];
  return Math.round(t.costBase * Math.pow(t.costGrowth, level));
}

export function canBuyTraining(state, id) {
  return state.gold >= trainingCost(id, state.training[id]);
}

export function buyTraining(state, id) {
  if (!canBuyTraining(state, id)) return false;
  state.gold -= trainingCost(id, state.training[id]);
  state.training[id]++;
  return true;
}

// Gibt es etwas zu entscheiden? (für Badges)
export function heroHasActions(state) {
  return Object.keys(SKILLS).some((id) => canLearnSkill(state, id)) ||
    Object.keys(B.training).some((id) => canBuyTraining(state, id));
}
