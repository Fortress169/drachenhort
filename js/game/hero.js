// Heldenwerte, Erfahrung, Skills. Reine Logik.
import { BALANCE as B } from '../config/balance.js';
import { SKILLS } from '../config/content.js';
import { bonuses } from './village.js';
import { gearTotals, setPowerFns } from './items.js';

// equipped: optional andere Ausrüstung (für Vergleiche)
export function heroStats(state, equipped = state.inventory.equipped) {
  const L = state.hero.level;
  const v = bonuses(state);
  const g = gearTotals(equipped);
  const h = B.hero;
  return {
    maxHp: Math.round((h.hp * Math.pow(h.hpGrowth, L - 1) + g.hp) * (v.hpMult + g.hpPct)),
    atk: (h.atk * Math.pow(h.atkGrowth, L - 1) + g.atk) * (v.atkMult + g.atkPct),
    armor: Math.round(h.armor + h.armorPerLevel * (L - 1) + g.armor),
    interval: h.interval / (1 + g.speed),
    crit: Math.min(0.75, h.crit + g.crit),
    critMult: h.critMult + g.critDmg,
    goldMult: g.goldPct,
    xpMult: 1 + g.xpPct,
    kochtopf: g.kochtopf,
  };
}

// Kampfkraft als grobe Vergleichsgröße (Leben × Schaden pro Sekunde inkl. Krit)
export function heroPower(stats) {
  const critFactor = 1 + stats.crit * (stats.critMult - 1);
  return stats.maxHp * (stats.atk / stats.interval) * critFactor;
}
setPowerFns(heroStats, heroPower);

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

// Gibt es etwas zu entscheiden? (für Badges)
export function heroHasActions(state) {
  return Object.keys(SKILLS).some((id) => canLearnSkill(state, id));
}
