// Heldenwerte, Erfahrung, Skills, Gruppe. Reine Logik.
import { BALANCE as B } from '../config/balance.js';
import { SKILLS, HEROES } from '../config/content.js';
import { bonuses } from './village.js';
import { gearTotals, setPowerFns } from './items.js';

// equipped: optional andere Ausrüstung (für Vergleiche)
export function heroStats(state, id = 'bruno', equipped = state.inventory.equipped[id]) {
  const L = state.heroes[id].level;
  const v = bonuses(state);
  const g = gearTotals(equipped);
  const h = B.heroes[id];
  return {
    id,
    maxHp: Math.round((h.hp * Math.pow(h.hpGrowth, L - 1) + g.hp) * (v.hpMult + g.hpPct)),
    atk: (h.atk * Math.pow(h.atkGrowth, L - 1) + g.atk) * (v.atkMult + g.atkPct),
    armor: Math.round(h.armor + h.armorPerLevel * (L - 1) + g.armor),
    interval: h.interval / (1 + g.speed),
    crit: Math.min(0.75, h.crit + g.crit),
    critMult: h.critMult + g.critDmg,
    goldMult: g.goldPct,
    xpMult: 1 + g.xpPct + v.xpBonus,
    kochtopf: g.kochtopf,
    steinherz: g.steinherz,
  };
}

// Kampfkraft als grobe Vergleichsgröße (Leben × Schaden pro Sekunde inkl. Krit)
export function heroPower(stats) {
  const critFactor = 1 + stats.crit * (stats.critMult - 1);
  return stats.maxHp * (stats.atk / stats.interval) * critFactor;
}
setPowerFns(heroStats, heroPower);

// Gruppe: Leben und Schaden addieren sich
export function partyPower(state) {
  let hp = 0, dps = 0;
  for (const id of state.party) {
    const st = heroStats(state, id);
    hp += st.maxHp;
    dps += st.atk / st.interval * (1 + st.crit * (st.critMult - 1));
  }
  return hp * dps;
}

export function xpToNext(level) { return B.xpToNext(level); }

export function topLevel(state) {
  return Math.max(...state.party.map((id) => state.heroes[id].level));
}

// Erfahrung für einen Helden. Wer hinter der Gruppe liegt, lernt schneller.
export function gainXp(state, id, amount) {
  const h = state.heroes[id];
  if (h.level < topLevel(state)) amount = Math.round(amount * B.hero.catchUpXp);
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

// Neues Gruppenmitglied (aus der Taverne)
export function recruit(state, id) {
  if (state.party.includes(id)) return false;
  const h = state.heroes[id];
  const lvl = Math.max(1, topLevel(state) - B.hero.joinLevelsBelow);
  if (h.level < lvl) {
    h.skillPoints += (lvl - h.level) * B.hero.skillPointsPerLevel;
    h.level = lvl;
    h.xp = 0;
  }
  state.party.push(id);
  return true;
}

export function skillValues(id, rank) {
  const s = B.skills[id];
  const r = Math.max(1, rank) - 1;
  switch (id) {
    case 'schildstoss':  return { cooldown: s.cooldown, dmg: s.dmg + s.dmgPerRank * r, stun: s.stun };
    case 'wirbelhieb':   return { cooldown: s.cooldown, dmg: s.dmg + s.dmgPerRank * r };
    case 'eiserner':     return { cooldown: s.cooldown, heal: s.heal + s.healPerRank * r, threshold: s.threshold };
    case 'doppelschuss': return { cooldown: s.cooldown, dmg: s.dmg + s.dmgPerRank * r };
    case 'pfeilregen':   return { cooldown: s.cooldown, dmg: s.dmg + s.dmgPerRank * r };
    case 'adlerauge':    return { cooldown: s.cooldown, crit: s.crit + s.critPerRank * r, duration: s.duration };
  }
  return {};
}

export function skillsOf(heroId) {
  return Object.keys(SKILLS).filter((id) => SKILLS[id].hero === heroId);
}

export function canLearnSkill(state, id) {
  const def = SKILLS[id];
  const h = state.heroes[def.hero];
  const rank = h.skills[id] || 0;
  return state.party.includes(def.hero) && h.skillPoints > 0 && h.level >= def.unlock && rank < def.maxRank;
}

export function learnSkill(state, id) {
  if (!canLearnSkill(state, id)) return false;
  const h = state.heroes[SKILLS[id].hero];
  h.skills[id] = (h.skills[id] || 0) + 1;
  h.skillPoints--;
  return true;
}

export function heroName(id) { return HEROES[id].name; }

// Gibt es etwas zu entscheiden? (für Badges)
export function heroHasActions(state, heroId = null) {
  return Object.keys(SKILLS).some((id) => (!heroId || SKILLS[id].hero === heroId) && canLearnSkill(state, id));
}
