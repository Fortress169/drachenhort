// Offline-Fortschritt: echte Kampf-Simulation im Zeitraffer, ohne Darstellung.
import { BALANCE as B } from '../config/balance.js';
import { createCombat, update } from './combat.js';
import { roster } from '../core/roster.js';

const levels = (state) => Object.fromEntries(roster(state).map((id) => [id, state.heroes[id].level]));
const highest = (state) => state.progress.highest.reduce((a, h, i) => a + h + i * 100, 0);

export function simulate(state, seconds) {
  const capped = Math.min(seconds, B.offline.capHours * 3600);
  const sum = {
    seconds, simulated: capped, capped: seconds > capped,
    gold: 0, xp: 0, kills: 0, levels: 0, defeats: 0,
    startLevels: levels(state), startArea: state.progress.area,
    startHighestKey: highest(state),
    holzStored: state.village.stored.holz,
    items: 0, bestRarity: -1, staub: 0,
  };
  const emit = (type, d) => {
    if (type === 'kill') { sum.gold += d.gold; sum.xp += d.xp; sum.kills++; }
    else if (type === 'levelUp') sum.levels += d.levels;
    else if (type === 'defeat') sum.defeats++;
    else if (type === 'loot') {
      if (d.kept) { sum.items++; sum.bestRarity = Math.max(sum.bestRarity, d.item.rarity); }
      if (d.staub) sum.staub += d.staub;
    }
  };
  const c = createCombat(state, emit, { offline: true });
  const step = B.offline.step;
  for (let t = 0; t < capped; t += step) update(c, state, step);
  sum.endLevels = levels(state);
  sum.newStages = highest(state) > sum.startHighestKey;
  sum.endArea = state.progress.area;
  sum.endHighest = state.progress.highest[state.progress.area];
  sum.holz = Math.floor(state.village.stored.holz - sum.holzStored);
  return sum;
}
