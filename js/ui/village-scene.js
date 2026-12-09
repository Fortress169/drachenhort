// Gemalte Dorfszene (Canvas): Schatzkammer, Taverne, Tempel, Kräuterhütte.
// Jedes Gebäude ändert sein Aussehen mit der Stufe (1–2 schlicht, 3–4 größer, 5 prächtig).
// Reine Darstellung: bekommt Stufen und ein paar Zustände (Truhe voll, Mission fertig …) übergeben.
import { INK, ink, fillStroke, rr, circle, ellipse, tri } from './sprites.js';

export const tierOf = (lvl) => (lvl >= 5 ? 3 : lvl >= 3 ? 2 : 1);
// Lage im Bild (Anteil von Breite/Höhe, y = Boden des Gebäudes) und Größe
export const SPOTS = {
  tempel:   { x: 0.27, y: 0.415, s: 0.85 },
  taverne:  { x: 0.73, y: 0.425, s: 0.9 },
  plot0:    { x: 0.27, y: 0.66, s: 0.95 },
  plot1:    { x: 0.73, y: 0.66, s: 0.95 },
  kraeuter: { x: 0.27, y: 0.9, s: 1 },
  truhe:    { x: 0.71, y: 0.9, s: 0.95 },
};
export const HORIZON = 0.24;

function poly(ctx, pts, fill) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); fillStroke(ctx, fill);
}
function smoke(ctx, t, x, y, n = 4, spread = 36) {
  for (let i = 0; i < n; i++) {
    const k = (t * 0.45 + i / n) % 1;
    ctx.fillStyle = `rgba(225,220,214,${0.75 * (1 - k)})`;
    circle(ctx, x + Math.sin(k * 6 + i) * 4, y - k * spread, 3.5 + k * 7); ctx.fill();
  }
}
function flag(ctx, t, x, y, color) {
  ink(ctx, 2); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 20); ctx.stroke();
  const w = Math.sin(t * 4) * 2;
  ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.quadraticCurveTo(x + 9, y - 19 + w, x + 17, y - 16 + w); ctx.lineTo(x, y - 11); ctx.closePath();
  fillStroke(ctx, color);
}
function stones(ctx, x0, y0, w, h, step = 8) {
  ctx.save(); ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(59,42,47,.35)'; ctx.beginPath();
  for (let r = 0, y = y0 + step; y < y0 + h - 1; y += step, r++) {
    ctx.moveTo(x0 + 2, y); ctx.lineTo(x0 + w - 2, y);
    for (let x = x0 + (r % 2 ? 7 : 14); x < x0 + w - 2; x += 14) { ctx.moveTo(x, y); ctx.lineTo(x, y + step); }
  }
  ctx.stroke(); ctx.restore(); ink(ctx);
}
function glowWindow(ctx, t, x, y, w, h, seed = 0) {
  rr(ctx, x, y, w, h, 2); fillStroke(ctx, `rgb(255,${222 + Math.round(Math.sin(t * 3 + seed) * 10)},140)`);
  ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke(); ink(ctx);
}

