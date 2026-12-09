// Einstieg: Laden, Speichern, untere Leiste (Dorf · Karte · Abenteuer · Helden · Tasche), Einstellungen, Updates.
// Die Spiellogik liegt in js/game, die Darstellung in js/ui.
import { VERSION } from './config/version.js';
import { AREAS, ENEMIES, HEROES } from './config/content.js';
import { TAC_HEROES, TAC_ACTIONS, TAC_ROSTER, TAC_ENEMIES, TAC_BOSS_LORE } from './config/tactics.js';
import * as Save from './core/save.js';
import * as T from './game/tactics.js';
import { createTactics } from './ui/tactics-ui.js';
import { createHome } from './ui/home.js';
import { avatar } from './ui/widgets.js';
import { h, setText } from './ui/dom.js';
import { openModal, toast } from './ui/modal.js';

let { state } = Save.load();
function persist() { Save.save(state); }

const getState = () => state;
const tactics = createTactics({ getState, persist, onClose: () => { home.refresh(); render(); } });
const home = createHome({ getState, persist, openRun: () => tactics.open() });

// ---------- Tabs ----------
const panel = document.getElementById('panel');
const tabbar = document.getElementById('tabbar');
let tab = 'abenteuer';
tabbar.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tab]');
  if (b) show(b.dataset.tab);
});
function show(name) { tab = name; render(); }
function render() {
  for (const b of tabbar.querySelectorAll('button')) b.classList.toggle('active', b.dataset.tab === tab);
  panel.classList.toggle('panel-home', tab === 'abenteuer');
  panel.replaceChildren(tab === 'abenteuer' ? home.el : h('div', { class: 'tab' }, ...TABS[tab]()));
  home.refresh();
  panel.scrollTop = 0;
}

const card = (...kids) => h('div', { class: 'card' }, ...kids);
const soon = (text) => h('p', { class: 'muted small' }, text);
const TABS = {
  dorf: () => [
    card(h('h3', {}, '🏘️ Das Dorf'), h('p', {}, 'Das Dorf wird gerade neu geplant.'),
      soon('Kommt in Schritt 3: Schatztruhe, die sich mit der Zeit füllt (Gold und Erfahrung für die Gruppe), Missionen für freie Helden, Tempel und Kräuterhütte.')),
  ],
  karte: () => AREAS.slice(1).map((a, i) => {
    const n = i + 1, open = n === state.progress.area;
    return h('button', { class: 'card area-card' + (open ? '' : ' locked'), style: `--a:${a.palette.skyBottom};--b:${a.palette.skyTop}`,
      onClick: () => (open ? show('abenteuer') : toast('Weitere Gebiete kommen in Schritt 4.')) },
    h('span', { class: 'area-no' }, String(n)),
    h('span', { class: 'area-name' }, h('b', {}, a.name), h('small', {}, open ? `Boss: ${ENEMIES[a.boss].name}` + (state.progress.wins ? ` · ${state.progress.wins}× befreit` : '') : '🔒 noch verschlossen')));
  }),
  helden: () => TAC_ROSTER.map((id) => {
    const d = TAC_HEROES[id], slot = state.party.indexOf(id);
    return card(h('div', { class: 'hero-head' }, avatar(id, 48),
      h('div', {}, h('b', {}, HEROES[id].name), h('small', {}, `Stufe ${state.heroes[id].level} · LP ${d.hp} · Tempo ${d.speed}`),
        h('small', { class: 'muted' }, slot >= 0 ? `In der Gruppe · Platz ${slot + 1}` : 'Reserve'))),
    h('div', { class: 'hero-acts' }, d.actions.map((a) => {
      const x = TAC_ACTIONS[a];
      return h('div', { class: 'hero-act' }, h('span', {}, x.icon), h('div', {}, h('b', {}, x.name), h('small', {}, x.desc)));
    })));
  }).concat(soon('Kommt in Schritt 2: große Heldenseite mit Ausrüstung, Stufen 1–10 und „Aufsteigen“.')),
  tasche: () => [
    card(h('h3', {}, '🎒 Tasche'), h('p', { class: 'big-gold' }, h('span', { class: 'coin' }), ' ', h('b', {}, String(state.gold)), ' Gold'),
      soon('Gold bringst du aus Läufen mit heim – bei einer Niederlage bleibt die Beute des Laufs in den Höhlen.'),
      soon('Kommt in Schritt 2: Ausrüstung und Materialien.')),
    card(h('h3', {}, '📖 Steckbriefe'),
      h('div', { class: 'tac-foes' }, Object.keys(TAC_ENEMIES).filter((k) => state.bestiary[k]).map((k) =>
        h('button', { class: 'tac-foe' + (TAC_ENEMIES[k].boss ? ' boss' : ''), onClick: () => tactics.lore(k) }, h('span', {}, ENEMIES[k].name)))),
      Object.keys(state.bestiary).length ? null : soon('Noch keine Gegner getroffen.')),
  ],
};

