// Welt-Fortschritt: welche Gebiete offen sind, wie oft ein Gebiet befreit wurde, Gebiet wechseln. Reine Logik.
import { TAC_AREAS, TAC_MAX_AREA, TAC_FIRST_CLEAR } from '../config/tactics.js';
import { makeItem } from './items.js';
import * as T from './tactics.js';

export const AREA_IDS = Object.keys(TAC_AREAS).map(Number).filter((n) => n <= TAC_MAX_AREA);
export const isOpen = (s, a) => a <= Math.min(s.progress.unlocked || 1, TAC_MAX_AREA);
export const cleared = (s, a) => s.progress.cleared?.[a] || 0;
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
export function recordBossWin(s, a) {
  (s.progress.cleared ||= {})[a] = cleared(s, a) + 1;
  s.progress.wins++; s.progress.bossKills++;
  if (a === (s.progress.unlocked || 1) && a < TAC_MAX_AREA) { s.progress.unlocked = a + 1; return a + 1; }
  return 0;
}

// Bonus für den ersten Sieg über den Boss eines Gebiets (vor recordBossWin aufrufen). Gibt { gold, item } oder null zurück.
export const firstClearGold = (a) => Math.round(TAC_FIRST_CLEAR.gold * T.areaDef(a).reward);
export function grantFirstClear(s, a, heroIds) {
  if (cleared(s, a) > 0) return null;
  const gold = firstClearGold(a);
  const item = makeItem({ rarity: TAC_FIRST_CLEAR.rarity, tier: a, heroIds });
  s.gold += gold; s.stats.goldEarned += gold; s.items.push(item);
  return { gold, item };
}
