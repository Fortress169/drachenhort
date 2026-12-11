// Helden außerhalb des Kampfes: Stufen, Erfahrung, Fähigkeits-Ränge, Ausrüstung, Verletzung. Reine Logik auf dem Spielstand.
import { TAC_HEROES, TAC_GROWTH as G, TAC_ITEMS, TAC, TAC_ROSTER, TAC_BASE_HEROES, TAC_RECRUIT, TAC_SPECIAL, TAC_EVOLVE, TAC_ACTIONS, TAC_MATERIALS, TAC_LEGENDARY, heroActionIds, formMult } from '../config/tactics.js';
import { fits, sellValue, reqLevel, setBonus, gemStats } from './items.js';
import { returnGems } from './gems.js';
import * as RS from './research.js';
import { TAC_VILLAGE } from '../config/tactics.js';
// Tempel-Segen des laufenden Laufs (wirkt nur, solange der Lauf läuft)
export const runBlessing = (s) => { const r = s.tactics; return r?.blessing && !['won', 'lost', 'retreat'].includes(r.phase) ? TAC_VILLAGE.blessings[r.blessing] || null : null; };
import { heroPower, heroMods } from './tactics.js';

export const hero = (s, id) => s.heroes[id];
// Wer gehört zur Truppe? (Grundhelden + in der Taverne angeworbene)
export const owned = (s, id) => TAC_BASE_HEROES.includes(id) || (s.recruited || []).includes(id);
export const roster = (s) => TAC_ROSTER.filter((id) => owned(s, id));
// Anwerben: Boss besiegt, Taverne-Stufe, Gold. Gibt { ok, seen, reason } zurück (seen = schon sichtbar als Gerücht).
export function recruitInfo(s, id) {
  const r = TAC_RECRUIT[id], boss = (s.progress.cleared?.[r.boss] || 0) > 0, tav = (s.village?.levels?.taverne || 1) >= r.taverne;
  const reason = !boss ? `Erst den Boss von Gebiet ${r.boss} besiegen` : !tav ? `Taverne Stufe ${r.taverne} nötig` : s.gold < r.gold ? `${r.gold} Gold nötig` : '';
  return { ok: !reason && !owned(s, id), seen: boss, reason, gold: r.gold, level: r.level };
}
export function recruit(s, id) {
  const r = TAC_RECRUIT[id];
  if (!r || !recruitInfo(s, id).ok) return false;
  s.gold -= r.gold; (s.recruited ||= []).push(id);
  const h = s.heroes[id];
  if (h.level < r.level) { h.points = (h.points || 0) + (r.level - h.level); h.level = r.level; h.xp = 0; capPoints(s, id); }
  return true;
}
export const xpNeed = (level) => G.xpNeed[level] || Infinity;
export const levelCost = (level) => G.goldCost[level] || 0;
export const isMax = (s, id) => s.heroes[id].level >= TAC.maxLevel;
export const canLevel = (s, id) => !isMax(s, id) && s.heroes[id].xp >= xpNeed(s.heroes[id].level);
export const rank = (s, id, action) => s.heroes[id].ranks?.[action] || 1;
// Entwicklung: Form 1–3, Titel, Fähigkeiten dieser Form
export const form = (s, id) => s.heroes[id].form || 1;
export const actions = (s, id) => heroActionIds(id, form(s, id));
export const title = (s, id) => TAC_EVOLVE.heroes[id]?.[form(s, id)]?.title || '';
export const maxRankOf = (action) => TAC_ACTIONS[action]?.maxRank || G.maxRank;
// Fähigkeits-Punkte: höchstens so viele, wie sich noch verteilen lassen (Summe der offenen Ränge)
export const maxPoints = (s, id) => actions(s, id).reduce((n, a) => n + maxRankOf(a) - 1, 0);
export const spentPoints = (s, id) => actions(s, id).reduce((n, a) => n + rank(s, id, a) - 1, 0);
export const freePoints = (s, id) => Math.max(0, Math.min(s.heroes[id].points || 0, maxPoints(s, id) - spentPoints(s, id)));
const capPoints = (s, id) => { s.heroes[id].points = freePoints(s, id); };
export const injured = (s, id, now = Date.now()) => (s.heroes[id].injuredUntil || 0) > now;
export const healCost = (s, id) => G.healCost * s.heroes[id].level;

