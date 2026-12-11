// Dorf: Schatztruhe (idle), Missionen mit freien Helden und Söldnern, Tempel, Kräuterhütte, Vorräte-Lager.
// Reine Logik auf dem Spielstand; alle Zeiten in ms (Date.now()).
import { TAC_VILLAGE as V, TAC_GROWTH as G, TAC_SUPPLIES, TAC_HEROES, TAC_EPOCHS as E, TAC_SPECIAL as SP, TAC_ITEMS, TAC_MAX_AREA, TAC_AREAS, TAC_CHEST } from '../config/tactics.js';
import * as GM from './gems.js';
import * as WD from './world.js';
import * as H from './heroes.js';
import { makeItem, levelRange } from './items.js';
import { track } from './quests.js';

const HOUR = 3600e3;
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (l) => l[rnd(0, l.length - 1)];
export const BASE = Object.keys(V.buildings);
export const isSpecial = (b) => !!SP.buildings[b];
export const level = (s, b) => (isSpecial(b) ? (built(s, b) ? s.village.levels[b] || 1 : 0) : s.village.levels[b] || 1);
// Höchststufe: Grundgebäude je nach Epoche (ältere höhere Stufen bleiben erhalten), Sondergebäude fest
export const maxLevel = (s, b) => (isSpecial(b) ? SP.maxLevel : Math.max(epochDef(s).maxLevel, s.village.levels[b] || 1));
export const capLevel = (s, b) => (isSpecial(b) ? SP.maxLevel : epochDef(s).maxLevel); // was die Epoche erlaubt
export function upgradeCost(s, b) {
  const l = level(s, b);
  if (!l || l >= capLevel(s, b)) return null;
  return (isSpecial(b) ? SP.upgradeCost : V.upgradeCost)[l];
}
// Ist das Gebäude nur durch die Epoche gedeckelt (nicht durch die absolute Höchststufe)?
export const epochCapped = (s, b) => !isSpecial(b) && level(s, b) >= capLevel(s, b) && level(s, b) < V.maxLevel;
export function upgrade(s, b) {
  const c = upgradeCost(s, b);
  if (c == null || s.gold < c) return false;
  s.gold -= c; s.village.levels[b] = level(s, b) + 1;
  return true;
}

// ---------- Epochen: Dorf → Stadt → Burg ----------
export const epoch = (s) => Math.min(E.length - 1, s.village.epoch || 0);
export const epochDef = (s) => E[epoch(s)];
export const nextEpoch = (s) => E[epoch(s) + 1] || null;
// Bedingungen für die nächste Epoche: [{ text, ok }]
export function epochNeeds(s) {
  const n = nextEpoch(s);
  if (!n) return [];
  const low = BASE.filter((b) => level(s, b) < n.need);
  const boss = (s.progress.cleared?.[n.boss] || 0) > 0;
  return [
    { key: 'lvl', ok: !low.length, text: `Alle Gebäude auf Stufe ${n.need}`, missing: low },
    { key: 'boss', ok: boss, text: `Boss von Gebiet ${n.boss} besiegt`, area: n.boss },
    { key: 'gold', ok: s.gold >= n.gold, text: `${n.gold} Gold` },
  ];
}
export const canAdvance = (s) => !!nextEpoch(s) && epochNeeds(s).every((x) => x.ok);
export function advance(s) {
  if (!canAdvance(s)) return false;
  s.gold -= nextEpoch(s).gold; s.village.epoch = epoch(s) + 1;
  return true;
}

