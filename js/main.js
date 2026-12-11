// Einstieg: Laden, Speichern, untere Leiste (Dorf · Karte · Abenteuer · Helden · Tasche), Einstellungen, Updates.
// Die Spiellogik liegt in js/game, die Darstellung in js/ui.
import { VERSION } from './config/version.js';
import { ENEMIES, HEROES } from './config/content.js';
import { TAC_HEROES, TAC_ACTIONS, TAC_ROSTER, TAC_ENEMIES, TAC_BOSS_LORE, TAC_AREAS } from './config/tactics.js';
import * as Save from './core/save.js';
import * as T from './game/tactics.js';
import { createTactics } from './ui/tactics-ui.js';
import { createHome } from './ui/home.js';
import { createWorldMap } from './ui/world-map.js';
import * as WD from './game/world.js';
import { createHeroUI } from './ui/heroes-ui.js';
import * as HS from './game/heroes.js';
import { makeItem, makeSetItem, makeLegendary } from './game/items.js';
import * as VL from './game/village.js';
import * as TV from './game/tavern.js';
import { createVillageUI, fmtTime } from './ui/village-ui.js';
import { openQuests } from './ui/quests-ui.js';
import * as QS from './game/quests.js';
import { avatar } from './ui/widgets.js';
import { heroForms } from './ui/sprites.js';
import { preloadArt } from './ui/art.js';
import { h, setText } from './ui/dom.js';
import { ico } from './ui/ico.js';
import { openModal, toast } from './ui/modal.js';

let { state } = Save.load();
WD.normalize(state); HS.normalize(state); VL.normalize(state);
// Entwicklungs-Formen für die Zeichnungen
const syncForms = () => { for (const [id, x] of Object.entries(state.heroes)) heroForms[id] = x.form || 1; };
syncForms();
preloadArt();
addEventListener('art-ready', () => render(true));
function persist() { HS.syncRun(state); syncForms(); Save.save(state); }

const getState = () => state;
const tactics = createTactics({ getState, persist, onClose: () => { home.refresh(); render(); } });
const heroUI = createHeroUI({ getState, persist, rerender: () => render(true) });
const villageUI = createVillageUI({ getState, persist, rerender: () => render(true) });
const worldMap = createWorldMap({ getState, canTravel, travel: (n) => { WD.selectArea(state, n); persist(); }, enter: () => show('abenteuer') });
function canTravel(n) {
  if (!TAC_AREAS[n] || !WD.AREA_IDS.includes(n)) { toast('Dieses Gebiet kommt in einem späteren Update.'); return false; }
  if (!WD.isOpen(state, n)) { toast(`🔒 Erst ${ENEMIES[T.bossKey(n - 1)].name} besiegen, dann ist der Weg frei.`, { duration: 3000 }); return false; }
  if (WD.runActive(state)) { toast('Deine Gruppe ist noch unterwegs. Beende den Lauf oder kehre um, dann kannst du reisen.', { duration: 3500 }); return false; }
  return true;
}
const home = createHome({ getState, persist, openRun: () => tactics.open(), collectChest: () => villageUI.collect(), openQuests: () => openQuests({ getState, persist, changed: () => render(true) }), openBestiary: () => openBestiary() });

// ---------- Tabs ----------
const panel = document.getElementById('panel');
const tabbar = document.getElementById('tabbar');
let tab = 'abenteuer';
tabbar.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tab]');
  if (b) show(b.dataset.tab);
});
function show(name) { if (tab === 'tasche' && name !== 'tasche' && HS.newCount(state)) { for (const it of state.items) delete it.isNew; persist(); } // gesehen
  showTab(name); }
