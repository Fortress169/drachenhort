// Prototyp P1: Vollbild-Ansicht für den rundenbasierten Dungeon-Lauf.
// Bedienung mit einer Hand: unten Aktionen, oben die Szene. Ziel antippen = ausführen.
import { TAC, TAC_HEROES, TAC_ACTIONS, TAC_SUPPLIES, TAC_ENEMIES, TAC_RUN } from '../config/tactics.js';
import { AREAS, ENEMIES, HEROES, ELEMENTS } from '../config/content.js';
import * as T from '../game/tactics.js';
import { drawHero, drawEnemy, INK } from './sprites.js';
import { avatar, HERO_COLORS } from './widgets.js';
import { h, setText } from './dom.js';

const ROOM_ICON = { fight: '⚔️', chest: '🎁', rest: '🔥' };
const slots = (a) => (a.length > 1 && a[a.length - 1] - a[0] === a.length - 1 ? `${a[0]}–${a[a.length - 1]}` : a.join(', '));
const STATUS_ICON = { stun: '💫', mark: '🎯', guard: '🛡️', taunt: '😤', buff: '⬆️', slow: '🐌' };
const STATUS_NAME = { stun: 'betäubt', mark: 'markiert (+50 % Schaden)', guard: 'geschützt', taunt: 'zieht Angriffe auf sich', buff: 'gesegnet (+30 % Schaden)', slow: 'verlangsamt' };