// ---------- Schatzkammer: Steinturm mit schwerer Tür, davor die Truhe (füllt sich sichtbar) ----------
function truhe(ctx, lvl, t, o) {
  const tier = tierOf(lvl), w = 50 + tier * 4, h = 50 + tier * 8;
  ink(ctx);
  rr(ctx, -w / 2, -h, w, h, 3); fillStroke(ctx, '#C9C1B4'); stones(ctx, -w / 2, -h, w, h, 9);
  // Zinnen bzw. Dach
  if (tier === 1) {
    for (let i = 0; i < 4; i++) { rr(ctx, -w / 2 + i * (w / 4) + 1, -h - 8, w / 4 - 4, 9, 2); fillStroke(ctx, '#C9C1B4'); }
  } else {
    poly(ctx, [[-w / 2 - 7, -h + 2], [w / 2 + 7, -h + 2], [0, -h - 20 - tier * 3]], tier === 3 ? '#F2C14E' : '#5B6B8C');
    if (tier === 3) flag(ctx, t, 0, -h - 29, '#E07A5F');
  }
  // Tür mit Eisenbändern
  ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-11, -20); ctx.arc(0, -20, 11, Math.PI, 0); ctx.lineTo(11, 0); ctx.closePath(); fillStroke(ctx, '#7A5640');
  ctx.lineWidth = 2; ctx.strokeStyle = '#4A4E57'; ctx.beginPath(); ctx.moveTo(-11, -8); ctx.lineTo(11, -8); ctx.moveTo(-11, -20); ctx.lineTo(11, -20); ctx.stroke(); ink(ctx);
  circle(ctx, 6, -13, 1.8); fillStroke(ctx, '#F2C14E');
  // Schlitzfenster
  rr(ctx, -4, -h + 10, 8, 14, 3); fillStroke(ctx, '#3B2A2F');
  // Truhe davor
  const f = Math.max(0, Math.min(1, o.fill || 0)), cx = w / 2 + 14, open = o.full ? 0.5 + Math.sin(t * 3) * 0.08 : f * 0.25;
  rr(ctx, cx - 16, -16, 32, 16, 3); fillStroke(ctx, '#B5835A');
  const lift = open * 22; // Deckel hebt sich, je voller die Truhe
  if (lift > 1) { ctx.fillStyle = '#3B2A2F'; rr(ctx, cx - 15, -18, 30, 4, 2); ctx.fill(); }
  if (f > 0.05) {
    for (let i = 0; i < Math.round(f * 7); i++) {
      circle(ctx, cx - 11 + (i * 9) % 24, -17 - (i % 3) * 2.5 - f * 2, 3.2); fillStroke(ctx, '#F2C14E');
    }
  }
  rr(ctx, cx - 17, -27 - lift, 34, 11, 6); fillStroke(ctx, '#C99A6B');
  ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = '#4A4E57'; ctx.beginPath(); ctx.moveTo(cx - 8, -27 - lift); ctx.lineTo(cx - 8, -16 - lift); ctx.moveTo(cx + 8, -27 - lift); ctx.lineTo(cx + 8, -16 - lift); ctx.stroke(); ctx.restore(); ink(ctx);
  ctx.lineWidth = 2; ctx.strokeStyle = '#4A4E57'; ctx.beginPath(); ctx.moveTo(cx - 8, -16); ctx.lineTo(cx - 8, 0); ctx.moveTo(cx + 8, -16); ctx.lineTo(cx + 8, 0); ctx.stroke(); ink(ctx);
  rr(ctx, cx - 3, -12, 6, 6, 1); fillStroke(ctx, '#F2C14E');
  if (o.full) { // Glitzern
    for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; ctx.fillStyle = `rgba(255,236,150,${1 - k})`; circle(ctx, cx - 10 + i * 10, -26 - k * 18, 2.2); ctx.fill(); }
  }
  return { top: -h - 12 - (tier > 1 ? 30 : 0) };
}

