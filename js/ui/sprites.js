// Platzhalter-Figuren im Bilderbuch-Stil (Canvas). Alle Figuren stehen mit den Füßen auf y=0
// und schauen nach rechts. Gegner werden beim Zeichnen gespiegelt.
export const INK = '#3B2A2F';

if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
}

function ink(ctx, w = 2.5) {
  ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
}
function fillStroke(ctx, fill) { ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
function ellipse(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
function tri(ctx, ax, ay, bx, by, cx, cy) { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.closePath(); }
function dot(ctx, x, y, r, c = INK) { circle(ctx, x, y, r); ctx.fillStyle = c; ctx.fill(); }
export { ink, fillStroke, rr, circle, ellipse, tri, dot };

export function groundShadow(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(59,42,47,.18)';
  ellipse(ctx, x, y, w, w * 0.26); ctx.fill();
}

// ---------- Held: Bruno, der Krieger ----------
export function drawHero(ctx, x, y, o) {
  const { t = 0, walking = false, lunge = 0, shake = 0, down = false, cheer = 0 } = o;
  ctx.save();
  ctx.translate(x + lunge * 16 + (Math.random() - 0.5) * 6 * shake, y);
  groundShadow(ctx, 0, 0, 20);
  if (down) { ctx.translate(-4, -6); ctx.rotate(-Math.PI / 2 * 0.92); ctx.translate(0, 8); }
  ink(ctx);
  const step = walking ? Math.sin(t * 10) * 4 : 0;
  const bob = walking ? -Math.abs(Math.sin(t * 10)) * 3 : Math.sin(t * 2.4) * 1 - cheer * 10;

  rr(ctx, -10 + step, -14, 8, 14, 3); fillStroke(ctx, '#6B4F3A');
  rr(ctx, 2 - step, -14, 8, 14, 3); fillStroke(ctx, '#6B4F3A');
  ctx.translate(0, bob);

  // Schwert
  ctx.save();
  ctx.translate(13, -22);
  ctx.rotate(0.35 + lunge * 1.1 - cheer * 0.5);
  rr(ctx, -3, -28, 6, 28, 2.5); fillStroke(ctx, '#E4E9EF');
  rr(ctx, -8, -3, 16, 5, 2.5); fillStroke(ctx, '#D9A441');
  rr(ctx, -2.5, 2, 5, 8, 2); fillStroke(ctx, '#7A5640');
  ctx.restore();

  // Körper
  rr(ctx, -13, -37, 26, 25, 10); fillStroke(ctx, '#4F7CAC');
  ctx.lineWidth = 2; rr(ctx, -13, -21, 26, 4, 1.5); fillStroke(ctx, '#7A5640'); ink(ctx);

  // Kopf
  circle(ctx, 1, -51, 15); fillStroke(ctx, '#F6D2B0');
  // Helm
  ctx.beginPath(); ctx.arc(1, -53, 16.5, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); fillStroke(ctx, '#B9C2CC');
  rr(ctx, -2, -76, 6, 9, 3); fillStroke(ctx, '#E07A5F');
  // Gesicht
  dot(ctx, 6, -48, 2.3); dot(ctx, 12, -48, 2.3);
  ctx.fillStyle = 'rgba(224,122,95,.45)'; ellipse(ctx, 3, -42, 3, 2); ctx.fill(); ellipse(ctx, 14, -42, 2.5, 2); ctx.fill();
  ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(9, -43, 2.5, 0.2, Math.PI - 0.2); ctx.stroke(); ink(ctx);

  // Schild
  circle(ctx, -7, -25, 11); fillStroke(ctx, '#E07A5F');
  circle(ctx, -7, -25, 4); fillStroke(ctx, '#F2C14E');
  ctx.restore();
}

// ---------- Gegner ----------
const DRAW = { goblin, wolf, pilzling, skelett, grunzbart };

export function drawEnemy(ctx, key, x, y, o) {
  const { t = 0, shake = 0, scale = 1, elite = false, alpha = 1, stunned = false } = o;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + (Math.random() - 0.5) * 7 * shake, y);
  groundShadow(ctx, 0, 0, 20 * scale);
  ctx.scale(-scale, scale); // nach links schauen
  if (elite) { ctx.shadowColor = 'rgba(242,193,78,.95)'; ctx.shadowBlur = 14; }
  ink(ctx, 2.5 / Math.sqrt(scale));
  (DRAW[key] || goblin)(ctx, t);
  ctx.restore();
  if (stunned) {
    ctx.save();
    ctx.translate(x, y - 66 * scale);
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + i * 2.1;
      ctx.fillStyle = '#F2C14E'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      star(ctx, Math.cos(a) * 14, Math.sin(a) * 4, 4.5); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
}

export function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
}

function goblin(ctx, t, opts = {}) {
  const b = Math.sin(t * 5) * 1.2;
  rr(ctx, -8, -12, 6, 12, 3); fillStroke(ctx, '#6FA046');
  rr(ctx, 2, -12, 6, 12, 3); fillStroke(ctx, '#6FA046');
  ctx.translate(0, b);
  // Speer / Keule
  if (opts.club) {
    ctx.save(); ctx.translate(14, -20); ctx.rotate(-0.4);
    rr(ctx, -4, -30, 9, 30, 4); fillStroke(ctx, '#9C7A58'); ctx.restore();
  } else {
    rr(ctx, 12, -44, 4, 40, 2); fillStroke(ctx, '#9C7A58');
    tri(ctx, 10, -44, 18, -44, 14, -56); fillStroke(ctx, '#C9D1D9');
  }
  rr(ctx, -10, -27, 20, 17, 7); fillStroke(ctx, '#A47E5B');
  // Ohren
  tri(ctx, -9, -42, -27, -50, -10, -33); fillStroke(ctx, '#8DBF5A');
  tri(ctx, 9, -42, 25, -50, 10, -33); fillStroke(ctx, '#8DBF5A');
  circle(ctx, 0, -39, 14); fillStroke(ctx, '#8DBF5A');
  if (opts.pot) {
    ctx.beginPath(); ctx.moveTo(-15, -46); ctx.lineTo(15, -46); ctx.lineTo(12, -60); ctx.lineTo(-12, -60); ctx.closePath(); fillStroke(ctx, '#8D96A3');
    rr(ctx, -17, -49, 34, 5, 2.5); fillStroke(ctx, '#A9B2BE');
    rr(ctx, 12, -58, 9, 4, 2); fillStroke(ctx, '#6B4F3A');
  }
  if (opts.beard) { tri(ctx, -4, -30, 14, -30, 4, -14); fillStroke(ctx, '#7A5640'); }
  circle(ctx, 4, -40, 4); fillStroke(ctx, '#F7E68A'); dot(ctx, 5.5, -40, 1.8);
  circle(ctx, 11, -40, 3.5); fillStroke(ctx, '#F7E68A'); dot(ctx, 12.2, -40, 1.6);
  if (!opts.beard) { ctx.fillStyle = '#fff'; tri(ctx, 6, -31, 10, -31, 8, -27); ctx.fill(); ctx.stroke(); }
}

function grunzbart(ctx, t) { goblin(ctx, t, { pot: true, beard: true, club: true }); }

function wolf(ctx, t) {
  const run = Math.sin(t * 8) * 2;
  ctx.save();
  ctx.translate(-20, -22); ctx.rotate(-0.6 + Math.sin(t * 6) * 0.2);
  ellipse(ctx, -6, 0, 10, 5); fillStroke(ctx, '#8A939E'); ctx.restore();
  for (const [lx, ph] of [[-14, 0], [-6, 1], [6, 0], [13, 1]]) {
    rr(ctx, lx - 2.5, -12 + (ph ? run : -run) * 0.5, 6, 12, 3); fillStroke(ctx, '#7D8691');
  }
  ellipse(ctx, 0, -19, 21, 11); fillStroke(ctx, '#9AA3AE');
  ctx.fillStyle = '#C9CFD6'; ellipse(ctx, 2, -14, 12, 4); ctx.fill();
  tri(ctx, 10, -38, 14, -48, 19, -36); fillStroke(ctx, '#9AA3AE');
  circle(ctx, 17, -29, 10); fillStroke(ctx, '#9AA3AE');
  tri(ctx, 18, -37, 24, -46, 26, -34); fillStroke(ctx, '#9AA3AE');
  ellipse(ctx, 27, -25, 7, 4.5); fillStroke(ctx, '#C9CFD6');
  dot(ctx, 33, -26, 2); dot(ctx, 20, -31, 2);
}

function pilzling(ctx, t) {
  const sq = 1 + Math.sin(t * 4) * 0.04;
  ctx.scale(1, sq);
  rr(ctx, -9, -6, 7, 6, 3); fillStroke(ctx, '#E9D8B8');
  rr(ctx, 2, -6, 7, 6, 3); fillStroke(ctx, '#E9D8B8');
  rr(ctx, -11, -27, 22, 23, 9); fillStroke(ctx, '#F4E7CF');
  ctx.beginPath(); ctx.ellipse(0, -26, 24, 18, 0, Math.PI, 0); ctx.closePath(); fillStroke(ctx, '#E07A5F');
  ctx.fillStyle = '#FBF3E0';
  for (const [dx, dy, r] of [[-12, -32, 4], [2, -38, 5], [13, -30, 3.5]]) { circle(ctx, dx, dy, r); ctx.fill(); }
  dot(ctx, 1, -16, 2.2); dot(ctx, 7, -16, 2.2);
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(4, -11, 2, Math.PI + 0.3, -0.3); ctx.stroke();
}

function skelett(ctx, t) {
  const b = Math.sin(t * 6) * 1;
  ink(ctx, 2.2);
  rr(ctx, -7, -14, 5, 14, 2.5); fillStroke(ctx, '#EDE6D6');
  rr(ctx, 2, -14, 5, 14, 2.5); fillStroke(ctx, '#EDE6D6');
  ctx.translate(0, b);
  rr(ctx, 10, -34, 4, 16, 2); fillStroke(ctx, '#EDE6D6');
  // Schwert
  rr(ctx, 9, -50, 5, 18, 2); fillStroke(ctx, '#B8B0A0');
  rr(ctx, -9, -34, 18, 20, 6); fillStroke(ctx, '#F1ECE0');
  ctx.beginPath(); ctx.moveTo(-6, -28); ctx.lineTo(6, -28); ctx.moveTo(-6, -22); ctx.lineTo(6, -22); ctx.stroke();
  circle(ctx, 1, -46, 12.5); fillStroke(ctx, '#F7F3E9');
  rr(ctx, -3, -38, 11, 6, 2.5); fillStroke(ctx, '#F7F3E9');
  dot(ctx, 3, -47, 3.4); dot(ctx, 10, -47, 3);
  dot(ctx, 3.6, -47.5, 1.2, '#9FE5C8'); dot(ctx, 10.4, -47.5, 1, '#9FE5C8');
}
