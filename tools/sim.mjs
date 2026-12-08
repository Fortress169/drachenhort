// Balancing-Simulation: node tools/sim.mjs [stunden] [sessionMinuten]
// Simuliert einen Spieler, der alle N Minuten reinschaut und sinnvoll entscheidet.
import { createNewState } from '../js/core/state.js';
import { createCombat, update, refreshHero } from '../js/game/combat.js';
import { learnSkill, canLearnSkill, chooseSpec, learnTalent, specOptions, specUnlocked, suggestParty, setParty } from '../js/game/hero.js';
import { roster } from '../js/core/roster.js';
import { collect, upgrade, upgradeStatus, BUILDING_IDS } from '../js/game/village.js';
import { equipBest, salvageJunk, upgradeItem } from '../js/game/items.js';
import { SLOT_IDS, SKILLS, AREAS } from '../js/config/content.js';

const hours = Number(process.argv[2] || 10);
const sessionMin = Number(process.argv[3] || 30);
const state = createNewState(0);
const log = [];
const where = () => `${AREAS[state.progress.area].name.slice(0, 6)} ${state.progress.stage}`;
const emit = (type, d) => {
  if (type === 'newStage') log.push([c.time, `Stufe ${d.stage} (${AREAS[d.area].name}) erreicht`]);
  if (type === 'bossDefeated') log.push([c.time, `BOSS ${AREAS[d.area].boss} besiegt`]);
  if (type === 'recruit') log.push([c.time, `Neu: ${d.id} → Gruppe ${state.party.join('/')}`]);
  if (type === 'wave' && d.enemies[0]?.rank === 'boss') { bossStart = c.time; lastBoss = d.enemies[0]; }
  if (process.env.BOSSLOG && type === 'bossDefeated') log.push([c.time, `  Bosskampf gewonnen nach ${Math.round(c.time - bossStart)} s`]);
  if (process.env.BOSSLOG && type === 'defeat' && d.stage === 10) log.push([c.time, `  Bosskampf verloren nach ${Math.round(c.time - bossStart)} s, Boss ${Math.round(100 * (lastBoss?.hp || 0) / (lastBoss?.maxHp || 1))} %, ${state.party.map((id) => id + ' ' + state.heroes[id].level).join('/')}`]);
  if (type === 'defeat') { const k = `${d.area}-${d.stage}`; defeats[k] = (defeats[k] || 0) + 1; }
};
const defeats = {};
let bossStart = 0, lastBoss = null;
const c = createCombat(state, emit);
const step = 0.1;
let nextSession = 0;
const order = ['eiserner', 'schildstoss', 'wirbelhieb', 'adlerauge', 'doppelschuss', 'pfeilregen', 'feuerball', 'kettenblitz', 'frostnova', 'heillicht', 'segen', 'laeuterung', 'schattenschritt', 'giftklinge', 'rauchbombe'];
const fmt = (t) => `${String(Math.floor(t / 3600)).padStart(2)}h${String(Math.floor(t / 60) % 60).padStart(2, '0')}`;
while (c.time < hours * 3600) {
  if (c.time >= nextSession) {
    nextSession += sessionMin * 60;
    for (let k = 0; k < 50; k++) for (const id of order) learnSkill(state, id);
    // Spezialisierung: SPEC=0 (linke Richtung) oder 1 (rechte Richtung), Standard 1
    const side = Number(process.env.SPEC ?? 1);
    for (const hid of roster(state)) for (let tier = 0; tier < 3; tier++) {
      if (specUnlocked(state, hid, tier) && !state.heroes[hid].spec[tier]) chooseSpec(state, hid, tier, specOptions(hid, tier)[side]);
      for (let k = 0; k < 5; k++) learnTalent(state, hid, tier);
    }
    collect(state);
    // Einfache Spielerstrategie: Dorfplatz, dann Taverne, sonst das günstigste mögliche Upgrade
    for (;;) {
      const party = state.party.length;
      if (upgrade(state, 'dorfplatz')) continue;
      if (upgrade(state, 'taverne')) { if (state.party.length > party) log.push([c.time, `Neu in der Gruppe: ${state.party.at(-1)}`]); continue; }
      const opts = BUILDING_IDS.map((id) => [id, upgradeStatus(state, id)]).filter(([, st]) => st.ok)
        .sort((a, b) => a[1].cost.gold - b[1].cost.gold);
      if (!opts.length) break;
      upgrade(state, opts[0][0]);
    }
    equipBest(state);
    salvageJunk(state);
    for (let k = 0; k < 20; k++) for (const h of roster(state)) for (const sl of SLOT_IDS) {
      const it = state.inventory.equipped[h][sl]; if (it) upgradeItem(state, it.id);
    }
    if (process.env.PARTY && roster(state).length > 4) setParty(state, process.env.PARTY.split(','));
    else if (process.env.SUGGEST !== '0' && roster(state).length > 4) setParty(state, suggestParty(state));
    refreshHero(c, state);
  }
  update(c, state, step);
  if (Math.floor(c.time) % 3600 === 0 && Math.abs(c.time % 3600) < step) {
    const lv = state.party.map((id) => `${id} ${state.heroes[id].level}`).join(', ');
    log.push([c.time, `${lv} | ${where()} | Gold ${state.gold} Holz ${state.resources.holz} | Dorf ${Object.values(state.village.buildings).join('/')} | Staub ${state.resources.staub}`]);
  }
}
for (const [t, m] of log) console.log(fmt(t), m);
console.log('Niederlagen (Gebiet-Stufe):', defeats);
console.log('Kills', state.stats.kills, Object.fromEntries(state.party.map((id) => [id, state.heroes[id].skills])));