// ---------- Kopfzeile: Gold und Stärke ----------
const goldEl = document.getElementById('gold'), powerEl = document.getElementById('power');
document.getElementById('hud-gold').addEventListener('click', () => show('tasche'));
document.getElementById('hud-power').addEventListener('click', () => toast('Stärke: Lebenspunkte und Schaden deiner Gruppe zusammen – ein grober Vergleichswert.', { duration: 3500 }));
document.getElementById('hud-gear').addEventListener('click', openSettings);
function power() {
  const r = state.tactics;
  if (T.isCurrentRun(r) && r.heroes.length && !['won', 'lost', 'retreat'].includes(r.phase)) return T.partyPower(r);
  return state.party.reduce((s, id) => s + T.heroPower(id), 0);
}
function updateHud() { setText(goldEl, String(state.gold)); setText(powerEl, String(power())); }

// ---------- Einstellungen ----------
function openSettings() {
  let taps = 0;
  const ver = h('button', { class: 'version-tap', onClick: () => { if (++taps >= 5) { m.close(); openDebug(); } } }, `Drachenhort ${VERSION}`);
  const m = openModal({
    title: '⚙️ Einstellungen',
    body: h('div', { class: 'settings' },
      h('button', { class: 'btn btn-secondary', onClick: () => { m.close(); exportSave(); } }, '📤 Spielstand exportieren'),
      h('button', { class: 'btn btn-secondary', onClick: () => { m.close(); importSave(); } }, '📥 Spielstand importieren'),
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
        try { state = Save.importCode(ta.value); persist(); render(); toast('Spielstand geladen ✓'); } catch (e) { toast(e.message); return false; }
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
  openModal({
    title: '🛠 Debug',
    body: h('div', { class: 'btn-grid' },
      btn('+100 Gold', () => { state.gold += 100; toast('+100 Gold'); }),
      btn('Steckbriefe voll', () => {
        for (const k of Object.keys(TAC_ENEMIES)) { const b = (state.bestiary[k] ||= { kills: 0 }); b.kills = Math.max(b.kills, 3); if (TAC_BOSS_LORE[k]) b.known = TAC_BOSS_LORE[k].secrets.map((x) => x.id); }
        toast('Alle Steckbriefe aufgedeckt');
      }),
      btn('Zur Boss-Stufe', () => {
        const r = run(); if (!r || r.phase !== 'map') { toast('Nur während eines Laufs auf der Karte'); return; }
        while (r.layer < r.map.length - 2) { const c = T.nextChoices(r)[0]; r.layer++; r.node = c.i; r.path.push(c.i); }
        r.result = null; toast('Nächste Stufe: Boss');
      }),
      btn('Gruppe heilen', () => { const r = run(); if (r) for (const x of r.heroes) { x.hp = x.maxHp; x.down = false; } toast('Geheilt'); }),
      btn('Lauf abbrechen', () => { state.tactics = null; toast('Lauf gelöscht'); }),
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
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!tactics.isOpen()) {
    if (tab === 'abenteuer') home.draw(dt);
    updateHud();
  }
  requestAnimationFrame(frame);
}

render();
requestAnimationFrame(frame);
showNotices();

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
