// Gezeichnete Symbole für die Kampfszene (statt Emojis): Zustände über den Köpfen und Absichten der Gegner.
// Einheitlicher Stil: runde Plakette in Zustandsfarbe, dunkler Rand, helles Symbol.
import { ico, hasIco, drawIco, supIco } from './ico.js';
const INK = '#2B2133', W = '#FFF8EC';

// Zustand → [Hintergrund, Symbol]
export const STATUS_BADGE = {
  stun: ['#E9B949', 'stars'], mark: ['#E2553F', 'target'], guard: ['#5E9FD6', 'shield'], taunt: ['#E07A3F', 'shout'],
  buff: ['#E58A2E', 'up'], slow: ['#5BA8A0', 'spiral'], poison: ['#6DAE4B', 'drop'], blind: ['#7D7A8C', 'cloud'],
  broken: ['#8A8F98', 'crack'], melted: ['#4F9BD9', 'drop'], rage: ['#D2453A', 'flame'], bear: ['#8B5A34', 'paw'],
  ward: ['#E8C14A', 'sun'], wut: ['#C8382F', 'burst'], shadow: ['#6E55A8', 'moon'], melody: ['#D96AA0', 'note'], heat: ['#E8722E', 'flame'], bones: ['#8C7458', 'bone'],
};