// Ausgerüstete Teile eines Helden
export function equipped(s, id) {
  const eq = s.equip[id] || {};
  return TAC_ITEMS.slotOrder.map((slot) => s.items.find((it) => it.id === eq[slot]) || null);
}
// Alle Werte für den Kampf
export function stats(s, id, now = Date.now()) {
  const d = TAC_HEROES[id], h = s.heroes[id], L = h.level;
  const st = { hp: 0, dmg: 0, crit: 0, armor: 0, speed: 0, leech: 0, heal: 0 }, el = {};
  const eq = equipped(s, id), sb = setBonus(eq), sp = {};
  let hpPct = (sb.stats.hpPct || 0) + RS.bonus(s, 'hpPct', now);
  st.dmg += RS.bonus(s, 'dmg', now);
  const bl = runBlessing(s); if (bl) { hpPct += bl.hpPct || 0; st.dmg += bl.dmg || 0; }
  const elAll = RS.bonus(s, 'elAll', now); if (elAll) sp.elAll = elAll;
  const rune = eq[0]?.rune || null;
  for (const it of eq) if (it) {
    for (const [k, v] of Object.entries(it.stats)) { if (k in st) st[k] += v; else el[k] = (el[k] || 0) + v; }
    for (const [k, v] of Object.entries(gemStats(it))) { if (k === 'hpPct') hpPct += v; else st[k] += v; }
    if (it.legend) for (const [k, v] of Object.entries(TAC_LEGENDARY[it.legend]?.sp || {})) sp[k] = (sp[k] || 0) + v;
  }
  for (const [k, v] of Object.entries(sb.stats)) if (k in st) st[k] += v;
  const f = h.form || 1, fm = formMult(f);
  // Ab Stufe 11 bringt jede Stufe mehr (Kapitel 2)
  const lo = Math.min(L, 10) - 1, hi = Math.max(0, L - 10);
  const maxHp = Math.round((d.hp * G.base * fm.hp * (1 + G.hpPerLevel * lo + G.hpPerLevel2 * hi) + st.hp) * (1 + hpPct));
  const inj = injured(s, id, now);
  return {
    maxHp, hp: inj ? Math.round(maxHp * G.injuryHp) : maxHp,
    dmg: G.base * fm.dmg * (1 + G.dmgPerLevel * lo + G.dmgPerLevel2 * hi) * (1 + st.dmg),
    crit: st.crit, armor: Math.min(0.5, st.armor), speed: d.speed + st.speed, speedBonus: st.speed,
    leech: Math.min(0.4, st.leech), heal: st.heal, el, sp, rune, wards: sb.wards, sets: sb.sets,
    ranks: { ...(h.ranks || {}) }, injured: inj, form: f,
  };
}

// Laufender Lauf: Stufe, Ränge und Ausrüstung sofort übernehmen. Erlittener Schaden bleibt, Gefallene bleiben am Boden.
export function syncRun(s, now = Date.now()) {
  const r = s.tactics;
  if (!r?.heroes?.length || ['won', 'lost', 'retreat'].includes(r.phase)) return;
  for (const x of r.heroes) {
    if (!s.heroes[x.id]) continue;
    const st = stats(s, x.id, now), lost = x.maxHp - x.hp;
    if (st.maxHp !== x.maxHp) { x.maxHp = st.maxHp; if (!x.down) x.hp = Math.max(1, st.maxHp - lost); }
    x.mods = heroMods(st);
  }
  r.goldBonus = RS.bonus(s, 'gold', now) + (runBlessing(s)?.gold2 || 0);
}
// Debug: ohne Kosten eine Stufe höher (mit Fähigkeits-Punkt)
export function debugLevel(s, id) { const h = s.heroes[id]; if (isMax(s, id)) return; h.level++; h.xp = 0; h.points = (h.points || 0) + 1; capPoints(s, id); }

