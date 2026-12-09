// Einstiegspunkt: verbindet Spiellogik, Speichern, Darstellung und Bedienung.
import { BALANCE as B } from './config/balance.js';
import { HEROES, AREAS, ENEMIES, LEGENDARIES, BOSS_RUMORS } from './config/content.js';
import { VERSION } from './config/version.js';
import { createBus } from './core/events.js';
import * as Save from './core/save.js';
import { createCombat, update as updateCombat, refreshHero, retryBlocked, selectStage, selectArea, startStage, isBossStage } from './game/combat.js';
import { learnSkill, xpToNext, gainXp, chooseSpec, learnTalent, specUnlocked, recruit, setParty, roster } from './game/hero.js';
import { openPartyChooser } from './ui/party-ui.js';
import { createTactics } from './ui/tactics-ui.js';
import { openSpecChooser } from './ui/spec-ui.js';
import { SPEC_LEVELS } from './config/content.js';
import { collect, upgrade, upgradeStatus } from './game/village.js';
import { equip, equipBest, salvage, salvageJunk, upgradeItem, makeItem, receive } from './game/items.js';
import { RARITIES } from './config/content.js';
import { BUILDINGS } from './config/content.js';
import { simulate } from './game/offline.js';
import { createScene } from './ui/scene.js';
import { createVillageScene } from './ui/village-scene.js';
import { createPanels } from './ui/panels.js';
import { openModal, toast } from './ui/modal.js';
import { h, setText, coin, wood } from './ui/dom.js';
import { avatar } from './ui/widgets.js';
import { fmt, fmtDuration } from './ui/format.js';

const bus = createBus();
let { state, isNew } = Save.load();
// v0.7.0: Fizzwick, Elemente & Nebelfriedhof. Wer Brockenbauch schon besiegt hat, bekommt Fizzwick sofort.
if (!isNew && !state.settings.magieNotice) {
  state.settings.magieNotice = true;
  const fizz = !!state.progress.bossDefeated[1] && recruit(state, 'fizzwick');
  if (state.progress.bossDefeated[1] && state.progress.highest.length < 3) state.progress.highest.push(1);
  state.notices = [...(state.notices || []), { id: 'v7-magie', fizz }];
}
// v0.8.0: Sela & Ork-Steppe. Wer Rasselbein schon besiegt hat, bekommt Sela sofort.
if (!isNew && !state.settings.selaNotice) {
  state.settings.selaNotice = true;
  const sela = !!state.progress.bossDefeated[2] && recruit(state, 'sela');
  if (state.progress.bossDefeated[2] && state.progress.highest.length < 4) state.progress.highest.push(1);
  if (sela) state.notices = [...(state.notices || []), { id: 'v8-sela' }];
}
// v0.10.0: Nyx & Frostgipfel. Wer Grimmzahn schon besiegt hat, bekommt Nyx sofort.
if (!isNew && !state.settings.nyxNotice) {
  state.settings.nyxNotice = true;
  const nyx = !!state.progress.bossDefeated[3] && recruit(state, 'nyx');
  if (state.progress.bossDefeated[3] && state.progress.highest.length < 5) state.progress.highest.push(1);
  if (nyx) state.notices = [...(state.notices || []), { id: 'v10-nyx' }];
}
let combat = null;
let speed = 1; // Debug-Zeitraffer

const persist = () => Save.save(state);

function newCombat() {
  combat = createCombat(state, bus.emit);
}

// ---------- Offline-Fortschritt ----------
function catchUp(seconds, { force = false } = {}) {
  if (seconds < 3 && !force) return false;
  const sum = simulate(state, seconds);
  scene?.reset();
  newCombat();
  persist();
  if (seconds >= B.offline.minSecondsForPopup || force) { showWelcome(sum); return true; }
  return false;
}