function showTab(name) { if (name !== tab || name === 'helden') heroUI.reset(); if (name !== tab || name === 'dorf') villageUI.reset(); tab = name; render(); }
function render(keepScroll = false) {
  const top = panel.scrollTop;
  for (const b of tabbar.querySelectorAll('button')) b.classList.toggle('active', b.dataset.tab === tab);
  const scene = (tab === 'dorf' && villageUI.isScene()) || tab === 'karte';
  panel.classList.toggle('panel-home', tab === 'abenteuer' || scene);
  panel.dataset.tab = tab;
  panel.replaceChildren(tab === 'abenteuer' ? home.el : scene ? (tab === 'karte' ? worldMap.sceneEl : villageUI.sceneEl) : h('div', { class: 'tab' }, ...TABS[tab]()));
  home.refresh();
  panel.scrollTop = keepScroll ? top : 0;
  updateBadges();
}
function updateBadges() {
  const set = (k, n) => { const b = tabbar.querySelector(`[data-tab=${k}]`); if (n) b.dataset.count = n; else delete b.dataset.count; };
  const td = VL.todo(state);
  set('helden', HS.levelReady(state).length);
  set('tasche', HS.newCount(state));
  set('dorf', td.missions + (VL.chestContent(state).full || VL.giftReady(state) ? 1 : 0) + (VL.canAdvance(state) || VL.freePlots(state) > 0 ? 1 : 0));
}

const card = (...kids) => h('div', { class: 'card' }, ...kids);
const soon = (text) => h('p', { class: 'muted small' }, text);
const TABS = {
  dorf: () => villageUI.tab(),
  helden: () => heroUI.heroesTab(),
  tasche: () => heroUI.bagTab(),
};
// Steckbriefe (über 📖 auf der Abenteuer-Seite)
function openBestiary() {
  const known = Object.keys(TAC_ENEMIES).filter((k) => state.bestiary[k]);
  const m = openModal({
    title: '📖 Steckbriefe',
    body: known.length ? h('div', { class: 'tac-foes' }, known.map((k) =>
      h('button', { class: 'tac-foe' + (TAC_ENEMIES[k].boss ? ' boss' : ''), onClick: () => { m.close(); tactics.lore(k); } }, h('span', {}, ENEMIES[k].name))))
      : soon('Noch keine Gegner getroffen.'),
    buttons: [{ label: 'Schließen' }],
  });
}

// ---------- Kopfzeile: Gold und Kräuter ----------
const goldEl = document.getElementById('gold'), herbsEl = document.getElementById('herbs');
document.getElementById('hud-herbs').addEventListener('click', () => { show('dorf'); villageUI.openBuilding('kraeuter'); });
document.getElementById('hud-gold').addEventListener('click', () => show('tasche'));
document.getElementById('hud-gear').addEventListener('click', openSettings);
const powerEl = document.getElementById('power');
document.getElementById('hud-power').addEventListener('click', () => openModal({ title: 'Gruppenstärke', body: [
  h('p', {}, 'Die Stärke deiner 4 Helden zusammen: Stufe, Fähigkeiten und Ausrüstung.'),
  h('p', {}, 'Auf der Karte steht bei jedem Gebiet, wie viel es braucht: grün = passt, gelb = knapp, rot = zu schwach.')] }));
let powerAt = 0;
function updateHud() {
  setText(goldEl, String(state.gold)); setText(herbsEl, String(state.herbs));
  const now = performance.now();
  if (now - powerAt > 500) { powerAt = now; setText(powerEl, String(HS.partyPower(state))); }
}

