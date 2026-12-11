// Tagesaufgaben und Erfolge. Reine Logik auf dem Spielstand.
// Ereignisse kommen über track(s, ev, info) aus Dorf, Helden und Kampf; Erfolge prüfen meist direkt den Spielstand.
import { TAC_DAILY as D, TAC_ACHIEVEMENTS as A, TAC_AREAS, TAC_MAX_AREA, TAC_ROSTER, TAC_BASE_HEROES } from '../config/tactics.js';
import { makeItem } from './items.js';

const today = (now = Date.now()) => new Date(now).toDateString();
const rnd = (n) => Math.floor(Math.random() * n);
const roster = (s) => TAC_ROSTER.filter((id) => TAC_BASE_HEROES.includes(id) || (s.recruited || []).includes(id));
const openAreas = (s) => Object.keys(TAC_AREAS).map(Number).filter((a) => a <= Math.min(s.progress.unlocked || 1, TAC_MAX_AREA));

// ---------- Tagesaufgaben ----------
function canDo(s, k) {
  const P = D.pool[k];
  if (k === 'brew' || k === 'chest') return true;
  if (k === 'combos') return roster(s).length >= 3;
  if (k === 'area') return openAreas(s).length > 1;
  return !!P;
}
function makeTask(s, k) {
  const P = D.pool[k], t = { k, n: P.n, have: 0 };
  if (P.needHero) { const ids = roster(s); t.hero = ids[rnd(ids.length)]; }
  if (P.needArea) { const as = openAreas(s); t.area = as[rnd(as.length)]; }
  return t;
}
function pickTasks(s, avoid = []) {
  const keys = Object.keys(D.pool).filter((k) => canDo(s, k) && !avoid.includes(k));
  const out = [];
  while (out.length < D.count && keys.length) out.push(makeTask(s, keys.splice(rnd(keys.length), 1)[0]));
  return out;
}
// Neuer Tag → neue Aufgaben. Gibt den aktuellen Stand zurück.
export function daily(s, now = Date.now()) {
  const q = (s.quests ||= {});
  if (q.day !== today(now)) { q.day = today(now); q.tasks = pickTasks(s); q.rerolls = D.rerolls; q.bonus = false; }
  return q;
}
export const taskText = (t, heroName = (id) => id) => {
  const P = D.pool[t.k];
  return P.text.replace('{n}', t.n).replace('{hero}', t.hero ? heroName(t.hero) : '').replace('{area}', t.area ? TAC_AREAS[t.area].short || TAC_AREAS[t.area].name : '');
};
export const taskIcon = (t) => D.pool[t.k].icon;
export const taskDone = (t) => t.have >= t.n;
export function taskReward(s) {
  const k = 1 + 0.5 * ((s.progress.unlocked || 1) - 1);
  return { gold: Math.round(D.reward.gold * k), herbs: D.reward.herbs };
}
export function claimTask(s, i) {
  const q = daily(s), t = q.tasks[i];
  if (!t || !taskDone(t) || t.claimed) return null;
  t.claimed = true;
  const r = taskReward(s);
  s.gold += r.gold; s.stats.goldEarned += r.gold; s.herbs += r.herbs;
  return r;
}
export const bonusReady = (s) => { const q = daily(s); return !q.bonus && q.tasks.length > 0 && q.tasks.every((t) => t.claimed); };
export function claimBonus(s) {
  if (!bonusReady(s)) return null;
  const q = daily(s); q.bonus = true;
  s.stats.dailyDone = (s.stats.dailyDone || 0) + 1;
  const item = makeItem({ rarity: D.bonus.rarity, tier: Math.min(s.progress.unlocked || 1, TAC_MAX_AREA), heroIds: roster(s) });
  item.src = { k: 'daily' };
  s.items.push(item);
  return { item };
}
// Eine noch nicht geschaffte Aufgabe gegen eine andere tauschen (begrenzt pro Tag)
export function reroll(s, i) {
  const q = daily(s), t = q.tasks[i];
  if (!t || t.claimed || taskDone(t) || q.rerolls <= 0) return false;
  const neu = pickTasks(s, q.tasks.map((x) => x.k))[0];
  if (!neu) return false;
  q.tasks[i] = neu; q.rerolls--;
  return true;
}
// Abholbereit (für Abzeichen)
export const claimable = (s) => daily(s).tasks.filter((t) => taskDone(t) && !t.claimed).length + (bonusReady(s) ? 1 : 0) + achievementsReady(s).length;

// ---------- Ereignisse ----------
// ev: fight | elite | kill | combo | brew | mission | missionDone | chest | supply | forge
// info: { heroes: [...ids], area }
const STAT = { fight: 'fights', elite: 'elites', kill: 'kills', combo: 'combos', brew: 'brews', missionDone: 'missions', forge: 'forges' };
export function track(s, ev, info = {}, n = 1) {
  if (STAT[ev]) s.stats[STAT[ev]] = (s.stats[STAT[ev]] || 0) + n;
  for (const t of daily(s).tasks) {
    if (t.claimed || D.pool[t.k].ev !== ev || taskDone(t)) continue;
    if (t.hero && !(info.heroes || []).includes(t.hero)) continue;
    if (t.area && info.area !== t.area) continue;
    t.have = Math.min(t.n, t.have + n);
  }
}

// ---------- Erfolge ----------
export function progress(s, a) {
  switch (a.check) {
    case 'boss': return (s.progress.cleared?.[a.arg] || 0) > 0 ? 1 : 0;
    case 'heroes': return roster(s).length;
    case 'level': return Math.max(...roster(s).map((id) => s.heroes[id]?.level || 1));
    case 'epoch': return s.village.epoch || 0;
    case 'plus': return Math.max(0, ...s.items.map((it) => it.plus || 0));
    case 'rarity': return Math.max(0, ...s.items.map((it) => it.rarity || 0), s.stats.bestRarity || 0);
    case 'stat': return s.stats[a.arg] || 0;
    case 'hard': return Object.values(s.progress.hardCleared || {}).filter((n) => n > 0).length;
    default: return 0;
  }
}
export const achieved = (s, a) => (s.achieved || []).includes(a.id);
export const achievementsReady = (s) => A.filter((a) => !achieved(s, a) && progress(s, a) >= a.goal);
export function claimAchievement(s, id) {
  const a = A.find((x) => x.id === id);
  if (!a || achieved(s, a) || progress(s, a) < a.goal) return null;
  (s.achieved ||= []).push(id);
  s.gold += a.gold; s.stats.goldEarned += a.gold;
  return { gold: a.gold };
}
