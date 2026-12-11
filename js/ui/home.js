// Abenteuer-Startseite = Karte des Gebiets. Spalten sind die Stufen 1-1 … 1-6, darin 1–3 Räume.
// Dein Weg leuchtet; den nächsten Raum tippst du direkt an, START geht hinein. Nach jeder Stufe kommst du hierher zurück.
import { TAC_RUN, TAC_AREAS, TAC_ROOMS, TAC_ITEMS, TAC_HARD, TAC_MATERIALS } from '../config/tactics.js';
import { ENEMIES, HEROES } from '../config/content.js';
import * as T from '../game/tactics.js';
import * as HS from '../game/heroes.js';
import * as VL from '../game/village.js';
import * as WD from '../game/world.js';
import * as Q from '../game/quests.js';
import { drawAreaBackdrop } from './area-bg.js';
import { drawHero, drawEnemy, INK } from './sprites.js';
import { avatar } from './widgets.js';
import { ruleChip } from './rule-ui.js';
import { h, setText } from './dom.js';
import { ico, drawIco, ROOM_ICO, icoOr } from './ico.js';
import { openModal, toast } from './modal.js';

const ENDED = ['won', 'lost', 'retreat'];
const ROOM_ICON = Object.fromEntries(Object.entries(TAC_ROOMS).map(([k, v]) => [k, v.icon]));
// Belohnung eines Raums als kurzer Text
export function rewardText(type, area = 1, first = false) {
  const R = TAC_RUN, g = T.goldRange(area, type), item = (area?.hard ? TAC_HARD.drops : TAC_ITEMS.drops)[type];
  if (!g) return type === 'rest' ? 'Rast: heilt die Gruppe' : type === 'event' ? 'Überraschung' : '';
  const it = !item ? '' : item.chance >= 1 ? ' + sicher Ausrüstung' : ` + ${Math.round(item.chance * 100)} % Ausrüstung`;
  const sup = type === 'elite' ? ` + ${R.eliteReward} Vorräte` : type === 'chest' ? ` + ${R.chest[0]}–${R.chest[1]} Vorräte` : '';
  const mk = type === 'boss' && !area?.hard && T.areaDef(area).material, mat = mk ? ` + ${Math.round(TAC_MATERIALS[mk].chance * 100)} % ${TAC_MATERIALS[mk].icon} ${TAC_MATERIALS[mk].name}` : '';
  return `💰 ${g[0]}–${g[1]} Gold${sup}${it}${area?.hard && type === 'boss' ? ' (episch)' : ''}${mat}${first && type === 'boss' ? ' + 🏆 Erstsieg-Bonus' : ''}`;
}