export function createTactics({ getState, persist }) {
  // ---------- DOM ----------
  const backBtn = h('button', { class: 'tac-back', onClick: () => close() }, '‹ Dorf');
  const speedBtn = h('button', { class: 'tac-speed', onClick: () => { const s = getState().settings; s.tacSpeed = s.tacSpeed === 2 ? 1 : 2; setText(speedBtn, s.tacSpeed + '×'); persist(); } }, '1×');
  const roomsEl = h('div', { class: 'tac-rooms' });
  const orderEl = h('div', { class: 'tac-order' });
  const canvas = h('canvas', { class: 'tac-canvas' });
  const sceneWrap = h('div', { class: 'tac-scene' }, canvas);
  const infoEl = h('div', { class: 'tac-info' });
  const ctrlEl = h('div', { class: 'tac-ctrl' });
  const root = h('div', { class: 'tac', hidden: true },
    h('header', { class: 'tac-head' }, backBtn, h('div', { class: 'tac-title' }, h('b', {}, TAC_RUN.name), roomsEl), speedBtn),
    orderEl, sceneWrap, infoEl, ctrlEl);
  document.body.append(root);
  const ctx = canvas.getContext('2d');

  // ---------- Zustand der Ansicht ----------
  let open = false, raf = 0, last = 0, t = 0;
  let W = 0, H = 0, dpr = 1;
  let selected = null;     // gewählte Aktion (id) des Helden am Zug
  let itemsOpen = false;   // Vorrats-Leiste offen
  let busy = 0;            // Sekunden, in denen Animationen laufen (keine Eingabe, kein Gegnerzug)
  let enemyWait = 0;
  let info = null;         // { title, text } für die Info-Zeile
  let ctrlKey = '';
  const pos = new Map();   // Einheit → x (weich gleitend)
  const fx = new Map();    // Einheit → { lunge, shake }
  let texts = [], bolts = [], dying = [], rings = [], banner = null;

  const run = () => getState().tactics;
  const speed = () => (getState().settings.tacSpeed === 2 ? 2 : 1);
  const key = (ref) => (ref.s === 'h' ? 'h:' + ref.id : 'e:' + ref.uid);
  const fxOf = (ref) => { const k = key(ref); if (!fx.has(k)) fx.set(k, { lunge: 0, shake: 0 }); return fx.get(k); };

  // ---------- Öffnen / Schließen ----------
  function openView() {
    if (!getState().tactics) { getState().tactics = T.newRun(); persist(); }
    setText(speedBtn, speed() + '×');
    root.hidden = false; open = true; selected = null; itemsOpen = false; info = null; ctrlKey = '';
    pos.clear(); texts = []; bolts = []; dying = []; rings = []; banner = null; busy = 0.3;
    resize();
    last = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function close() { open = false; root.hidden = true; cancelAnimationFrame(raf); persist(); }
  addEventListener('resize', () => open && resize());
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 3);
    W = sceneWrap.clientWidth; H = sceneWrap.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  }

  // ---------- Geometrie ----------
  const gy = () => H * 0.74;
  const gap = () => Math.min(48, W * 0.115);
  const heroX = (slot) => W / 2 - gap() * 0.62 - (slot - 1) * gap();
  const enemyX = (slot) => W / 2 + gap() * 0.62 + (slot - 1) * gap();
  const heroScale = () => Math.min(0.85, gap() / 52);
  const enemyScale = (e) => (TAC_ENEMIES[e.key].boss ? 1.05 : 0.78) * Math.min(1, gap() / 46) * (e.elite ? 1.12 : 1);
  function targetX(r, ref) {
    if (ref.s === 'h') return heroX(T.heroSlot(r, ref.id));
    const slot = T.enemySlot(r, ref.uid);
    const e = T.unitOf(r, ref);
    if (!e) return enemyX(1);
    return enemyX(slot) + (TAC_ENEMIES[e.key].boss ? gap() * 0.25 : 0);
  }
  const xOf = (r, ref) => pos.get(key(ref)) ?? targetX(r, ref);
  const headY = (ref, r) => {
    if (ref.s === 'h') return gy() - 74 * heroScale();
    const e = T.unitOf(r, ref);
    if (!e) return gy() - 60;
    return gy() - (TAC_ENEMIES[e.key].boss ? 92 : 62) * enemyScale(e);
  };
  function unitAt(r, px, py) {
    if (py < gy() - 130 || py > gy() + 40) return null;
    const refs = [...r.heroes.map(T.href), ...(r.battle ? r.battle.enemies.map(T.eref) : [])];
    let best = null, bd = gap() * 0.6;
    for (const ref of refs) { const d = Math.abs(xOf(r, ref) - px); if (d < bd) { bd = d; best = ref; } }
    return best;
  }

  // ---------- Ereignisse abspielen ----------
  function play(events) {
    const r = run();
    let dur = 0;
    for (const ev of events) {
      const u = ev.ref ? T.unitOf(r, ev.ref) : null;
      const x = ev.ref ? xOf(r, ev.ref) : W / 2;
      switch (ev.t) {
        case 'act': {
          const f = fxOf(ev.ref); f.lunge = 1;
          floatText(x, headY(ev.ref, r) - 22, (ev.icon ? ev.icon + ' ' : '') + ev.name, '#FBF3E0', 14, 1.1, true);
          actor = ev.ref; actId = ev.id; dur = Math.max(dur, 0.55);
          break;
        }
        case 'hit': {
          const f = fxOf(ev.ref); f.shake = 1;
          const color = ev.eff > 1 ? ELEMENTS[ev.element].color : ev.eff < 1 ? '#A9A3B8' : ev.crit ? '#F2C14E' : ev.ref.s === 'h' ? '#F08A70' : '#FBF3E0';
          floatText(x, headY(ev.ref, r) - 6, (ev.ref.s === 'h' ? '-' : '') + ev.amount + (ev.crit ? '!' : ''), color, ev.crit ? 24 : 19, 0.9);
          if (ev.eff > 1) floatText(x, headY(ev.ref, r) - 30, 'Schwachstelle!', ELEMENTS[ev.element].color, 11, 0.9);
          if (ev.shield) floatText(x + 14, headY(ev.ref, r) - 30, 'geschützt', '#8BD17A', 11, 0.9);
          if (actor && actor.s !== ev.ref.s) bolts.push({ x0: xOf(r, actor), y0: gy() - 34, x1: x, y1: gy() - 30, life: 0.22, max: 0.22, color: ELEMENTS[ev.element || 'phys'].color, melee: isMelee(actId) });
          break;
        }
        case 'miss': floatText(x, headY(ev.ref, r) - 6, 'verfehlt', '#C9D1D9', 15, 0.9); break;
        case 'heal': if (ev.amount > 0) floatText(x, headY(ev.ref, r) - 6, '+' + ev.amount, '#8BD17A', 19, 0.9);
          rings.push({ x, y: gy() - 30, r: 6, max: 30, life: 0.5, maxLife: 0.5, color: '#8BD17A' }); break;
        case 'revive': floatText(x, headY(ev.ref, r) - 30, 'Wieder auf den Beinen!', '#8BD17A', 12, 1.2); break;
        case 'kill': dying.push({ key: ev.key, x, life: 0.7, max: 0.7, scale: 0.8 }); pos.delete(key(ev.ref)); dur = Math.max(dur, 0.7); break;
        case 'down': floatText(x, headY(ev.ref, r) - 30, HEROES[ev.ref.id].name + ' fällt!', '#F08A70', 13, 1.3); dur = Math.max(dur, 0.8); break;
        case 'status': floatText(x, headY(ev.ref, r) - 28, ev.text, '#D8CCF0', 12, 1.0); break;
        case 'stunned': floatText(x, headY(ev.ref, r) - 20, '💫 setzt aus', '#F2C14E', 14, 1.1); dur = Math.max(dur, 0.7); break;
        case 'interrupt': floatText(x, headY(ev.ref, r) - 40, 'Unterbrochen!', '#8BD17A', 15, 1.3); break;
        case 'charge': rings.push({ x, y: gy() - 50, r: 10, max: 70, life: 0.6, maxLife: 0.6, color: '#F08A70' }); break;
        case 'summon': floatText(x, headY(ev.ref, r) - 20, 'Ein Schamane eilt herbei!', '#8BD17A', 12, 1.3); dur = Math.max(dur, 0.6); break;
        case 'swap': dur = Math.max(dur, 0.4); break;
        case 'round': if (ev.n > 1) banner = { text: 'Runde ' + ev.n, life: 0.8, max: 0.8, color: '#FBF3E0' }; break;
        case 'room': pos.clear(); break;
        case 'win': banner = { text: ev.boss ? 'Brockenbauch besiegt!' : 'Raum geschafft!', life: 1.6, max: 1.6, color: '#F2C14E' }; dur = Math.max(dur, 1); break;
        case 'lose': banner = { text: 'Die Gruppe ist erschöpft …', life: 2, max: 2, color: '#F08A70' }; dur = Math.max(dur, 1.2); break;
        case 'chest': floatText(W / 2, gy() - 90, '+' + Object.entries(ev.supplies).map(([k, n]) => `${n} ${TAC_SUPPLIES[k].name}`).join(', '), '#F2C14E', 15, 1.6); break;
      }
    }
    busy = Math.max(busy, dur / speed());
    selected = null; itemsOpen = false; info = null; ctrlKey = '';
    persist();
  }
  let actor = null, actId = null;
  const isMelee = (id) => ['hieb', 'schildstoss', 'wirbelhieb', 'kolben', 'keule', 'felsschlag', 'klatsch', 'biss'].includes(id);
  function floatText(x, y, text, color, size, life, still = false) {
    texts.push({ x, y, text, color, size, life, max: life, vy: still ? -12 : -48 });
  }

  // ---------- Eingabe ----------
  canvas.addEventListener('click', (ev) => {
    const r = run(); if (!r) return;
    const rect = canvas.getBoundingClientRect();
    const ref = unitAt(r, ev.clientX - rect.left, ev.clientY - rect.top);
    if (!ref) { if (selected) { selected = null; info = null; ctrlKey = ''; } return; }
    const cur = r.phase === 'battle' ? T.current(r) : null;
    if (selected && cur && !cur.key && busy <= 0 && T.targetsFor(r, cur, selected).some((x) => key(x) === key(ref))) {
      play(T.heroAct(r, selected, ref));
      return;
    }
    info = describe(r, ref);
    ctrlKey = '';
  });

  function describe(r, ref) {
    const u = T.unitOf(r, ref); if (!u) return null;
    const st = Object.keys(u.st).filter((k) => STATUS_ICON[k]).map((k) => STATUS_ICON[k] + ' ' + STATUS_NAME[k]).join(' · ');
    if (ref.s === 'h') {
      const d = HEROES[u.id];
      return { title: `${d.name} · Platz ${T.heroSlot(r, u.id)}`, text: `${u.down ? 'Am Boden – Heillicht oder Heiltrank weckt auf.' : `LP ${u.hp}/${u.maxHp} · Tempo ${TAC_HEROES[u.id].speed}`}${st ? ' · ' + st : ''}` };
    }
    const d = TAC_ENEMIES[u.key], name = ENEMIES[u.key].name + (u.elite ? ' (Elite)' : '');
    const m = T.moveOf(u);
    let intent = '';
    if (m && !u.acted) {
      const tg = T.intentTargets(r, u).map((id) => HEROES[id].name).join(' + ');
      intent = `Vorhaben: ${m.icon} ${m.name}${tg ? ' → ' + tg : ''}${m.heal ? ' (heilt einen Verbündeten)' : ''}${m.charge ? ' (nächste Runde ein schwerer Schlag auf Platz 1–2!)' : ''}`;
    } else if (u.acted) intent = 'Hat in dieser Runde schon gehandelt.';
    const kind = ENEMIES[u.key].kind;
    const shield = d.shieldBy && r.battle.enemies.some((e) => e.key === d.shieldBy) ? ' · 🟢 durch den Schamanen geschützt (−70 % Schaden)' : '';
    return { title: `${name} · Platz ${T.enemySlot(r, u.uid)}`, text: `LP ${u.hp}/${u.maxHp} · Tempo ${d.speed} · Typ ${kind}${shield}${st ? ' · ' + st : ''}\n${intent}` };
  }

  // Lange drücken zeigt Erklärung (ohne auszulösen)
  function pressable(el, onTap, onLong) {
    let timer = 0, long = false;
    el.addEventListener('pointerdown', () => { long = false; timer = setTimeout(() => { long = true; onLong(); }, 450); });
    const cancel = () => clearTimeout(timer);
    el.addEventListener('pointerup', cancel); el.addEventListener('pointerleave', cancel); el.addEventListener('pointercancel', cancel);
    el.addEventListener('click', (e) => { if (long) { e.preventDefault(); return; } onTap(); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function actionInfo(a, reason) {
    const where = a.from && a.from.length < 4 ? `Von Platz ${slots(a.from)}` : 'Von jedem Platz';
    const reach = a.reach && a.reach.length < 4 ? ` · trifft Platz ${slots(a.reach)}` : '';
    const el = a.element && a.element !== 'phys' ? ` · ${ELEMENTS[a.element].name}` : '';
    const cd = a.cd ? ` · danach ${a.cd} Züge Pause` : '';
    return { title: `${a.icon} ${a.name}${reason ? ' – ' + reason : ''}`, text: `${a.desc}\n${where}${reach}${el}${cd}` };
  }

  function choose(id, a) {
    const r = run(), cur = T.current(r);
    if (busy > 0 || !cur || cur.key) return;
    if (a.reason) { info = actionInfo(a, a.reason); ctrlKey = ''; return; }
    if (selected === id) {
      // erneutes Antippen: Aktionen ohne Zielwahl bestätigen, sonst abwählen
      if (['self', 'allies'].includes(a.target)) { play(T.heroAct(r, id, T.href(cur))); return; }
      selected = null; info = null; ctrlKey = ''; return;
    }
    selected = id;
    const tg = { enemy: 'Tippe einen leuchtenden Gegner an.', enemies: 'Trifft alle leuchtenden Gegner – tippe einen davon an.', ally: 'Tippe einen Verbündeten an.',
      allies: 'Nochmal antippen zum Bestätigen.', self: 'Nochmal antippen zum Bestätigen.', swap: 'Tippe den Nachbarn an, mit dem getauscht wird.' }[a.target];
    info = { title: `${a.icon} ${a.name}`, text: `${a.desc}\n👉 ${tg}` };
    ctrlKey = '';
  }

  // ---------- Steuerleiste (unten) ----------
  function renderCtrl() {
    const r = run();
    const cur = r && r.phase === 'battle' ? T.current(r) : null;
    const heroTurn = cur && !cur.key;
    const k = JSON.stringify([r?.phase, r?.room, r?.battle?.round, r?.battle?.turn, selected, itemsOpen, busy > 0, heroTurn && T.heroSlot(r, cur.id), r?.supplies, info?.title, info?.text]);
    if (k === ctrlKey) return;
    ctrlKey = k;
    // Info-Zeile
    let title = '', text = '';
    if (info) ({ title, text } = info);
    else if (r.phase === 'battle' && cur) {
      if (cur.key) { title = `${ENEMIES[cur.key].name} ist am Zug …`; const m = T.moveOf(cur); text = m ? `${m.icon} ${m.name}` : ''; }
      else { title = `${HEROES[cur.id].name} ist am Zug (Platz ${T.heroSlot(r, cur.id)})`; text = 'Wähle eine Aktion. Lange drücken erklärt sie. Gegner antippen zeigt ihr Vorhaben.'; }
    }
    infoEl.replaceChildren(h('b', {}, title), h('span', {}, text));
    infoEl.hidden = !title;
    // Knöpfe
    const kids = [];
    if (r.phase === 'battle') {
      if (heroTurn && !itemsOpen) {
        const acts = T.heroActions(r, cur);
        kids.push(h('div', { class: 'tac-acts' }, acts.map((a) => actBtn(a))));
        const sup = Object.values(r.supplies).reduce((s, n) => s + n, 0);
        const swapA = { id: 'tauschen', ...TAC_ACTIONS.tauschen, reason: '' }, passA = { id: 'passen', ...TAC_ACTIONS.passen, reason: '' };
        kids.push(h('div', { class: 'tac-row' },
          smallBtn(`🎒 Vorräte (${sup})`, sup ? () => { itemsOpen = true; selected = null; info = null; ctrlKey = ''; } : null),
          smallBtn('⇄ Tauschen', () => choose('tauschen', swapA), () => { info = actionInfo(swapA); ctrlKey = ''; }, selected === 'tauschen'),
          smallBtn('⏭ Abwarten', () => play(T.heroAct(r, 'passen', T.href(cur))), () => { info = actionInfo(passA); ctrlKey = ''; })));
      } else if (heroTurn && itemsOpen) {
        kids.push(h('div', { class: 'tac-acts' }, Object.entries(TAC_SUPPLIES).map(([k2, s]) => {
          const n = r.supplies[k2] || 0;
          return actBtn({ id: 'item:' + k2, ...s, from: [1, 2, 3, 4], reason: n ? '' : 'keine mehr', ok: n > 0, count: n });
        })));
        kids.push(h('div', { class: 'tac-row' }, smallBtn('‹ Zurück zu den Aktionen', () => { itemsOpen = false; selected = null; info = null; ctrlKey = ''; })));
      } else {
        kids.push(h('div', { class: 'tac-wait' }, busy > 0 ? '' : '⏳'));
      }
    } else {
      kids.push(phasePanel(r));
    }
    ctrlEl.replaceChildren(...kids);
  }
  function actBtn(a) {
    const sub = a.reason || (a.count !== undefined ? `noch ${a.count}` : a.element && a.element !== 'phys' ? ELEMENTS[a.element].name : a.from.length < 4 ? `Platz ${slots(a.from)}` : '');
    const b = h('button', { class: 'tac-act' + (selected === a.id ? ' sel' : '') + (a.reason ? ' off' : '') },
      h('span', { class: 'tac-ico' }, a.icon), h('span', { class: 'tac-name' }, a.name), h('small', {}, sub));
    pressable(b, () => choose(a.id, a), () => { info = actionInfo(a, a.reason); ctrlKey = ''; });
    return b;
  }
  function smallBtn(label, onTap, onLong, sel) {
    const b = h('button', { class: 'btn btn-secondary tac-small' + (sel ? ' sel' : ''), disabled: !onTap }, label);
    if (onTap) pressable(b, onTap, onLong || (() => {}));
    return b;
  }
  function phasePanel(r) {
    const next = T.nextRoomDef(r);
    const btns = (...bs) => h('div', { class: 'btn-row' }, ...bs);
    const big = (label, fn, cls = 'btn-primary') => h('button', { class: 'btn ' + cls, onClick: fn }, label);
    const startNew = () => { getState().tactics = T.newRun(); pos.clear(); persist(); ctrlKey = ''; };
    const nextName = next ? `${ROOM_ICON[next.type]} ${next.boss ? '👑 ' : ''}${next.name}` : '';
    if (r.phase === 'cleared' && r.room < 0) return h('div', { class: 'tac-panel' },
      h('p', {}, `Prototyp: ein Lauf durch die ${TAC_RUN.name}. ${r.rooms} Räume, am Ende wartet Brockenbauch.`),
      h('p', { class: 'muted small' }, 'Lebenspunkte und Vorräte bleiben von Raum zu Raum. Nach jedem Raum kannst du umkehren. Der Lauf ist nach jedem Zug gespeichert – App schließen ist jederzeit okay.'),
      btns(big('Lauf beginnen', () => play(T.enterNext(r)))));
    if (r.phase === 'cleared') return h('div', { class: 'tac-panel' },
      h('p', {}, h('b', {}, 'Geschafft! '), `Als Nächstes: ${nextName}`),
      btns(big('Umkehren', () => { T.retreat(r); persist(); ctrlKey = ''; }, 'btn-secondary'), big('Weiter', () => play(T.enterNext(r)))));
    if (r.phase === 'chest') return h('div', { class: 'tac-panel' },
      h('p', {}, '🎁 Eine vergessene Goblin-Truhe. Es klappert verdächtig nach Fläschchen.'),
      btns(big('Truhe öffnen', () => play(T.claimChest(r)))));
    if (r.phase === 'rest') return h('div', { class: 'tac-panel' },
      h('p', {}, `🔥 Ein Lagerfeuer. Rasten heilt alle um ${Math.round(TAC.restHeal * 100)} % und weckt Gefallene auf.`),
      btns(big('Rasten', () => play(T.rest(r)))));
    const s = r.stats;
    const summary = `${s.kills} Gegner besiegt · ${s.rounds} Runden · ${s.falls}× gefallen`;
    if (r.phase === 'won') return h('div', { class: 'tac-panel' },
      h('p', {}, h('b', {}, '👑 Brockenbauch ist besiegt! '), 'Der Lauf ist geschafft.'), h('p', { class: 'muted small' }, summary),
      btns(big('Schließen', close, 'btn-secondary'), big('Neuer Lauf', startNew)));
    if (r.phase === 'lost') return h('div', { class: 'tac-panel' },
      h('p', {}, h('b', {}, 'Niederlage. '), 'Im fertigen Spiel wären jetzt die Beute des Laufs und die Vorräte weg und die Gefallenen ein paar Stunden verletzt.'),
      h('p', { class: 'muted small' }, summary), btns(big('Schließen', close, 'btn-secondary'), big('Neuer Lauf', startNew)));
    if (r.phase === 'retreat') return h('div', { class: 'tac-panel' },
      h('p', {}, h('b', {}, 'Umgekehrt. '), 'Die Gruppe kehrt mit allem Gesammelten heim.'), h('p', { class: 'muted small' }, summary),
      btns(big('Schließen', close, 'btn-secondary'), big('Neuer Lauf', startNew)));
    return h('div');
  }

  // ---------- Kopf: Räume und Zugreihenfolge ----------
  let headKey = '', orderKey = '';
  const miniCache = {};
  function enemyMini(k) {
    if (!miniCache[k]) {
      const c = document.createElement('canvas'), s = 30 * Math.min(devicePixelRatio || 1, 3);
      c.width = c.height = s;
      const g = c.getContext('2d'); g.scale(s / 30, s / 30);
      drawEnemy(g, k, 15, TAC_ENEMIES[k].boss ? 44 : 33, { scale: TAC_ENEMIES[k].boss ? 0.38 : 0.5 });
      miniCache[k] = c;
    }
    const c = h('canvas', { class: 'avatar', width: miniCache[k].width, height: miniCache[k].height });
    c.style.width = c.style.height = '30px';
    c.getContext('2d').drawImage(miniCache[k], 0, 0);
    return c;
  }
  function renderHead() {
    const r = run();
    const hk = r.room + r.phase;
    if (hk !== headKey) {
      headKey = hk;
      roomsEl.replaceChildren(...TAC_RUN.rooms.map((rm, i) => h('span', { class: 'tac-dot' + (i < r.room || (i === r.room && r.phase !== 'battle' && r.phase !== 'chest' && r.phase !== 'rest') ? ' done' : i === r.room ? ' now' : '') },
        rm.boss ? '👑' : rm.elite ? '★' : ROOM_ICON[rm.type])));
    }
    const b = r.battle;
    const ok = b ? JSON.stringify([b.round, b.turn, b.order.length, b.enemies.map((e) => e.uid), r.heroes.map((x) => x.down)]) : 'none';
    if (ok !== orderKey) {
      orderKey = ok;
      if (!b) { orderEl.replaceChildren(); orderEl.hidden = true; return; }
      orderEl.hidden = false;
      const chips = [h('span', { class: 'tac-round' }, `R${b.round}`)];
      b.order.forEach((ref, i) => {
        const u = T.unitOf(r, ref);
        if (i < b.turn || !u || u.hp <= 0 || u.down) return;
        chips.push(h('span', { class: 'tac-chip' + (i === b.turn ? ' now' : '') + (ref.s === 'e' ? ' foe' : '') }, ref.s === 'h' ? avatar(ref.id, 30) : enemyMini(u.key)));
      });
      orderEl.replaceChildren(...chips);
    }
  }

  // ---------- Zeichnen ----------
  function frame(now) {
    if (!open) return;
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    t += dt;
    const r = run();
    if (!r) { close(); return; }
    if (W !== sceneWrap.clientWidth || H !== sceneWrap.clientHeight) resize();
    busy = Math.max(0, busy - dt);
    // Gegner handeln von selbst, mit kurzer Pause zum Mitlesen
    if (r.phase === 'battle' && busy <= 0) {
      const cur = T.current(r);
      if (cur && cur.key) {
        enemyWait += dt;
        if (enemyWait >= TAC.enemyDelay / speed()) { enemyWait = 0; actor = null; play(T.enemyAct(r)); }
      } else enemyWait = 0;
    }
    draw(r, dt);
    renderHead();
    renderCtrl();
    raf = requestAnimationFrame(frame);
  }

  function draw(r, dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBg();
    const G = gy();
    const b = r.battle;
    const cur = b ? T.currentRef(r) : null;
    const curU = cur ? T.unitOf(r, cur) : null;
    const valid = selected && curU && !curU.key ? T.targetsFor(r, curU, selected).map(key) : [];
    const targeted = {};
    if (b) for (const e of b.enemies) if (!e.acted) for (const id of T.intentTargets(r, e)) targeted[id] = (targeted[id] || 0) + 1;

    // Positionen gleiten
    const refs = [...r.heroes.map(T.href), ...(b ? b.enemies.map(T.eref) : [])];
    for (const ref of refs) {
      const k = key(ref), tx = targetX(r, ref);
      pos.set(k, pos.has(k) ? pos.get(k) + (tx - pos.get(k)) * Math.min(1, dt * 9) : tx);
    }
    for (const f of fx.values()) { f.lunge = Math.max(0, f.lunge - dt * 3.5); f.shake = Math.max(0, f.shake - dt * 4); }

    // Schamanen-Band zum Boss
    if (b) {
      const boss = b.enemies.find((e) => TAC_ENEMIES[e.key].shieldBy);
      const sh = boss && b.enemies.find((e) => e.key === TAC_ENEMIES[boss.key].shieldBy);
      if (sh) {
        const x0 = xOf(r, T.eref(sh)), x1 = xOf(r, T.eref(boss));
        ctx.save(); ctx.strokeStyle = `rgba(139,209,122,${0.6 + Math.sin(t * 5) * 0.25})`; ctx.lineWidth = 3;
        ctx.setLineDash([7, 6]); ctx.lineDashOffset = t * 30;
        ctx.beginPath(); ctx.moveTo(x0, G - 40); ctx.quadraticCurveTo((x0 + x1) / 2, G - 120, x1, G - 60); ctx.stroke(); ctx.restore();
        ctx.fillStyle = 'rgba(139,209,122,.22)'; ctx.beginPath(); ctx.ellipse(x1, G - 48, 40, 54, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Markierungen am Boden: wer ist dran, was kann getroffen werden
    for (const ref of refs) {
      const k = key(ref), x = pos.get(k);
      if (cur && key(cur) === k) groundRing(x, G, '#F2C14E', 1);
      if (valid.includes(k)) {
        const heal = ['heillicht', 'item:heiltrank', 'segen', 'eiserner', 'tauschen', 'passen'].includes(selected);
        groundRing(x, G, heal ? '#8BD17A' : '#F08A70', 0.7 + Math.sin(t * 6) * 0.3);
      }
    }

    // Helden
    r.heroes.forEach((hero, i) => {
      const ref = T.href(hero), x = pos.get(key(ref)), f = fxOf(ref), sc = heroScale();
      ctx.save(); ctx.translate(x, G); ctx.scale(sc, sc);
      drawHero(ctx, hero.id, 0, 0, { t, lunge: f.lunge, shake: f.shake, down: hero.down });
      ctx.restore();
      if (!hero.down) hpBar(x, G + 8, hero.hp, hero.maxHp, '#7FB069');
      statusIcons(hero, x, G - 78 * sc);
      if (targeted[hero.id] && !hero.down) targetMark(x, G - 92 * sc, targeted[hero.id]);
      slotLabel(x, G + 30, i + 1);
      if (valid.includes(key(ref)) && selected) previewText(x, G - 100 * sc, T.preview(r, curU, selected, ref));
    });

    // Gegner
    if (b) b.enemies.forEach((e, i) => {
      const ref = T.eref(e), x = pos.get(key(ref)), f = fxOf(ref), sc = enemyScale(e);
      drawEnemy(ctx, e.key, x, G, { t: t + e.uid, shake: f.shake, scale: sc, elite: e.elite, stunned: e.st.stun > 0, slowed: !!e.st.slow });
      if (f.lunge > 0) { /* Gegner „springen“ nicht, Schütteln reicht */ }
      hpBar(x, G + 8, e.hp, e.maxHp, '#E07A5F');
      const top = headY(ref, r);
      statusIcons(e, x, top - 4);
      if (!e.acted) intentBubble(r, e, x, top - 26);
      slotLabel(x, G + 30, i + 1);
      if (valid.includes(key(ref)) && selected) previewText(x, top - 52, T.preview(r, curU, selected, ref));
    });

    // Sterbende Gegner zerfallen zu Staub
    dying = dying.filter((d) => (d.life -= dt) > 0);
    for (const d of dying) {
      const k = d.life / d.max;
      drawEnemy(ctx, d.key, d.x, G, { t, scale: d.scale * (0.7 + 0.3 * k), alpha: k });
      ctx.fillStyle = `rgba(242,193,78,${k})`;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(d.x + Math.sin(i * 2.1 + t * 3) * 18 * (1 - k + 0.3), G - 30 - (1 - k) * 40 - i * 4, 2.2, 0, Math.PI * 2); ctx.fill(); }
    }

    // Geschosse / Hiebe
    bolts = bolts.filter((bl) => (bl.life -= dt) > 0);
    for (const bl of bolts) {
      const k = 1 - bl.life / bl.max;
      if (bl.melee) { ctx.strokeStyle = 'rgba(251,243,224,' + (1 - k) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(bl.x1, bl.y1, 16 + k * 8, -1.2, 0.8); ctx.stroke(); continue; }
      const x = bl.x0 + (bl.x1 - bl.x0) * k, y = bl.y0 + (bl.y1 - bl.y0) * k - Math.sin(k * Math.PI) * 18;
      ctx.fillStyle = bl.color; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Ringe
    rings = rings.filter((rg) => (rg.life -= dt) > 0);
    for (const rg of rings) {
      const k = 1 - rg.life / rg.maxLife;
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = rg.color; ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r + (rg.max - rg.r) * k, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    }
    // Raum ohne Kampf: Truhe / Feuer
    if (!b) roomProp(r, G);
    // Texte
    texts = texts.filter((x) => (x.life -= dt) > 0);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const x of texts) {
      x.y += x.vy * dt;
      ctx.globalAlpha = Math.min(1, x.life / x.max * 2);
      ctx.font = `800 ${x.size}px ui-rounded, system-ui, sans-serif`;
      ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(x.text, x.x, x.y);
      ctx.fillStyle = x.color; ctx.fillText(x.text, x.x, x.y);
    }
    ctx.globalAlpha = 1;
    if (banner) {
      banner.life -= dt;
      if (banner.life <= 0) banner = null;
      else {
        ctx.globalAlpha = Math.min(1, banner.life / banner.max * 3);
        ctx.font = '800 24px ui-rounded, system-ui, sans-serif';
        ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeText(banner.text, W / 2, H * 0.2);
        ctx.fillStyle = banner.color; ctx.fillText(banner.text, W / 2, H * 0.2);
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawBg() {
    const pal = AREAS[TAC_RUN.area].palette, G = gy();
    const g = ctx.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, pal.skyTop); g.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Tropfsteine
    ctx.fillStyle = pal.far; ctx.strokeStyle = 'rgba(59,42,47,.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const x = (i + 0.5) * W / 9, l = 22 + ((i * 37) % 5) * 9;
      ctx.beginPath(); ctx.moveTo(x - 14, 0); ctx.lineTo(x, l); ctx.lineTo(x + 14, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // Kristalle hinten
    ctx.fillStyle = pal.crystal;
    for (const cx of [0.08, 0.92]) {
      const x = W * cx;
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x + k * 9 - 4, G); ctx.lineTo(x + k * 9, G - 26 + Math.abs(k) * 9); ctx.lineTo(x + k * 9 + 4, G); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
    ctx.fillStyle = pal.ground; ctx.fillRect(0, G, W, H - G);
    ctx.fillStyle = pal.groundTop; ctx.fillRect(0, G, W, 5);
    // Mittellinie zwischen den Seiten
    ctx.strokeStyle = 'rgba(251,243,224,.12)'; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(W / 2, G - 6); ctx.lineTo(W / 2, H); ctx.stroke(); ctx.setLineDash([]);
  }
  function groundRing(x, G, color, a) {
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, G + 1, gap() * 0.42, 7, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  function hpBar(x, y, hp, max, color) {
    const w = Math.min(40, gap() * 0.82), hh = 7;
    ctx.fillStyle = 'rgba(59,42,47,.75)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, hh, 3.5); ctx.fill();
    const f = Math.max(0, hp / max);
    if (f > 0) { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - w / 2 + 1.5, y + 1.5, Math.max(4, (w - 3) * f), hh - 3, 2); ctx.fill(); }
    ctx.font = '700 10px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#FBF3E0'; ctx.fillText(String(hp), x, y + 9);
  }
  function slotLabel(x, y, n) {
    ctx.font = '700 9px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(251,243,224,.35)'; ctx.fillText(n, x, y + 4);
  }
  function statusIcons(u, x, y) {
    const icons = Object.keys(u.st).filter((k) => STATUS_ICON[k]).map((k) => STATUS_ICON[k]);
    if (!icons.length) return;
    ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    icons.forEach((ic, i) => ctx.fillText(ic, x + (i - (icons.length - 1) / 2) * 14, y));
  }
  function intentBubble(r, e, x, y) {
    const m = T.moveOf(e); if (!m) return;
    const danger = !!e.intent.special;
    const pulse = danger ? 1 + Math.sin(t * 8) * 0.08 : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
    ctx.fillStyle = danger ? '#F08A70' : m.heal ? '#D8F5C8' : m.charge ? '#F2C14E' : '#FBF3E0';
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-14, -12, 28, 22, 8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, 10); ctx.lineTo(0, 15); ctx.lineTo(4, 10); ctx.fill();
    ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(m.icon, 0, -1);
    ctx.restore();
  }
  function targetMark(x, y, n) {
    ctx.fillStyle = '#F08A70'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - 7, y - 6); ctx.lineTo(x + 7, y - 6); ctx.lineTo(x, y + 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (n > 1) { ctx.font = '800 11px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeText('×' + n, x + 8, y - 4); ctx.fillStyle = '#FBF3E0'; ctx.fillText('×' + n, x + 8, y - 4); }
  }
  function previewText(x, y, text) {
    if (!text) return;
    ctx.font = '800 13px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(text, x, y); ctx.fillStyle = '#F2C14E'; ctx.fillText(text, x, y);
  }
  function roomProp(r, G) {
    const x = W * 0.68;
    if (r.phase === 'chest' || (r.room >= 0 && TAC_RUN.rooms[r.room]?.type === 'chest')) {
      const open2 = r.phase !== 'chest';
      ctx.fillStyle = '#8A5A3B'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(x - 24, G - 30, 48, 30, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#A8734D'; ctx.beginPath();
      if (open2) ctx.roundRect(x - 24, G - 52, 48, 14, 6); else ctx.roundRect(x - 24, G - 40, 48, 14, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F2C14E'; ctx.fillRect(x - 4, G - 30, 8, 9); ctx.strokeRect(x - 4, G - 30, 8, 9);
    } else if (r.phase === 'rest' || (r.room >= 0 && TAC_RUN.rooms[r.room]?.type === 'rest')) {
      ctx.fillStyle = '#6B4F3A'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x - 22, G - 8, 44, 8, 3); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const fl = 1 + Math.sin(t * 9 + i * 2) * 0.15;
        ctx.fillStyle = ['#F39237', '#F2C14E', '#FFF3B0'][i];
        ctx.beginPath(); ctx.ellipse(x, G - 14 - i * 5, (14 - i * 4) * fl, (18 - i * 4) * fl, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  return { open: openView, close, isOpen: () => open };
}
