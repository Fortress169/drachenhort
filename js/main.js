// Einstiegspunkt: verbindet Spiellogik, Speichern, Darstellung und Bedienung.
import { BALANCE as B } from './config/balance.js';
import { HERO } from './config/content.js';
import { VERSION } from './config/version.js';
import { createBus } from './core/events.js';
import * as Save from './core/save.js';
import { createCombat, update as updateCombat, refreshHero, retryBlocked, selectStage } from './game/combat.js';
import { learnSkill, buyTraining, xpToNext, gainXp } from './game/hero.js';
import { simulate } from './game/offline.js';
import { createScene } from './ui/scene.js';
import { createPanels } from './ui/panels.js';
import { openModal, toast } from './ui/modal.js';
import { h, setText, coin } from './ui/dom.js';
import { fmt, fmtDuration } from './ui/format.js';

const bus = createBus();
let { state, isNew } = Save.load();
let combat = null;
let speed = 1; // Debug-Zeitraffer

const persist = () => Save.save(state);

function newCombat() {
  combat = createCombat(state, bus.emit);
}

// ---------- Offline-Fortschritt ----------
function catchUp(seconds, { force = false } = {}) {
  if (seconds < 3 && !force) return;
  const sum = simulate(state, seconds);
  scene?.reset();
  newCombat();
  persist();
  if (seconds >= B.offline.minSecondsForPopup || force) showWelcome(sum);
}

function showWelcome(sum) {
  const lines = [
    ['Gold', '+' + fmt(sum.gold), true],
    ['Erfahrung', '+' + fmt(sum.xp) + ' EP'],
    ['Besiegte Gegner', fmt(sum.kills)],
  ];
  if (sum.levels) lines.push(['Heldenstufe', `${sum.startLevel} → ${sum.endLevel}`]);
  if (sum.endHighest > sum.startHighest) lines.push(['Neue Stufen', `bis Stufe ${sum.endHighest}`]);
  const body = h('div', {},
    h('p', { class: 'center' }, `Du warst ${fmtDuration(sum.seconds)} weg. ${HERO.name} hat in der Zeit weitergekämpft:`),
    h('div', { class: 'rows reward' }, lines.map(([a, b, gold]) => h('div', { class: 'row' }, h('span', {}, a), h('b', {}, gold ? coin() : null, b)))),
    sum.capped ? h('p', { class: 'muted small center' }, `Offline zählen höchstens ${B.offline.capHours} Stunden.`) : null,
    sum.defeats ? h('p', { class: 'muted small center' }, `${sum.defeats}× musste ${HERO.name} sich zurückziehen.`) : null,
    state.hero.skillPoints ? h('p', { class: 'center hint' }, `${state.hero.skillPoints} Skillpunkt(e) warten im Tab „Held“.`) : null);
  openModal({ title: 'Willkommen zurück!', body, buttons: [{ label: 'Einsammeln', primary: true }] });
}

// ---------- Aktionen aus der Bedienung ----------
const actions = {
  learn(id) { if (learnSkill(state, id)) { persist(); } },
  buy(id) { if (buyTraining(state, id)) { refreshHero(combat, state); persist(); } },
  selectStage(stage) { selectStage(combat, state, stage); scene.reset(); persist(); },
  setAuto(on) { state.progress.autoAdvance = on; persist(); },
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
        btn('+Gold', () => { const g = Math.max(500, Math.round(state.gold)); state.gold += g; persist(); toast(`+${fmt(g)} Gold`); }),
        btn('+1 Heldenstufe', () => { gainXp(state, xpToNext(state.hero.level) - state.hero.xp); refreshHero(combat, state, true); persist(); }),
        btn('Alle Stufen frei', () => { state.progress.highestStage = B.combat.stagesPerArea; persist(); toast('Alle Stufen freigeschaltet'); }),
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
const levelEl = document.getElementById('hero-level');
const xpEl = document.getElementById('hero-xp');
let shownGold = state.gold;
function updateTopbar(dt) {
  // Goldzähler läuft weich hinterher
  shownGold += (state.gold - shownGold) * Math.min(1, dt * 8);
  if (Math.abs(state.gold - shownGold) < 1) shownGold = state.gold;
  setText(goldEl, fmt(shownGold));
  setText(levelEl, `Stufe ${state.hero.level}`);
  xpEl.style.width = (100 * state.hero.xp / xpToNext(state.hero.level)).toFixed(1) + '%';
}
bus.on('kill', () => { goldEl.parentElement.classList.remove('pulse'); void goldEl.offsetWidth; goldEl.parentElement.classList.add('pulse'); });

// ---------- Start ----------
const elapsed = (Date.now() - state.lastSeen) / 1000;
newCombat();
const topbarEl = document.querySelector('.topbar');
const scene = createScene(document.getElementById('scene'), bus, () => combat, () => state,
  () => topbarEl.offsetTop + topbarEl.offsetHeight);
const panels = createPanels({
  root: document.getElementById('panel'),
  tabbar: document.getElementById('tabbar'),
  bus, getState: () => state, getCombat: () => combat, actions,
});

bus.on('levelUp', persist);
bus.on('newStage', persist);
bus.on('bossDefeated', () => {
  persist();
  setTimeout(() => openModal({
    title: 'Grunzbart ist besiegt! 🎉',
    body: h('div', {},
      h('p', {}, 'Der Goblin-Häuptling zerfällt zu Glitzerstaub. Im fertigen Spiel befreit Bruno jetzt die Schmiedin Hilde und das nächste Gebiet öffnet sich.'),
      h('p', { class: 'muted small' }, 'Hier endet Prototyp 1. Bruno kann weiter trainieren und Grunzbart erneut herausfordern.')),
    buttons: [{ label: 'Weiter', primary: true }],
  }), 1200);
});

if (isNew) {
  persist();
  openModal({
    title: 'Drachenhort',
    body: h('div', {},
      h('p', {}, 'Der Drache Aschenschwinge hat das Dorf Moosbrunn niedergebrannt. Übrig sind eine schiefe Taverne und Bruno, ein Krieger mit mehr Mut als Verstand.'),
      h('p', {}, 'Bruno kämpft sich von allein durch den Flüsterwald, auch wenn die App geschlossen ist. Du entscheidest, wie er stärker wird.')),
    buttons: [{ label: 'Los geht’s!', primary: true }],
  });
} else if (elapsed > 3) {
  catchUp(elapsed);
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
  scene.render(dt);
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