export function createHome({ getState, persist, openRun, collectChest, openQuests, openBestiary }) {
  const canvas = h('canvas', { class: 'home-canvas' });
  const questBtn = h('button', { class: 'home-chest home-quests', onClick: () => openQuests() }, ico('aufgaben'), h('b', {}, ''), h('em', { class: 'home-qbadge' }));
  const bookBtn = h('button', { class: 'home-chest home-book', 'aria-label': 'Steckbriefe', onClick: () => openBestiary() }, ico('steckbrief'));
  const sceneEl = h('div', { class: 'home-scene' }, canvas);
  const infoEl = h('div', { class: 'home-info' });
  const root = h('div', { class: 'home' }, sceneEl, infoEl);
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, t = 0, infoKey = '', sel = -1;

  // Es gibt immer einen Lauf (zur Not in der Vorbereitung), damit die Karte sichtbar ist
  function run() {
    const s = getState();
    const a = s.progress.area || 1;
    // Neuer Lauf, wenn keiner da ist – oder wenn auf der Weltkarte ein anderes Gebiet gewählt wurde und noch nichts begonnen ist
    const hard = WD.hardOn(s) && WD.hardArea(a);
    if (!T.isCurrentRun(s.tactics) || (s.tactics.phase === 'prep' && ((s.tactics.area || 1) !== a || !!s.tactics.hard !== hard))) { s.tactics = T.newRun(a, hard); sel = -1; persist(); }
    return s.tactics;
  }
  const active = (r) => r.phase !== 'prep' && !ENDED.includes(r.phase);
  const stageName = (i) => `${run().area || 1}-${i + 1}`;
  const picking = (r) => r.phase === 'map' && !r.result;
  const choices = (r) => (picking(r) ? T.nextChoices(r) : []);
  function selected(r) {
    const ch = choices(r);
    if (ch.length === 1) return ch[0];
    return ch.find((c) => c.i === sel) || null;
  }

  // ---------- START ----------
  function start() {
    const r = run();
    if (picking(r)) {
      const c = selected(r);
      if (!c) { toast('Tippe zuerst auf einen leuchtenden Raum der nächsten Stufe.'); return; }
      T.choosePath(r, c.i); sel = -1; persist();
    }
    openRun();
  }
  function startInfo(r) {
    if (r.phase === 'prep') return ['START', ''];
    if (ENDED.includes(r.phase)) return ['WEITER', 'Abschluss des Laufs'];
    if (r.phase === 'map' && r.result) return ['WEITER', 'Belohnung abholen'];
    if (picking(r)) {
      const c = selected(r), n = r.layer + 1;
      if (!c) return ['START', `Stufe ${stageName(n)} · Tippe einen leuchtenden Raum an`, true];
      const room = TAC_ROOMS[c.node.type];
      return ['START', `Stufe ${stageName(n)} · ${room.icon} ${c.node.type === 'boss' ? ENEMIES[T.bossKey(r)].name : `${room.name}: ${c.node.name}`}`, false, rewardText(c.node.type, r, !(r.hard ? WD.hardCleared(getState(), r.area || 1) : WD.cleared(getState(), r.area || 1)))];
    }
    if (r.phase === 'ready' || r.phase === 'battle') return ['WEITER', `Stufe ${stageName(r.layer)} · Kampf fortsetzen`];
    return ['WEITER', `Stufe ${stageName(r.layer)} · ${TAC_ROOMS[r.phase]?.name || 'Raum'}`];
  }

  // ---------- Unterer Teil (DOM) ----------
  function renderInfo() {
    const s = getState(), r = run();
    const k = JSON.stringify([r.phase, r.layer, r.result, r.heroes.map((x) => x.hp), sel, s.party, s.progress, s.heroes, s.equip]);
    if (k === infoKey) return;
    infoKey = k;
    const area = T.areaDef(r), won = r.hard ? WD.hardCleared(s, r.area || 1) : WD.cleared(s, r.area || 1);
    const [label, sub, waiting, reward] = startInfo(r);
    const heroes = active(r) ? r.heroes : s.party.map((id) => { const x = HS.stats(s, id); return { id, hp: x.hp, maxHp: x.maxHp, inj: x.injured }; });
    const party = h('div', { class: 'home-party' }, heroes.map((x) => h('div', { class: 'home-hero' + (x.down ? ' down' : '') },
      avatar(x.id, 36), h('span', {}, x.inj ? ico('angeschlagen', 'in-text') : null, HEROES[x.id].name + ' · ' + s.heroes[x.id].level),
      h('div', { class: 'home-hp' }, h('i', { style: `width:${Math.round(100 * x.hp / x.maxHp)}%` })))));
    const sub2 = active(r)
      ? `Beute: ${r.loot.gold} Gold${r.loot.items?.length ? ` + ${r.loot.items.length} ${r.loot.items.length > 1 ? 'Teile' : 'Teil'}` : ''}`
      : won ? `${area.name} ${won}× befreit` : `Besiege ${ENEMIES[T.bossKey(r)].name} auf Stufe ${stageName(r.map.length - 1)}.`;
    infoEl.replaceChildren(...[
      // Steckbriefe links, Aufgaben rechts, Titel in der Mitte (die Truhe steht im Dorf)
      h('div', { class: 'home-head' }, bookBtn,
        h('div', { class: 'home-title' }, h('b', {}, area.name, r.hard ? ico('heldenmodus', 'in-text') : null), h('small', {}, sub2), recEl(s, r)),
        questBtn),
      WD.hardOpen(s) && WD.hardArea(r.area) && r.phase === 'prep' ? h('div', { class: 'home-mode' },
        h('button', { class: 'home-mode-btn' + (!r.hard ? ' on' : ''), onClick: () => { if (WD.setHard(getState(), false)) { persist(); infoKey = ''; } } }, icoOr('kampf', '⚔️', 'in-text'), ' Normal'),
        h('button', { class: 'home-mode-btn hard' + (r.hard ? ' on' : ''), onClick: () => { if (WD.setHard(getState(), true)) { persist(); infoKey = ''; } } }, icoOr('heldenmodus', '🔥', 'in-text'), ` ${TAC_HARD.name}`)) : null,
      WD.hardOpen(s) && r.phase === 'prep' && r.hard ? modeInfo(r) : null,
      h('div', { class: 'home-rule' }, ruleChip(r.area || 1, heroes.map((x) => x.id))),
      party,
      h('button', { class: 'home-start' + (waiting ? ' waiting' : ''), onClick: start }, h('b', {}, label), h('small', {}, sub), reward ? h('small', { class: 'home-reward' }, reward) : null),
      active(r) && picking(r) && r.layer >= 0 ? h('button', { class: 'btn btn-secondary home-retreat', onClick: retreat }, ico('umkehren', 'in-btn'), 'Umkehren und Beute sichern') : null,
    ].filter(Boolean));
  }
  // Erklärung direkt unter dem Umschalter, sobald der Heldenmodus gewählt ist (Boss-Trick wird nicht verraten)
  function modeInfo(r) {
    return h('div', { class: 'home-mode-info' },
      h('b', {}, ico('heldenmodus', 'in-text'), ' Heldenmodus'),
      h('ul', {},
        h('li', {}, 'Gegner etwa 3× so stark'),
        h('li', {}, 'doppeltes Gold, bessere Beute, Boss immer episch'),
        h('li', {}, `${ENEMIES[T.bossKey(r)].name} hat dazugelernt und kennt einen neuen Trick …`)));
  }
  function retreat() {
    const r = run();
    openModal({
      title: 'Umkehren?',
      body: h('p', {}, `Die Gruppe kehrt mit ${r.loot.gold} Gold${r.loot.items?.length ? ` und ${r.loot.items.length} Ausrüstung` : ''} heim. Der Lauf ist damit beendet.`),
      buttons: [{ label: 'Umkehren', primary: true, onClick: () => { T.retreat(r); persist(); openRun(); } }, { label: 'Weiterkämpfen' }],
    });
  }
  function updateChest() {
    const s = getState();
    const q = Q.daily(s), done = q.tasks.filter((x) => x.claimed).length, n = Q.claimable(s);
    setText(questBtn.querySelector('b'), `${done}/${q.tasks.length}`);
    setText(questBtn.querySelector('em'), n ? String(n) : ''); questBtn.classList.toggle('ready', n > 0);
  }

  // ---------- Karte (Canvas) ----------
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 3);
    W = sceneEl.clientWidth; H = sceneEl.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  }
  const colX = (i, n) => W * (0.09 + 0.82 * i / (n - 1));
  const rowY = (count, j) => (count === 1 ? H * 0.38 : H * (0.17 + 0.42 * j / (count - 1)));
  const radius = (n) => Math.min(18, W / n * 0.24);
  canvas.addEventListener('click', (ev) => {
    const r = run(); if (!picking(r)) return;
    const rect = canvas.getBoundingClientRect(), px = ev.clientX - rect.left, py = ev.clientY - rect.top;
    const n = r.map.length, i = r.layer + 1, nodes = r.map[i];
    let best = -1, bd = radius(n) + 18;
    for (const c of choices(r)) { const d = Math.hypot(px - colX(i, n), py - rowY(nodes.length, c.i)); if (d < bd) { bd = d; best = c.i; } }
    if (best >= 0) { sel = best; infoKey = ''; }
  });

  function draw(dt) {
    t += dt;
    const s = getState(), r = run();
    renderInfo(); updateChest();
    if (!W || W !== sceneEl.clientWidth || H !== sceneEl.clientHeight) resize();
    if (!W || !H) return;
    const G = H * 0.93;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawAreaBackdrop(ctx, r.area || 1, W, H, G, t, { small: true });

    // erreichbar = vom aktuellen Raum aus noch über die Wege zu erreichen
    const n = r.map.length, R = radius(n), started = r.phase !== 'prep';
    const reach = r.map.map(() => new Set());
    if (r.layer >= 0) reach[r.layer].add(r.path[r.layer]); else r.map[0].forEach((_, j) => reach[0].add(j));
    for (let i = Math.max(0, r.layer); i < n - 1; i++) for (const j of reach[i]) for (const k of r.map[i][j].links) reach[i + 1].add(k);
    const can = choices(r).map((c) => c.i), cur = selected(r);
    // Stufen-Namen über den Spalten
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const now = i === r.layer + 1 && picking(r);
      ctx.font = `800 ${now ? 13 : 11}px ui-rounded, system-ui, sans-serif`;
      ctx.fillStyle = now ? '#F2C14E' : i <= r.layer ? 'rgba(242,193,78,.75)' : 'rgba(251,243,224,.7)';
      ctx.fillText(stageName(i), colX(i, n), H * 0.06);
    }
    // Wege
    for (let i = 0; i < n - 1; i++) {
      const A = r.map[i], Bn = r.map[i + 1];
      A.forEach((na, a) => na.links.forEach((b) => {
        const walked = i < r.layer && r.path[i] === a && r.path[i + 1] === b;
        const next = i === r.layer && r.path[i] === a && picking(r);
        const toSel = next && cur && cur.i === b;
        const live = reach[i].has(a) && i >= Math.max(0, r.layer);
        ctx.save();
        ctx.strokeStyle = walked || toSel ? '#F2C14E' : next ? 'rgba(251,243,224,.8)' : `rgba(251,243,224,${live ? 0.25 : 0.07})`;
        ctx.lineWidth = walked || toSel ? 4 : next ? 3 : 2;
        if (next) { ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t * 20; }
        ctx.beginPath(); ctx.moveTo(colX(i, n), rowY(A.length, a)); ctx.lineTo(colX(i + 1, n), rowY(Bn.length, b)); ctx.stroke();
        ctx.restore();
      }));
    }
    // Räume
    r.map.forEach((nodes, i) => nodes.forEach((node, j) => {
      const x = colX(i, n), y = rowY(nodes.length, j);
      const walked = i <= r.layer && r.path[i] === j, here = walked && i === r.layer;
      const pick = i === r.layer + 1 && can.includes(j), isSel = pick && cur && cur.i === j;
      const gone = !walked && !reach[i].has(j);
      const rr = R * (node.type === 'boss' ? 1.25 : 1) * (isSel ? 1.15 : pick ? 1.04 + Math.sin(t * 5) * 0.06 : 1);
      ctx.globalAlpha = gone ? 0.3 : 1;
      if (pick) { ctx.fillStyle = isSel ? 'rgba(242,193,78,.55)' : 'rgba(242,193,78,.22)'; ctx.beginPath(); ctx.arc(x, y, rr + (isSel ? 10 : 7), 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = walked ? '#F2C14E' : node.type === 'boss' ? '#E07A5F' : node.type === 'elite' ? '#E9D8F7' : '#FBF3E0';
      ctx.strokeStyle = INK; ctx.lineWidth = here || isSel ? 4 : 2.5;
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (!drawIco(ctx, ROOM_ICO[node.type], x, y, rr * 1.45)) { ctx.font = `${Math.round(rr * 0.95)}px system-ui, sans-serif`; ctx.fillStyle = INK; ctx.fillText(ROOM_ICON[node.type], x, y + 1); }
      if (pick || (!started && i === 0)) {
        ctx.font = '800 10px ui-rounded, system-ui, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = INK;
        const ly = y + rr + 10, name = TAC_ROOMS[node.type].name;
        ctx.strokeText(name, x, ly); ctx.fillStyle = isSel ? '#F2C14E' : '#FBF3E0'; ctx.fillText(name, x, ly);
      }
      ctx.globalAlpha = 1;
    }));
    // Boss lauert neben dem letzten Raum
    drawEnemy(ctx, T.bossKey(r), colX(n - 1, n), rowY(1, 0) - R * 1.4, { t, scale: 0.26 });
    // Kleine Figur auf dem aktuellen Raum
    if (r.layer >= 0 && active(r)) {
      const hx = colX(r.layer, n), hy = rowY(r.map[r.layer].length, r.path[r.layer]);
      ctx.save(); ctx.translate(hx, hy - R - 2 + Math.sin(t * 4) * 2); ctx.scale(0.28, 0.28);
      drawHero(ctx, (r.heroes.find((x) => !x.down) || r.heroes[0]).id, 0, 0, { t });
      ctx.restore();
    }
    // Gruppe im Vordergrund
    const heroes = active(r) ? r.heroes : s.party.map((id) => ({ id }));
    const gap = Math.min(92, (W - 60) / 4), sc = 0.72;
    heroes.forEach((x, i) => {
      const hx = W / 2 + (heroes.length - 1) / 2 * gap - i * gap;
      ctx.save(); ctx.translate(hx, G + 3); ctx.scale(sc, sc);
      drawHero(ctx, x.id, 0, 0, { t: t + i * 0.7, down: x.down });
      ctx.restore();
    });
  }

  // Empfohlene Gruppenstärke für dieses Gebiet, eingefärbt nach eigener Stärke
  function recEl(s, r) {
    const need = r.hard ? TAC_HARD.power?.[r.area || 1] : TAC_AREAS[r.area || 1]?.power;
    if (!need) return null;
    const have = HS.partyPower(s);
    return h('span', { class: 'home-rec ' + HS.powerFit(have, need) }, icoOr('staerke', '💪', 'in-text'), ` ${have} / ${need}`);
  }

  return { el: root, draw, refresh: () => { infoKey = ''; } };
}