// ---------- Einstellungen ----------
function openSettings() {
  let taps = 0;
  const ver = h('button', { class: 'version-tap', onClick: () => { if (++taps >= 5) { m.close(); openDebug(); } } }, `Drachenhort ${VERSION}`);
  const m = openModal({
    title: '⚙️ Einstellungen',
    body: h('div', { class: 'settings' },
      h('button', { class: 'btn btn-secondary', onClick: () => { m.close(); exportSave(); } }, ico('sichern', 'in-btn'), 'Spielstand exportieren'),
      h('button', { class: 'btn btn-secondary', onClick: () => { m.close(); importSave(); } }, ico('laden', 'in-btn'), 'Spielstand importieren'),
      h('button', { class: 'btn btn-danger', onClick: () => { m.close(); confirmReset(); } }, 'Spielstand zurücksetzen'),
      ver),
    buttons: [{ label: 'Schließen' }],
  });
}
function exportSave() {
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
}
function importSave() {
  const ta = h('textarea', { class: 'code', rows: 5, placeholder: 'DH1:…' });
  openModal({
    title: 'Spielstand importieren',
    body: h('div', {}, h('p', { class: 'small' }, 'Füge einen exportierten Code ein. Dein aktueller Stand wird dabei ersetzt.'), ta),
    buttons: [
      { label: 'Importieren', primary: true, onClick: () => {
        try { state = Save.importCode(ta.value); WD.normalize(state); HS.normalize(state); VL.normalize(state); persist(); render(); toast('Spielstand geladen ✓'); } catch (e) { toast(e.message); return false; }
      } },
      { label: 'Abbrechen' },
    ],
  });
}
function confirmReset() {
  openModal({
    title: 'Wirklich zurücksetzen?',
    body: 'Der ganze Fortschritt wird gelöscht. Eine Sicherung bleibt intern erhalten.',
    buttons: [{ label: 'Ja, zurücksetzen', danger: true, onClick: () => { Save.reset(); location.reload(); } }, { label: 'Abbrechen' }],
  });
}