// ---------- Taverne: zweistöckiges Fachwerkhaus mit Krug-Schild, Fässern, Rauch ----------
function taverne(ctx, lvl, t, o) {
  const tier = tierOf(lvl), w = 80 + tier * 4, h1 = 30, h2 = 24 + tier * 4, h = h1 + h2;
  ink(ctx);
  // Schornstein
  const peak = -h - 30 - tier * 3;
  rr(ctx, w / 2 - 20, peak + 8, 11, 26, 2); fillStroke(ctx, '#9C948A'); smoke(ctx, t, w / 2 - 14.5, peak + 6); ink(ctx);
  // Erdgeschoss Stein (ab Stufe 3) oder Holz
  rr(ctx, -w / 2, -h1, w, h1, 2); fillStroke(ctx, tier >= 2 ? '#C9C1B4' : '#B88A60');
  if (tier >= 2) stones(ctx, -w / 2, -h1, w, h1, 8);
  // Obergeschoss Fachwerk, leicht überstehend
  rr(ctx, -w / 2 - 4, -h, w + 8, h2, 2); fillStroke(ctx, '#F4E7CF');
  ctx.strokeStyle = '#7A5640'; ctx.lineWidth = 3; ctx.beginPath();
  for (let x = -w / 2 + 4; x <= w / 2; x += w / 4) { ctx.moveTo(x, -h + 2); ctx.lineTo(x, -h1 - 2); }
  ctx.moveTo(-w / 2 - 2, -h1 - 1); ctx.lineTo(w / 2 + 2, -h1 - 1); ctx.stroke(); ink(ctx);
  for (let i = 0; i < 3; i++) glowWindow(ctx, t, -w / 2 + 10 + i * (w / 3), -h + 6, 12, 11, i);
  // Dach
  poly(ctx, [[-w / 2 - 12, -h + 3], [w / 2 + 12, -h + 3], [w / 2 - 6, peak + 14], [-w / 2 + 6, peak + 14]], tier === 3 ? '#5B6B8C' : '#C8553D');
  if (tier >= 2) { glowWindow(ctx, t, -8, peak + 18, 16, 10, 5); }
  if (tier === 3) { ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-w / 2 - 10, -h + 2); ctx.lineTo(-w / 2 + 6, peak + 14); ctx.lineTo(w / 2 - 6, peak + 14); ctx.lineTo(w / 2 + 10, -h + 2); ctx.stroke(); ink(ctx); flag(ctx, t, -w / 2 + 8, peak + 14, '#8ECAE6'); }
  // Tür + Fenster unten
  ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-9, -17); ctx.arc(0, -17, 9, Math.PI, 0); ctx.lineTo(9, 0); ctx.closePath(); fillStroke(ctx, o.busy ? '#F39237' : '#7A5640');
  glowWindow(ctx, t, -w / 2 + 8, -h1 + 8, 16, 12, 2); glowWindow(ctx, t, w / 2 - 24, -h1 + 8, 16, 12, 3);
  // Schild mit Krug
  ink(ctx, 2); ctx.beginPath(); ctx.moveTo(w / 2 + 4, -h1 - 6); ctx.lineTo(w / 2 + 20, -h1 - 6); ctx.stroke();
  ctx.save(); ctx.translate(w / 2 + 14, -h1 - 6); ctx.rotate(Math.sin(t * 1.5) * 0.08);
  ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-6, 4); ctx.moveTo(6, 0); ctx.lineTo(6, 4); ctx.stroke(); ink(ctx, 2);
  rr(ctx, -10, 4, 20, 16, 3); fillStroke(ctx, '#E9C99C');
  rr(ctx, -5, 8, 8, 9, 1.5); fillStroke(ctx, '#F2C14E'); ctx.beginPath(); ctx.arc(4, 12.5, 3, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.fillStyle = '#FFFBF0'; circle(ctx, -1, 8, 3); ctx.fill(); ctx.restore();
  // Fässer
  for (const bx of [-w / 2 - 10, -w / 2 + 2].slice(0, tier >= 2 ? 2 : 1)) {
    ink(ctx, 1.8); rr(ctx, bx - 6, -14, 12, 14, 4); fillStroke(ctx, '#B5835A');
    ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(bx - 6, -4); ctx.lineTo(bx + 6, -4); ctx.moveTo(bx - 6, -10); ctx.lineTo(bx + 6, -10); ctx.stroke(); ink(ctx);
  }
  return { top: peak };
}

