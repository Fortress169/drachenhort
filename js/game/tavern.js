// Taverne (v0.53): Kopfgeld-Brett, Wanderhändler, Expeditionen. Reine Logik auf dem Spielstand.
// Zustand: s.village.bounty {day, list}, s.village.trader {day, offers}, s.village.expeditions [].
import { TAC_TAVERN as TV, TAC_AREAS, TAC_MAX_AREA, TAC_SUPPLIES, TAC_VILLAGE as V, TAC_MATERIALS, TAC_RUNES } from '../config/tactics.js';
import { ENEMIES } from '../config/content.js';
import { makeItem, levelRange } from './items.js';
import * as GM from './gems.js';
import * as WD from './world.js';
import * as H from './heroes.js';
import { level, built, freeWorkers, workerLevel, talentOf, merc, mercGainXp } from './village.js';

const HOUR = 3600e3;
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (l) => l[rnd(0, l.length - 1)];
const today = (now) => new Date(now).toDateString();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const reward = (a) => TAC_AREAS[a]?.reward || 1;
export const openAreas = (s) => Object.keys(TAC_AREAS).map(Number).filter((a) => WD.isOpen(s, a));
export const clearedAreas = (s) => openAreas(s).filter((a) => WD.cleared(s, a) > 0);
const topArea = (s) => Math.min(s.progress.unlocked || 1, TAC_MAX_AREA);
const tav = (s) => level(s, 'taverne');

// Gegner eines Gebiets (ohne Boss)
export function areaFoes(a) {
  const A = TAC_AREAS[a], out = new Set([...(A.entry || []), ...(A.fights || []).flat(), ...(A.elites || []).flatMap((e) => e.enemies)]);
  return [...out].filter((k) => ENEMIES[k] && !ENEMIES[k].boss);
}
const gemKey = (better = 0) => GM.key(pick(GM.KINDS), Math.random() < better ? 2 : 1);

// Teil, das zur Gruppe passt: Gebiet = höchstes offenes, Stufe = höchste Gruppenstufe (im Bereich des Gebiets)
export function fitItem(s, rarity, area = topArea(s)) {
  const [lo, hi] = levelRange(area), ids = H.roster(s);
  const top = Math.max(1, ...s.party.map((id) => s.heroes[id]?.level || 1));
  return makeItem({ rarity, tier: area, level: Math.max(lo, Math.min(hi, top)), heroIds: ids.length ? ids : undefined });
}