// ---------- Debug-Menü (5× auf die Version tippen) ----------
function openDebug() {
  const btn = (label, fn) => h('button', { class: 'btn btn-secondary', onClick: () => { fn(); persist(); render(); } }, label);
  const run = () => (T.isCurrentRun(state.tactics) ? state.tactics : null);
  const m = openModal({
    title: '🛠 Debug',
    body: h('div', { class: 'dbg' },
      h('p', { class: 'sub' }, 'Ressourcen'),
      h('div', { class: 'btn-grid' },
      btn('+100 Gold', () => { state.gold += 100; toast('+100 Gold'); }),
      btn('+20 Kräuter', () => { state.herbs += 20; toast('+20 Kräuter'); }),
      btn('+100 EP für alle', () => { HS.grantXp(state, HS.roster(state), 100, 99); toast('+100 EP – Aufsteigen auf der Heldenseite'); }),
      btn('Alle +1 Stufe', () => { for (const id of HS.roster(state)) HS.debugLevel(state, id); toast('Alle eine Stufe höher (Punkte für Fähigkeiten auf der Heldenseite)'); }),
      btn('4 Teile würfeln', () => { for (let i = 0; i < 4; i++) state.items.push(makeItem({ rarity: i, heroIds: HS.roster(state) })); toast('4 Teile in der Tasche'); }),
      btn('Set des Gebiets', () => { const a = state.progress.area || 1; for (const sl of ['helm', 'ruestung', 'amulett']) state.items.push(makeSetItem(a, a, sl)); toast('3 Set-Teile in der Tasche'); }),
      btn('Erz, Siegel, Runen', () => { state.ore = (state.ore || 0) + 100; for (let a = 1; a <= 6; a++) state.seals[a] = (state.seals[a] || 0) + 3; for (const el of ['feuer', 'eis', 'blitz', 'licht', 'schatten']) state.runes[el] = (state.runes[el] || 0) + 1; toast('+100 Erz, Siegel, Runen'); }),
      btn('Forschung fertig', () => { const a = state.research?.active; if (a) { a.end = Date.now() - 1; toast('Forschung fertig'); } else toast('Keine Forschung aktiv'); }),
      btn('Kopfgelder erfüllen', () => { for (const b of TV.bounties(state)) b.have = b.n; toast('Alle Steckbriefe erfüllt'); }),
      btn('Neuer Tag (Taverne, Truhe)', () => { const v = state.village; v.bounty = null; v.trader = null; v.giftDay = null; toast('Neue Steckbriefe, Händler, Geschenk'); }),
      btn('Neue Tränke', () => { for (const k of ['gegengift', 'feuerflasche', 'steinhaut', 'kraftelixier', 'schattentinktur', 'phoenixfeder']) state.stock[k] = (state.stock[k] || 0) + 2; toast('Je 2 neue Tränke im Lager'); }),
      btn('Edelsteine', () => { for (const k of ['rubin', 'saphir', 'smaragd', 'topas']) for (const q of [1, 2]) state.gems[`${k}-${q}`] = (state.gems?.[`${k}-${q}`] || 0) + (q === 1 ? 4 : 1); toast('Edelsteine im Beutel'); }),
      btn('Legendäre Waffe', () => { const ids = HS.roster(state); state.items.push(makeLegendary(ids[Math.floor(Math.random() * ids.length)], 6)); toast('Legendäre Waffe in der Tasche'); })),
      h('p', { class: 'sub' }, 'Zeit'),
      h('div', { class: 'btn-grid' },
      btn('+1 Std vorspulen', () => { VL.skipTime(state, 3600e3); toast('1 Stunde vergeht …'); }),
      btn('+8 Std vorspulen', () => { VL.skipTime(state, 8 * 3600e3); toast('8 Stunden vergehen …'); }),
      btn('Glutschlund öffnen', () => { for (const a of [1, 2, 3, 4]) state.progress.cleared[a] ||= 1; WD.normalize(state); toast('🌋 Glutschlund offen – auf der Karte'); }),
      btn('+1 Glutschuppe', () => { WD.addMaterial(state, 'glutschuppe', 1); toast('🔶 +1 Glutschuppe'); }),
      btn('Alle Stufe 20', () => { for (const id of HS.roster(state)) while (!HS.isMax(state, id)) HS.debugLevel(state, id); toast('Alle auf Höchststufe – Entwicklung auf der Heldenseite'); }),
      btn('Heldenmodus öffnen', () => { state.progress.unlocked = 4; for (const a of [1, 2, 3, 4]) state.progress.cleared[a] ||= 1; toast('🔥 Heldenmodus offen – Umschalter auf der Abenteuer-Seite'); }),
      btn('Aufgaben fertig', () => { for (const t of QS.daily(state).tasks) t.have = t.n; toast('Tagesaufgaben erfüllt – abholen über 📜'); }),
      btn('Neue Tagesaufgaben', () => { state.quests.day = ''; QS.daily(state); toast('Neuer Tag, neue Aufgaben'); }),
      btn('Nächste Epoche', () => { const n = VL.nextEpoch(state); if (!n) return toast('Schon Burg'); state.village.epoch = VL.epoch(state) + 1; toast(`${n.icon} Jetzt ${n.name}`); })),
      h('p', { class: 'sub' }, 'Abenteuer'),
      h('div', { class: 'btn-grid' },
      btn('Steckbriefe voll', () => {
        for (const k of Object.keys(TAC_ENEMIES)) { const b = (state.bestiary[k] ||= { kills: 0 }); b.kills = Math.max(b.kills, 3); if (TAC_BOSS_LORE[k]) b.known = TAC_BOSS_LORE[k].secrets.map((x) => x.id); }
        toast('Alle Steckbriefe aufgedeckt');
      }),
      btn('Zur Boss-Stufe', () => {
        // Geht vor dem Start (Vorbereitung) und zwischen den Räumen. Im Raum selbst erst den Raum beenden.
        let r = run();
        if (!r || ['won', 'lost', 'retreat'].includes(r.phase)) { state.tactics = r = T.newRun(state.progress.area || 1); }
        if (!['prep', 'map'].includes(r.phase)) { toast('Erst den aktuellen Raum beenden, dann noch einmal.'); return; }
        while (r.layer < r.map.length - 2) {
          const c = r.layer < 0 ? { i: 0 } : T.nextChoices(r)[0];
          r.layer++; r.node = c.i; r.path.push(c.i);
        }
        r.result = null; m.close(); persist(); show('abenteuer'); toast('Nächste Stufe: Boss – START drücken');
      }),
      btn('Lauf abbrechen', () => { state.tactics = null; toast('Lauf gelöscht'); })),
    ),
    buttons: [{ label: 'Schließen' }],
  });
}