function showWelcome(sum) {
  const lines = [
    ['Gold', '+' + fmt(sum.gold), true],
    ['Erfahrung', '+' + fmt(sum.xp) + ' EP'],
    ['Besiegte Gegner', fmt(sum.kills)],
  ];
  if (sum.holz > 0) lines.push(['Holz im Lager', '+' + fmt(sum.holz), 'wood']);
  if (sum.items > 0) lines.push(['Neue Ausrüstung', `${sum.items} Teil${sum.items > 1 ? 'e' : ''}` + (sum.bestRarity >= 2 ? ` (bestes: ${RARITIES[sum.bestRarity].name})` : '')]);
  if (sum.staub > 0) lines.push(['Sternenstaub (zerlegt)', '+' + fmt(sum.staub)]);
  for (const [id, lv] of Object.entries(sum.endLevels)) {
    const from = sum.startLevels[id] ?? lv;
    if (lv > from) lines.push([`Stufe ${HEROES[id].name}`, `${from} → ${lv}`]);
  }
  if (sum.newStages) lines.push(['Neue Stufen', `bis Stufe ${sum.endHighest}` + (sum.endArea ? ` (${AREAS[sum.endArea].name})` : '')]);
  const team = state.party.length > 1 ? 'Deine Gruppe hat' : `${HEROES.bruno.name} hat`;
  const pts = state.party.reduce((a, id) => a + state.heroes[id].skillPoints, 0);
  const body = h('div', {},
    h('p', { class: 'center' }, `Du warst ${fmtDuration(sum.seconds)} weg. ${team} in der Zeit weitergekämpft:`),
    h('div', { class: 'rows reward' }, lines.map(([a, b, gold]) => h('div', { class: 'row' }, h('span', {}, a), h('b', {}, gold === true ? coin() : gold === 'wood' ? wood() : null, b)))),
    sum.capped ? h('p', { class: 'muted small center' }, `Offline zählen höchstens ${B.offline.capHours} Stunden.`) : null,
    sum.defeats ? h('p', { class: 'muted small center' }, `${sum.defeats}× ${state.party.length > 1 ? 'musste sich die Gruppe' : 'musste Bruno sich'} zurückziehen.`) : null,
    pts ? h('p', { class: 'center hint' }, `${pts} Skillpunkt(e) warten im Tab „Held“.`) : null);
  openModal({ title: 'Willkommen zurück!', body, buttons: [{ label: 'Einsammeln', primary: true, onClick: () => { actions.collect(); setTimeout(showNotices, 250); } }] });
}

// ---------- Aktionen aus der Bedienung ----------
// Prototyp P1: rundenbasierter Dungeon-Lauf (eigene Vollbild-Ansicht)
const tactics = createTactics({ getState: () => state, persist: () => persist() });

const actions = {
  openTactics: () => tactics.open(),
  learn(id) { if (learnSkill(state, id)) { persist(); } },
  chooseSpec(heroId, tier, tid) { if (chooseSpec(state, heroId, tier, tid)) { refreshHero(combat, state); persist(); } },
  learnTalent(heroId, tier) { if (learnTalent(state, heroId, tier)) { refreshHero(combat, state); persist(); } },
  collect() {
    const got = collect(state);
    if (got.holz > 0) {
      bus.emit('collect', got);
      if (mode !== 'village') toast(`+${fmt(got.holz)} Holz eingesammelt`, { duration: 1500 });
      pulse('holz'); persist();
    }
  },
  build(id) {
    const lvl = state.village.buildings[id] || 0;
    const partySize = state.party.length;
    if (upgrade(state, id)) {
      refreshHero(combat, state);
      persist();
      bus.emit('building', { id, level: lvl + 1 });
      if (state.party.length > partySize) welcomeHero(state.party.at(-1));
    }
  },
  toast: (t) => toast(t, { duration: 1200 }),
  equip(id, heroId) { if (equip(state, id, heroId)) { refreshHero(combat, state); persist(); } },
  equipBest() { const n = equipBest(state); if (n) { refreshHero(combat, state); persist(); toast(`${n} Teil${n > 1 ? 'e' : ''} angelegt`, { duration: 1300 }); } },
  salvage(id) { const st = salvage(state, id); if (st) { persist(); toast(`+${fmt(st)} Sternenstaub`, { duration: 1200 }); } },
  salvageJunk(withLegendary = false) { const st = salvageJunk(state, withLegendary); persist(); toast(`+${fmt(st)} Sternenstaub`, { duration: 1300 }); },
  upgradeItem(id) { if (!upgradeItem(state, id)) return false; refreshHero(combat, state); persist(); return true; },
  setAutoSalvage(r, on) { state.inventory.autoSalvage[r] = on; persist(); },
  selectStage(stage) { selectStage(combat, state, stage); scene.reset(); persist(); },
  selectArea(area) { selectArea(combat, state, area); scene.reset(); persist(); },
  setAuto(on) { state.progress.autoAdvance = on; persist(); },
  setParty(ids) {
    const before = state.party.join();
    if (!setParty(state, ids) || state.party.join() === before) return;
    refreshHero(combat, state);
    startStage(combat, state);
    scene.reset();
    persist();
    toast('Neue Gruppe: ' + state.party.map((id) => HEROES[id].name).join(', '), { duration: 1600 });
  },
  retry() { retryBlocked(combat, state); scene.reset(); persist(); },
  exportSave() {
    const code = Save.exportCode(state);
    const ta = h('textarea', { class: 'code', readonly: true, rows: 5 }, code);
    openModal({
      title: 'Spielstand exportieren',
      body: h('div', {}, h('p', { class: 'small' }, 'Kopiere diesen Code und bewahre ihn z. B. in der Notizen-App auf.'), ta),
      buttons: [
        { label: 'Kopieren', primary: true, onClick: () => {
          navigator.clipboard?.writeText(code).then(() => toast('Code kopiert ✓'), () => { ta.select(); toast('Bitte manuell kopieren'); });
          return false;
        } },
        { label: 'Schließen' },
      ],
    });
  },
  importSave() {
    const ta = h('textarea', { class: 'code', rows: 5, placeholder: 'DH1:…' });
    openModal({
      title: 'Spielstand importieren',
      body: h('div', {}, h('p', { class: 'small' }, 'Füge einen exportierten Code ein. Dein aktueller Stand wird dabei ersetzt.'), ta),
      buttons: [
        { label: 'Importieren', primary: true, onClick: () => {
          try {
            state = Save.importCode(ta.value);
            state.lastSeen = Date.now();
            scene.reset(); newCombat(); persist();
            toast('Spielstand geladen ✓');
          } catch (e) { toast(e.message); return false; }
        } },
        { label: 'Abbrechen' },
      ],
    });
  },
  openDebug,
};