// ---------- Bauplätze: Schmiede / Magierturm ----------
export const built = (s, b) => (s.village.built || []).includes(b);
export const plots = (s) => epochDef(s).plots;
export const freePlots = (s) => plots(s) - (s.village.built || []).length;
export function build(s, b) {
  if (!isSpecial(b) || built(s, b) || freePlots(s) <= 0 || s.gold < SP.build) return false;
  s.gold -= SP.build; (s.village.built ||= []).push(b); s.village.levels[b] = 1;
  return true;
}
// Schmiede: Teil verbessern (+8 % auf alle Werte je Plus)
export const forgeMax = (s) => SP.forge.maxPlus[level(s, 'schmiede')] || 0;
export const forgeCost = (it) => Math.round(SP.forge.cost * (it.rarity + 1) * (it.tier || 1) * ((it.plus || 0) + 1));
export const canForge = (s, it) => built(s, 'schmiede') && (it.plus || 0) < forgeMax(s);
export function forge(s, itemId) {
  const it = s.items.find((x) => x.id === itemId);
  if (!it || !canForge(s, it) || s.gold < forgeCost(it)) return false;
  s.gold -= forgeCost(it);
  it.base ||= { ...it.stats }; it.baseName ||= it.name;
  it.plus = (it.plus || 0) + 1;
  const k = 1 + SP.forge.step * it.plus;
  for (const [st, v] of Object.entries(it.base)) it.stats[st] = st === 'hp' ? Math.round(v * k) : Math.round(v * k * 1000) / 1000;
  it.name = `${it.baseName} +${it.plus}`;
  track(s, 'forge');
  return true;
}
// Magierturm: Erfahrungs-Bonus und Fähigkeiten neu verteilen
export const xpBonus = (s) => H.towerXp(s);
export const respecCost = (s) => SP.tower.respec[level(s, 'turm')] ?? 0;
export const spentPoints = (s, id) => Object.values(s.heroes[id].ranks || {}).reduce((a, r) => a + Math.max(0, r - 1), 0);
export function respec(s, id) {
  const c = respecCost(s), n = spentPoints(s, id);
  if (!built(s, 'turm') || !n || s.gold < c) return false;
  s.gold -= c; s.heroes[id].ranks = {}; s.heroes[id].points = (s.heroes[id].points || 0) + n;
  return true;
}

// ---------- Schatztruhe ----------
export const chestCapHours = (s) => V.chest.capHours + V.chest.capPerLevel * (level(s, 'truhe') - 1);
export function chestRates(s) {
  const k = (1 + V.chest.step * (level(s, 'truhe') - 1)) * (s.progress.bossKills > 0 ? V.chest.bossBonus : 1) * (1 + (epochDef(s).chestBonus || 0));
  return { gold: V.chest.gold * k, xp: V.chest.xp * k, herbs: V.chest.herbs * k };
}
export function chestHours(s, now = Date.now()) { return Math.min(chestCapHours(s), Math.max(0, (now - s.village.chestSince) / HOUR)); }
export function chestContent(s, now = Date.now()) {
  const t = chestHours(s, now), r = chestRates(s);
  return { gold: Math.floor(r.gold * t), xp: Math.floor(r.xp * t), herbs: Math.floor(r.herbs * t), hours: t, full: t >= chestCapHours(s) };
}
// Abholen: Gold und Kräuter ins Dorf, Erfahrung an die aktuelle Gruppe
// Edelsteine ab Stufe 2: je gemEvery Stunden einer (Rest als Chance)
export const chestGemEvery = (s) => TAC_CHEST.gemEvery[level(s, 'truhe')] || 0;
function chestGems(s, hours) {
  const every = chestGemEvery(s); if (!every) return {};
  const x = hours / every, n = Math.floor(x) + (Math.random() < x % 1 ? 1 : 0), out = {};
  for (let i = 0; i < n; i++) { const g = GM.key(pick(GM.KINDS), Math.random() < (TAC_CHEST.betterGem[level(s, 'truhe')] || 0) ? 2 : 1); out[g] = (out[g] || 0) + 1; }
  return out;
}
export function collectChest(s, now = Date.now()) {
  const c = chestContent(s, now);
  if (!c.gold && !c.xp && !c.herbs) return null;
  s.gold += c.gold; s.stats.goldEarned += c.gold; s.herbs += c.herbs;
  c.gems = chestGems(s, c.hours); GM.addGems(s, c.gems);
  const xpBy = c.xp ? H.grantXp(s, s.party, c.xp) : [];
  s.village.chestSince = now;
  track(s, 'chest');
  return { ...c, xpBy };
}