// ---------- Kopfgeld-Brett ----------
export const bountyCount = (s) => TV.bounty.count[tav(s)] || 0;
function makeBounty(s, avoid, used = []) {
  const kinds = ['kill', 'kill', 'elite'];
  if (clearedAreas(s).length) kinds.push('boss');
  const kind = pick(kinds), B = TV.bounty;
  const fresh = (l) => (l.filter((a) => !used.includes(a)).length ? l.filter((a) => !used.includes(a)) : l);
  const area = kind === 'boss' ? pick(fresh(clearedAreas(s))) : pick(fresh(openAreas(s).slice(-3))); // eher die neueren Gebiete, möglichst verschiedene
  const b = { id: 'b' + uid(), kind, area, have: 0, extra: pick(B.extra[kind]) };
  if (kind === 'kill') {
    const foes = areaFoes(area).filter((k) => !avoid.includes(k));
    b.foe = pick(foes.length ? foes : areaFoes(area)); b.n = rnd(...B.kill.n);
  } else if (kind === 'elite') b.n = rnd(...B.elite.n);
  else b.n = 1;
  if (b.extra === 'rune' && !built(s, 'turm')) b.extra = 'edelstein';
  if (b.extra === 'erz' && !built(s, 'schmiede')) b.extra = 'kraeuter';
  if (b.extra === 'siegel' && !built(s, 'schmiede')) b.extra = 'edelstein';
  return b;
}
export function bounties(s, now = Date.now()) {
  const v = s.village, n = bountyCount(s);
  if (!v.bounty || v.bounty.day !== today(now)) v.bounty = { day: today(now), list: [] };
  const list = v.bounty.list;
  while (list.length < n) list.push(makeBounty(s, list.map((b) => b.foe).filter(Boolean), list.map((b) => b.area)));
  return list;
}
export const bountyDone = (b) => b.have >= b.n;
export function bountyReward(s, b) {
  const B = TV.bounty, k = reward(b.area) * (1 + B.tavernBonus * (tav(s) - 1));
  const r = { gold: Math.round(B[b.kind].gold * k * (b.kind === 'kill' ? 0.75 + b.n / 16 : 1)) };
  if (b.extra === 'erz') r.ore = B.ore[0] + Math.min(B.ore[1] - B.ore[0], b.area - 1);
  if (b.extra === 'kraeuter') r.herbs = B.herbs[0] + Math.min(B.herbs[1] - B.herbs[0], b.area - 1);
  if (b.extra === 'edelstein') r.gem = true;
  if (b.extra === 'rune') r.rune = true;
  if (b.extra === 'siegel') r.seal = b.area;
  return r;
}
export function bountyText(b) {
  const A = TAC_AREAS[b.area];
  if (b.kind === 'kill') return { title: `${b.n} × ${ENEMIES[b.foe]?.name || b.foe}`, sub: A.name };
  if (b.kind === 'elite') return { title: `${b.n} Elite-Gruppen`, sub: A.name };
  return { title: ENEMIES[A.boss?.[0]]?.name || 'Boss', sub: A.name };
}
// Nach einem Lauf: Fortschritt aus run.hunt {kills: {key: n}, elite: n, boss: bool}
export function trackHunt(s, run) {
  const hu = run?.hunt; if (!hu || !s.village.bounty) return [];
  const area = run.area || 1, done = [];
  for (const b of s.village.bounty.list) {
    if (b.claimed || bountyDone(b)) continue;
    if (b.kind === 'kill') b.have += hu.kills?.[b.foe] || 0;
    if (b.kind === 'elite' && b.area === area) b.have += hu.elite || 0;
    if (b.kind === 'boss' && b.area === area && hu.boss) b.have += 1;
    b.have = Math.min(b.n, b.have);
    if (bountyDone(b)) done.push(b);
  }
  return done;
}
export function claimBounty(s, id) {
  const b = s.village.bounty?.list.find((x) => x.id === id);
  if (!b || b.claimed || !bountyDone(b)) return null;
  const r = bountyReward(s, b), out = { gold: r.gold };
  b.claimed = true;
  s.gold += r.gold; s.stats.goldEarned += r.gold;
  if (r.ore) { s.ore = (s.ore || 0) + r.ore; out.ore = r.ore; }
  if (r.herbs) { s.herbs += r.herbs; out.herbs = r.herbs; }
  if (r.gem) { out.gem = gemKey(b.area >= 4 ? 0.3 : 0); GM.addGems(s, { [out.gem]: 1 }); }
  if (r.rune) { out.rune = pick(TAC_RUNES.elements); (s.runes ||= {})[out.rune] = (s.runes[out.rune] || 0) + 1; }
  if (r.seal) { (s.seals ||= {})[r.seal] = (s.seals[r.seal] || 0) + 1; out.seal = r.seal; }
  return out;
}
export const bountiesReady = (s) => (s.village.bounty?.day === today(Date.now()) ? s.village.bounty.list.filter((b) => !b.claimed && bountyDone(b)).length : 0);

// ---------- Wanderhändler ----------
export const traderOpen = (s) => tav(s) >= TV.trader.from;
function makeOffers(s) {
  const T = TV.trader, n = T.count[tav(s)] || 0, area = topArea(s), out = [];
  const add = (o) => out.push({ id: 'h' + uid(), ...o });
  add({ k: 'item', rarity: Math.random() < (T.epic[tav(s)] || 0) ? 3 : 2 });
  add({ k: 'gem', gem: gemKey(area >= 4 ? 0.35 : 0.1) });
  const pool = [];
  if (built(s, 'turm')) pool.push('rune');
  if (built(s, 'schmiede')) pool.push('ore');
  const sup = Object.keys(TAC_SUPPLIES).filter((k) => TAC_SUPPLIES[k].lvl && V.recipes[k]);
  if (sup.length) pool.push('supply');
  pool.push('item');
  while (out.length < n) {
    const k = pick(pool);
    if (k === 'item') add({ k, rarity: Math.random() < (T.epic[tav(s)] || 0) ? 3 : 2 });
    if (k === 'rune') add({ k, el: pick(TAC_RUNES.elements) });
    if (k === 'ore') add({ k, n: T.oreN });
    if (k === 'supply') add({ k, sup: pick(sup), n: 2 });
    if (k !== 'item') pool.splice(pool.indexOf(k), 1); // Rune, Erz und Tränke höchstens einmal
  }
  for (const o of out) if (o.k === 'item') { o.item = fitItem(s, o.rarity, area); o.item.src = { k: 'trader', a: area }; delete o.item.isNew; }
  for (const o of out) o.price = offerPrice(o, area);
  return out;
}
function offerPrice(o, area) {
  const P = TV.trader.price;
  if (o.k === 'item') return Math.round(P.item[o.rarity] * reward(area));
  if (o.k === 'gem') return P.gem[GM.parse(o.gem).q] || P.gem[1];
  if (o.k === 'rune') return P.rune;
  if (o.k === 'ore') return Math.round(P.ore * reward(area));
  if (o.k === 'supply') { const r = V.recipes[o.sup]; return o.n * (P.supply * r.gold + 5 * r.herbs); }
  return 0;
}
export function trader(s, now = Date.now()) {
  if (!traderOpen(s)) return [];
  const v = s.village;
  if (!v.trader || v.trader.day !== today(now) || (v.trader.offers.length < (TV.trader.count[tav(s)] || 0) && !v.trader.bought)) v.trader = { day: today(now), offers: makeOffers(s), bought: 0 };
  return v.trader.offers;
}
export function buy(s, id) {
  const o = trader(s).find((x) => x.id === id);
  if (!o || o.sold || s.gold < o.price) return null;
  s.gold -= o.price; o.sold = true; s.village.trader.bought++;
  if (o.k === 'item') { const it = { ...o.item, isNew: true }; s.items.push(it); return { item: it }; }
  if (o.k === 'gem') GM.addGems(s, { [o.gem]: 1 });
  if (o.k === 'rune') (s.runes ||= {})[o.el] = (s.runes[o.el] || 0) + 1;
  if (o.k === 'ore') s.ore = (s.ore || 0) + o.n;
  if (o.k === 'supply') s.stock[o.sup] = (s.stock[o.sup] || 0) + o.n;
  return { ok: true };
}