// Erfahrung verteilen (über der Gebietsgrenze nur ein Bruchteil). Gibt [{id, xp}] zurück.
// Magierturm: Erfahrungs-Bonus (hier statt in village.js, damit jede Erfahrung ihn bekommt)
export const towerXp = (s) => ((s.village?.built || []).includes('turm') ? TAC_SPECIAL.tower.xp[s.village.levels.turm || 1] || 0 : 0);
export function grantXp(s, ids, amount, area = s.progress.area) {
  const cap = G.areaCap[area] ?? TAC.maxLevel;
  amount *= 1 + towerXp(s) + RS.bonus(s, 'xp');
  return ids.map((id) => {
    const h = s.heroes[id];
    if (isMax(s, id)) return { id, xp: 0 };
    const xp = Math.max(1, Math.round(amount * (h.level >= cap ? G.overCap : 1)));
    h.xp += xp;
    return { id, xp };
  });
}
// Aufsteigen: kostet Erfahrung und Gold, gibt einen Fähigkeits-Punkt
export function levelUp(s, id) {
  const h = s.heroes[id], cost = levelCost(h.level);
  if (!canLevel(s, id) || s.gold < cost) return false;
  s.gold -= cost; h.xp -= xpNeed(h.level); h.level++; h.points = (h.points || 0) + 1; capPoints(s, id);
  return true;
}
export function rankUp(s, id, action) {
  const h = s.heroes[id];
  if (!(freePoints(s, id) > 0) || !actions(s, id).includes(action) || rank(s, id, action) >= maxRankOf(action)) return false;
  (h.ranks ||= {})[action] = rank(s, id, action) + 1; h.points--;
  return true;
}

// Verletzung nach dem Lauf / sofort heilen
export function injure(s, ids, now = Date.now(), hours = G.injuryHours) { for (const id of ids) s.heroes[id].injuredUntil = now + hours * 3600e3; }
export function healNow(s, id) {
  const c = healCost(s, id);
  if (!injured(s, id) || s.gold < c) return false;
  s.gold -= c; s.heroes[id].injuredUntil = 0;
  return true;
}

// Ausrüstung. Anlegen erst ab der Stufe des Teils. Entwickelte Helden behalten ihre höchste Stufe dafür (peak).
export const gearLevel = (s, id) => Math.max(s.heroes[id].level, s.heroes[id].peak || 0);
export const canWear = (s, id, it) => fits(it, id) && reqLevel(it) <= gearLevel(s, id);
// Alte Stände: entwickelte Helden (v0.27.0) bekommen ihre Höchststufe als peak; Teile, die ein Held noch nicht tragen darf, zurück in die Tasche
export function normalize(s) {
  for (const h of Object.values(s.heroes)) if ((h.form || 1) > 1 && !h.peak) h.peak = TAC.maxLevel;
  let n = 0;
  for (const [id, eq] of Object.entries(s.equip || {})) for (const [slot, itemId] of Object.entries(eq)) {
    const it = s.items.find((x) => x.id === itemId);
    if (it && s.heroes[id] && !canWear(s, id, it)) { delete eq[slot]; n++; }
  }
  return n;
}
export function equip(s, heroId, itemId) {
  const it = s.items.find((x) => x.id === itemId);
  if (!it || !canWear(s, heroId, it)) return false;
  for (const eq of Object.values(s.equip)) for (const k of Object.keys(eq)) if (eq[k] === itemId) delete eq[k];
  (s.equip[heroId] ||= {})[it.slot] = itemId;
  return true;
}
// Anlegen durch den Spieler: wie equip, und das Teil ist nicht mehr „neu“
export function wear(s, heroId, itemId) {
  const ok = equip(s, heroId, itemId);
  if (ok) delete s.items.find((x) => x.id === itemId).isNew;
  return ok;
}
// Ausrüstungs-Glanz: 0 kaum, 1 grün, 2 blau, 3 lila, 4 gold (legendäre Waffe) – Summe der Seltenheiten, leere Plätze zählen nichts
export function gearAura(s, id) {
  const eq = equipped(s, id), sc = eq.reduce((a, it) => a + (it ? Math.min(3, it.rarity) + 1 : 0), 0);
  if (eq.some((it) => it?.legend)) return 4;
  return sc >= 14 ? 3 : sc >= 10 ? 2 : sc >= 6 ? 1 : 0;
}
export const newCount = (s) => s.items.filter((it) => it.isNew).length;
export function unequip(s, heroId, slot) { if (s.equip[heroId]) delete s.equip[heroId][slot]; }
export const wearer = (s, itemId) => Object.keys(s.equip).find((id) => Object.values(s.equip[id]).includes(itemId)) || null;
export function sell(s, itemId) {
  const it = s.items.find((x) => x.id === itemId);
  if (!it || wearer(s, itemId)) return 0;
  s.items = s.items.filter((x) => x !== it); returnGems(s, it);
  const g = sellValue(it); s.gold += g;
  return g;
}
// Stärke eines Helden (zum Vergleichen), mit Stufe und Ausrüstung
export const levelReady = (s) => roster(s).filter((id) => canLevel(s, id) || freePoints(s, id) > 0);