// ---------- Missionen und Söldner ----------
const M = V.mission, MR = V.mercs;
export const missionSlots = (s) => M.slots[level(s, 'taverne')];
export const mercMax = (s) => MR.max[level(s, 'taverne')];
// Gebiete für Missionen: die Höhlen immer, dazu jedes befreite Gebiet
export const missionAreas = (s) => Object.keys(M.areas).map(Number).filter((a) => a === 1 || WD.cleared(s, a) > 0 || WD.cleared(s, a - 1) > 0);
export function makeOffer(s, hours) {
  const kind = pick(Object.keys(M.kinds)), areas = missionAreas(s);
  const area = pick(areas);
  return { id: 'm' + Math.random().toString(36).slice(2, 8), kind, area, hours: hours ?? pick(M.hours), place: pick(M.places) };
}
export const missionName = (o) => M.areas[o.area || 1].names[o.kind] || M.kinds[o.kind].name;
export const missionNeed = (o) => M.areas[o.area || 1].need;
export function ensureOffers(s) {
  const m = s.village.missions;
  while (m.offers.length < 3) m.offers.push(makeOffer(s, M.hours[m.offers.length % 3]));
}
// Tagesgeschenk: einmal am Tag ein Teil (passend zur Gruppe) und ein paar Kräuter
export const giftReady = (s, now = Date.now()) => s.village.giftDay !== today(now);
export function openGift(s, now = Date.now()) {
  if (!giftReady(s, now)) return null;
  s.village.giftDay = today(now);
  const lv = level(s, 'truhe'), G = TAC_CHEST.gift;
  const area = Math.min(s.progress.unlocked || 1, TAC_MAX_AREA), [lo, hi] = levelRange(area);
  const top = Math.max(1, ...s.party.map((id) => s.heroes[id]?.level || 1));
  const item = makeItem({ rarity: Math.random() < (G.epic[lv] || 0) ? 3 : 2, tier: area, level: Math.max(lo, Math.min(hi, top)), heroIds: H.roster(s) });
  item.src = { k: 'gift', a: area };
  s.items.push(item);
  const herbs = G.herbs[lv] || 0; s.herbs += herbs;
  return { item, herbs };
}

// Wer kann auf Mission? Helden außerhalb der Gruppe plus Söldner, jeweils nicht schon unterwegs.
export function busy(s, who) { return s.village.missions.active.some((a) => a.who === who) || (s.village.expeditions || []).some((x) => x.crew.includes(who)); }
export function freeWorkers(s) {
  const heroes = H.roster(s).filter((id) => !s.party.includes(id) && !busy(s, id));
  const mercs = s.village.mercs.filter((m) => !busy(s, m.id)).map((m) => m.id);
  return [...heroes, ...mercs];
}
export const merc = (s, who) => s.village.mercs.find((m) => m.id === who) || null;
export const workerName = (s, who) => merc(s, who)?.name;
export const workerLevel = (s, who) => (s.heroes[who] ? s.heroes[who].level : merc(s, who)?.level || 1);
export const talentOf = (s, who) => MR.talents[merc(s, who)?.talent] || null;
export const canGo = (s, offer, who) => workerLevel(s, who) >= missionNeed(offer);
export const tavernMult = (s) => 1 + M.tavernBonus * (level(s, 'taverne') - 1);
// Ertrag: Grundwert × Art × Stunden × Gebiet (nur Gold) × Taverne × Stufe × Talent
export function missionReward(s, offer, who) {
  const k = M.kinds[offer.kind], A = M.areas[offer.area || 1], tal = who ? talentOf(s, who) : null;
  const f = offer.hours * tavernMult(s) * (1 + M.levelBonus * (workerLevel(s, who) - 1));
  return {
    gold: Math.round(M.gold * k.gold * f * A.gold * (1 + (tal?.gold || 0))),
    herbs: Math.round(M.herbs * k.herbs * f * (1 + (tal?.herbs || 0))),
    itemChance: Math.min(0.9, k.item * offer.hours * (1 + (tal?.item || 0))),
    matChance: tal?.mat && (offer.area || 1) >= tal.matFrom ? Math.min(0.5, tal.mat * offer.hours) : 0,
    hours: offer.hours * (1 - (tal?.time || 0)),
  };
}
export function startMission(s, offerId, who, now = Date.now()) {
  const m = s.village.missions, o = m.offers.find((x) => x.id === offerId);
  if (!o || m.active.length >= missionSlots(s) || !freeWorkers(s).includes(who) || !canGo(s, o, who)) return false;
  const reward = missionReward(s, o, who);
  m.offers = m.offers.filter((x) => x !== o);
  m.active.push({ ...o, who, start: now, end: now + reward.hours * HOUR, reward });
  ensureOffers(s);
  track(s, 'mission');
  return true;
}
export const missionDone = (a, now = Date.now()) => now >= a.end;
export function collectMission(s, id, now = Date.now()) {
  const m = s.village.missions, a = m.active.find((x) => x.id === id);
  if (!a || !missionDone(a, now)) return null;
  m.active = m.active.filter((x) => x !== a);
  s.gold += a.reward.gold; s.stats.goldEarned += a.reward.gold; s.herbs += a.reward.herbs;
  let item = null, material = null, up = null;
  if (Math.random() < a.reward.itemChance) {
    const tier = Math.min(a.area || 1, TAC_MAX_AREA);
    item = makeItem({ rarity: a.hours >= 8 ? rnd(1, 2) : rnd(0, 1), tier, heroIds: H.roster(s) }); item.src = { k: 'mission', a: tier }; s.items.push(item); s.stats.bestRarity = Math.max(s.stats.bestRarity || 0, item.rarity);
  }
  if (a.reward.matChance && Math.random() < a.reward.matChance) { material = 'glutschuppe'; WD.addMaterial(s, material, 1); }
  const mc = merc(s, a.who);
  if (mc) up = mercGainXp(s, mc, a.hours);
  track(s, 'missionDone');
  return { ...a.reward, item, material, up, who: a.who };
}
export function cancelMission(s, id) { const m = s.village.missions; m.active = m.active.filter((x) => x.id !== id); }