// ---------- Tempel: weißer Bau mit Säulen, Giebel, Rundfenster; später Glockenturm und Goldkuppel ----------
function tempel(ctx, lvl, t, o) {
  const tier = tierOf(lvl), w = 64 + tier * 4, h = 34 + tier * 3;
  ink(ctx);
  let top;
  // Glockenturm / Kuppel hinten
  if (tier >= 2) {
    rr(ctx, -10, -h - 44, 20, 30, 2); fillStroke(ctx, '#F7F1E4');
    ctx.beginPath(); ctx.moveTo(-6, -h - 22); ctx.lineTo(-6, -h - 32); ctx.arc(0, -h - 32, 6, Math.PI, 0); ctx.lineTo(6, -h - 22); ctx.closePath(); fillStroke(ctx, '#3B2A2F');
    ctx.save(); ctx.translate(0, -h - 34); ctx.rotate(Math.sin(t * 2) * 0.25); ctx.beginPath(); ctx.moveTo(-4, 8); ctx.quadraticCurveTo(-4, 0, 0, 0); ctx.quadraticCurveTo(4, 0, 4, 8); ctx.closePath(); fillStroke(ctx, '#F2C14E'); ctx.restore();
    ctx.beginPath(); ctx.moveTo(-13, -h - 43); ctx.arc(0, -h - 43, 13, Math.PI, 0); ctx.closePath(); fillStroke(ctx, tier === 3 ? '#F2C14E' : '#8ECAE6');
    top = -h - 58;
    ink(ctx, 2); ctx.beginPath(); ctx.moveTo(0, -h - 56); ctx.lineTo(0, -h - 66); ctx.moveTo(-4, -h - 62); ctx.lineTo(4, -h - 62); ctx.stroke(); ink(ctx);
  }
  // Stufen
  rr(ctx, -w / 2 - 6, -5, w + 12, 5, 1.5); fillStroke(ctx, '#D9D2C4');
  rr(ctx, -w / 2 - 2, -9, w + 4, 5, 1.5); fillStroke(ctx, '#E8E2D5');
  // Wand + Säulen
  rr(ctx, -w / 2 + 4, -h - 9, w - 8, h, 2); fillStroke(ctx, '#F7F1E4');
  const cols = tier >= 2 ? 4 : 2;
  for (let i = 0; i < cols; i++) {
    const x = cols === 2 ? (i ? w / 2 - 12 : -w / 2 + 6) : -w / 2 + 6 + i * ((w - 18) / 3);
    rr(ctx, x, -h - 9, 7, h, 1.5); fillStroke(ctx, '#FFFBF0');
  }
  // Tor mit Licht
  const glow = o.freeHeal ? 0.55 + Math.sin(t * 3) * 0.2 : 0.25;
  ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(-9, -26); ctx.arc(0, -26, 9, Math.PI, 0); ctx.lineTo(9, -9); ctx.closePath(); fillStroke(ctx, `rgba(255,214,120,${0.5 + glow / 2})`);
  // Giebel
  const gy = -h - 9, peak = gy - 22 - tier * 2;
  poly(ctx, [[-w / 2 - 6, gy + 1], [w / 2 + 6, gy + 1], [0, peak]], '#FFFBF0');
  circle(ctx, 0, gy - 9, 5.5); fillStroke(ctx, tier === 3 ? '#F2C14E' : '#B8A1D9');
  if (o.freeHeal) { // Lichtstrahlen
    ctx.save(); ctx.globalAlpha = glow * 0.6; ctx.fillStyle = '#FFE7A0';
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.35; tri(ctx, 0, gy - 9, Math.cos(a - 0.06) * 34, gy - 9 + Math.sin(a - 0.06) * 34, Math.cos(a + 0.06) * 34, gy - 9 + Math.sin(a + 0.06) * 34); ctx.fill(); }
    ctx.restore(); ink(ctx);
  }
  return { top: top ?? peak };
}