// Ein Symbol in Weiß zeichnen, Mittelpunkt (0,0), Größe ~ r
function glyph(ctx, kind, r, col = W) {
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = r * 0.22; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const P = () => ctx.beginPath();
  switch (kind) {
    case 'stars': for (const [dx, dy, s] of [[-0.35, 0.2, 0.42], [0.38, -0.25, 0.36], [0.1, 0.45, 0.26]]) star(ctx, dx * r, dy * r, s * r, 4); break;
    case 'target': ctx.lineWidth = r * 0.18; P(); ctx.arc(0, 0, r * 0.62, 0, 7); ctx.stroke(); P(); ctx.arc(0, 0, r * 0.22, 0, 7); ctx.fill(); break;
    case 'shield': P(); ctx.moveTo(0, -r * 0.7); ctx.lineTo(r * 0.6, -r * 0.45); ctx.quadraticCurveTo(r * 0.55, r * 0.35, 0, r * 0.72); ctx.quadraticCurveTo(-r * 0.55, r * 0.35, -r * 0.6, -r * 0.45); ctx.closePath(); ctx.fill(); break;
    case 'crack': glyph(ctx, 'shield', r, col); ctx.strokeStyle = '#8A8F98'; ctx.lineWidth = r * 0.16; P(); ctx.moveTo(-r * 0.05, -r * 0.6); ctx.lineTo(r * 0.15, -r * 0.15); ctx.lineTo(-r * 0.12, r * 0.1); ctx.lineTo(r * 0.08, r * 0.55); ctx.stroke(); break;
    case 'shout': P(); ctx.roundRect(-r * 0.13, -r * 0.62, r * 0.26, r * 0.78, r * 0.1); ctx.fill(); P(); ctx.arc(0, r * 0.45, r * 0.15, 0, 7); ctx.fill(); break;
    case 'up': P(); ctx.moveTo(0, -r * 0.68); ctx.lineTo(r * 0.55, -r * 0.05); ctx.lineTo(r * 0.2, -r * 0.05); ctx.lineTo(r * 0.2, r * 0.62); ctx.lineTo(-r * 0.2, r * 0.62); ctx.lineTo(-r * 0.2, -r * 0.05); ctx.lineTo(-r * 0.55, -r * 0.05); ctx.closePath(); ctx.fill(); break;
    case 'spiral': ctx.lineWidth = r * 0.17; P(); for (let a = 0; a < 11; a += 0.25) { const rr = r * 0.08 + a * r * 0.052; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; a ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); break;
    case 'drop': P(); ctx.moveTo(0, -r * 0.72); ctx.quadraticCurveTo(r * 0.62, r * 0.05, r * 0.45, r * 0.38); ctx.arc(0, r * 0.3, r * 0.46, 0.2, Math.PI - 0.2); ctx.quadraticCurveTo(-r * 0.62, r * 0.05, 0, -r * 0.72); ctx.fill(); break;
    case 'cloud': P(); ctx.arc(-r * 0.3, r * 0.1, r * 0.32, 0, 7); ctx.arc(r * 0.05, -r * 0.12, r * 0.4, 0, 7); ctx.arc(r * 0.38, r * 0.14, r * 0.3, 0, 7); ctx.fill(); ctx.fillRect(-r * 0.3, r * 0.1, r * 0.68, r * 0.32); break;
    case 'flame': P(); ctx.moveTo(0, -r * 0.75); ctx.bezierCurveTo(r * 0.7, -r * 0.1, r * 0.6, r * 0.7, 0, r * 0.7); ctx.bezierCurveTo(-r * 0.6, r * 0.7, -r * 0.65, 0, -r * 0.15, -r * 0.25); ctx.quadraticCurveTo(-r * 0.05, -r * 0.45, 0, -r * 0.75); ctx.fill(); break;
    case 'paw': P(); ctx.ellipse(0, r * 0.25, r * 0.36, r * 0.3, 0, 0, 7); ctx.fill(); for (const [dx, dy] of [[-0.45, -0.2], [-0.16, -0.5], [0.16, -0.5], [0.45, -0.2]]) { P(); ctx.arc(dx * r, dy * r, r * 0.15, 0, 7); ctx.fill(); } break;
    case 'sun': P(); ctx.arc(0, 0, r * 0.3, 0, 7); ctx.fill(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P(); ctx.moveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45); ctx.lineTo(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68); ctx.stroke(); } break;
    case 'bone': ctx.save(); ctx.rotate(-0.7); ctx.lineWidth = r * 0.3; P(); ctx.moveTo(-r * 0.42, 0); ctx.lineTo(r * 0.42, 0); ctx.stroke();
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { P(); ctx.arc(sx * r * 0.48, sy * r * 0.17, r * 0.2, 0, 7); ctx.fill(); } ctx.restore(); break;
    case 'burst': star(ctx, 0, 0, r * 0.7, 7, 0.55); break;
    case 'moon': P(); ctx.arc(0, 0, r * 0.6, 0.5, Math.PI * 2 - 0.5 + 0.0001); ctx.arc(r * 0.32, -r * 0.1, r * 0.45, Math.PI * 2 - 0.8, 0.9, true); ctx.fill(); break;
    case 'note': P(); ctx.ellipse(-r * 0.22, r * 0.42, r * 0.26, r * 0.2, -0.4, 0, 7); ctx.fill(); ctx.lineWidth = r * 0.14; P(); ctx.moveTo(r * 0.02, r * 0.4); ctx.lineTo(r * 0.02, -r * 0.6); ctx.quadraticCurveTo(r * 0.45, -r * 0.45, r * 0.5, -r * 0.1); ctx.stroke(); break;
    // Absichten
    case 'sword': ctx.lineWidth = r * 0.2; P(); ctx.moveTo(-r * 0.5, r * 0.5); ctx.lineTo(r * 0.55, -r * 0.55); ctx.stroke(); P(); ctx.moveTo(-r * 0.55, r * 0.1); ctx.lineTo(-r * 0.1, r * 0.55); ctx.stroke(); break;
    case 'arrow': ctx.lineWidth = r * 0.16; P(); ctx.moveTo(-r * 0.6, r * 0.6); ctx.lineTo(r * 0.45, -r * 0.45); ctx.stroke(); P(); ctx.moveTo(r * 0.65, -r * 0.65); ctx.lineTo(r * 0.12, -r * 0.48); ctx.lineTo(r * 0.48, -r * 0.12); ctx.closePath(); ctx.fill(); break;
    case 'rock': P(); ctx.moveTo(-r * 0.55, r * 0.35); ctx.lineTo(-r * 0.4, -r * 0.3); ctx.lineTo(r * 0.1, -r * 0.55); ctx.lineTo(r * 0.55, -r * 0.1); ctx.lineTo(r * 0.45, r * 0.45); ctx.closePath(); ctx.fill(); break;
    case 'snow': ctx.lineWidth = r * 0.14; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; P(); ctx.moveTo(Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.65); ctx.lineTo(-Math.cos(a) * r * 0.65, -Math.sin(a) * r * 0.65); ctx.stroke(); } break;
    case 'bolt': P(); ctx.moveTo(r * 0.15, -r * 0.75); ctx.lineTo(-r * 0.4, r * 0.08); ctx.lineTo(-r * 0.02, r * 0.08); ctx.lineTo(-r * 0.15, r * 0.75); ctx.lineTo(r * 0.42, -r * 0.1); ctx.lineTo(r * 0.04, -r * 0.1); ctx.closePath(); ctx.fill(); break;
    case 'plus': P(); ctx.roundRect(-r * 0.16, -r * 0.6, r * 0.32, r * 1.2, r * 0.08); ctx.roundRect(-r * 0.6, -r * 0.16, r * 1.2, r * 0.32, r * 0.08); ctx.fill(); break;
    case 'hourglass': P(); ctx.moveTo(-r * 0.45, -r * 0.62); ctx.lineTo(r * 0.45, -r * 0.62); ctx.lineTo(r * 0.06, 0); ctx.lineTo(r * 0.45, r * 0.62); ctx.lineTo(-r * 0.45, r * 0.62); ctx.lineTo(-r * 0.06, 0); ctx.closePath(); ctx.fill(); break;
    case 'summon': P(); ctx.arc(-r * 0.12, -r * 0.3, r * 0.25, 0, 7); ctx.fill(); P(); ctx.ellipse(-r * 0.12, r * 0.4, r * 0.4, r * 0.3, 0, Math.PI, 0); ctx.fill(); ctx.lineWidth = r * 0.15; P(); ctx.moveTo(r * 0.55, -r * 0.5); ctx.lineTo(r * 0.55, -r * 0.05); ctx.moveTo(r * 0.33, -r * 0.28); ctx.lineTo(r * 0.77, -r * 0.28); ctx.stroke(); break;
    case 'wisp': P(); ctx.arc(0, r * 0.1, r * 0.38, 0, 7); ctx.fill(); P(); ctx.moveTo(-r * 0.3, -r * 0.05); ctx.quadraticCurveTo(0, -r * 0.9, r * 0.25, -r * 0.65); ctx.quadraticCurveTo(r * 0.1, -r * 0.25, r * 0.35, 0); ctx.fill(); break;
    default: P(); ctx.arc(0, 0, r * 0.3, 0, 7); ctx.fill();
  }
}
function star(ctx, x, y, r, n, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r * inner : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}

