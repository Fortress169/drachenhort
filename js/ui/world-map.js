// Weltkarte (Karte-Tab): gemalte Landschaft mit einem Weg von Gebiet zu Gebiet.
// Jedes Gebiet ist ein Medaillon mit seinem Hintergrund und Boss, daneben ein Schild mit Stufe und Fortschritt.
import { TAC_AREAS } from '../config/tactics.js';
import { AREAS, ENEMIES } from '../config/content.js';
import * as T from '../game/tactics.js';
import * as WD from '../game/world.js';
import * as HS from '../game/heroes.js';
import { drawAreaBackdrop } from './area-bg.js';
import { drawEnemy, drawHero, INK, circle, ellipse } from './sprites.js';
import { drawImageArt } from './art.js';
import { ART_BACKS } from '../config/art.js';
import { h, setText } from './dom.js';
import { ico } from './ico.js';

// Lage der Medaillons (Anteil von Breite/Höhe), unten beginnt das Abenteuer
const SPOTS = { 1: { x: 0.27, y: 0.875 }, 2: { x: 0.73, y: 0.69 }, 3: { x: 0.27, y: 0.505 }, 4: { x: 0.73, y: 0.32 }, 5: { x: 0.27, y: 0.135 }, 6: { x: 0.73, y: 0.06 } };
// Mit Weltkarten-Bild: Lage im Bild (Anteil von Bildbreite/-höhe); SPOTS wird daraus je Bildgröße berechnet
const IMG_SPOTS = { 1: { x: 0.4, y: 0.8 }, 2: { x: 0.7, y: 0.675 }, 3: { x: 0.3, y: 0.555 }, 4: { x: 0.7, y: 0.425 }, 5: { x: 0.3, y: 0.29 }, 6: { x: 0.53, y: 0.15 } };
const SOON = {};
const IDS = [1, 2, 3, 4, 5, 6];