// ---------- Debug-Menü (5× auf die Version tippen) ----------
function openDebug() {
  const btn = (label, fn, cls = 'btn-secondary') => h('button', { class: 'btn ' + cls, onClick: fn }, label);
  const speedLabel = h('span');
  const updSpeed = () => setText(speedLabel, `Tempo: ×${speed}`);
  updSpeed();
  const m = openModal({
    title: '🛠 Debug',
    body: h('div', { class: 'debug' },
      h('p', { class: 'small muted' }, 'Vorspulen nutzt dieselbe Rechnung wie der Offline-Fortschritt.'),
      h('div', { class: 'btn-grid' },
        btn('+10 Min', () => { m.close(); catchUp(600, { force: true }); }),
        btn('+1 Std', () => { m.close(); catchUp(3600, { force: true }); }),
        btn('+8 Std', () => { m.close(); catchUp(8 * 3600, { force: true }); }),
        btn('+Gold & Holz', () => {
          const g = Math.max(500, Math.round(state.gold)), w = Math.max(200, Math.round(state.resources.holz));
          state.gold += g; state.resources.holz += w; persist(); toast(`+${fmt(g)} Gold, +${fmt(w)} Holz`);
        }),
        btn('+1 Heldenstufe', () => {
          for (const id of state.party) { const hh = state.heroes[id]; hh.xp = xpToNext(hh.level) - 1; gainXp(state, id, 1); }
          refreshHero(combat, state, true); persist(); toast('Alle +1 Stufe');
        }),
        btn('Beute würfeln', () => {
          for (let i = 0; i < 5; i++) {
            const r = [0, 1, 2, 3, 4][Math.floor(Math.random() * 5)];
            const ilvl = state.progress.area * B.combat.stagesPerArea + state.progress.highest[state.progress.area];
            const keys = Object.keys(LEGENDARIES);
            const leg = r === 4 ? keys[Math.floor(Math.random() * keys.length)] : null;
            receive(state, makeItem(state, ilvl, r, leg ? LEGENDARIES[leg].slot : undefined, leg));
          }
          persist(); toast('5 Teile in den Rucksack');
        }),
        btn('Alle Stufen frei', () => { const p = state.progress; p.highest[p.area] = B.combat.stagesPerArea; persist(); toast('Alle Stufen in diesem Gebiet frei'); }),
        btn('Boss besiegt', () => {
          const p = state.progress;
          p.highest[p.area] = B.combat.stagesPerArea;
          p.bossDefeated[p.area] = true;
          if (AREAS[p.area + 1] && p.highest.length === p.area + 1) p.highest.push(1);
          p.blocked = null;
          const j = B.bossRecruit[p.area];
          if (j && recruit(state, j)) { refreshHero(combat, state, true); welcomeHero(j); }
          persist(); toast(`${ENEMIES[AREAS[p.area].boss].name} gilt als besiegt`);
        }),
      ),
      h('div', { class: 'btn-row' }, speedLabel,
        btn('×1', () => { speed = 1; updSpeed(); }), btn('×4', () => { speed = 4; updSpeed(); }), btn('×16', () => { speed = 16; updSpeed(); })),
      h('hr'),
      btn('Spielstand zurücksetzen', () => {
        openModal({
          title: 'Wirklich zurücksetzen?',
          body: 'Der ganze Fortschritt wird gelöscht. Eine Sicherung bleibt intern erhalten.',
          buttons: [
            { label: 'Ja, zurücksetzen', danger: true, onClick: () => { Save.reset(); location.reload(); } },
            { label: 'Abbrechen' },
          ],
        });
        m.close();
      }, 'btn-danger')),
    buttons: [{ label: 'Schließen' }],
  });
}