// Söldner: Stufe, Erfahrung (Stunden), Talent
export const mercCap = (s) => Math.min(MR.maxLevel, MR.levelPerTavern * level(s, 'taverne'));
export const mercNeed = (lvl) => MR.xpPerLevel * lvl;
export const mercCost = (lvl) => MR.cost.base + MR.cost.perLevel * (lvl - 1);
export function mercGainXp(s, mc, hours) {
  const before = mc.level;
  mc.xp = (mc.xp || 0) + hours;
  while (mc.level < mercCap(s) && mc.xp >= mercNeed(mc.level)) { mc.xp -= mercNeed(mc.level); mc.level++; }
  if (mc.level >= mercCap(s)) mc.xp = Math.min(mc.xp, mercNeed(mc.level));
  return mc.level > before ? mc.level : null;
}
const today = (now) => new Date(now).toDateString();
// Gesicht 1–9 je Talent (Porträt merc-<talent>-<face>), möglichst noch nicht vergeben; sex = 'f'/'m' für den Namen
const faceSex = (talent, f) => MR.faces[talent]?.[f - 1] || 'm';
const nameSex = (name) => (MR.names.f.includes(name) ? 'f' : MR.names.m.includes(name) ? 'm' : null);
function pickFace(s, talent, also = [], sex = null) {
  const used = [...s.village.mercs, ...(s.village.mercMarket?.offers || []), ...also].filter((m) => m.talent === talent).map((m) => m.face);
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((f) => !sex || faceSex(talent, f) === sex);
  const free = all.filter((f) => !used.includes(f));
  return pick(free.length ? free : all);
}
function makeMercOffer(s, taken, also = []) {
  const top = Math.max(1, Math.ceil(mercCap(s) / 2)), lvl = rnd(Math.max(1, top - 2), top);
  const talent = pick(Object.keys(MR.talents)), face = pickFace(s, talent, also), list = MR.names[faceSex(talent, face)];
  const name = pick(list.filter((n) => !taken.includes(n))) || pick(list);
  taken.push(name);
  return { id: 'merc' + Math.random().toString(36).slice(2, 9), name, level: lvl, xp: 0, talent, face, pic: rnd(0, MR.pics.length - 1) };
}
// Markt: jeden Tag 3 neue Gesichter
export function mercMarket(s, now = Date.now(), force = false) {
  const v = s.village;
  if (force || !v.mercMarket || v.mercMarket.day !== today(now)) {
    const taken = v.mercs.map((m) => m.name), offers = [];
    v.mercMarket = null;
    for (let i = 0; i < MR.offers; i++) offers.push(makeMercOffer(s, taken, offers));
    v.mercMarket = { day: today(now), offers };
  }
  return v.mercMarket.offers;
}
export function rerollMarket(s, now = Date.now()) {
  if (s.gold < MR.reroll) return false;
  s.gold -= MR.reroll; mercMarket(s, now, true); return true;
}
export function hireMerc(s, offerId) {
  const v = s.village, o = (v.mercMarket?.offers || []).find((x) => x.id === offerId);
  if (!o || v.mercs.length >= mercMax(s) || s.gold < mercCost(o.level)) return false;
  s.gold -= mercCost(o.level);
  v.mercs.push({ ...o });
  v.mercMarket.offers = v.mercMarket.offers.filter((x) => x !== o);
  return true;
}
export function dismissMerc(s, id) {
  if (busy(s, id)) return false;
  s.village.mercs = s.village.mercs.filter((m) => m.id !== id);
  return true;
}
// Alte Spielstände: Söldner ohne Stufe/Talent, Missionen ohne Gebiet
export function normalize(s) {
  const v = s.village;
  for (const m of v.mercs) { m.level ||= 1; m.xp ||= 0; if (!MR.talents[m.talent]) m.talent = pick(Object.keys(MR.talents)); if (m.pic == null) m.pic = rnd(0, MR.pics.length - 1); if (!m.face || (nameSex(m.name) && faceSex(m.talent, m.face) !== nameSex(m.name))) m.face = pickFace(s, m.talent, [], nameSex(m.name)); }
  if (v.mercMarket?.offers?.some((o) => !o.face || (nameSex(o.name) && faceSex(o.talent, o.face) !== nameSex(o.name)))) v.mercMarket = null; // alter Markt: neu würfeln
  v.missions.offers = v.missions.offers.filter((o) => o.area); // alte Aushänge ohne Gebiet: neu würfeln
  for (const o of v.missions.active) o.area ||= 1;
}

