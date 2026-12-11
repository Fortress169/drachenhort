// Gezeichnete Ereignis-Szenen (statt „?“): ein Gegenstand oder eine Figur, wo sonst die Gegner stehen.
// drawProp(ctx, kind, x, G, t, o) – o.used: Ereignis ist entschieden, o.react: 1 → 0 nach der Wahl, o.good: gut/schlecht
import { INK, drawEnemy, groundShadow, artShadowW } from './sprites.js';
import { propArt, drawArt } from './art.js';

const TAU = Math.PI * 2;
function shape(ctx, fill, path, lw = 2.5) {
  ctx.fillStyle = fill; ctx.strokeStyle = INK; ctx.lineWidth = lw;
  ctx.beginPath(); path(); ctx.fill(); ctx.stroke();
}
const ell = (ctx, x, y, rx, ry) => () => ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
function shadow(ctx, w) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 2, w, 6, 0, 0, TAU); ctx.fill(); }

const PROPS = {
  // Nur noch Wetter und Gelände; alle anderen Dinge kommen aus den KI-Bildern („dinge-…“)
  nebel(ctx, t) {
    for (let i = 0; i < 6; i++) {
      const x = Math.sin(t * 0.5 + i * 1.7) * 50, y = -20 - (i % 3) * 26;
      ctx.fillStyle = 'rgba(230,235,245,.35)'; ctx.beginPath(); ctx.ellipse(x, y, 46, 18, 0, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#F2E6C9'; ctx.beginPath(); ctx.arc(-10 + Math.sin(t) * 6, -54, 2.5, 0, TAU); ctx.arc(-2 + Math.sin(t) * 6, -54, 2.5, 0, TAU); ctx.fill();
  },
  irrlicht(ctx, t) { drawEnemy(ctx, 'irrlicht', Math.sin(t * 1.3) * 16, -10 + Math.sin(t * 2.2) * 8, { t, scale: 0.9 }); },
  sturm(ctx, t) {
    for (let i = 0; i < 7; i++) {
      const y = -10 - i * 14, w = 18 + i * 7, a = t * (3 + i * 0.3);
      ctx.strokeStyle = `rgba(190,150,100,${0.35 + i * 0.05})`; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(Math.sin(a) * 6, y, w, 6, 0, a, a + 4.5); ctx.stroke();
    }
  },
  spalte(ctx, t) {
    ctx.fillStyle = '#1E2A38'; ctx.beginPath(); ctx.moveTo(-30, 4); ctx.lineTo(-20, -6); ctx.lineTo(24, -6); ctx.lineTo(34, 4); ctx.closePath(); ctx.fill();
    shape(ctx, '#F4F8FB', () => { ctx.moveTo(-40, -6); ctx.quadraticCurveTo(2, -26, 44, -6); ctx.quadraticCurveTo(2, -14, -40, -6); });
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
  asche(ctx, t) {
    ctx.fillStyle = 'rgba(120,110,110,.6)';
    for (let i = 0; i < 26; i++) { const k = (t * 0.25 + i * 0.137) % 1; ctx.beginPath(); ctx.arc(((i * 37) % 120) - 60 + Math.sin(t + i) * 6, -150 + k * 150, 1.8, 0, TAU); ctx.fill(); }
    shape(ctx, '#5A5054', () => { ctx.moveTo(-50, 0); ctx.lineTo(-30, -30); ctx.lineTo(-6, -22); ctx.lineTo(10, 0); ctx.closePath(); });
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