// ---------- Einmalige Hinweise ----------
function showNotices() {
  const n = state.notices?.shift();
  if (!n) return;
  persist();
  if (n.id === 'v5-neustart') {
    openModal({
      title: 'Ein neues Abenteuer',
      body: h('div', {}, h('p', {}, 'Drachenhort ist jetzt ein rundenbasiertes Abenteuer: Mit START geht es Stufe für Stufe durch die Goblin-Höhlen bis zu Brockenbauch.'),
        h('p', { class: 'small muted' }, 'Der alte Spielstand wurde wie besprochen nicht übernommen (eine Sicherung liegt intern noch bereit).')),
      buttons: [{ label: 'Los geht\'s', primary: true, onClick: () => setTimeout(showNotices, 200) }],
    });
  } else showNotices();
}

// ---------- Schleife: nur Darstellung (die Logik ist rundenbasiert) ----------
let last = performance.now(), tick = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!tactics.isOpen()) {
    if (tab === 'abenteuer') home.draw(dt);
    if (tab === 'dorf') villageUI.draw(dt);
    if (tab === 'karte') worldMap.draw(dt);
    tick += dt;
    if (tick > 10) { tick = 0; if (tab === 'dorf' && !villageUI.isScene() && !document.querySelector('#modal-root .overlay')) render(true); else updateBadges(); }
    updateHud();
  }
  requestAnimationFrame(frame);
}

// ---------- Willkommen zurück ----------
const AWAY_MIN = 15 * 60e3;
function welcomeBack(awayMs) {
  if (awayMs < AWAY_MIN || document.querySelector('#modal-root .overlay')) return;
  const c = VL.chestContent(state), now = Date.now();
  const done = state.village.missions.active.filter((a) => VL.missionDone(a, now));
  const healed = HS.roster(state).filter((id) => { const u = state.heroes[id].injuredUntil; return u && u <= now && u > now - awayMs; });
  const rows = [h('p', { class: 'center' }, `Ihr wart ${fmtTime(awayMs)} weg.`),
    h('p', {}, ico('truhe', 'in-text'), ` Schatztruhe: ${c.gold} Gold · ${c.xp} EP · ${c.herbs} Kräuter${c.full ? ' (voll!)' : ''}`)];
  if (done.length) rows.push(h('p', {}, ico('bierkrug', 'in-text'), ` ${done.length} ${done.length > 1 ? 'Missionen sind' : 'Mission ist'} zurück.`));
  if (healed.length) rows.push(h('p', {}, ico('tempel', 'in-text'), ` ${healed.map((id) => HEROES[id].name).join(', ')} ${healed.length > 1 ? 'sind' : 'ist'} wieder fit.`));
  openModal({
    title: 'Willkommen zurück!',
    body: h('div', {}, ...rows),
    buttons: [{ label: 'Truhe abholen', primary: true, onClick: () => { setTimeout(() => villageUI.collect(), 200); } },
      ...(done.length ? [{ label: 'Zur Taverne', onClick: () => { show('dorf'); villageUI.openBuilding('taverne'); } }] : []), { label: 'Später' }],
  });
}
const awayAtStart = Date.now() - (state.lastSeen || Date.now());
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') hiddenAt = Date.now();
  else if (hiddenAt) { welcomeBack(Date.now() - hiddenAt); hiddenAt = 0; render(true); }
});

VL.ensureOffers(state);
render();
requestAnimationFrame(frame);
showNotices();
welcomeBack(awayAtStart);

// Im Safari-Browser (nicht installiert): Hinweis auf Vollbild-Modus
if (navigator.standalone === false && !sessionStorage.getItem('dh.installHint')) {
  sessionStorage.setItem('dh.installHint', '1');
  setTimeout(() => toast('Tipp: Teilen → „Zum Home-Bildschirm“ – dann läuft Drachenhort im Vollbild ohne Adressleiste.', { duration: 7000 }), 1500);
}
document.getElementById('splash')?.classList.add('hide');
setTimeout(() => document.getElementById('splash')?.remove(), 600);

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persist(); });
window.addEventListener('pagehide', persist);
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