// ---------- Kopfzeile ----------
const goldEl = document.getElementById('gold');
const chipEl = document.getElementById('hero-chip');
const chipRows = {};
// Ab drei Helden: kleine Porträts mit Stufe nebeneinander statt einer Zeile je Held
const chipCompact = () => state.party.length >= 3;
function chipRow(id) {
  const k = id + (chipCompact() ? ':c' : '');
  if (!chipRows[k]) {
    const lvl = h('b'), fill = h('div', { class: 'xp-fill' });
    const el = chipCompact()
      ? h('div', { class: 'chip-hero' }, avatar(id, 26), lvl, h('div', { class: 'xp-track' }, fill))
      : h('div', { class: 'chip-row' }, h('span', {}, HEROES[id].name), lvl, h('div', { class: 'xp-track' }, fill));
    chipRows[k] = { el, lvl, fill };
  }
  return chipRows[k];
}
let chipParty = '';
// Tipp auf die Helden-Anzeige öffnet den Held-Tab
chipEl.addEventListener('click', () => panels.show('held'));
document.querySelector('.topbar .res').addEventListener('click', () => panels.show('dorf'));
const holzEl = document.getElementById('holz');
function pulse(which) {
  const el = which === 'holz' ? holzEl : goldEl;
  el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
}
let shownGold = state.gold;
function updateTopbar(dt) {
  // Goldzähler läuft weich hinterher
  shownGold += (state.gold - shownGold) * Math.min(1, dt * 8);
  if (Math.abs(state.gold - shownGold) < 1) shownGold = state.gold;
  setText(goldEl, fmt(shownGold));
  setText(holzEl, fmt(state.resources.holz));
  const key = state.party.join();
  if (key !== chipParty) { chipParty = key; chipEl.replaceChildren(...state.party.map((id) => chipRow(id).el)); chipEl.classList.toggle('compact', chipCompact()); }
  for (const id of state.party) {
    const r = chipRow(id), hh = state.heroes[id];
    setText(r.lvl, String(hh.level));
    r.fill.style.width = (100 * hh.xp / xpToNext(hh.level)).toFixed(1) + '%';
  }
}
bus.on('kill', () => pulse('gold'));

// ---------- Start ----------
const elapsed = (Date.now() - state.lastSeen) / 1000;
newCombat();
const topbarEl = document.querySelector('.topbar');
const scene = createScene(document.getElementById('scene'), bus, () => combat, () => state,
  () => topbarEl.offsetTop + topbarEl.offsetHeight);
let mode = 'battle'; // was oben gezeigt wird: Kampf oder Dorf
const village = createVillageScene({
  ctx: scene.ctx, size: scene.size, bus, getState: () => state,
  getTopInset: () => topbarEl.offsetTop + topbarEl.offsetHeight,
  onBuildingTap: (id) => panels.focusBuilding(id),
  onCollect: () => actions.collect(),
});
const panels = createPanels({
  root: document.getElementById('panel'),
  tabbar: document.getElementById('tabbar'),
  bus, getState: () => state, getCombat: () => combat, actions,
  onTab: (name) => { mode = name === 'dorf' ? 'village' : 'battle'; document.getElementById('scene').dataset.mode = mode; },
});
document.getElementById('scene').addEventListener('click', (e) => {
  if (mode !== 'village') return;
  const r = e.currentTarget.getBoundingClientRect();
  village.tap(e.clientX - r.left, e.clientY - r.top);
});

bus.on('levelUp', persist);
bus.on('levelUp', ({ level }) => { if (SPEC_LEVELS.includes(level)) setTimeout(maybeSpecPrompt, 1400); });