// ---------- Kräuterhütte: runde Hütte mit Grasdach, Beete davor, dampfender Kessel ----------
function kraeuter(ctx, lvl, t, o) {
  const tier = tierOf(lvl), w = 52 + tier * 4, h = 26 + tier * 2;
  ink(ctx);
  // Beete links (mehr mit der Stufe)
  const rows = 1 + tier;
  for (let r = 0; r < rows; r++) {
    const y = -2 - r * 6, x0 = -w / 2 - 34;
    rr(ctx, x0, y - 4, 24, 5, 2); fillStroke(ctx, '#9C7A58');
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = r % 2 ? '#7FB069' : '#5E9C4A';
      ctx.save(); ctx.translate(x0 + 5 + k * 7, y - 4); ctx.rotate(Math.sin(t * 2 + k + r) * 0.12);
      ellipse(ctx, 0, -3, 2.4, 4); ctx.fill(); ctx.restore();
    }
    if (tier >= 2 && r === rows - 1) { ctx.fillStyle = '#B8A1D9'; circle(ctx, x0 + 12, y - 10, 2.2); ctx.fill(); }
  }
  // Hütte
  rr(ctx, -w / 2, -h, w, h, 6); fillStroke(ctx, tier === 3 ? '#F4E7CF' : '#D7B488');
  if (tier < 3) { ctx.save(); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(59,42,47,.35)'; ctx.beginPath(); for (let y = -h + 7; y < -2; y += 7) { ctx.moveTo(-w / 2 + 3, y); ctx.lineTo(w / 2 - 3, y); } ctx.stroke(); ctx.restore(); ink(ctx); }
  rr(ctx, -6, -18, 12, 18, 5); fillStroke(ctx, '#7A5640');
  circle(ctx, w / 2 - 13, -h + 11, 5.5); fillStroke(ctx, '#FFE7A0');
  // Grasdach als Kuppel
  const peak = -h - 26 - tier * 3;
  ctx.beginPath(); ctx.moveTo(-w / 2 - 9, -h + 4); ctx.quadraticCurveTo(-w / 2, peak, 0, peak); ctx.quadraticCurveTo(w / 2, peak, w / 2 + 9, -h + 4); ctx.closePath();
  fillStroke(ctx, tier === 1 ? '#C9A85C' : '#6E9F56');
  ctx.save(); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(59,42,47,.4)'; ctx.beginPath();
  for (let i = -2; i <= 2; i++) { ctx.moveTo(i * 9, -h + 2); ctx.quadraticCurveTo(i * 6, (peak - h) / 2, i * 3, peak + 3); } ctx.stroke(); ctx.restore(); ink(ctx);
  if (tier >= 2) { ctx.fillStyle = '#E07A5F'; circle(ctx, -10, peak + 8, 2.4); ctx.fill(); ctx.fillStyle = '#FBF3E0'; circle(ctx, 8, peak + 12, 2.4); ctx.fill(); ctx.fillStyle = '#F2C14E'; circle(ctx, 16, peak + 18, 2.4); ctx.fill(); }
  // Kräuterbündel an der Traufe
  for (const bx of [-w / 2 + 6, -w / 2 + 16]) { ink(ctx, 1.2); ctx.beginPath(); ctx.moveTo(bx, -h + 2); ctx.lineTo(bx, -h + 7); ctx.stroke(); ctx.fillStyle = '#5E9C4A'; tri(ctx, bx - 3, -h + 7, bx + 3, -h + 7, bx, -h + 15); ctx.fill(); ctx.stroke(); }
  ink(ctx);
  // Kessel rechts
  const kx = w / 2 + 16;
  ink(ctx, 2); ctx.beginPath(); ctx.moveTo(kx - 10, 0); ctx.lineTo(kx - 6, -6); ctx.moveTo(kx + 10, 0); ctx.lineTo(kx + 6, -6); ctx.stroke();
  ctx.fillStyle = '#F39237'; circle(ctx, kx, -3, 3 + Math.sin(t * 9) * 0.8); ctx.fill(); ink(ctx);
  ctx.beginPath(); ctx.arc(kx, -14, 10, 0, Math.PI); ctx.closePath(); fillStroke(ctx, '#4A4E57');
  ellipse(ctx, kx, -14, 10, 3); fillStroke(ctx, '#7FB069');
  for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; ctx.fillStyle = `rgba(200,240,190,${0.8 * (1 - k)})`; circle(ctx, kx + Math.sin(k * 5 + i) * 3, -18 - k * 22, 2.5 + k * 4); ctx.fill(); }
  return { top: peak };
}

// ---------- Schmiede: Steinhaus mit offener Werkstatt, Amboss, glühende Esse ----------
function schmiede(ctx, lvl, t, o) {
  const w = 66 + lvl * 4, h = 34 + lvl * 3;
  ink(ctx);
  // Esse-Schornstein mit Funken
  const peak = -h - 26;
  rr(ctx, -w / 2 + 6, peak - 6, 14, h + 26, 2); fillStroke(ctx, '#9C948A'); stones(ctx, -w / 2 + 6, peak - 6, 14, h + 26, 7);
  smoke(ctx, t, -w / 2 + 13, peak - 8, 3, 30); ink(ctx);
  for (let i = 0; i < 4; i++) { const k = (t * 1.3 + i / 4) % 1; ctx.fillStyle = `rgba(255,170,60,${1 - k})`; circle(ctx, -w / 2 + 13 + Math.sin(i * 7 + k * 4) * 6, peak - 8 - k * 18, 1.6); ctx.fill(); }
  // Haus
  rr(ctx, -w / 2 + 18, -h, w - 18, h, 2); fillStroke(ctx, '#C9C1B4'); stones(ctx, -w / 2 + 18, -h, w - 18, h, 8);
  poly(ctx, [[-w / 2 + 12, -h + 2], [w / 2 + 8, -h + 2], [w / 2 - 6, peak + 6], [-w / 2 + 24, peak + 6]], lvl >= 3 ? '#5B6B8C' : '#8A5A44');
  // offenes Tor mit Glut
  const fire = 0.75 + Math.sin(t * 7) * 0.15;
  rr(ctx, -w / 2 + 26, -26, 26, 26, 3); fillStroke(ctx, '#3B2A2F');
  ctx.fillStyle = `rgba(243,146,55,${fire})`; rr(ctx, -w / 2 + 30, -12, 18, 10, 3); ctx.fill();
  ctx.fillStyle = `rgba(255,214,120,${fire})`; circle(ctx, -w / 2 + 39, -9, 4); ctx.fill(); ink(ctx);
  glowWindow(ctx, t, w / 2 - 20, -h + 8, 12, 11, 4);
  // Amboss davor
  const ax = w / 2 + 10;
  rr(ctx, ax - 5, -9, 10, 9, 1); fillStroke(ctx, '#4A4E57');
  ctx.beginPath(); ctx.moveTo(ax - 12, -15); ctx.lineTo(ax + 10, -15); ctx.lineTo(ax + 6, -9); ctx.lineTo(ax - 7, -9); ctx.closePath(); fillStroke(ctx, '#6B7280');
  // Hammer schlägt
  const hit = Math.max(0, Math.sin(t * 4));
  ctx.save(); ctx.translate(ax + 2, -15); ctx.rotate(-0.9 * hit);
  ink(ctx, 2); ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(10, -14); ctx.stroke(); rr(ctx, 6, -20, 9, 6, 1.5); fillStroke(ctx, '#4A4E57'); ctx.restore(); ink(ctx);
  if (hit < 0.1) { ctx.fillStyle = '#FFD36E'; for (let i = 0; i < 3; i++) { circle(ctx, ax - 2 + i * 4, -19 - i % 2 * 3, 1.4); ctx.fill(); } }
  if (lvl >= 3) flag(ctx, t, w / 2 - 6, peak + 6, '#F2C14E');
  return { top: peak - 10 };
}

