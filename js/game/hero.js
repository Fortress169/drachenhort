// Heldenwerte, Erfahrung, Skills, Gruppe. Reine Logik.
import { BALANCE as B } from '../config/balance.js';
import { SKILLS, HEROES, TALENTS, SPEC_LEVELS, AREAS, elementMult } from '../config/content.js';
import { roster, sortFormation } from '../core/roster.js';
export { roster };
import { bonuses } from './village.js';
import { gearTotals, setPowerFns } from './items.js';

// equipped: optional andere Ausrüstung (für Vergleiche)
export function heroStats(state, id = 'bruno', equipped = state.inventory.equipped[id]) {
  const L = state.heroes[id].level;
  const v = bonuses(state);
  const g = gearTotals(equipped);
  const h = B.heroes[id];
  const t = talentTotals(state, id);
  return {
    id,
    maxHp: Math.round((h.hp * Math.pow(h.hpGrowth, L - 1) + g.hp) * (v.hpMult + g.hpPct + t.hpPct)),
    atk: (h.atk * Math.pow(h.atkGrowth, L - 1) + g.atk) * (v.atkMult + g.atkPct + t.atkPct),
    armor: Math.round((h.armor + h.armorPerLevel * (L - 1) + g.armor) * (1 + t.armorPct)),
    interval: h.interval / (1 + g.speed + t.speed),
    crit: Math.min(0.75, h.crit + g.crit + t.crit),
    critMult: h.critMult + g.critDmg + t.critDmg,
    t,
    goldMult: g.goldPct,
    xpMult: 1 + g.xpPct + v.xpBonus,
    kochtopf: g.kochtopf,
    steinherz: g.steinherz,
    knochenmantel: g.knochenmantel,
    kriegshorn: g.kriegshorn,
    glitzerschuppe: g.glitzerschuppe,
    // Element der normalen Angriffe
    element: id === 'fizzwick' ? (t.iceBasic ? 'eis' : 'feuer') : id === 'sela' ? 'licht' : id === 'nyx' ? 'schatten' : 'phys',
  };
}

// Kampfkraft als grobe Vergleichsgröße (Leben × Schaden pro Sekunde inkl. Krit).
// Bedingte Talente zählen grob mit (z. B. Berserker-Wut zur Hälfte), damit Spezialisieren sichtbar wirkt.
export function heroPower(stats) {
  const critFactor = 1 + stats.crit * (stats.critMult - 1);
  const t = stats.t || {};
  const dmgF = 1 + (t.rage || 0) * 0.5 + (t.counter || 0) * (t.counterDmg || 0) + (t.leech || 0) * 2
    + (t.chain || 0) / (t.every || 1) + (t.bigDmg || 0) * 0.3 + (t.exec || 0) * 0.3
    + (t.firePct || 0) * 0.7 + (t.icePct || 0) * 0.5 + (t.chill || 0) * 0.3 + (t.chainPlus || 0) * 0.3 + (t.weakDmg || 0) * 0.4 + (t.cdr || 0) * 0.6
    + (t.lightPct || 0) * 0.6 + (t.purgePlus || 0) * 0.3 + (t.purgeCdr || 0) * 0.3 + (t.segenPlus || 0) * 2
    + (t.poisonPct || 0) * 0.4 + (t.poisonAll || 0) * 0.15 + (t.opener || 0) * 0.35 + (t.stepPlus || 0) * 0.3;
  // Heilerin: Heilung zählt als zusätzliches Leben
  const hpF = (1 + (t.healPct || 0) + (t.healAll || 0) + (t.healCdr || 0) + (t.reviveFast || 0) + (t.smokePlus || 0)) / (1 - (t.dr || 0) - (t.partyDr || 0) - (t.dodge || 0));
  return stats.maxHp * hpF * (stats.atk / stats.interval) * critFactor * dmgF;
}

