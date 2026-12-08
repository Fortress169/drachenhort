// Balancing-Simulation: node tools/sim.mjs [stunden] [sessionMinuten]
// Simuliert einen Spieler, der alle N Minuten reinschaut und sinnvoll entscheidet.
import { createNewState } from '../js/core/state.js';
import { createCombat, update, refreshHero } from '../js/game/combat.js';
import { learnSkill, canLearnSkill } from '../js/game/hero.js';
import { collect, upgrade, upgradeStatus, BUILDING_IDS } from '../js/game/village.js';
import { equipBest, salvageJunk, upgradeItem } from '../js/game/items.js';
import { SLOT_IDS } from '../js/config/content.js';

const hours = Number(process.argv[2] || 10);
const sessionMin = Number(process.argv[3] || 30);
const state = createNewState(0);
const log = [];
const emit = (type, d) => {
  if (type === 'newStage') log.push([c.time, `Stufe ${d.stage} erreicht`]);
  if (type === 'bossDefeated') log.push([c.time, `BOSS besiegt`]);
  if (type === 'defeat') defeats[d.stage] = (defeats[d.stage] || 0) + 1;
};
const defeats = {};
const c = createCombat(state, emit);
const step = 0.1;
let nextSession = 0;
const fmt = (t) => `${String(Math.floor(t / 3600)).padStart(2)}h${String(Math.floor(t / 60) % 60).padStart(2, '0')}`;
while (c.time < hours * 3600) {
  if (c.time >= nextSession) {
    nextSession += sessionMin * 60;
    for (const id of ['eiserner', 'schildstoss', 'wirbelhieb', 'schildstoss', 'wirbelhieb'])
      while (canLearnSkill(state, id) && learnSkill(state, id)) break;
    while (canLearnSkill(state, 'schildstoss') || canLearnSkill(state, 'wirbelhieb') || canLearnSkill(state, 'eiserner'))
      ['eiserner', 'schildstoss', 'wirbelhieb'].forEach((id) => learnSkill(state, id));
    collect(state);
    // Einfache Spielerstrategie: Dorfplatz zuerst, sonst das günstigste mögliche Upgrade
    for (;;) {
      if (upgrade(state, 'dorfplatz')) continue;
      const opts = BUILDING_IDS.map((id) => [id, upgradeStatus(state, id)]).filter(([, st]) => st.ok)
        .sort((a, b) => a[1].cost.gold - b[1].cost.gold);
      if (!opts.length) break;
      upgrade(state, opts[0][0]);
    }
    equipBest(state);
    salvageJunk(state);
    for (let k = 0; k < 20; k++) for (const sl of SLOT_IDS) { const it = state.inventory.equipped[sl]; if (it) upgradeItem(state, it.id); }
    refreshHero(c, state);
  }
  update(c, state, step);
  if (state.progress.bossDefeated[0] && !globalThis.done) { globalThis.done = 1; }
  if (Math.floor(c.time) % 3600 === 0 && Math.abs(c.time % 3600) < step) {
    log.push([c.time, `Lv ${state.hero.level}  Stufe ${state.progress.stage}  Gold ${state.gold}  Holz ${state.resources.holz}  Dorf ${Object.values(state.village.buildings).join('/')}  Gear ${SLOT_IDS.map(x=>{const i=state.inventory.equipped[x];return i?i.rarity+'+'+i.plus:'-'}).join(' ')} Staub ${state.resources.staub}`]);
  }
}
for (const [t, m] of log) console.log(fmt(t), m);
console.log('Niederlagen pro Stufe:', defeats);
console.log('Kills', state.stats.kills, 'Level', state.hero.level, 'Skills', state.hero.skills);