// Entwicklung zur nächsten Form: Höchststufe + Material + Gold. Danach Stufe 1, Ränge und Punkte zurück.
export function evolveInfo(s, id) {
  const f = form(s, id) + 1, ev = TAC_EVOLVE.heroes[id]?.[f], fd = TAC_EVOLVE.forms[f];
  if (!ev || !fd) return null;
  const c = fd.cost, have = s.materials?.[c.material] || 0, mat = TAC_MATERIALS[c.material];
  const reason = s.heroes[id].level < c.level ? `Erst Stufe ${c.level} erreichen` : have < c.count ? `${c.count}× ${mat.name} nötig (${have} da)` : s.gold < c.gold ? `${c.gold} Gold nötig` : '';
  return { form: f, title: ev.title, master: ev.master, cost: c, mat, have, ok: !reason, reason, levelOk: s.heroes[id].level >= c.level };
}
export function evolve(s, id) {
  const i = evolveInfo(s, id);
  if (!i?.ok) return false;
  const h = s.heroes[id];
  s.gold -= i.cost.gold; s.materials[i.cost.material] -= i.cost.count;
  h.peak = Math.max(h.peak || 0, h.level); h.form = i.form; h.level = 1; h.xp = 0; h.ranks = {}; h.points = 0;
  return true;
}

// Stärke eines Helden mit seiner jetzigen Ausrüstung
export const power = (s, id) => { const st = stats(s, id); return heroPower(id, st.maxHp, heroMods(st)); };
// Gruppenstärke = Summe der 4 Helden der aktuellen Gruppe
export const partyPower = (s) => (s.party || []).filter((id) => s.heroes[id]).reduce((a, id) => a + power(s, id), 0);
// Wie gut passt die Gruppe zu einer empfohlenen Stärke? ok ≥ 100 %, mid ≥ 80 %, low darunter
export const powerFit = (have, need) => (!need ? '' : have >= need ? 'ok' : have >= need * 0.8 ? 'mid' : 'low');
// Stärke-Gewinn, wenn der Held dieses Teil anlegt (0, wenn er es nicht tragen darf)
export function gainOf(s, id, it) {
  if (!canWear(s, id, it)) return 0;
  const before = power(s, id), saved = JSON.stringify(s.equip);
  equip(s, id, it.id);
  const after = power(s, id);
  s.equip = JSON.parse(saved);
  return after - before;
}
// Bestes anlegen: je Platz das stärkste freie Teil (nichts, was ein anderer Held trägt). Gibt die Anzahl Wechsel zurück.
export function bestChanges(s, id) {
  const out = [];
  for (const slot of TAC_ITEMS.slotOrder) {
    let best = null, bestG = 0;
    for (const it of s.items) {
      if (it.slot !== slot || wearer(s, it.id) || !canWear(s, id, it)) continue;
      const g = gainOf(s, id, it);
      if (g > bestG) { bestG = g; best = it; }
    }
    if (best) out.push(best);
  }
  return out;
}
export function equipBest(s, ids) {
  let n = 0;
  for (let pass = 0; pass < 4; pass++) {
    let k = 0;
    for (const id of ids) for (const it of bestChanges(s, id)) if (wear(s, id, it.id)) k++;
    n += k; if (!k) break;
  }
  return n;
}
// Wem bringt ein Teil aus der Tasche etwas? (für ⬆ in der Tasche)
export const upgradeFor = (s, it) => roster(s).filter((id) => fits(it, id) && gainOf(s, id, it) > 0);
// Teile, die niemandem etwas bringen: wer es tragen darf, wird nicht stärker. Teile, die noch niemand tragen darf, bleiben (für später).
export function sellable(s) {
  return s.items.filter((it) => {
    if (wearer(s, it.id) || it.set || it.legend) return false; // Set-Teile und Legendäres nie automatisch verkaufen
    const ids = roster(s).filter((id) => fits(it, id) && canWear(s, id, it));
    return ids.length > 0 && ids.every((id) => gainOf(s, id, it) <= 0);
  });
}
export function sellMany(s, items) { let g = 0; for (const it of items) g += sell(s, it.id); return g; }