// ---------- Magierturm: schlanker Turm mit Spitzdach, Sternen, schwebendem Kristall ----------
function turm(ctx, lvl, t, o) {
  const w = 30 + lvl * 3, h = 52 + lvl * 6;
  ink(ctx);
  ctx.beginPath(); ctx.moveTo(-w / 2 - 4, 0); ctx.lineTo(-w / 2 + 2, -h); ctx.lineTo(w / 2 - 2, -h); ctx.lineTo(w / 2 + 4, 0); ctx.closePath(); fillStroke(ctx, '#D9D2E6');
  stones(ctx, -w / 2, -h, w, h, 10);
  ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-8, -14); ctx.arc(0, -14, 8, Math.PI, 0); ctx.lineTo(8, 0); ctx.closePath(); fillStroke(ctx, '#5B4A7A');
  for (let i = 0; i < 2; i++) { const glow = 0.6 + Math.sin(t * 2 + i) * 0.3; ctx.fillStyle = `rgba(184,161,217,${glow})`; rr(ctx, -4, -h + 12 + i * 22, 8, 12, 4); ctx.fill(); ctx.stroke(); }
  // Balkon
  rr(ctx, -w / 2 - 6, -h + 2, w + 12, 6, 2); fillStroke(ctx, '#B9B2A6');
  // Spitzdach
  const peak = -h - 32 - lvl * 3;
  poly(ctx, [[-w / 2 - 8, -h + 2], [w / 2 + 8, -h + 2], [3, peak]], '#5B4A7A');
  ctx.fillStyle = '#F2C14E';
  for (const [sx, sy] of [[-6, -h - 10], [5, -h - 22], [-1, -h - 32]]) { circle(ctx, sx, sy, 1.8); ctx.fill(); }
  // Kristall über der Spitze
  const fy = peak - 10 + Math.sin(t * 2) * 3;
  ctx.save(); ctx.translate(3, fy); ctx.rotate(t * 0.6);
  poly(ctx, [[0, -7], [5, 0], [0, 7], [-5, 0]], lvl >= 3 ? '#F2C14E' : '#8ECAE6'); ctx.restore();
  for (let i = 0; i < 3; i++) { const a = t * 1.5 + i * 2.1; ctx.fillStyle = 'rgba(184,161,217,.8)'; circle(ctx, 3 + Math.cos(a) * 12, fy + Math.sin(a) * 5, 1.6); ctx.fill(); }
  return { top: fy - 10 };
}

