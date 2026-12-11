// Gezeichnete Ereignis-Szenen (statt „?“): ein Gegenstand oder eine Figur, wo sonst die Gegner stehen.
// drawProp(ctx, kind, x, G, t, o) – o.used: Ereignis ist entschieden, o.react: 1 → 0 nach der Wahl, o.good: gut/schlecht
import { INK, drawEnemy, groundShadow, artShadowW } from './sprites.js';
import { propArt, drawArt } from './art.js';

const TAU = Math.PI * 2;
function shape(ctx, fill, path, lw = 2.5) {
  ctx.fillStyle = fill; ctx.strokeStyle = INK; ctx.lineWidth = lw;
  ctx.beginPath(); path(); ctx.fill(); ctx.stroke();
}
const rr = (ctx, x, y, w, h, r) => () => ctx.roundRect(x, y, w, h, r);
const ell = (ctx, x, y, rx, ry) => () => ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
function shadow(ctx, w) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 2, w, 6, 0, 0, TAU); ctx.fill(); }
function glow(ctx, x, y, r, color, a = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace('A', String(a))); g.addColorStop(1, color.replace('A', '0'));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
function zzz(ctx, x, y, t) {
  ctx.font = '800 14px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#FBF3E0';
  for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; ctx.globalAlpha = 1 - k; ctx.fillText('z', x + k * 18, y - k * 30); }
  ctx.globalAlpha = 1;
}