// ---------- Expeditionen ----------
const E = TV.expedition;
export const expeditionOpen = (s) => tav(s) >= E.from;
export const expeditionSlots = (s) => E.slots[tav(s)] || 0;
export const expeditions = (s) => (s.village.expeditions ||= []);
export const expeditionAreas = (s) => clearedAreas(s);
export const expeditionNeed = (a) => E.need[a] || 1;
export function expeditionHours(s, crew) {
  const flink = crew.some((w) => talentOf(s, w)?.time);
  return E.hours * (flink ? 1 - V.mercs.talents.flink.time : 1);
}
export function canExpedition(s, area, crew) {
  return expeditionOpen(s) && expeditions(s).length < expeditionSlots(s) && expeditionAreas(s).includes(area)
    && crew.length === E.crew && new Set(crew).size === E.crew
    && crew.every((w) => freeWorkers(s).includes(w) && workerLevel(s, w) >= expeditionNeed(area));
}
// Was ungefähr herauskommt (für die Anzeige)
export function expeditionPreview(s, area) {
  return { gold: Math.round(E.gold * reward(area)), ore: built(s, 'schmiede'), gems: E.gems, rune: built(s, 'turm') ? E.rune : 0,
    seal: built(s, 'schmiede') ? E.seal : 0, material: area >= 5 ? E.material : 0 };
}
export function startExpedition(s, area, crew, now = Date.now()) {
  if (!canExpedition(s, area, crew)) return null;
  const x = { id: 'x' + uid(), area, crew: [...crew], start: now, end: now + expeditionHours(s, crew) * HOUR };
  expeditions(s).push(x);
  return x;
}
export const expeditionDone = (x, now = Date.now()) => now >= x.end;
export function collectExpedition(s, id, now = Date.now()) {
  const list = expeditions(s), x = list.find((e) => e.id === id);
  if (!x || !expeditionDone(x, now)) return null;
  s.village.expeditions = list.filter((e) => e !== x);
  const lv = x.crew.reduce((a, w) => a + workerLevel(s, w), 0) / x.crew.length;
  const k = 1 + E.levelBonus * (lv - 1) * (1 + 0.1 * (tav(s) - 1));
  const out = { area: x.area, gold: Math.round(E.gold * reward(x.area) * k), gems: {} };
  s.gold += out.gold; s.stats.goldEarned += out.gold;
  if (built(s, 'schmiede')) { out.ore = rnd(...E.ore) + Math.floor(x.area / 2); s.ore = (s.ore || 0) + out.ore; }
  const ng = rnd(...E.gems);
  for (let i = 0; i < ng; i++) { const g = gemKey(x.area >= 4 ? 0.35 : 0.1); out.gems[g] = (out.gems[g] || 0) + 1; }
  GM.addGems(s, out.gems);
  if (built(s, 'turm') && Math.random() < E.rune) { out.rune = pick(TAC_RUNES.elements); (s.runes ||= {})[out.rune] = (s.runes[out.rune] || 0) + 1; }
  if (built(s, 'schmiede') && Math.random() < E.seal) { out.seal = x.area; (s.seals ||= {})[x.area] = (s.seals[x.area] || 0) + 1; }
  const lucky = x.crew.some((w) => merc(s, w)?.talent === 'glueck');
  const mk = TAC_AREAS[x.area]?.material || (x.area >= 5 ? 'glutschuppe' : null);
  if (mk && TAC_MATERIALS[mk] && Math.random() < E.material * (lucky ? 2 : 1)) { out.material = mk; WD.addMaterial(s, mk, 1); }
  // Söldner lernen wie auf einer Mission dazu
  out.ups = x.crew.map((w) => { const m = merc(s, w); const up = m && mercGainXp(s, m, (x.end - x.start) / HOUR); return up ? { who: w, level: up } : null; }).filter(Boolean);
  return out;
}
export const expeditionsReady = (s, now = Date.now()) => expeditions(s).filter((x) => expeditionDone(x, now)).length;