// ---------- Spezialisierungen ----------
const TALENT_KEYS = ['armorPct', 'counter', 'counterDmg', 'atkPct', 'rage', 'dr', 'guard', 'leech', 'hpPct', 'healPlus', 'speed',
  'chain', 'every', 'crit', 'critDmg', 'rainPlus', 'stun', 'bigDmg', 'buffPlus', 'exec', 'below',
  'firePct', 'splashFull', 'icePct', 'iceBasic', 'chill', 'chainPlus', 'jumpsPlus', 'partyDr', 'weakDmg', 'cdr',
  'healPct', 'healAll', 'lightPct', 'purgeCdr', 'reviveFast', 'reviveHp', 'segenPlus', 'segenSpeed', 'healCdr', 'purgePlus', 'purgeStun',
  'poisonPct', 'poisonAll', 'opener', 'dodge', 'stepPlus', 'stepReset', 'smokePlus', 'smokeTime'];

export function talentValues(tid, rank) {
  const def = B.talents[tid], out = {};
  const r = Math.max(0, rank);
  for (const [k, v] of Object.entries(def)) if (k !== 'fix') out[k] = v * r;
  if (r > 0) Object.assign(out, def.fix || {});
  return out;
}

// Alle Talentwerte eines Helden zusammengezählt (fehlende = 0)
export function talentTotals(state, id) {
  const out = Object.fromEntries(TALENT_KEYS.map((k) => [k, 0]));
  const hero = state.heroes[id];
  (hero.spec || []).forEach((tid, tier) => {
    if (!tid) return;
    const rank = hero.talent[tier] || 0;
    const def = B.talents[tid];
    for (const [k, x] of Object.entries(def)) if (k !== 'fix') out[k] += x * rank;
    // Feste Werte (z. B. „jeder 3. Schuss“) gelten, sobald der Weg gewählt ist
    Object.assign(out, def.fix || {});
  });
  return out;
}

export function specOptions(heroId, tier) {
  return Object.keys(TALENTS).filter((k) => TALENTS[k].hero === heroId && TALENTS[k].tier === tier);
}

export function specUnlocked(state, heroId, tier) { return state.heroes[heroId].level >= SPEC_LEVELS[tier]; }

// Wählen oder wechseln: kostenlos, die gelernten Ränge wandern mit
export function chooseSpec(state, heroId, tier, tid) {
  const def = TALENTS[tid];
  if (!def || def.hero !== heroId || def.tier !== tier || !specUnlocked(state, heroId, tier)) return false;
  const hero = state.heroes[heroId];
  if (hero.spec[tier] === tid) return false;
  hero.spec[tier] = tid;
  return true;
}

export function canLearnTalent(state, heroId, tier) {
  const hero = state.heroes[heroId];
  return roster(state).includes(heroId) && !!hero.spec[tier] && hero.skillPoints > 0 && (hero.talent[tier] || 0) < B.talents.maxRank;
}

export function learnTalent(state, heroId, tier) {
  if (!canLearnTalent(state, heroId, tier)) return false;
  const hero = state.heroes[heroId];
  hero.talent[tier] = (hero.talent[tier] || 0) + 1;
  hero.skillPoints--;
  return true;
}

// Offene Wahl (Stufe erreicht, aber noch keine Richtung gewählt)
export function pendingSpecs(state, heroId) {
  return SPEC_LEVELS.filter((_, tier) => specUnlocked(state, heroId, tier) && !state.heroes[heroId].spec[tier]).length;
}

// Kann der Held einen Skillpunkt irgendwo ausgeben?
export function canSpendPoint(state, heroId) {
  return skillsOf(heroId).some((k) => canLearnSkill(state, k)) || SPEC_LEVELS.some((_, tier) => canLearnTalent(state, heroId, tier));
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
  return Math.max(...roster(state).map((id) => state.heroes[id].level));
}