const PROPS = {
  wand(ctx, t) {
    shape(ctx, '#7B6E66', rr(ctx, -46, -96, 92, 96, 8));
    ctx.strokeStyle = '#F2E6C9'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-14, -66, 14, 0, TAU); ctx.moveTo(-14, -52); ctx.lineTo(-14, -30); ctx.moveTo(-28, -44); ctx.lineTo(0, -44);
    ctx.moveTo(-14, -30); ctx.lineTo(-24, -16); ctx.moveTo(-14, -30); ctx.lineTo(-4, -16); ctx.moveTo(14, -80); ctx.lineTo(30, -60); ctx.lineTo(16, -56); ctx.stroke();
    shape(ctx, '#8A5A3B', rr(ctx, 6, -24, 34, 24, 3));
  },
  gefesselt(ctx, t, o) {
    drawEnemy(ctx, 'goblin', 0, 0, { t, scale: 0.95, shake: o.used ? 0 : 0.15 });
    if (!o.used || !o.good) { ctx.strokeStyle = '#C9A26B'; ctx.lineWidth = 3;
      for (const y of [-22, -34, -46]) { ctx.beginPath(); ctx.ellipse(0, y, 17, 4, 0, 0, TAU); ctx.stroke(); } }
  },
  pilze(ctx, t) {
    [[-30, 18, 0.8], [0, 28, 1.2], [28, 14, 0.7], [-10, 10, 0.5]].forEach(([x, h, s], i) => {
      glow(ctx, x, -h, 26 * s, 'rgba(120,200,255,A)', 0.35 + Math.sin(t * 2 + i) * 0.15);
      shape(ctx, '#EDE3CF', rr(ctx, x - 4 * s, -h, 8 * s, h, 3));
      shape(ctx, '#5FA8E0', () => ctx.ellipse(x, -h, 16 * s, 10 * s, 0, Math.PI, 0));
    });
  },
  lore(ctx, t) {
    ctx.strokeStyle = '#6B5547'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-60, -2); ctx.lineTo(60, -2); ctx.stroke();
    shape(ctx, '#8C8F99', () => { ctx.moveTo(-34, -46); ctx.lineTo(34, -46); ctx.lineTo(28, -10); ctx.lineTo(-28, -10); ctx.closePath(); });
    for (const x of [-18, 18]) shape(ctx, '#4A4550', ell(ctx, x, -8, 7, 7));
    [[-16, -54], [2, -58], [18, -52]].forEach(([x, y]) => shape(ctx, '#C9A26B', ell(ctx, x, y, 11, 9)));
  },
  wuerfel(ctx, t, o) {
    drawEnemy(ctx, 'goblin', -38, 0, { t, scale: 0.75 }); drawEnemy(ctx, 'goblin', 40, 0, { t: t + 1, scale: 0.75 });
    shape(ctx, '#8A5A3B', rr(ctx, -18, -22, 36, 22, 3));
    const j = o.used ? 0 : Math.abs(Math.sin(t * 4)) * 10;
    shape(ctx, '#FBF3E0', rr(ctx, -10, -34 - j, 10, 10, 2), 2); shape(ctx, '#FBF3E0', rr(ctx, 3, -33 - j * 0.6, 10, 10, 2), 2);
    ctx.fillStyle = '#F2C14E'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-12 + i * 8, -23, 3, 0, TAU); ctx.fill(); }
  },
  wasser(ctx, t) {
    shape(ctx, '#4E9BC9', ell(ctx, 0, -6, 52, 12));
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) { const k = (t * 0.7 + i / 2) % 1; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(8, -6, 6 + k * 30, 2 + k * 7, 0, 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = 1;
    shape(ctx, '#7FB069', ell(ctx, -48, -8, 12, 7)); shape(ctx, '#7FB069', ell(ctx, 46, -6, 10, 6));
  },
  schrein(ctx, t, o) {
    glow(ctx, 0, -78, 40, 'rgba(255,220,120,A)', o.used ? 0.2 : 0.5 + Math.sin(t * 3) * 0.15);
    shape(ctx, '#9C958C', rr(ctx, -30, -40, 60, 40, 4)); shape(ctx, '#B5AEA4', rr(ctx, -38, -48, 76, 10, 4));
    shape(ctx, '#7FB069', ell(ctx, -22, -46, 10, 4), 1.5);
    shape(ctx, '#C9A26B', () => ctx.ellipse(0, -48, 12, 6, 0, 0, Math.PI));
    const fl = 1 + Math.sin(t * 9) * 0.15;
    shape(ctx, '#F2C14E', ell(ctx, 0, -66, 6 * fl, 10 * fl), 1.5);
  },
  bruecke(ctx, t) {
    ctx.fillStyle = '#2A2230'; ctx.fillRect(-56, -4, 112, 10);
    const sag = (x) => -14 + Math.cos((x / 60) * Math.PI / 2) * 10 + Math.sin(t * 2) * 1.5;
    ctx.strokeStyle = '#C9A26B'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-60, -44); ctx.quadraticCurveTo(0, -24 + Math.sin(t * 2) * 2, 60, -44); ctx.stroke();
    for (let x = -54; x <= 54; x += 12) if (x !== -6 && x !== 18) shape(ctx, '#8A5A3B', rr(ctx, x - 5, sag(x) - 3, 10, 6, 1), 1.5);
    for (const x of [-60, 60]) shape(ctx, '#6B4F3A', rr(ctx, x - 4, -50, 8, 50, 2));
  },
  grabstein(ctx, t, o) {
    shape(ctx, '#7FB069', ell(ctx, 0, -2, 40, 7));
    shape(ctx, '#A39E98', () => { ctx.moveTo(-26, 0); ctx.lineTo(-26, -54); ctx.arc(0, -54, 26, Math.PI, 0); ctx.lineTo(26, 0); ctx.closePath(); });
    ctx.fillStyle = INK; const talk = o.used ? 0.3 : Math.abs(Math.sin(t * 5));
    ctx.beginPath(); ctx.arc(-9, -50, 3, 0, TAU); ctx.arc(9, -50, 3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -36, 7, 2 + talk * 4, 0, 0, TAU); ctx.fill();
  },
  gruft(ctx, t) {
    shape(ctx, '#8C857C', () => { ctx.moveTo(-46, 0); ctx.lineTo(-46, -70); ctx.lineTo(0, -98); ctx.lineTo(46, -70); ctx.lineTo(46, 0); ctx.closePath(); });
    shape(ctx, '#2A2230', rr(ctx, -20, -64, 40, 64, 3));
    shape(ctx, '#6E675F', rr(ctx, -20, -64, 30, 64, 3));
    ctx.fillStyle = `rgba(242,193,78,${0.5 + Math.sin(t * 4) * 0.4})`; ctx.beginPath(); ctx.arc(15, -18, 3, 0, TAU); ctx.fill();
  },
  nebel(ctx, t) {
    for (let i = 0; i < 6; i++) {
      const x = Math.sin(t * 0.5 + i * 1.7) * 50, y = -20 - (i % 3) * 26;
      ctx.fillStyle = 'rgba(230,235,245,.35)'; ctx.beginPath(); ctx.ellipse(x, y, 46, 18, 0, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#F2E6C9'; ctx.beginPath(); ctx.arc(-10 + Math.sin(t) * 6, -54, 2.5, 0, TAU); ctx.arc(-2 + Math.sin(t) * 6, -54, 2.5, 0, TAU); ctx.fill();
  },
  geist(ctx, t, o) {
    shape(ctx, '#A39E98', rr(ctx, 12, -40, 26, 40, 10));
    const y = -64 + Math.sin(t * 2) * 6; ctx.globalAlpha = o.used && o.good ? 0.35 : 0.85;
    shape(ctx, '#E8EEF7', () => { ctx.arc(-14, y, 18, Math.PI, 0); ctx.lineTo(4, y + 26); for (let i = 0; i < 4; i++) ctx.lineTo(4 - (i + 0.5) * 9, y + 20 + (i % 2) * 6); ctx.lineTo(-32, y + 26); ctx.closePath(); });
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-20, y - 2, 2.5, 0, TAU); ctx.arc(-8, y - 2, 2.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8EC5E8'; ctx.beginPath(); ctx.arc(-20, y + 4 + ((t * 20) % 8), 2, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  },
  irrlicht(ctx, t) { drawEnemy(ctx, 'irrlicht', Math.sin(t * 1.3) * 16, -10 + Math.sin(t * 2.2) * 8, { t, scale: 0.9 }); },
  schaufel(ctx, t) {
    shape(ctx, '#7A5A44', () => ctx.ellipse(-8, 0, 40, 26, 0, Math.PI, 0));
    ctx.save(); ctx.translate(30, -10); ctx.rotate(0.2 + Math.sin(t * 2) * 0.03);
    shape(ctx, '#8A5A3B', rr(ctx, -3, -70, 6, 60, 2)); shape(ctx, '#A9B0B8', rr(ctx, -10, -14, 20, 22, 6)); ctx.restore();
    shape(ctx, '#C9A26B', rr(ctx, -52, -64, 8, 40, 2)); shape(ctx, '#C9A26B', rr(ctx, -60, -54, 24, 7, 2));
  },
  schlaefer(ctx, t, o) {
    ctx.save(); ctx.rotate(-Math.PI / 2 * 0.92); drawEnemy(ctx, 'orkRaufbold', 4, -10, { t: 0, scale: 0.9 }); ctx.restore();
    if (!(o.used && !o.good)) zzz(ctx, -20, -40, t);
    shape(ctx, '#F2E6C9', () => { ctx.moveTo(30, -4); ctx.lineTo(54, -8); ctx.lineTo(56, 0); ctx.lineTo(32, 2); ctx.closePath(); }, 2);
  },
  sturm(ctx, t) {
    for (let i = 0; i < 7; i++) {
      const y = -10 - i * 14, w = 18 + i * 7, a = t * (3 + i * 0.3);
      ctx.strokeStyle = `rgba(190,150,100,${0.35 + i * 0.05})`; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(Math.sin(a) * 6, y, w, 6, 0, a, a + 4.5); ctx.stroke();
    }
  },
  wagen(ctx, t) {
    ctx.save(); ctx.rotate(0.12);
    shape(ctx, '#A8734D', rr(ctx, -46, -46, 84, 30, 4));
    shape(ctx, '#EDE3CF', () => { ctx.moveTo(-44, -46); ctx.quadraticCurveTo(-4, -96, 36, -46); ctx.closePath(); });
    shape(ctx, '#6B4F3A', ell(ctx, -26, -12, 12, 12)); ctx.restore();
    ctx.save(); ctx.translate(40, -4); ctx.rotate(1.3); shape(ctx, '#6B4F3A', ell(ctx, 0, 0, 12, 12)); ctx.restore();
  },
  nest(ctx, t, o) {
    shape(ctx, '#8C7A66', () => { ctx.moveTo(-26, 0); ctx.lineTo(-18, -96); ctx.lineTo(20, -96); ctx.lineTo(28, 0); ctx.closePath(); });
    shape(ctx, '#8A6A4A', () => ctx.ellipse(0, -96, 28, 10, 0, 0, Math.PI));
    if (!o.used) { ctx.fillStyle = `rgba(255,240,170,${0.6 + Math.sin(t * 5) * 0.4})`; ctx.beginPath(); ctx.arc(8, -98, 4, 0, TAU); ctx.fill(); }
    const ax = Math.cos(t * 0.8) * 60, ay = -140 + Math.sin(t * 1.6) * 10, wing = Math.sin(t * 8) * 6;
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ax - 14, ay - wing); ctx.lineTo(ax, ay); ctx.lineTo(ax + 14, ay - wing); ctx.stroke();
  },
  trommel(ctx, t, o) {
    const hit = o.used ? 0 : Math.max(0, Math.sin(t * 6)) * 3;
    shape(ctx, '#A8734D', rr(ctx, -34, -70, 68, 70, 10));
    ctx.strokeStyle = '#6B4F3A'; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 5; i++) { ctx.moveTo(-34 + i * 17, -70); ctx.lineTo(-26 + i * 17, 0); } ctx.stroke();
    shape(ctx, '#EDE3CF', ell(ctx, 0, -70 + hit, 34, 9));
    ctx.fillStyle = '#B5443A'; ctx.fillRect(-6, -40, 12, 12);
  },
  kristall(ctx, t) {
    [[-30, 50, -0.2], [0, 80, 0], [26, 58, 0.25], [44, 30, 0.4]].forEach(([x, hh, r], i) => {
      ctx.save(); ctx.translate(x, 0); ctx.rotate(r);
      shape(ctx, i % 2 ? '#BFE6F5' : '#9FD4EC', () => { ctx.moveTo(-9, 0); ctx.lineTo(-9, -hh + 12); ctx.lineTo(0, -hh); ctx.lineTo(9, -hh + 12); ctx.lineTo(9, 0); ctx.closePath(); });
      ctx.restore();
    });
    ctx.fillStyle = `rgba(255,255,255,${0.5 + Math.sin(t * 4) * 0.5})`; ctx.beginPath(); ctx.arc(-2, -70, 2.5, 0, TAU); ctx.fill();
  },
  quelle(ctx, t) {
    shape(ctx, '#EEF4F8', ell(ctx, 0, -4, 58, 14));
    shape(ctx, '#6FC1C9', ell(ctx, 0, -6, 46, 10));
    for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i / 4) % 1; ctx.fillStyle = `rgba(255,255,255,${0.4 * (1 - k)})`; ctx.beginPath(); ctx.ellipse(-24 + i * 16, -14 - k * 60, 8 + k * 10, 6 + k * 6, 0, 0, TAU); ctx.fill(); }
    for (const x of [44, 52]) shape(ctx, '#D9473F', ell(ctx, x, -16, 4, 4), 1.5);
  },
  spalte(ctx, t) {
    ctx.fillStyle = '#1E2A38'; ctx.beginPath(); ctx.moveTo(-30, 4); ctx.lineTo(-20, -6); ctx.lineTo(24, -6); ctx.lineTo(34, 4); ctx.closePath(); ctx.fill();
    shape(ctx, '#F4F8FB', () => { ctx.moveTo(-40, -6); ctx.quadraticCurveTo(2, -26, 44, -6); ctx.quadraticCurveTo(2, -14, -40, -6); });
  },
  schneemann(ctx, t, o) {
    shape(ctx, '#F4F8FB', ell(ctx, 0, -20, 24, 20)); shape(ctx, '#F4F8FB', ell(ctx, 0, -54, 17, 16));
    ctx.fillStyle = INK; const blink = !o.used && (t % 3) < 0.15;
    if (blink) { ctx.fillRect(-9, -58, 6, 2); ctx.fillRect(3, -58, 6, 2); } else { ctx.beginPath(); ctx.arc(-6, -58, 2.5, 0, TAU); ctx.arc(6, -58, 2.5, 0, TAU); ctx.fill(); }
    shape(ctx, '#F39237', () => { ctx.moveTo(0, -53); ctx.lineTo(-14, -50); ctx.lineTo(0, -49); ctx.closePath(); }, 1.5);
    shape(ctx, '#B5443A', () => ctx.ellipse(0, -68, 16, 12, 0, Math.PI, 0)); shape(ctx, '#FBF3E0', ell(ctx, 0, -82, 4, 4), 1.5);
  },
  eisloch(ctx, t) {
    shape(ctx, '#DCEBF3', ell(ctx, 0, -4, 60, 12)); shape(ctx, '#2F5B7A', ell(ctx, 0, -4, 22, 6), 2);
    ctx.strokeStyle = '#8A5A3B'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(40, -2); ctx.lineTo(10, -70); ctx.stroke();
    ctx.strokeStyle = '#FBF3E0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(10, -70); ctx.lineTo(4, -6 + Math.sin(t * 3) * 2); ctx.stroke();
  },
  hang(ctx, t) {
    shape(ctx, '#9AA6B2', () => { ctx.moveTo(-60, 0); ctx.lineTo(-10, -120); ctx.lineTo(60, 0); ctx.closePath(); });
    shape(ctx, '#F4F8FB', () => { ctx.moveTo(-30, -70); ctx.quadraticCurveTo(-10, -130 + Math.sin(t * 2) * 2, 30, -66); ctx.quadraticCurveTo(0, -80, -30, -70); });
    ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 3; i++) { const k = (t + i / 3) % 1; ctx.beginPath(); ctx.arc(10 + i * 6, -70 + k * 60, 2, 0, TAU); ctx.fill(); }
  },
  lava(ctx, t) {
    const g = ctx.createLinearGradient(-60, 0, 60, 0); const s = (t * 0.3) % 1;
    g.addColorStop(0, '#D9473F'); g.addColorStop(s, '#F2C14E'); g.addColorStop(1, '#F39237');
    shape(ctx, g, ell(ctx, 0, -4, 62, 12));
    for (const x of [-30, 0, 30]) shape(ctx, '#3B3236', ell(ctx, x, -8, 9, 5), 2);
  },
  esse(ctx, t) {
    shape(ctx, '#7B6E66', rr(ctx, -50, -80, 50, 80, 6));
    glow(ctx, -25, -30, 30, 'rgba(243,146,55,A)', 0.5 + Math.sin(t * 5) * 0.2);
    shape(ctx, '#F39237', rr(ctx, -40, -40, 30, 20, 4), 2);
    shape(ctx, '#4A4550', () => { ctx.moveTo(14, -30); ctx.lineTo(54, -30); ctx.lineTo(46, -20); ctx.lineTo(22, -20); ctx.closePath(); });
    shape(ctx, '#4A4550', rr(ctx, 28, -20, 12, 20, 2));
  },
  asche(ctx, t) {
    ctx.fillStyle = 'rgba(120,110,110,.6)';
    for (let i = 0; i < 26; i++) { const k = (t * 0.25 + i * 0.137) % 1; ctx.beginPath(); ctx.arc(((i * 37) % 120) - 60 + Math.sin(t + i) * 6, -150 + k * 150, 1.8, 0, TAU); ctx.fill(); }
    shape(ctx, '#5A5054', () => { ctx.moveTo(-50, 0); ctx.lineTo(-30, -30); ctx.lineTo(-6, -22); ctx.lineTo(10, 0); ctx.closePath(); });
  },
  salamander(ctx, t) {
    shape(ctx, '#5A5054', rr(ctx, -30, -20, 60, 20, 8));
    drawEnemy(ctx, 'glutsalamander', 0, -18, { t, scale: 0.55 });
  },
  spiegel(ctx, t) {
    shape(ctx, '#2A2230', rr(ctx, -34, -110, 68, 110, 30));
    glow(ctx, 0, -60, 30, 'rgba(243,146,55,A)', 0.35 + Math.sin(t * 1.5) * 0.2);
    ctx.fillStyle = 'rgba(242,193,78,.9)'; ctx.beginPath(); ctx.arc(-8, -66, 3, 0, TAU); ctx.arc(8, -66, 3, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.6;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(0, -55, 46, -2.6 + i * 0.25, -2.5 + i * 0.25); ctx.stroke(); }
    ctx.globalAlpha = 1;
  },
  geysir(ctx, t) {
    shape(ctx, '#8C7A66', ell(ctx, 0, -4, 30, 8));
    const k = (t * 0.6) % 1, burst = k < 0.35 ? Math.sin(k / 0.35 * Math.PI) : 0;
    for (let i = 0; i < 6; i++) { const y = -10 - i * 18 * (0.3 + burst); ctx.fillStyle = `rgba(255,255,255,${0.25 + burst * 0.4})`; ctx.beginPath(); ctx.ellipse(Math.sin(t * 3 + i) * 4, y, 10 + i * 3, 8 + i * 2, 0, 0, TAU); ctx.fill(); }
  },
};

export function drawProp(ctx, kind, x, G, t, o = {}) {
  const f = PROPS[kind];
  ctx.save();
  // Reaktion auf die Wahl: gut = kurzes Hüpfen, schlecht = Wackeln
  const k = o.react || 0;
  const dx = !o.good && k ? Math.sin(t * 50) * 5 * k : 0, dy = o.good && k ? -Math.abs(Math.sin(k * Math.PI)) * 10 : 0;
  ctx.translate(x + dx, G + dy);
  // KI-Bild (Sammelblatt „dinge-…“), falls vorhanden
  const art = propArt(kind);
  if (art) { groundShadow(ctx, 0, 0, artShadowW(art, 24, kind)); if (o.used && !k) ctx.globalAlpha = 0.85; drawArt(ctx, art, kind, 0, 0, { t, breathe: false }); ctx.restore(); return; }
  if (!f) { ctx.font = '44px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('❓', 0, -40); ctx.restore(); return; }
  shadow(ctx, 50);
  if (o.used && !k) ctx.globalAlpha = 0.85;
  f(ctx, t, o);
  ctx.restore();
}