// ---------- Tempel ----------
export const injuryHours = (s) => Math.max(1, G.injuryHours - V.temple.injuryCut * (level(s, 'tempel') - 1));
export const templeHealCost = (s, id) => Math.round(H.healCost(s, id) * (1 - V.temple.costCut * (level(s, 'tempel') - 1)));
export const freeHealReady = (s, now = Date.now()) => s.village.freeHealDay !== today(now);
export function templeHeal(s, id, now = Date.now()) {
  if (!H.injured(s, id, now)) return false;
  if (freeHealReady(s, now)) s.village.freeHealDay = today(now);
  else { const c = templeHealCost(s, id); if (s.gold < c) return false; s.gold -= c; }
  s.heroes[id].injuredUntil = 0;
  return true;
}

// ---------- Kräuterhütte / Lager ----------
export const recipeOpen = (s, k) => level(s, 'kraeuter') >= (TAC_SUPPLIES[k]?.lvl || 1);
export function recipeCost(s, k) { const r = V.recipes[k]; return { herbs: Math.max(1, r.herbs - V.herbCut[level(s, 'kraeuter')]), gold: r.gold }; }
export function brew(s, k) {
  const c = recipeCost(s, k);
  if (!TAC_SUPPLIES[k] || !recipeOpen(s, k) || s.herbs < c.herbs || s.gold < c.gold) return false;
  s.herbs -= c.herbs; s.gold -= c.gold; s.stock[k] = (s.stock[k] || 0) + 1;
  track(s, 'brew');
  return true;
}
// Rucksack aus dem Lager nehmen bzw. Übriges zurücklegen
export function takeSupplies(s, sup) { for (const [k, n] of Object.entries(sup)) s.stock[k] = Math.max(0, (s.stock[k] || 0) - n); }
export function returnSupplies(s, sup) { for (const [k, n] of Object.entries(sup || {})) if (n > 0) s.stock[k] = (s.stock[k] || 0) + n; }

// Was ist zu tun? (für Abzeichen)
export function todo(s, now = Date.now()) {
  return {
    chest: chestContent(s, now).hours >= 1 || giftReady(s, now),
    missions: s.village.missions.active.filter((a) => missionDone(a, now)).length
      + (s.village.expeditions || []).filter((x) => now >= x.end).length
      + (s.village.bounty?.day === today(now) ? s.village.bounty.list.filter((b) => !b.claimed && b.have >= b.n).length : 0),
    idle: s.village.missions.active.length < missionSlots(s) && freeWorkers(s).length > 0,
  };
}
// Debug: Zeit vorspulen
export function skipTime(s, ms) {
  s.village.chestSince -= ms;
  for (const a of s.village.missions.active) { a.start -= ms; a.end -= ms; }
  for (const x of s.village.expeditions || []) { x.start -= ms; x.end -= ms; }
  for (const h of Object.values(s.heroes)) if (h.injuredUntil) h.injuredUntil -= ms;
}

// ---------- Tempel-Segen: vor dem Lauf gewählt, bleibt für die nächsten Läufe gewählt ----------
export const blessingOpen = (s, k) => !!V.blessings[k] && level(s, 'tempel') >= V.blessings[k].lvl;
export const blessingCost = (k, area = 1) => Math.round(V.blessings[k].gold * (TAC_AREAS[area]?.reward || 1));
export const chosenBlessing = (s) => (blessingOpen(s, s.village.blessing) ? s.village.blessing : null);
export function chooseBlessing(s, k) { s.village.blessing = k && blessingOpen(s, k) ? k : null; }
// Beim Start eines Laufs: bezahlen und auf den Lauf legen. Gibt den Segen zurück oder null (kein Segen / zu wenig Gold).
export function applyBlessing(s, run) {
  const k = chosenBlessing(s); if (!k) return null;
  const c = blessingCost(k, run.area || 1); if (s.gold < c) return null;
  const B = V.blessings[k];
  s.gold -= c; run.blessing = k;
  if (B.noRule) run.noRule = true;
  if (B.angel) run.angel = B.angel;
  if (B.xp) run.xpBonus = B.xp;
  return k;
}
