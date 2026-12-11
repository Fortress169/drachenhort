// Welt-Fortschritt: welche Gebiete offen sind, wie oft ein Gebiet befreit wurde, Gebiet wechseln. Reine Logik.
import { TAC_AREAS, TAC_MAX_AREA, TAC_FIRST_CLEAR, TAC_HARD, TAC_MATERIALS } from '../config/tactics.js';
import { makeItem } from './items.js';
import * as T from './tactics.js';
import * as FG from './forge.js';
import * as RS from './research.js';

export const AREA_IDS = Object.keys(TAC_AREAS).map(Number).filter((n) => n <= TAC_MAX_AREA);
export const isOpen = (s, a) => a <= Math.min(s.progress.unlocked || 1, TAC_MAX_AREA);
export const cleared = (s, a) => s.progress.cleared?.[a] || 0;
// Heldenmodus: offen nach dem Boss von Gebiet TAC_HARD.unlock; eigene Siegzählung je Gebiet
export const hardOpen = (s) => cleared(s, TAC_HARD.unlock) > 0;
export const hardCleared = (s, a) => s.progress.hardCleared?.[a] || 0;
export const hardOn = (s) => hardOpen(s) && !!s.progress.hard;
export const hardArea = (a) => (a || 1) <= TAC_HARD.maxArea;
// Alte Spielstände: wer den letzten Boss schon besiegt hatte, bekommt das neue Gebiet dahinter offen
export function normalize(s) {
  const p = s.progress, top = Math.max(0, ...Object.keys(p.cleared || {}).filter((k) => p.cleared[k] > 0).map(Number));
  p.unlocked = Math.min(TAC_MAX_AREA, Math.max(p.unlocked || 1, top + 1));
  s.materials ||= {};
  s.gems ||= {};
  FG.normalize(s); RS.normalize(s);
  // v0.50: Edelsteine kommen dazu – vorhandene epische und legendäre Teile bekommen einmalig ihre Sockel
  if (!s.gemsInit) { s.gemsInit = 1; for (const it of s.items || []) if (it.rarity >= 3 && !it.sockets) { it.sockets = it.rarity >= 4 ? 2 : 1; it.gems = []; } }
}
export function setHard(s, on) {
  if (!hardOpen(s) || runActive(s)) return false;
  s.progress.hard = !!on;
  if (s.tactics && s.tactics.phase === 'prep' && !!s.tactics.hard !== !!on) s.tactics = null;
  return true;
}
// Läuft gerade ein Lauf (nach der Vorbereitung und noch nicht beendet)?
export function runActive(s) {
  const r = s.tactics;
  return !!(T.isCurrentRun(r) && r.phase !== 'prep' && !['won', 'lost', 'retreat'].includes(r.phase));
}
// Gebiet wählen. Gibt false zurück, wenn es gesperrt ist oder gerade ein Lauf läuft.
export function selectArea(s, a) {
  if (!isOpen(s, a) || runActive(s)) return false;
  if (s.progress.area !== a || (s.tactics && (s.tactics.area || 1) !== a)) { s.progress.area = a; s.tactics = null; }
  return true;
}
// Boss besiegt: zählen und ggf. das nächste Gebiet öffnen. Gibt die Nummer eines neu geöffneten Gebiets zurück (oder 0).
export function recordBossWin(s, a, hard = false) {
  if (hard) { (s.progress.hardCleared ||= {})[a] = hardCleared(s, a) + 1; s.progress.wins++; s.progress.bossKills++; return 0; }
  (s.progress.cleared ||= {})[a] = cleared(s, a) + 1;
  s.progress.wins++; s.progress.bossKills++;
  if (a === (s.progress.unlocked || 1) && a < TAC_MAX_AREA) { s.progress.unlocked = a + 1; return a + 1; }
  return 0;
}

// Bonus für den ersten Sieg über den Boss eines Gebiets (vor recordBossWin aufrufen). Gibt { gold, item } oder null zurück.
export const firstClearGold = (a) => Math.round(TAC_FIRST_CLEAR.gold * T.areaDef(a).reward);
export function grantFirstClear(s, a, heroIds, hard = false) {
  if ((hard ? hardCleared(s, a) : cleared(s, a)) > 0) return null;
  const gold = Math.round(firstClearGold(a) * (hard ? TAC_HARD.firstClear * TAC_HARD.reward : 1));
  const item = makeItem({ rarity: hard ? 3 : TAC_FIRST_CLEAR.rarity, tier: a + (hard ? TAC_HARD.tierBonus : 0), heroIds });
  item.src = { k: 'first', a, hard: !!hard };
  s.gold += gold; s.stats.goldEarned += gold; s.items.push(item);
  const material = !hard && T.areaDef(a).material;
  if (material) addMaterial(s, material, 1);
  return { gold, item, material };
}

// Entwicklungs-Materialien (Glutschuppe …)
export const materialCount = (s, k) => s.materials?.[k] || 0;
export function addMaterial(s, k, n = 1) { (s.materials ||= {})[k] = materialCount(s, k) + n; }
export const materialDef = (k) => TAC_MATERIALS[k];