// canTravel(n): darf die Gruppe dorthin (zeigt sonst selbst einen Hinweis)? travel(n): Gebiet wechseln. enter(): Gebiet betreten.
export function createWorldMap({ getState, canTravel, travel, enter }) {
  const canvas = h('canvas', { class: 'vl-canvas' });
  const plates = Object.fromEntries(IDS.map((n) => [n, h('button', { class: 'wm-plate', onClick: () => pick(n) },
    h('b', {}, ''), h('small', {}, ''), h('span', { class: 'wm-state' }, ''), h('span', { class: 'wm-pow' }, ''))]));
  const sceneEl = h('div', { class: 'vl-scene wm-scene' }, canvas, ...Object.values(plates));
  canvas.addEventListener('click', (ev) => {
    const r = canvas.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
    for (const n of IDS) { const sp = SPOTS[n]; if (Math.hypot(px - sp.x * r.width, py - sp.y * r.height) < rad(r.width, r.height) * 1.1) { pick(n); return; } }
  });
  let t = 0, W = 0, Hh = 0, key = '', walk = null;
  // Erster Tipp: das Männchen läuft hin. Zweiter Tipp (aufs eigene Gebiet): betreten.
  function pick(n) {
    if (walk) return;
    const cur = getState().progress.area || 1;
    if (n === cur) { enter(); return; }
    if (!canTravel(n)) return;
    walk = { from: cur, to: n, segs: route(cur, n), p: 0 };
  }
  const rad = (w, hh) => Math.min(w * 0.13, hh * 0.066);
  const name = (n) => (TAC_AREAS[n]?.name || AREAS[n].name);
  const bossOf = (n) => (TAC_AREAS[n] ? T.bossKey(n) : AREAS[n].boss);
  const level = (n) => TAC_AREAS[n]?.level || SOON[n]?.level || '?';
  const ready = (n) => !!TAC_AREAS[n] && WD.AREA_IDS.includes(n);

  function info(s, n) {
    if (!ready(n)) return ['soon', 'kommt bald'];
    if (!WD.isOpen(s, n)) return ['locked', ''];
    const c = WD.cleared(s, n), here = (s.progress.area || 1) === n;
    return [here ? 'here' : c ? 'done' : 'open', here ? '📍 Hier bist du' : c ? '✔ befreit' : ''];
  }
  function updatePlates(s) {
    const pw = HS.partyPower(s), k = JSON.stringify([s.progress, W, Hh, pw]);
    if (k === key) return;
    key = k;
    const R = rad(W, Hh);
    for (const n of IDS) {
      const sp = SPOTS[n], p = plates[n], [cls, txt] = info(s, n), left = sp.x < 0.5;
      p.className = 'wm-plate ' + cls + (left ? ' right' : ' left');
      // Schild neben das Medaillon, zur Kartenmitte hin
      p.style.top = `${sp.y * Hh}px`;
      if (left) { p.style.left = `${sp.x * W + R + 6}px`; p.style.right = ''; } else { p.style.right = `${W - sp.x * W + R + 6}px`; p.style.left = ''; }
      setText(p.children[0], `${n} · ${name(n)}`);
      setText(p.children[1], `Stufe ${level(n)}`);
      setText(p.children[2], txt);
      // Empfohlene Gruppenstärke: grün = passt, gelb = knapp, rot = zu schwach
      const need = ready(n) && WD.isOpen(s, n) ? TAC_AREAS[n].power : 0;
      p.children[3].className = 'wm-pow ' + HS.powerFit(pw, need);
      p.children[3].replaceChildren(...(need ? [ico('staerke', 'in-text'), ` ${need}`] : []));
    }
  }

  function ground(ctx) {
    // von unten nach oben: Wiese → Dämmerung → Steppe → Schnee → Vulkan
    const g = ctx.createLinearGradient(0, Hh, 0, 0);
    g.addColorStop(0, '#7FA86C'); g.addColorStop(0.25, '#8F8DB0'); g.addColorStop(0.45, '#D7A877'); g.addColorStop(0.62, '#C9DDEC'); g.addColorStop(0.74, '#EAF3FA'); g.addColorStop(0.8, '#B98A7A'); g.addColorStop(1, '#5A3A44');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
    // Hügelbänder
    const band = (y, amp, col, ph) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, Hh);
      for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, y + Math.sin(x / 47 + ph) * amp + Math.sin(x / 19 + ph * 2) * amp * 0.3);
      ctx.lineTo(W, Hh); ctx.closePath(); ctx.fill();
    };
    band(Hh * 0.58, 8, 'rgba(201,138,99,.45)', 1);
    band(Hh * 0.76, 7, 'rgba(110,104,152,.45)', 2);
    band(Hh * 0.93, 6, 'rgba(94,148,80,.6)', 3);
    // Schneeberge
    ctx.strokeStyle = 'rgba(59,42,47,.45)'; ctx.lineWidth = 2;
    const base = 0.42;
    for (const [x, w, hh] of [[0.12, 0.3, 0.12], [0.42, 0.26, 0.09], [0.95, 0.34, 0.14]]) {
      ctx.fillStyle = '#A5C3DC'; ctx.beginPath(); ctx.moveTo((x - w / 2) * W, Hh * base); ctx.lineTo(x * W, Hh * (base - hh)); ctx.lineTo((x + w / 2) * W, Hh * base); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F4F8FC'; ctx.beginPath(); ctx.moveTo((x - w * 0.14) * W, Hh * (base - hh * 0.62)); ctx.lineTo(x * W, Hh * (base - hh)); ctx.lineTo((x + w * 0.14) * W, Hh * (base - hh * 0.62)); ctx.closePath(); ctx.fill();
    }
    // Vulkan oben rechts mit Glut
    ctx.fillStyle = '#4A3B3F'; ctx.beginPath(); ctx.moveTo(0.5 * W, Hh * 0.24); ctx.lineTo(0.7 * W, Hh * 0.04); ctx.lineTo(0.8 * W, Hh * 0.04); ctx.lineTo(1.02 * W, Hh * 0.24); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F39237'; ctx.beginPath(); ctx.moveTo(0.7 * W, Hh * 0.04); ctx.lineTo(0.73 * W, Hh * 0.12); ctx.lineTo(0.76 * W, Hh * 0.08); ctx.lineTo(0.8 * W, Hh * 0.04); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 3; i++) { const p = (t * 0.2 + i / 3) % 1; ctx.fillStyle = `rgba(90,70,76,${0.5 * (1 - p)})`; circle(ctx, 0.75 * W + p * 30, Hh * (0.03 - p * 0.05), 8 + p * 18); ctx.fill(); }
    // Bäumchen, Gräser, Kakteen-Felsen als Streudeko
    for (let i = 0; i < 26; i++) {
      const x = ((i * 97) % 100) / 100 * W, y = Hh * (0.05 + ((i * 53) % 95) / 100);
      if (Object.values(SPOTS).some((sp) => Math.hypot(x - sp.x * W, (y - sp.y * Hh)) < rad(W, Hh) * 1.6)) continue;
      if (y < Hh * 0.26) { ctx.fillStyle = '#3A2E33'; ellipse(ctx, x, y, 7, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#F39237'; ellipse(ctx, x, y - 1, 3, 1.5); ctx.fill(); }
      else if (y > Hh * 0.72) { ctx.fillStyle = '#5E9450'; circle(ctx, x, y - 8, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#7A5A3A'; ctx.fillRect(x - 1.5, y - 2, 3, 5); }
      else if (y > Hh * 0.5) { ctx.fillStyle = '#57527E'; ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x - 2, y); ctx.lineTo(x + 2, y); ctx.closePath(); ctx.fill(); ctx.fillRect(x - 6, y - 10, 12, 2); }
      else { ctx.fillStyle = '#B4704C'; ellipse(ctx, x, y, 7, 4); ctx.fill(); ctx.stroke(); }
    }
  }
  function road(ctx, s) {
    const pts = IDS.map((n) => [SPOTS[n].x * W, SPOTS[n].y * Hh]);
    pts.unshift([SPOTS[1].x * W - 30, Hh + 10]);
    const seg = (a, b, open) => {
      const [x1, y1] = a, [x2, y2] = b, my = (y1 + y2) / 2;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.bezierCurveTo(x1, my, x2, my, x2, y2);
      ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(59,42,47,.35)'; ctx.setLineDash([]); ctx.stroke();
      ctx.lineWidth = 7; ctx.strokeStyle = open ? '#F0DDB0' : 'rgba(240,221,176,.45)'; ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = open ? 'rgba(59,42,47,.5)' : 'rgba(59,42,47,.2)'; ctx.setLineDash([5, 7]); ctx.stroke(); ctx.setLineDash([]);
    };
    for (let i = 0; i < pts.length - 1; i++) seg(pts[i], pts[i + 1], ready(i + 1) && WD.isOpen(s, i + 1));
  }
  function medallion(ctx, s, n) {
    const sp = SPOTS[n], x = sp.x * W, y = sp.y * Hh, R = rad(W, Hh), [cls] = info(s, n), open = cls !== 'locked' && cls !== 'soon';
    const pulse = cls === 'here' ? 1 + Math.sin(t * 3) * 0.04 : 1;
    if (cls === 'here') { ctx.fillStyle = 'rgba(242,193,78,.35)'; circle(ctx, x, y, R * 1.25 * pulse); ctx.fill(); }
    ctx.save();
    circle(ctx, x, y, R); ctx.clip();
    ctx.translate(x - R, y - R);
    if (TAC_AREAS[n]) drawAreaBackdrop(ctx, n, R * 2, R * 2, R * 1.55, t, { small: true });
    else frostMini(ctx, R);
    drawEnemy(ctx, bossOf(n), R * 1.05, R * 1.62, { t, scale: R / 95 });
    if (!open) { ctx.fillStyle = 'rgba(40,34,52,.55)'; ctx.fillRect(0, 0, R * 2, R * 2); }
    ctx.restore();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; circle(ctx, x, y, R); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = cls === 'here' ? '#F2C14E' : open ? '#FBF3E0' : '#8E8798'; circle(ctx, x, y, R - 3.5); ctx.stroke();
    // Nummer
    ctx.fillStyle = open ? '#F2C14E' : '#B9B2C2'; ctx.lineWidth = 2.5; ctx.strokeStyle = INK;
    circle(ctx, x - R * 0.72, y - R * 0.72, 13); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = '900 14px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(n), x - R * 0.72, y - R * 0.72 + 1);
    if (!open) { ctx.font = `${Math.round(R * 0.5)}px system-ui, sans-serif`; ctx.fillText(cls === 'soon' ? '❄️' : '🔒', x, y - R * 0.1); }
    // Befreit: kleine Fahne
    if (WD.cleared(s, n)) {
      const fx = x + R * 0.7, fy = y - R * 0.55;
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(fx, fy + 20); ctx.lineTo(fx, fy - 14); ctx.stroke();
      ctx.fillStyle = '#7BC47F'; ctx.beginPath(); ctx.moveTo(fx, fy - 14); ctx.lineTo(fx + 18, fy - 8 + Math.sin(t * 4) * 2); ctx.lineTo(fx, fy - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  function frostMini(ctx, R) {
    const g = ctx.createLinearGradient(0, 0, 0, R * 2); g.addColorStop(0, '#9CC3E4'); g.addColorStop(1, '#E3F0FA');
    ctx.fillStyle = g; ctx.fillRect(0, 0, R * 2, R * 2);
    ctx.fillStyle = '#C3DAEC'; ctx.strokeStyle = 'rgba(59,42,47,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-5, R * 1.55); ctx.lineTo(R * 0.6, R * 0.5); ctx.lineTo(R * 1.1, R * 1.1); ctx.lineTo(R * 1.5, R * 0.6); ctx.lineTo(R * 2.1, R * 1.55); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F7FBFF'; ctx.fillRect(0, R * 1.55, R * 2, R);
  }
  // Ruheplatz neben dem Medaillon und Mitte des Medaillons (auf dem Weg)
  const restPt = (n) => { const sp = SPOTS[n], R = rad(W, Hh); return [sp.x * W + (sp.x < 0.5 ? -R * 0.95 : R * 0.95), sp.y * Hh + R * 0.95]; };
  const midPt = (n) => [SPOTS[n].x * W, SPOTS[n].y * Hh + 8];
  // Strecke von a nach b: zur Wegmitte, dann Kurve für Kurve den Weg entlang, dann zum Ruheplatz
  function route(a, b) {
    const segs = [{ kind: 'line', a: () => restPt(a), b: () => midPt(a), dur: 0.3 }];
    const step = b > a ? 1 : -1;
    for (let n = a; n !== b; n += step) { const from = n, to = n + step; segs.push({ kind: 'curve', a: () => midPt(from), b: () => midPt(to), dur: 0.95 }); }
    segs.push({ kind: 'line', a: () => midPt(b), b: () => restPt(b), dur: 0.3 });
    return segs;
  }
  function pointOn(seg, f) {
    const [x1, y1] = seg.a(), [x2, y2] = seg.b();
    if (seg.kind === 'line') return [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f];
    // gleiche Kurve wie der gemalte Weg (Kontrollpunkte auf halber Höhe)
    const my = (y1 + y2) / 2, u = 1 - f;
    return [u * u * u * x1 + 3 * u * u * f * x1 + 3 * u * f * f * x2 + f * f * f * x2, u * u * u * y1 + 3 * u * u * f * my + 3 * u * f * f * my + f * f * f * y2];
  }
  function traveller(ctx, s, dt) {
    const R = rad(W, Hh), id = s.party?.[0] || 'bruno';
    let x, y, face = 1, moving = false;
    if (walk) {
      walk.p += dt;
      let left = walk.p, i = 0;
      while (i < walk.segs.length - 1 && left > walk.segs[i].dur) { left -= walk.segs[i].dur; i++; }
      const seg = walk.segs[i], f = Math.min(1, left / seg.dur);
      [x, y] = pointOn(seg, f);
      const [nx] = pointOn(seg, Math.min(1, f + 0.05)); face = nx < x - 0.1 ? -1 : 1; moving = true;
      if (i === walk.segs.length - 1 && f >= 1) { const to = walk.to; walk = null; travel(to); }
    } else [x, y] = restPt(s.progress.area || 1);
    const bob = moving ? Math.abs(Math.sin(t * 12)) * 4 : Math.abs(Math.sin(t * 2.4)) * 3;
    ctx.save(); ctx.translate(x, y - bob); ctx.scale(face, 1);
    drawHero(ctx, id, 0, 0, { t, scale: R / 120 });
    ctx.restore();
    if (moving) { ctx.fillStyle = 'rgba(240,221,176,.7)'; ellipse(ctx, x - face * 10, y + 2, 6 + Math.sin(t * 12) * 2, 3); ctx.fill(); }
  }

  function draw(dt) {
    t += dt;
    const dpr = Math.min(devicePixelRatio || 1, 3);
    W = canvas.clientWidth; Hh = canvas.clientHeight;
    if (!W || !Hh) return;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(Hh * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(Hh * dpr); }
    const s = getState(), ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // gemalte Weltkarte (füllt die Fläche); solange sie lädt, die gezeichnete
    const m = ART_BACKS.weltkarte;
    const sc = m ? Math.max(W / m.w, Hh / m.h) : 0, ox = m ? (W - m.w * sc) / 2 : 0, oy = m ? (Hh - m.h * sc) / 2 : 0;
    if (m && drawImageArt(ctx, 'weltkarte', ox, oy, m.w * sc, m.h * sc)) {
      for (const n of IDS) { SPOTS[n].x = (ox + IMG_SPOTS[n].x * m.w * sc) / W; SPOTS[n].y = (oy + IMG_SPOTS[n].y * m.h * sc) / Hh; }
    } else { ground(ctx); road(ctx, s); }
    for (const n of IDS) medallion(ctx, s, n);
    traveller(ctx, s, dt);
    updatePlates(s);
  }
  return { sceneEl, draw };
}