// ---------- Leerer Bauplatz: Erde, Pflöcke mit Seil, Bretter ----------
function plot(ctx, lvl, t, o) {
  ink(ctx, 1.6);
  ellipse(ctx, 0, -6, 46, 13); fillStroke(ctx, o.locked ? '#B6C99F' : '#D9BE8C');
  ctx.save(); ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(59,42,47,.5)'; ellipse(ctx, 0, -6, 38, 9); ctx.stroke(); ctx.restore(); ink(ctx, 1.6);
  if (!o.locked) {
    // Bretterstapel
    for (let i = 0; i < 3; i++) { rr(ctx, 8 - i * 2, -10 - i * 4, 26, 4, 1); fillStroke(ctx, '#C99A6B'); }
  }
  // Schild
  ink(ctx, 2); ctx.beginPath(); ctx.moveTo(-18, -4); ctx.lineTo(-18, -30); ctx.stroke();
  rr(ctx, -32, -44, 28, 18, 3); fillStroke(ctx, '#E9C99C');
  ctx.fillStyle = INK; ctx.font = '900 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(o.locked ? '🔒' : '?', -18, -34);
  if (o.ready) { const k = 0.5 + Math.sin(t * 3) * 0.5; ctx.fillStyle = `rgba(255,236,150,${0.6 * k})`; circle(ctx, -18, -35, 16); ctx.fill(); }
  ink(ctx);
  return { top: -46 };
}

const DRAW = { truhe, taverne, tempel, kraeuter, schmiede, turm, plot };
// Ein Gebäude zeichnen, Boden-Mitte bei (x, y), Größe s. Gibt die Oberkante (in Bildpunkten) zurück.
export function drawBuilding(ctx, k, lvl, x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(59,42,47,.18)'; ellipse(ctx, 0, 1, 54, 7); ctx.fill();
  const r = DRAW[k](ctx, lvl, t, o);
  ctx.restore();
  return y + r.top * s;
}

// Hintergrund: Himmel, Hügel, Wiese, Wege zwischen den Gebäuden
export function drawVillageGround(ctx, W, H, t, epoch = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.4);
  g.addColorStop(0, '#CDE7F0'); g.addColorStop(1, '#FCF1DA');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 3; i++) {
    const cx = ((t * (5 + i * 3) + i * 150) % (W + 160)) - 80, cy = 22 + i * 18;
    for (const [dx, dy, r] of [[0, 0, 12], [14, -5, 15], [29, 0, 11]]) { circle(ctx, cx + dx, cy + dy, r); ctx.fill(); }
  }
  const hz = H * HORIZON;
  ctx.fillStyle = '#BFDDB0'; ctx.beginPath(); ctx.moveTo(0, hz + 20);
  for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, hz - H * 0.07 + Math.sin(x / 70 + 1) * 10 + Math.sin(x / 23) * 3);
  ctx.lineTo(W, hz + 20); ctx.closePath(); ctx.fill();
  if (epoch >= 2) keep(ctx, W * 0.5, hz - H * 0.03, Math.min(1.2, W / 330), t);
  ctx.fillStyle = '#9CC983'; ctx.fillRect(0, hz, W, H);
  ink(ctx, 2); ctx.beginPath(); ctx.moveTo(0, hz); ctx.lineTo(W, hz); ctx.stroke();
  wall(ctx, W, hz, epoch, t);
  // Wege
  ctx.strokeStyle = '#E3C99B'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(14, W * 0.05);
  ctx.beginPath(); ctx.moveTo(W * 0.5, H + 10); ctx.lineTo(W * 0.5, hz + 4);
  for (const y of [0.435, 0.665, 0.905]) { ctx.moveTo(W * 0.27, H * y); ctx.quadraticCurveTo(W * 0.5, H * (y - 0.04), W * 0.73, H * y); }
  ctx.stroke();
  // Brunnen in der Mitte
  const fx = W * 0.5, fy = H * 0.545, s = Math.min(1.1, W / 360);
  ctx.save(); ctx.translate(fx, fy); ctx.scale(s, s); ink(ctx, 2);
  ellipse(ctx, 0, 0, 20, 7); fillStroke(ctx, '#B9B2A6'); ellipse(ctx, 0, -2, 15, 4); ctx.fillStyle = '#8ECAE6'; ctx.fill();
  rr(ctx, -3, -20, 6, 18, 2); fillStroke(ctx, '#B9B2A6');
  for (let i = 0; i < 4; i++) { const k = (t * 1.2 + i / 4) % 1; ctx.fillStyle = `rgba(142,202,230,${1 - k})`; circle(ctx, (i % 2 ? 1 : -1) * k * 10, -20 + k * k * 18 - k * 6, 1.8); ctx.fill(); }
  ctx.restore();
  // Blümchen
  for (let i = 0; i < 26; i++) {
    const x = (i * 53.7) % W, y = hz + 8 + ((i * 97.3) % (H - hz - 10));
    ctx.fillStyle = i % 3 ? 'rgba(59,42,47,.13)' : (i % 2 ? '#FBF3E0' : '#F2C14E');
    circle(ctx, x, y, i % 3 ? 1.6 : 2.2); ctx.fill();
  }
  ctx.lineCap = 'round'; ctx.strokeStyle = INK;
}