// Spezialisierung freigeschaltet → großes Auswahlfenster, je Held und Stufe nur einmal von selbst
function maybeSpecPrompt() {
  if (document.querySelector('#modal-root .overlay')) return; // anderes Fenster offen: Plakette am Tab reicht
  const asked = (state.settings.specAsked ||= []);
  for (const heroId of roster(state)) {
    for (let tier = 0; tier < SPEC_LEVELS.length; tier++) {
      const key = `${heroId}-${tier}`;
      if (!specUnlocked(state, heroId, tier) || state.heroes[heroId].spec[tier] || asked.includes(key)) continue;
      asked.push(key); persist();
      openSpecChooser({ getState: () => state, actions, heroId, tier, auto: true, onClose: maybeSpecPrompt });
      return;
    }
  }
}
bus.on('newStage', persist);
bus.on('bossDefeated', ({ area }) => {
  persist();
  const texts = [
    ['Grunzbart ist besiegt! 🎉', 'Der Goblin-Häuptling zerfällt zu Glitzerstaub. Hinter seinem Lager führt ein Gang hinab in die Goblin-Höhlen.',
      'Neues Gebiet: Goblin-Höhlen. Deine Gruppe zieht automatisch weiter. Zurück in den Flüsterwald kommst du jederzeit im Tab „Kampf“.'],
    ['Brockenbauch ist besiegt! 🎉', 'Der Höhlentroll bröckelt zu Kieselsteinen zusammen. Hinter ihm klappert ein Käfig, darin ein empörter kleiner Gnom mit Spitzhut.',
      'Neues Gebiet: Nebelfriedhof. Dort helfen Bruno und Wren ihre Waffen wenig gegen Geister – Magie dagegen schon.'],
    ['Rasselbein ist besiegt! 🎉', 'Der Knochenkönig fällt klappernd in sich zusammen, seine Krone rollt über die Grabsteine. Im Nebel kniet eine Klerikerin – ihr Licht hat die Untoten die ganze Zeit von der Kapelle ferngehalten.',
      'Neues Gebiet: Ork-Steppe. Orks tragen Rüstung – Fizzwicks Blitz knackt sie. Und eine Heilerin wird dort Gold wert sein.'],
    ['Grimmzahn ist besiegt! 🎉', 'Der Ork-Kriegsfürst stolpert über seine eigene Axt und sein Horn tutet ein letztes, beleidigtes Mal. Die Orks rennen in alle Richtungen davon.',
      'Neues Gebiet: Frostgipfel. Frostwesen fürchten Feuer, Eis lässt sie kalt. Und aus Grimmzahns Gefangenenzelt schleicht sich jemand …'],
    ['Glitzerkralle ist besiegt! 🐉🎉', 'Die Frostwyrm kracht in den Schnee, ihre Schuppen zerspringen zu funkelndem Eisstaub. Euer erster Drache! Von hier oben seht ihr am Horizont den Rauch über dem Aschenberg.',
      'Hier endet dieser Prototyp. Deine Gruppe kann weiter trainieren, Ausrüstung sammeln und Glitzerkralle erneut herausfordern.'],
  ][area];
  if (!texts) return;
  const joiner = B.bossRecruit[area];
  // Während eines Dungeon-Laufs wartet das Fenster, bis die Ansicht geschlossen ist
  const show = () => (tactics.isOpen() ? setTimeout(show, 1000) : openModal({
    title: texts[0],
    body: h('div', {}, h('p', {}, texts[1]), h('p', { class: 'muted small' }, texts[2])),
    buttons: [{ label: 'Weiter', primary: true, onClick: () => { if (joiner && roster(state).includes(joiner)) setTimeout(() => welcomeHero(joiner), 250); } }],
  }));
  setTimeout(show, 1200);
});
bus.on('newArea', persist);

// Niederlage gegen einen Boss: in der Taverne kursieren Gerüchte (erst vage, dann deutlicher)
bus.on('defeat', ({ stage, area }) => {
  const key = isBossStage(stage) && AREAS[area].boss;
  const rumors = key && BOSS_RUMORS[key];
  if (!rumors) return;
  const fails = (state.settings.bossFails ||= {});
  fails[key] = (fails[key] || 0) + 1;
  persist();
  if (fails[key] > rumors.length) return;
  const text = rumors[fails[key] - 1];
  setTimeout(() => {
    if (tactics.isOpen() || document.querySelector('#modal-root .overlay')) return; // steht auch im Kampf-Tab
    openModal({
      title: 'Gerücht aus der Taverne',
      body: h('div', {}, h('p', { class: 'muted small' }, `Nach eurer Niederlage gegen ${ENEMIES[key].name} hört ihr am Tresen:`), h('p', { class: 'rumor-big' }, `„${text}“`)),
      buttons: [{ label: 'Gut zu wissen', primary: true }],
    });
  }, 2600);
});

