// Edelsteine und Sockel. Reine Logik. Schlüssel: '<art>-<güte>' (z. B. 'rubin-2'), passt zu den Symbolen gem-<art>-<güte>.
import { TAC_GEMS as G } from '../config/tactics.js';

// Schmiede (ohne village.js zu laden, damit keine Kreis-Abhängigkeit entsteht)
const built = (s) => (s.village?.built || []).includes('schmiede');
const level = (s) => (built(s) ? s.village.levels?.schmiede || 1 : 0);
export const KINDS = Object.keys(G.kinds);
export const key = (kind, q) => `${kind}-${q}`;
export const parse = (k) => { const [kind, q] = k.split('-'); return { kind, q: +q }; };
export const gemName = (k) => { const { kind, q } = parse(k); return G.names(G.kinds[kind].name, q); };
export const gemStat = (k) => { const { kind, q } = parse(k); const d = G.kinds[kind]; return { stat: d.stat, v: d.v[q - 1] }; };
export const count = (s, k) => s.gems?.[k] || 0;
const give = (s, k, n = 1) => { (s.gems ||= {})[k] = count(s, k) + n; if (s.gems[k] <= 0) delete s.gems[k]; };
export const owned = (s) => Object.entries(s.gems || {}).filter(([, n]) => n > 0)
  .sort(([a], [b]) => parse(b).q - parse(a).q || KINDS.indexOf(parse(a).kind) - KINDS.indexOf(parse(b).kind));

// Sockel beim Erzeugen eines Teils
export function rollSockets(rarity) {
  const c = G.sockets[rarity] || 0;
  return c >= 1 ? Math.floor(c) : Math.random() < c ? 1 : 0;
}
// Werte aller eingesetzten Steine eines Teils
export function gemStats(it) {
  const out = {};
  for (const k of it?.gems || []) if (k) { const { stat, v } = gemStat(k); out[stat] = (out[stat] || 0) + v; }
  return out;
}
// Fund in einem Lauf (oder null)
export function rollGem(type, area, hard) {
  if (Math.random() >= (G.drops[type] || 0)) return null;
  const better = hard ? G.better.hard : area >= G.better.area ? G.better.chance : 0;
  return key(KINDS[Math.floor(Math.random() * KINDS.length)], Math.random() < better ? 2 : 1);
}
export const addGems = (s, gems) => { for (const [k, n] of Object.entries(gems || {})) give(s, k, n); };

// Einsetzen (nur in einen leeren Sockel), Herausnehmen kostet Gold
export function insert(s, it, idx, k) {
  if (!it || idx >= (it.sockets || 0) || it.gems?.[idx] || count(s, k) < 1) return false;
  (it.gems ||= [])[idx] = k; give(s, k, -1);
  return true;
}
export const pullCost = (k) => G.pullCost[parse(k).q - 1];
export function pull(s, it, idx) {
  const k = it?.gems?.[idx]; if (!k || s.gold < pullCost(k)) return false;
  s.gold -= pullCost(k); it.gems[idx] = null; give(s, k, 1);
  return true;
}
// Beim Verkaufen kommen die Steine zurück in den Beutel
export function returnGems(s, it) { for (const k of it?.gems || []) if (k) give(s, k, 1); }

// Schmiede: 3 gleiche → 1 der nächsten Güte
export const forgeLevel = level;
export const cutNeed = (q) => G.cutNeed[q + 1];
export const cutCost = (q) => G.cutCost[q + 1];
export const canCut = (s, k) => {
  const { q } = parse(k);
  return q < 4 && built(s) && level(s) >= cutNeed(q) && count(s, k) >= G.combine && s.gold >= cutCost(q);
};
export function cut(s, k) {
  if (!canCut(s, k)) return null;
  const { kind, q } = parse(k);
  give(s, k, -G.combine); s.gold -= cutCost(q);
  const nk = key(kind, q + 1); give(s, nk, 1);
  return nk;
}
// Schmiede: Sockel bohren
export const maxSockets = (it) => G.maxSockets[it.rarity] || 0;
export const drillCost = (it) => G.drillCost * (it.tier || 1);
export const canDrill = (s, it) => built(s) && (it.sockets || 0) < maxSockets(it);
export function drill(s, it) {
  if (!canDrill(s, it) || s.gold < drillCost(it)) return false;
  s.gold -= drillCost(it); it.sockets = (it.sockets || 0) + 1;
  return true;
}