// Grenze am Horizont: Dorf = Holzzaun, Stadt = Steinmauer mit Tor, Burg = hohe Mauer mit Türmen
function wall(ctx, W, hz, epoch, t) {
  ink(ctx, 1.6);
  if (epoch === 0) {
    ctx.strokeStyle = '#8A6A4E'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, hz - 8); ctx.lineTo(W * 0.44, hz - 8); ctx.moveTo(W * 0.56, hz - 8); ctx.lineTo(W, hz - 8); ctx.stroke(); ink(ctx, 1.6);
    for (let x = 6; x < W; x += 22) { if (Math.abs(x - W / 2) < W * 0.06) continue; rr(ctx, x - 2.5, hz - 15, 5, 15, 1.5); fillStroke(ctx, '#B5835A'); }
    return;
  }
  const hgt = epoch === 1 ? 16 : 26, gw = epoch === 1 ? 34 : 42;
  for (const [x0, x1] of [[-4, W / 2 - gw / 2], [W / 2 + gw / 2, W + 4]]) {
    ctx.beginPath(); ctx.rect(x0, hz - hgt, x1 - x0, hgt); fillStroke(ctx, '#C9C1B4'); stones(ctx, x0, hz - hgt, x1 - x0, hgt, 8);
    for (let x = x0 + 4; x < x1 - 8; x += 14) { rr(ctx, x, hz - hgt - 6, 8, 7, 1); fillStroke(ctx, '#C9C1B4'); }
  }
  // Tor
  const gh = hgt + 14;
  rr(ctx, W / 2 - gw / 2, hz - gh, gw, gh, 2); fillStroke(ctx, '#B9B2A6');
  ctx.beginPath(); ctx.moveTo(W / 2 - 9, hz); ctx.lineTo(W / 2 - 9, hz - gh + 14); ctx.arc(W / 2, hz - gh + 14, 9, Math.PI, 0); ctx.lineTo(W / 2 + 9, hz); ctx.closePath(); fillStroke(ctx, '#7A5640');
  if (epoch >= 2) {
    for (const tx of [W * 0.1, W * 0.9]) {
      rr(ctx, tx - 13, hz - 48, 26, 48, 2); fillStroke(ctx, '#C9C1B4'); stones(ctx, tx - 13, hz - 48, 26, 48, 8);
      poly(ctx, [[tx - 17, hz - 47], [tx + 17, hz - 47], [tx, hz - 74]], '#5B6B8C');
      flag(ctx, t + tx, tx, hz - 73, '#E07A5F');
      rr(ctx, tx - 3, hz - 36, 6, 10, 3); fillStroke(ctx, '#3B2A2F');
    }
    flag(ctx, t, W / 2, hz - gh, '#F2C14E');
  }
}
// Burgfried hinten auf dem Hügel
function keep(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ink(ctx, 1.6);
  rr(ctx, -28, -40, 56, 40, 2); fillStroke(ctx, '#B9B2A6'); stones(ctx, -28, -40, 56, 40, 9);
  for (let i = 0; i < 4; i++) { rr(ctx, -28 + i * 15, -47, 10, 8, 1); fillStroke(ctx, '#B9B2A6'); }
  for (const tx of [-34, 34]) { rr(ctx, tx - 9, -58, 18, 58, 2); fillStroke(ctx, '#C9C1B4'); poly(ctx, [[tx - 12, -57], [tx + 12, -57], [tx, -78]], '#5B6B8C'); }
  flag(ctx, t, 34, -77, '#8ECAE6');
  ctx.restore(); ink(ctx);
}