// v0.11.0: Neue Helden starten auf Stufe 1 und holen mit viel Bonus-Erfahrung auf
function catchUpNote(id) {
  const lvl = state.heroes[id].level, top = Math.max(...roster(state).map((x) => state.heroes[x].level));
  if (top - lvl < 3) return '';
  const where = state.party.includes(id) ? 'kämpft hinten geschützt mit' : 'wartet in der Reserve';
  return h('p', { class: 'catchup' }, `${HEROES[id].name} ist noch Stufe ${lvl} und ${where}. Solange ${HEROES[id].name} hinter den anderen liegt, gibt es ein Vielfaches an Erfahrung – das Aufholen geht schnell.`);
}

function welcomeHero(id) {
  const d = HEROES[id];
  openModal({
    title: `${d.name} ist da!`,
    body: h('div', {},
      ...(id === 'nyx' ? [
        h('p', {}, '„Danke fürs Aufschließen. Ich hätte es auch allein geschafft … in ein, zwei Jahren.“ Die Schurkin Nyx wirbelt zwei Dolche durch die Finger. „Ich bin dabei.“'),
        h('p', {}, 'Nyx schleicht zur hinteren Reihe der Gegner: Giftklinge vergiftet, Schattenschritt trifft garantiert kritisch, Rauchbombe schwächt alle Gegner. Schatten wirkt stark gegen Humanoide, schwach gegen Untote.'),
        h('p', {}, `Es kämpfen höchstens ${B.hero.partySize} gleichzeitig. Gerade dabei: ${state.party.map((x) => HEROES[x].name).join(', ')}.` +
          (state.bench.length ? ` In der Reserve: ${state.bench.map((x) => HEROES[x].name).join(', ')}. Die Reserve lernt im Dorf mit.` : '')),
        h('p', { class: 'muted small' }, 'Tauschen kannst du jederzeit im Tab „Kampf“ unter „Gruppe → Ändern“. Dolche kann nur Nyx tragen.'),
      ] : id === 'sela' ? [
        h('p', {}, '„Ihr habt Rasselbein besiegt? Dann brauche ich hier keine Wache mehr zu halten.“ Sela schultert ihren Sonnenkolben. „Ich komme mit. Irgendwer muss euch ja wieder zusammenflicken.“'),
        h('p', {}, 'Sela ist Heilerin: Heillicht heilt die am schwersten verletzte Figur, Segen stärkt die ganze Gruppe, Läuterung trifft alle Gegner mit Licht. Licht wirkt besonders gegen Untote.'),
        h('p', { class: 'muted small' }, 'Unter Sela zeigt das Schild ihre Heilung pro Sekunde (grün) statt Schaden. Kolben kann nur Sela tragen.'),
      ] : id === 'fizzwick' ? [
        h('p', {}, '„Endlich! Drei Wochen in diesem Käfig, und der Troll hat nur Steinsuppe gekocht.“ Fizzwick rückt seinen Hut zurecht. „Feuer, Eis, Blitz – sucht euch was aus.“'),
        h('p', {}, 'Fizzwick zaubert aus der letzten Reihe. Seine Magie trifft Schwachstellen: Feuer brennt Untote und Natur, Blitz knackt Gepanzerte, Eis verlangsamt.'),
        h('p', { class: 'muted small' }, 'Unter jedem Lebensbalken zeigen kleine Kreise, welches Element gut (▲ grün) oder schlecht (▼ rot) wirkt. Fizzwick trägt Zauberstäbe.'),
      ] : [
        h('p', {}, id === 'wren'
          ? 'In der Taverne sitzt eine Bogenschützin mit grüner Kapuze und einem Köcher voller Pfeile. „Ihr sucht Hilfe gegen Goblins? Ich treffe auf hundert Schritt jeden Hut.“'
          : `${d.name} schließt sich der Gruppe an.`),
        h('p', {}, `${d.name} kämpft ab sofort mit. Bruno hält die Gegner auf sich, ${d.name} schießt aus der zweiten Reihe. Wer fällt, steht nach kurzer Zeit wieder auf.`),
        h('p', { class: 'muted small' }, 'Im Tab „Held“ und „Beute“ schaltest du oben zwischen den Helden um. Bögen kann nur Wren tragen, Schwerter nur Bruno.'),
      ]), catchUpNote(id)),
    buttons: id === 'nyx' && state.bench.length
      ? [{ label: 'Gruppe ändern', onClick: () => setTimeout(() => openPartyChooser({ getState: () => state, actions }), 250) }, { label: 'Willkommen!', primary: true }]
      : [{ label: 'Willkommen!', primary: true }],
  });
}