// Erfahrung für einen Helden. Wer hinter der Gruppe liegt, lernt schneller.
export function gainXp(state, id, amount) {
  const h = state.heroes[id];
  amount = Math.round(amount * catchUp(state, id));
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

// Aufhol-Faktor: Wer hinter der stärksten Figur liegt, lernt deutlich schneller (je größer der Abstand, desto mehr)
export function catchUp(state, id) {
  const gap = topLevel(state) - state.heroes[id].level;
  return gap > 0 ? Math.min(B.hero.catchUpMax, 1 + gap * B.hero.catchUpPerLevel) : 1;
}

// Neues Gruppenmitglied (aus der Taverne oder nach einem Boss). Startet auf Stufe 1 und holt schnell auf.
// Ist ein Platz frei, kämpft sie/er sofort mit (hinten geschützt), sonst wartet sie/er in der Reserve.
export function recruit(state, id) {
  if (roster(state).includes(id)) return false;
  if (state.party.length < B.hero.partySize) state.party = sortFormation([...state.party, id]);
  else state.bench = sortFormation([...(state.bench || []), id]);
  return true;
}

// Gruppe festlegen (1–4 aus der Truppe), Rest in die Reserve
export function setParty(state, ids, all = roster(state)) {
  const party = sortFormation(ids.filter((x) => all.includes(x))).slice(0, B.hero.partySize);
  if (!party.length) return false;
  state.party = party;
  state.bench = sortFormation(all.filter((x) => !party.includes(x)));
  return true;
}

// Wie gut passt ein Held ins aktuelle Gebiet? Mittel seines Elements gegen die Gegner dort (1 = neutral)
export function areaFit(state, id, area = state.progress.area) {
  const a = AREAS[area];
  const keys = [...new Set([...a.pools.at(-1).enemies, a.boss])];
  const el = heroStats(state, id).element;
  return keys.reduce((x, k) => x + elementMult(el, k), 0) / keys.length;
}

// Vorschlag: Bruno hält vorne, Sela heilt, die übrigen Plätze nach Kampfkraft × Element-Eignung.
// must: wer auf jeden Fall dabei ist (z. B. gerade neu)
export function suggestParty(state, all = roster(state), must = null) {
  const fixed = ['bruno', 'sela', must].filter((x, i, arr) => x && all.includes(x) && arr.indexOf(x) === i);
  const score = (id) => Math.sqrt(heroPower(heroStats(state, id))) * areaFit(state, id);
  const rest = all.filter((x) => !fixed.includes(x)).sort((a, b) => score(b) - score(a));
  return sortFormation([...fixed, ...rest].slice(0, B.hero.partySize));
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
    case 'feuerball':    return { cooldown: s.cooldown, dmg: s.dmg + s.dmgPerRank * r, splash: s.splash };
    case 'frostnova':    return { cooldown: s.cooldown, dmg: s.dmg + s.dmgPerRank * r, slow: s.slow, slowTime: s.slowTime };
    case 'kettenblitz':  return { cooldown: s.cooldown, dmg: s.dmg + s.dmgPerRank * r, jumps: s.jumps };
    case 'heillicht':    return { cooldown: s.cooldown, heal: s.heal + s.healPerRank * r, healBelow: s.healBelow };
    case 'segen':        return { cooldown: s.cooldown, atk: s.atk + s.atkPerRank * r, duration: s.duration };
    case 'laeuterung':   return { cooldown: s.cooldown, dmg: s.dmg + s.dmgPerRank * r };
    case 'giftklinge':   return { cooldown: s.cooldown, dps: s.dps + s.dpsPerRank * r, duration: s.duration };
    case 'schattenschritt': return { cooldown: s.cooldown, dmg: s.dmg + s.dmgPerRank * r };
    case 'rauchbombe':   return { cooldown: s.cooldown, blind: s.blind + s.blindPerRank * r, duration: s.duration };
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
  return roster(state).includes(def.hero) && h.skillPoints > 0 && h.level >= def.unlock && rank < def.maxRank;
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
  const ids = heroId ? [heroId] : roster(state);
  return ids.some((id) => canSpendPoint(state, id) || pendingSpecs(state, id) > 0);
}
