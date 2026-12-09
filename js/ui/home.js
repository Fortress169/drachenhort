// Abenteuer-Startseite: Szene mit dem Stufen-Weg des Gebiets, die Gruppe davor und ein großer START-Knopf.
// Jede Stufe ist ein Abschnitt des Laufs (1-1 Eingang … 1-6 Boss). Nach jeder Stufe kehrt man hierher zurück.
import { TAC_RUN, TAC_ROOMS, TAC_HEROES } from '../config/tactics.js';
import { AREAS, ENEMIES, HEROES } from '../config/content.js';
import * as T from '../game/tactics.js';
import * as HS from '../game/heroes.js';
import { drawHero, drawEnemy, INK } from './sprites.js';
import { avatar } from './widgets.js';
import { h } from './dom.js';
import { openModal } from './modal.js';

const ENDED = ['won', 'lost', 'retreat'];
const STAGE_Y = [0.46, 0.3, 0.42, 0.24, 0.36, 0.17];

export function createHome({ getState, persist, openRun }) {
  const canvas = h('canvas', { class: 'home-canvas' });
  const sceneEl = h('div', { class: 'home-scene' }, canvas);
  const infoEl = h('div', { class: 'home-info' });
  const root = h('div', { class: 'home' }, sceneEl, infoEl);
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, t = 0, infoKey = '';

  const run = () => { const r = getState().tactics; return T.isCurrentRun(r) ? r : null; };
  const active = (r) => r && r.phase !== 'prep' && !ENDED.includes(r.phase);
  // Wie viele Stufen sind im laufenden Lauf geschafft?
  const doneCount = (r) => (!active(r) ? 0 : r.phase === 'map' ? r.layer + 1 : r.layer);
  const stages = () => (run()?.map.length || TAC_RUN.forks + 2);
  const stageName = (i) => `${getState().progress.area}-${i + 1}`;

  // ---------- START ----------
  function start() {
    let r = run();
    if (!r || (ENDED.includes(r.phase) && r.settled && !r.result)) { r = getState().tactics = T.newRun(); persist(); }
    if (r.phase === 'map' && !r.result) {
      const ch = T.nextChoices(r);
      if (ch.length === 1) T.choosePath(r, ch[0].i); // keine Gabelung: direkt hinein
      persist();
    }
    openRun();
  }
  function startInfo(r) {
    if (!r) return ['START', 'Neuer Lauf: Aufstellung und Rucksack'];
    if (r.phase === 'prep') return ['START', 'Vorbereitung fortsetzen'];
    if (ENDED.includes(r.phase)) return ['WEITER', 'Abschluss des Laufs'];
    if (r.phase === 'map' && r.result) return ['WEITER', 'Belohnung abholen'];
    if (r.phase === 'map') {
      const ch = T.nextChoices(r), n = r.layer + 1;
      if (ch.length > 1) return ['START', `Stufe ${stageName(n)} · Der Weg gabelt sich`];
      const room = TAC_ROOMS[ch[0].node.type];
      return ['START', `Stufe ${stageName(n)} · ${room.icon} ${ch[0].node.type === 'boss' ? ENEMIES[T.bossKey()].name : room.name}`];
    }
    if (r.phase === 'ready' || r.phase === 'battle') return ['WEITER', `Stufe ${stageName(r.layer)} · Kampf fortsetzen`];
    return ['WEITER', `Stufe ${stageName(r.layer)} · ${TAC_ROOMS[r.phase]?.name || 'Raum'}`];
  }

  // ---------- Unterer Teil (DOM) ----------
  function renderInfo() {
    const s = getState(), r = run();
    const k = JSON.stringify([r?.phase, r?.layer, r?.result, r?.heroes?.map((x) => x.hp), s.party, s.progress, s.heroes, s.equip]);
    if (k === infoKey) return;
    infoKey = k;
    const area = AREAS[s.progress.area];
    const [label, sub] = startInfo(r);
    const heroes = active(r) ? r.heroes : s.party.map((id) => { const x = HS.stats(s, id); return { id, hp: x.hp, maxHp: x.maxHp, inj: x.injured }; });
    const party = h('div', { class: 'home-party' }, heroes.map((x) => h('div', { class: 'home-hero' + (x.down ? ' down' : '') },
      avatar(x.id, 36), h('span', {}, (x.inj ? '🤕 ' : '') + HEROES[x.id].name + ' · ' + s.heroes[x.id].level),
      h('div', { class: 'home-hp' }, h('i', { style: `width:${Math.round(100 * x.hp / x.maxHp)}%` })))));
    const sub2 = active(r)
      ? `Beute bisher: ${r.loot.gold} Gold · geht bei einer Niederlage verloren`
      : s.progress.wins ? `${area.name} ${s.progress.wins}× befreit` : `Besiege ${ENEMIES[T.bossKey()].name} am Ende der Höhlen.`;
    infoEl.replaceChildren(...[
      h('div', { class: 'home-title' }, h('b', {}, area.name), h('small', {}, sub2)),
      party,
      h('button', { class: 'home-start', onClick: start }, h('b', {}, label), h('small', {}, sub)),
      active(r) && r.layer >= 0 && !(r.phase === 'map' && r.result) && ['map'].includes(r.phase)
        ? h('button', { class: 'btn btn-secondary home-retreat', onClick: retreat }, '↩ Umkehren und Beute sichern') : null,
    ].filter(Boolean));
  }
  function retreat() {
    const r = run();
    openModal({
      title: 'Umkehren?',
      body: h('p', {}, `Die Gruppe kehrt mit ${r.loot.gold} Gold heim. Der Lauf ist damit beendet.`),
      buttons: [{ label: 'Umkehren', primary: true, onClick: () => { T.retreat(r); persist(); openRun(); } }, { label: 'Weiterkämpfen' }],
    });
  }

  // ---------- Szene (Canvas) ----------
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 3);
    W = sceneEl.clientWidth; H = sceneEl.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  }
  const sx = (i, n) => W * (0.1 + 0.8 * i / (n - 1));
  const sy = (i) => H * STAGE_Y[i % STAGE_Y.length];
  function draw(dt) {
    t += dt;
    renderInfo();
    if (!W || W !== sceneEl.clientWidth || H !== sceneEl.clientHeight) resize();
    if (!W || !H) return;
    const s = getState(), r = run(), pal = AREAS[s.progress.area].palette, G = H * 0.86;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, pal.skyTop); g.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Tropfsteine und Kristalle
    ctx.fillStyle = pal.far; ctx.strokeStyle = 'rgba(59,42,47,.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const x = (i + 0.5) * W / 10, l = 18 + ((i * 37) % 5) * 8;
      ctx.beginPath(); ctx.moveTo(x - 13, 0); ctx.lineTo(x, l); ctx.lineTo(x + 13, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = pal.crystal;
    for (const cx of [0.05, 0.95]) for (let k = -1; k <= 1; k++) {
      const x = W * cx + k * 9;
      ctx.beginPath(); ctx.moveTo(x - 4, G); ctx.lineTo(x, G - 26 + Math.abs(k) * 9); ctx.lineTo(x + 4, G); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = pal.ground; ctx.fillRect(0, G, W, H - G);
    ctx.fillStyle = pal.groundTop; ctx.fillRect(0, G, W, 5);

    // Stufen-Weg
    const n = stages(), done = doneCount(r), now = active(r) && r.phase !== 'map' ? r.layer : done;
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < n - 1; i++) {
      ctx.save();
      ctx.strokeStyle = i < done - 1 || (i < now && i < done) ? '#F2C14E' : 'rgba(251,243,224,.45)';
      if (i >= done) ctx.setLineDash([3, 9]);
      ctx.beginPath(); ctx.moveTo(sx(i, n), sy(i)); ctx.lineTo(sx(i + 1, n), sy(i + 1)); ctx.stroke(); ctx.restore();
    }
    const R = Math.min(19, W / n * 0.28);
    for (let i = 0; i < n; i++) {
      const x = sx(i, n), y = sy(i), boss = i === n - 1, isNow = i === now && !ENDED.includes(r?.phase);
      const node = r && i <= r.layer ? r.map[i][r.path[i]] : r && r.map[i].length === 1 ? r.map[i][0] : null;
      const rr = R * (boss ? 1.25 : 1) * (isNow ? 1.08 + Math.sin(t * 5) * 0.07 : 1);
      if (isNow) { ctx.fillStyle = 'rgba(242,193,78,.3)'; ctx.beginPath(); ctx.arc(x, y, rr + 9, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = i < done ? '#F2C14E' : boss ? '#E07A5F' : '#FBF3E0';
      ctx.strokeStyle = INK; ctx.lineWidth = isNow ? 4 : 2.5;
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK;
      if (i < done || (node && (i === 0 || boss))) { ctx.font = `${Math.round(rr * 0.95)}px system-ui, sans-serif`; ctx.fillText(boss ? '👑' : TAC_ROOMS[node?.type]?.icon || '✓', x, y + 1); }
      else { ctx.font = `800 ${Math.round(rr * 0.8)}px ui-rounded, system-ui, sans-serif`; ctx.fillText(boss ? '👑' : '?', x, y + 1); }
      // Stufen-Name darunter
      ctx.font = '800 11px ui-rounded, system-ui, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = INK;
      ctx.strokeText(stageName(i), x, y + rr + 11); ctx.fillStyle = isNow ? '#F2C14E' : '#FBF3E0'; ctx.fillText(stageName(i), x, y + rr + 11);
    }
    // Boss lauert hinter dem letzten Knoten
    ctx.save(); ctx.globalAlpha = 0.9;
    drawEnemy(ctx, T.bossKey(), sx(n - 1, n) - 2, sy(n - 1) - R * 1.3, { t, scale: 0.32 });
    ctx.restore();

    // Gruppe im Vordergrund
    const heroes = active(r) ? r.heroes : s.party.map((id) => ({ id }));
    const gap = Math.min(64, W / 5.2), sc = Math.min(0.9, gap / 62);
    heroes.forEach((x, i) => {
      const hx = W / 2 + (heroes.length - 1) / 2 * gap - i * gap; // Platz 1 rechts vorne
      ctx.save(); ctx.translate(hx, G + 4); ctx.scale(sc, sc);
      drawHero(ctx, x.id, 0, 0, { t: t + i * 0.7, down: x.down });
      ctx.restore();
    });
  }

  return { el: root, draw, refresh: () => { infoKey = ''; } };
}