if (isNew) {
  persist();
  openModal({
    title: 'Drachenhort',
    body: h('div', {},
      h('p', {}, 'Der Drache Aschenschwinge hat das Dorf Moosbrunn niedergebrannt. Übrig sind eine schiefe Taverne und Bruno, ein Krieger mit mehr Mut als Verstand.'),
      h('p', {}, 'Bruno kämpft sich von allein durch den Flüsterwald, auch wenn die App geschlossen ist. Du entscheidest, wie er stärker wird.')),
    buttons: [{ label: 'Los geht’s!', primary: true }],
  });
} else if (!(elapsed > 3 && catchUp(elapsed))) {
  showNotices();
}

// Einmalige Hinweise nach Updates
function showNotices() {
  const n = state.notices?.shift();
  if (!n) { setTimeout(maybeSpecPrompt, 300); return; }
  persist();
  if (n.id === 'v2-dorf') {
    openModal({
      title: 'Neu: Das Dorf Moosbrunn',
      body: h('div', {},
        h('p', {}, 'Die Ausbildung wurde durch das Dorf ersetzt: Die Farm macht Bruno zäher, die Schmiede stärker, der Holzfäller liefert Holz.'),
        n.refund ? h('p', {}, 'Dein Gold für die Ausbildung wurde erstattet: ', h('b', {}, coin(), ' +' + fmt(n.refund))) : null,
        h('p', { class: 'muted small' }, 'Schau im neuen Tab „Dorf“ vorbei.')),
      buttons: [{ label: 'Ins Dorf', primary: true, onClick: () => { panels.show('dorf'); showNotices(); } }],
    });
  } else if (n.id === 'v3-beute') {
    openModal({
      title: 'Neu: Ausrüstung & Beute',
      body: h('div', {},
        h('p', {}, 'Gegner lassen jetzt Waffen, Rüstungen, Helme und Amulette fallen – von Grau bis Legendär.'),
        h('p', {}, 'Im Tab „Beute“ zeigt ein grüner Pfeil, was Bruno stärker macht. Schlechtes zerlegst du zu Sternenstaub, damit verbessert die Schmiede deine Ausrüstung.')),
      buttons: [{ label: 'Zur Beute', primary: true, onClick: () => { panels.show('beute'); showNotices(); } }],
    });
  } else if (n.id === 'v7-magie') {
    openModal({
      title: n.fizz ? 'Neu: Fizzwick & der Nebelfriedhof' : 'Neu: Elemente & Magie',
      body: h('div', {},
        n.fizz
          ? h('p', {}, 'In Brockenbauchs Lager habt ihr einen gefangenen Gnom-Magier befreit: Fizzwick! Er kämpft ab sofort mit – mit Feuer, Eis und Blitz.')
          : h('p', {}, 'Wer Brockenbauch besiegt, befreit den Gnom-Magier Fizzwick. Er zaubert mit Feuer, Eis und Blitz.'),
        h('p', {}, 'Gegner haben jetzt Schwächen: Kleine Kreise unter dem Lebensbalken zeigen, welches Element gut (▲) oder schlecht (▼) wirkt. Geister im neuen Gebiet „Nebelfriedhof“ spüren Schwerter und Pfeile kaum.'),
        n.fizz ? h('p', { class: 'muted small' }, 'Der Nebelfriedhof ist offen: Wechsle im Tab „Kampf“ das Gebiet.') : null),
      buttons: [{ label: 'Weiter', primary: true, onClick: () => showNotices() }],
    });
  } else if (n.id === 'v8-sela') {
    openModal({
      title: 'Neu: Sela & die Ork-Steppe',
      body: h('div', {},
        h('p', {}, 'Am Nebelfriedhof hat eine Klerikerin auf euch gewartet: Sela! Sie heilt, segnet die Gruppe und straft mit Licht.'),
        h('p', {}, 'Hinter dem Friedhof beginnt die Ork-Steppe mit Raufbolden, Warg-Reitern, Schamanen, Steingolems und dem Kriegsfürsten Grimmzahn.'),
        h('p', { class: 'muted small' }, 'Die Ork-Steppe ist offen: Wechsle im Tab „Kampf“ das Gebiet.')),
      buttons: [{ label: 'Weiter', primary: true, onClick: () => showNotices() }],
    });
  } else if (n.id === 'v10-nyx') {
    openModal({
      title: 'Neu: Nyx & der Frostgipfel',
      body: h('div', {},
        h('p', {}, 'In Grimmzahns Lager saß eine Gefangene: die Schurkin Nyx! Sie kämpft mit Gift und Schatten und greift die hintere Reihe der Gegner an.'),
        h('p', {}, `Es kämpfen höchstens ${B.hero.partySize} Helden gleichzeitig. ${state.bench.length ? `${state.bench.map((x) => HEROES[x].name).join(', ')} wartet in der Reserve und lernt dort mit.` : ''}`),
        h('p', {}, 'Hinter der Steppe beginnt der Frostgipfel mit Eiskobolden, Frostwölfen, Yetis, Frostgeistern und der Frostwyrm Glitzerkralle – dem ersten Drachen.'),
        h('p', { class: 'muted small' }, 'Gruppe tauschen: Tab „Kampf“ → „Gruppe → Ändern“. Der Frostgipfel ist offen: Wechsle im Tab „Kampf“ das Gebiet.')),
      buttons: [{ label: 'Gruppe ansehen', onClick: () => { openPartyChooser({ getState: () => state, actions }); } }, { label: 'Weiter', primary: true, onClick: () => showNotices() }],
    });
  } else if (n.id === 'v4-gruppe') {
    const wrenReady = (state.village.buildings.taverne || 0) < 2;
    openModal({
      title: 'Neu: Gruppe, Taverne & Goblin-Höhlen',
      body: h('div', {},
        h('p', {}, 'Die Taverne ist jetzt ein echtes Gebäude. Baust du sie auf Stufe 2 aus, schließt sich die Bogenschützin Wren an.'),
        h('p', {}, 'Nach Grunzbart geht es weiter in die Goblin-Höhlen mit neuen Gegnern und dem Höhlentroll Brockenbauch.'),
        state.progress.bossDefeated[0] ? h('p', { class: 'hint' }, 'Du hast Grunzbart schon besiegt: Die Höhlen sind offen. Wechsle im Tab „Kampf“ das Gebiet.') : null),
      buttons: [{ label: wrenReady ? 'Zur Taverne' : 'Weiter', primary: true, onClick: () => { if (wrenReady) panels.show('dorf'); showNotices(); } }],
    });
  } else showNotices();
}