// Runde Plakette mit Symbol; n = Stapelzahl (klein unten rechts)
export function drawBadge(ctx, color, kind, x, y, r = 9, n = 0) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.arc(0, 1.5, r + 1.5, 0, 7); ctx.fill();
  ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.arc(0, -r * 0.25, r * 0.7, Math.PI * 1.1, Math.PI * 1.9); ctx.fill();
  glyph(ctx, kind, r * 0.95);
  if (n) {
    const t = String(n); ctx.font = `900 ${Math.round(r * 1.05)}px ui-rounded, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const bx = r * 0.8, by = r * 0.7, br = r * 0.55;
    ctx.fillStyle = W; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.fillText(t, bx, by + 0.5);
  }
  ctx.restore();
}
export function drawStatusBadge(ctx, status, x, y, r, n) {
  const b = STATUS_BADGE[status]; if (!b) return false;
  drawBadge(ctx, b[0], b[1], x, y, r, n); return true;
}

// Absicht eines Gegner-Zugs → Symbol
const MOVE_GLYPH = {
  schleuder: 'rock', erdklumpen: 'rock', schaedelwurf: 'rock', speer: 'arrow', knochenpfeil: 'arrow',
  feuerblitz: 'flame', feuerwurf: 'flame', funkenspucke: 'flame', funkenregen: 'flame', lavaschwall: 'flame', ausbruch: 'flame', glutbiss: 'flame', magmafaust: 'flame', lavafaust: 'flame', glutblick: 'flame',
  eiszapfen: 'snow', frostbiss: 'snow', frosthauch: 'snow', eisblick: 'snow', frostatem: 'snow', lawinenwurf: 'snow',
  ahnenblitz: 'bolt', sporen: 'drop', spukhauch: 'wisp', flackern: 'wisp', aschewolke: 'cloud', knochensturm: 'burst',
};
export function moveGlyph(m) {
  if (m.heal) return 'plus';
  if (m.charge) return 'hourglass';
  if (m.summon) return 'summon';
  if (m.rally || m.buff) return 'up';
  return MOVE_GLYPH[m.id] || 'sword';
}
// nur das Symbol (ohne Plakette), farbig mit dunklem Schatten
export function drawGlyph(ctx, kind, x, y, r, color) {
  ctx.save(); ctx.translate(x, y + 1.2); glyph(ctx, kind, r, INK); ctx.restore();
  ctx.save(); ctx.translate(x, y); glyph(ctx, kind, r, color); ctx.restore();
}

// ---------- Vorräte (Tränke, Verband) und Gold als kleine Bilder ----------
const SUPPLY_LOOK = { heiltrank: ['#E0505A', '#FF9AA0'], feuertrank: ['#F08A2E', '#FFD27A'], frosttrank: ['#4F9BD9', '#BFE6F5'] };
export function drawSupply(ctx, kind, x, y, s) {
  if (hasIco(supIco(kind)) && drawIco(ctx, supIco(kind), x, y, s * 1.1)) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 32, s / 32); ctx.lineJoin = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
  if (kind === 'gold') {
    for (const [dx, dy] of [[-6, 6], [6, 6], [0, -2]]) {
      ctx.fillStyle = '#E9B949'; ctx.beginPath(); ctx.ellipse(dx, dy, 9, 9, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.ellipse(dx - 2, dy - 2, 4, 4, 0, 0, 7); ctx.fill();
    }
  } else if (kind === 'verband') {
    ctx.fillStyle = '#F4EBDD'; ctx.beginPath(); ctx.roundRect(-13, -8, 26, 16, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E6D8C2'; ctx.fillRect(-5, -8, 10, 16); ctx.strokeRect(-5, -8, 10, 16);
    ctx.fillStyle = '#E0505A'; ctx.fillRect(-1.5, -4.5, 3, 9); ctx.fillRect(-4.5, -1.5, 9, 3);
  } else {
    const [c, l] = SUPPLY_LOOK[kind] || ['#9B7FD1', '#D8CCF0'];
    // Flasche: runder Bauch, Hals, Korken
    ctx.fillStyle = 'rgba(220,235,245,.9)'; ctx.beginPath(); ctx.arc(0, 4, 11, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 4, 9.2, 0.1 * Math.PI - 0.6, Math.PI + 0.6 - 0.1 * Math.PI); ctx.fill();
    ctx.fillStyle = l; ctx.beginPath(); ctx.arc(-4, 1, 2.5, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(220,235,245,.9)'; ctx.beginPath(); ctx.roundRect(-4, -13, 8, 9, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#A8734D'; ctx.beginPath(); ctx.roundRect(-5, -17, 10, 6, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(-6, 0, 2, 4, 0.4, 0, 7); ctx.fill();
  }
  ctx.restore();
}
// Kleines Canvas-Element für die Oberfläche (scharf auf Retina)
export function iconCanvas(px, draw) {
  const c = document.createElement('canvas'), d = Math.min(3, devicePixelRatio || 1);
  c.width = c.height = Math.round(px * d); c.style.width = c.style.height = px + 'px'; c.className = 'ico-cv';
  const g = c.getContext('2d'); g.scale(d, d); draw(g, px); return c;
}
export const supplyIcon = (kind, px = 32) => hasIco(supIco(kind)) ? Object.assign(ico(supIco(kind), 'sup'), { style: `width:${px}px;height:${px}px` }) : iconCanvas(px, (g, p) => drawSupply(g, kind, p / 2, p / 2 + 1, p * 0.95));
export const badgeIcon = (status, n = 0, px = 22) => iconCanvas(px, (g, p) => drawStatusBadge(g, status, p / 2, p / 2, p * 0.4, n));
export const glyphIcon = (kind, color, px = 22) => iconCanvas(px, (g, p) => {
  g.fillStyle = '#FBF3E0'; g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.roundRect(1, 2, p - 2, p - 4, 6); g.fill(); g.stroke();
  drawGlyph(g, kind, p / 2, p / 2 - 0.5, p * 0.36, color);
});