// Im Safari-Browser (nicht installiert): Hinweis auf Vollbild-Modus
if (navigator.standalone === false && !sessionStorage.getItem('dh.installHint')) {
  sessionStorage.setItem('dh.installHint', '1');
  setTimeout(() => toast('Tipp: Teilen → „Zum Home-Bildschirm“ – dann läuft Drachenhort im Vollbild ohne Adressleiste.', { duration: 7000 }), 1500);
}

document.getElementById('splash')?.classList.add('hide');
setTimeout(() => document.getElementById('splash')?.remove(), 600);

// ---------- Spielschleife ----------
let last = performance.now();
let acc = 0;
let uiTimer = 0;
let saveTimer = 0;
function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 1) dt = 0; // Lücke (App war im Hintergrund) → wird über catchUp verrechnet
  acc += Math.min(dt, 0.25) * speed;
  const step = B.combat.step;
  while (acc >= step) { updateCombat(combat, state, step); acc -= step; }
  if (tactics.isOpen()) scene.render(dt, false);
  else if (mode === 'village') { scene.render(dt, false); village.render(dt); }
  else scene.render(dt);
  updateTopbar(dt);
  uiTimer -= dt;
  if (uiTimer <= 0) { uiTimer = 0.1; panels.update(); }
  saveTimer -= dt;
  if (saveTimer <= 0) { saveTimer = 10; persist(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Speichern beim Verlassen, Aufholen beim Zurückkommen
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') persist();
  else {
    const away = (Date.now() - state.lastSeen) / 1000;
    last = performance.now();
    catchUp(away);
  }
});
window.addEventListener('pagehide', persist);

// Kein Pinch-Zoom (iOS ignoriert user-scalable teilweise)
document.addEventListener('gesturestart', (e) => e.preventDefault());

// ---------- Service Worker / Updates ----------
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    const offer = (w) => toast('Neue Version verfügbar – tippen zum Aktualisieren', {
      duration: 0,
      onClick: () => { persist(); w.postMessage('skipWaiting'); },
    });
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w);
      });
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch((e) => console.warn('SW-Registrierung fehlgeschlagen', e));
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || !hadController) return;
    reloading = true; location.reload();
  });
}

console.log(`Drachenhort ${VERSION}`);
