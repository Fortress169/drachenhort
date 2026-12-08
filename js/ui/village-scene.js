// Dorfszene Moosbrunn (Canvas). Zeigt jedes Gebäude passend zu seiner Ausbaustufe,
// spielt Bau-Animationen ab und meldet Tipps auf Gebäude und Holzblase.
import { BUILDINGS } from '../config/content.js';
import { level, upgradeStatus, storageCap, isUnlocked } from '../game/village.js';
import { INK, star, ink, fillStroke, rr, circle, ellipse, tri } from './sprites.js';
import { fmt } from './format.js';

const FONT = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, sans-serif';

// Aussehens-Stufe aus der Gebäudestufe: 0 Ruine, 1 Holzhütte, 2 Fachwerk, 3 Stein, 4 prächtig
export function tierOf(lvl) {
  if (lvl <= 0) return 0;
  if (lvl <= 3) return 1;
  if (lvl <= 6) return 2;
  if (lvl <= 10) return 3;
  return 4;
}

// Position der Gebäude (Anteil der Breite) in der vorderen Reihe
const SPOTS = { holzfaeller: 0.14, farm: 0.38, dorfplatz: 0.62, schmiede: 0.86 };
// Hintergrundhäuser: erscheinen mit steigender Dorfplatz-Stufe (zurückgekehrte Bewohner)
const BACK_HOUSES = [0.27, 0.74, 0.08, 0.93, 0.36, 0.64];
const TAVERNE_X = 0.5;

export function createVillageScene({ ctx, size, bus, getState, getTopInset, onBuildingTap, onCollect }) {
  let t = 0;
  let parts = [], texts = [], hits = [];
  const anim = {}; // id → { bounce }
  let lastTier = null;

  const groundY = (H) => H * 0.86;

  function addText(x, y, text, color, sz = 18, life = 1.4) {
    texts.push({ x, y, text, color, size: sz, life, max: life });
  }
  function burst(x, y, n, colors, speed, life, r, g = 60) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.9);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 30, life: life * (0.6 + Math.random() * 0.6),
        max: life, color: colors[i % colors.length], r: r * (0.6 + Math.random() * 0.8), g, star: r > 3.5 && i % 3 === 0 });
    }
  }

  bus.on('building', ({ id, level: lvl }) => {
    const { W, H } = size();
    const back = id === 'taverne';
    const x = W * (back ? TAVERNE_X : SPOTS[id]), gy = groundY(H) - (back ? 30 : 0);
    anim[id] = { bounce: 1 };
    burst(x, gy - 10, 26, ['#E9DCC0', '#D8C7A3', '#FBF3E0'], 90, 0.9, 7, -10);
    burst(x, gy - 40, 16, ['#F2C14E', '#FFF6D8'], 140, 1.0, 4.5, 80);
    const newLook = id !== 'dorfplatz' && (tierOf(lvl) !== tierOf(lvl - 1) || (back && lvl === 2));
    addText(x, gy - 105, lvl === 1 ? 'Gebaut!' : `Stufe ${lvl}!`, '#F2C14E', 20);
    if (newLook || id === 'dorfplatz') addText(x, gy - 82, id === 'dorfplatz' ? 'Ein Bewohner kehrt heim' : 'Neues Aussehen!', '#FBF3E0', 13, 1.8);
  });
  bus.on('collect', ({ holz }) => {
    const { W, H } = size();
    const x = W * SPOTS.holzfaeller, y = groundY(H) - 95;
    burst(x, y, 14, ['#C79A6B', '#E9C99C', '#F2C14E'], 110, 0.8, 4);
    if (holz > 0) addText(x, y - 10, `+${fmt(holz)} Holz`, '#E9C99C', 17);
  });

  // ---------- Tippen ----------
  function tap(px, py) {
    for (const hbox of hits) {
      const inside = hbox.circle
        ? (px - hbox.x) ** 2 + (py - hbox.y) ** 2 <= hbox.r ** 2
        : px >= hbox.x0 && px <= hbox.x1 && py >= hbox.y0 && py <= hbox.y1;
      if (!inside) continue;
      if (hbox.kind === 'collect') onCollect();
      else onBuildingTap(hbox.id);
      return true;
    }
    return false;
  }

  // ---------- Zeichnen: Umgebung ----------
  function background(W, H, gy) {
    const g = ctx.createLinearGradient(0, 0, 0, gy);
    g.addColorStop(0, '#CDE7F0'); g.addColorStop(1, '#FCF1DA');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Wolken
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 3; i++) {
      const cx = ((t * (6 + i * 3) + i * 170) % (W + 160)) - 80, cy = getTopInset() + 18 + i * 16;
      for (const [dx, dy, r] of [[0, 0, 13], [14, -5, 16], [30, 0, 12]]) { circle(ctx, cx + dx, cy + dy, r); ctx.fill(); }
    }
    // Hügel
    ctx.fillStyle = '#BFDDB0'; ctx.beginPath(); ctx.moveTo(0, gy);
    for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, gy - H * 0.3 + Math.sin(x / 70 + 1) * 10 + Math.sin(x / 23) * 3);
    ctx.lineTo(W, gy); ctx.closePath(); ctx.fill();
    // Waldrand links
    ink(ctx, 1.8); ctx.strokeStyle = 'rgba(59,42,47,.5)';
    for (let i = 0; i < 4; i++) {
      const x = -10 + i * 22, h = 46 + (i % 2) * 14;
      ctx.fillStyle = '#86B874';
      circle(ctx, x, gy - h * 0.55 - 26, 20); ctx.fill(); ctx.stroke();
    }
    // Wiese
    ctx.fillStyle = '#9CC983'; ctx.fillRect(0, gy - 34, W, H);
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, gy - 34); ctx.lineTo(W, gy - 34); ctx.stroke();
    // Weg
    ctx.fillStyle = '#E3C99B';
    ctx.beginPath(); ctx.moveTo(0, gy + 2); ctx.quadraticCurveTo(W * 0.5, gy - 6, W, gy + 2);
    ctx.lineTo(W, gy + 16); ctx.quadraticCurveTo(W * 0.5, gy + 8, 0, gy + 16); ctx.closePath(); ctx.fill();
    // Grashalme / Blümchen
    for (let i = 0; i < 18; i++) {
      const x = (i * 53.7) % W, y = gy - 26 + ((i * 37) % 22);
      ctx.fillStyle = i % 3 ? 'rgba(59,42,47,.15)' : (i % 2 ? '#FBF3E0' : '#F2C14E');
      circle(ctx, x, y, i % 3 ? 1.6 : 2.2); ctx.fill();
    }
  }

  // ---------- Zeichnen: Häuser ----------
  function house(tier, o = {}) {
    const w = o.w || 58;
    const wallH = 30 + tier * 3;
    ink(ctx);
    if (tier >= 3) {
      rr(ctx, -w / 2, -14, w, 14, 2); fillStroke(ctx, '#B9B2A6');
      ctx.lineWidth = 1.2; ctx.beginPath();
      for (let x = -w / 2 + 10; x < w / 2; x += 12) { ctx.moveTo(x, -14); ctx.lineTo(x, 0); }
      ctx.moveTo(-w / 2, -7); ctx.lineTo(w / 2, -7); ctx.stroke(); ink(ctx);
      rr(ctx, -w / 2, -wallH, w, wallH - 14, 2); fillStroke(ctx, o.wall || '#F4E7CF');
    } else {
      rr(ctx, -w / 2, -wallH, w, wallH, 3); fillStroke(ctx, tier === 1 ? '#C08F62' : (o.wall || '#F4E7CF'));
    }
    ctx.lineWidth = 1.5;
    if (tier === 1) { // Bretter
      ctx.beginPath();
      for (let x = -w / 2 + 9; x < w / 2; x += 9) { ctx.moveTo(x, -wallH + 2); ctx.lineTo(x, -2); }
      ctx.stroke();
    } else { // Fachwerkbalken
      const top = -wallH, bot = tier >= 3 ? -14 : 0;
      ctx.strokeStyle = '#7A5640'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-w / 2 + 3, (top + bot) / 2); ctx.lineTo(w / 2 - 3, (top + bot) / 2);
      ctx.moveTo(-w / 2 + 4, top + 3); ctx.lineTo(-w / 2 + 16, (top + bot) / 2);
      ctx.moveTo(w / 2 - 4, top + 3); ctx.lineTo(w / 2 - 16, (top + bot) / 2);
      ctx.stroke();
    }
    ink(ctx);
    // Tür
    ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(-7, -14); ctx.arc(0, -14, 7, Math.PI, 0); ctx.lineTo(7, 0); ctx.closePath();
    fillStroke(ctx, o.doorGlow ? '#F39237' : '#7A5640');
    // Fenster
    if (tier >= 2) {
      rr(ctx, w / 2 - 19, -wallH + 7, 12, 10, 2); fillStroke(ctx, '#FFE7A0');
      rr(ctx, w / 2 - 21, -wallH + 17, 16, 4, 2); fillStroke(ctx, '#7FB069');
      ctx.fillStyle = '#E07A5F'; circle(ctx, w / 2 - 17, -wallH + 17, 2); ctx.fill(); circle(ctx, w / 2 - 10, -wallH + 17, 2); ctx.fill();
    } else {
      rr(ctx, w / 2 - 17, -wallH + 8, 9, 8, 2); fillStroke(ctx, '#3B2A2F');
    }
    // Dach
    const roof = ['', '#E3C16F', '#C8553D', '#5B6B8C', '#5B6B8C'][tier];
    const peak = -wallH - 26 - tier * 2;
    tri(ctx, -w / 2 - 8, -wallH + 3, w / 2 + 8, -wallH + 3, 0, peak); fillStroke(ctx, roof);
    if (tier === 1) { // Stroh
      ctx.lineWidth = 1.2; ctx.beginPath();
      for (let i = 1; i < 4; i++) { const y = -wallH + 3 - i * 7; const hw = (w / 2 + 8) * (1 - i * 7 / (wallH + 29)); ctx.moveTo(-hw + 3, y); ctx.lineTo(hw - 3, y); }
      ctx.stroke();
    } else if (tier >= 4) { // Goldkante
      ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-w / 2 - 4, -wallH); ctx.lineTo(0, peak + 5); ctx.lineTo(w / 2 + 4, -wallH); ctx.stroke();
    }
    ink(ctx);
    if (o.chimney) {
      rr(ctx, w / 2 - 18, peak + 8, 10, 20, 2); fillStroke(ctx, tier >= 3 ? '#9C948A' : '#B5835A');
    }
    if (tier >= 3) { // Fahne
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, peak); ctx.lineTo(0, peak - 18); ctx.stroke();
      const wave = Math.sin(t * 4) * 2;
      ctx.beginPath(); ctx.moveTo(0, peak - 18); ctx.quadraticCurveTo(8, peak - 17 + wave, 15, peak - 14 + wave);
      ctx.lineTo(0, peak - 10); ctx.closePath(); fillStroke(ctx, o.flag || '#E07A5F');
    }
    return { top: peak - (tier >= 3 ? 18 : 0), w };
  }

  function ruin(unlocked) {
    ink(ctx);
    ellipse(ctx, 0, -2, 30, 6); ctx.fillStyle = 'rgba(59,42,47,.25)'; ctx.fill();
    rr(ctx, -20, -26, 6, 26, 2); fillStroke(ctx, '#5A4A44');
    rr(ctx, 12, -18, 6, 18, 2); fillStroke(ctx, '#5A4A44');
    ctx.save(); ctx.rotate(0.35); rr(ctx, -16, -18, 30, 5, 2); fillStroke(ctx, '#6B5A52'); ctx.restore();
    for (const [x, y, r] of [[-8, -4, 5], [2, -5, 6], [20, -4, 4]]) { circle(ctx, x, y, r); fillStroke(ctx, '#A49C93'); }
    // Rauchfaden
    ctx.strokeStyle = 'rgba(120,110,105,.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-17, -28);
    for (let i = 1; i < 6; i++) ctx.lineTo(-17 + Math.sin(t * 1.5 + i) * 4, -28 - i * 6);
    ctx.stroke(); ink(ctx);
    // Schild
    rr(ctx, 26, -22, 4, 22, 1); fillStroke(ctx, '#7A5640');
    rr(ctx, 16, -36, 24, 16, 3); fillStroke(ctx, unlocked ? '#F2C14E' : '#D8CBAE');
    ctx.fillStyle = INK; ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(unlocked ? '+' : '🔒', 28, -27.5);
    return { top: -40, w: 60 };
  }

  // ---------- Gebäude-Bausteine ----------
  function poly(pts, fill) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); fillStroke(ctx, fill);
  }
  function smoke(x, y, n = 4, spread = 40) {
    for (let i = 0; i < n; i++) {
      const k = ((t * 0.5 + i / n) % 1);
      ctx.fillStyle = `rgba(210,204,198,${0.7 * (1 - k)})`;
      circle(ctx, x + Math.sin(k * 6 + i) * 4, y - k * spread, 4 + k * 7); ctx.fill();
    }
  }
  function flag(x, y, color) {
    ink(ctx, 2); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 18); ctx.stroke();
    const wave = Math.sin(t * 4) * 2;
    ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.quadraticCurveTo(x + 8, y - 17 + wave, x + 15, y - 14 + wave);
    ctx.lineTo(x, y - 10); ctx.closePath(); fillStroke(ctx, color);
    return y - 18;
  }
  function stoneBase(x0, w, h) {
    ink(ctx); rr(ctx, x0, -h, w, h, 2); fillStroke(ctx, '#B9B2A6');
    ctx.lineWidth = 1.2; ctx.beginPath();
    for (let x = x0 + 10; x < x0 + w; x += 12) { ctx.moveTo(x, -h); ctx.lineTo(x, 0); }
    ctx.moveTo(x0, -h / 2); ctx.lineTo(x0 + w, -h / 2); ctx.stroke(); ink(ctx);
  }
  function barrel(x, y, r = 6) {
    ink(ctx, 1.8); rr(ctx, x - r, y - r * 2.2, r * 2, r * 2.2, r * 0.6); fillStroke(ctx, '#B5835A');
    ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x - r, y - r * 0.6); ctx.lineTo(x + r, y - r * 0.6);
    ctx.moveTo(x - r, y - r * 1.6); ctx.lineTo(x + r, y - r * 1.6); ctx.stroke(); ink(ctx);
  }

  // ---------- Gebäude ----------
  // Holzfäller: Blockhütte aus Rundstämmen mit Moosdach
  function holzfaeller(lvl) {
    const tier = tierOf(lvl);
    if (!tier) return ruin(true);
    // Holzstapel (wächst mit der Stufe)
    const logs = Math.min(9, 2 + tier * 2);
    ink(ctx, 2);
    for (let i = 0; i < logs; i++) {
      const row = i < 4 ? 0 : i < 7 ? 1 : 2, col = row === 0 ? i : row === 1 ? i - 4 : i - 7;
      circle(ctx, -50 + col * 9 + row * 4.5, -5 - row * 8, 4.5); fillStroke(ctx, '#E9C99C');
      ctx.fillStyle = 'rgba(122,86,64,.5)'; circle(ctx, -50 + col * 9 + row * 4.5, -5 - row * 8, 1.4); ctx.fill();
    }
    // Hackklotz mit Axt
    rr(ctx, 31, -10, 14, 10, 3); fillStroke(ctx, '#A47E5B');
    ctx.save(); ctx.translate(38, -10); ctx.rotate(0.5);
    rr(ctx, -1.5, -16, 3, 16, 1); fillStroke(ctx, '#7A5640');
    rr(ctx, -1, -18, 8, 6, 2); fillStroke(ctx, '#C9D1D9'); ctx.restore();

    const w = 52 + (tier >= 3 ? 4 : 0), h = 28 + tier * 2, base = tier >= 3 ? 7 : 0;
    if (base) stoneBase(-w / 2 - 2, w + 4, base);
    // Wand aus liegenden Stämmen
    ink(ctx);
    rr(ctx, -w / 2, -h, w, h - base, 2); fillStroke(ctx, '#A8744C');
    ctx.lineWidth = 1.3; ctx.beginPath();
    for (let y = -h + 6; y < -base; y += 6) { ctx.moveTo(-w / 2 + 3, y); ctx.lineTo(w / 2 - 3, y); }
    ctx.stroke();
    ink(ctx, 1.5);
    for (let y = -h + 3; y < -base - 1; y += 6) for (const x of [-w / 2, w / 2]) { circle(ctx, x, y, 3.1); fillStroke(ctx, '#E9C99C'); }
    // Brettertür
    ink(ctx);
    rr(ctx, -16, -20 - base, 13, 20, 2); fillStroke(ctx, '#7A5640');
    ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-9.5, -19 - base); ctx.lineTo(-9.5, -base); ctx.moveTo(-15, -12 - base); ctx.lineTo(-4, -12 - base); ctx.stroke();
    // Fenster mit Läden
    ink(ctx);
    const wy = -h + 9;
    rr(ctx, 6, wy, 11, 10, 2); fillStroke(ctx, tier >= 2 ? '#FFE7A0' : '#3B2A2F');
    if (tier >= 2) { rr(ctx, 1, wy, 5, 10, 1); fillStroke(ctx, '#5E7D4A'); rr(ctx, 17, wy, 5, 10, 1); fillStroke(ctx, '#5E7D4A'); }
    // Schornstein aus Feldsteinen
    const peak = -h - 18 - tier * 2;
    if (tier >= 2) { rr(ctx, -w / 2 + 6, peak + 4, 10, 22, 2); fillStroke(ctx, '#9C948A'); smoke(-w / 2 + 11, peak + 2, 3, 26); ink(ctx); }
    // Flaches, breites Dach mit Moos / Schindeln
    const roof = tier === 1 ? '#8C6A4A' : '#5E7D4A';
    poly([[-w / 2 - 11, -h + 4], [w / 2 + 11, -h + 4], [0, peak]], roof);
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(59,42,47,.55)'; ctx.beginPath();
    for (let i = 1; i < 3; i++) { const y = -h + 4 - i * 7; const hw = (w / 2 + 11) * (1 - (i * 7) / (h - 4 + Math.abs(peak) - h)); ctx.moveTo(-hw + 4, y); ctx.lineTo(hw - 4, y); }
    ctx.stroke(); ink(ctx);
    if (tier >= 2) { ctx.fillStyle = '#86B874'; for (const x of [-18, 6, 20]) { circle(ctx, x, -h + 1, 3); ctx.fill(); } }
    // Giebelzeichen: gekreuzte Äxte (golden ab Stufe 11)
    if (tier >= 3) {
      const c = tier >= 4 ? '#F2C14E' : '#C9D1D9', gy = peak + 13;
      for (const d of [-1, 1]) { ctx.save(); ctx.translate(0, gy); ctx.rotate(d * 0.7); ink(ctx, 1.5);
        rr(ctx, -1, -6, 2, 12, 1); fillStroke(ctx, '#7A5640'); rr(ctx, -1, -7, 5 * d || 5, 4, 1); fillStroke(ctx, c); ctx.restore(); }
    }
    return { top: tier >= 3 ? peak - 2 : peak, w: w + 10 };
  }

  // Farm: Scheune mit Mansarddach, später mit Silo und Wetterhahn
  function farm(lvl, unlocked) {
    const tier = tierOf(lvl);
    if (!tier) return ruin(unlocked);
    const w = 50 + (tier >= 3 ? 4 : 0), h = 24 + tier * 2;
    // Feld rechts
    const rows = Math.min(5, tier + 1);
    ink(ctx, 1.8);
    for (let r = 0; r < rows; r++) {
      const y = -3 - r * 5;
      rr(ctx, 30, y - 3, 19, 4, 2); fillStroke(ctx, '#9C7A58');
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = tier >= 2 && r % 2 ? '#F2C14E' : '#6BBF59';
        circle(ctx, 34 + k * 6, y - 4 + Math.sin(t * 2 + k + r) * 0.6, 2.4); ctx.fill();
      }
    }
    // links: Heuballen bzw. Silo
    let top;
    if (tier >= 3) {
      const sx = -w / 2 - 11;
      ink(ctx); rr(ctx, sx - 9, -50, 18, 50, 3); fillStroke(ctx, '#D9CDB4');
      ctx.lineWidth = 1.2; ctx.beginPath(); for (let y = -40; y < 0; y += 10) { ctx.moveTo(sx - 9, y); ctx.lineTo(sx + 9, y); } ctx.stroke(); ink(ctx);
      ctx.beginPath(); ctx.moveTo(sx - 10, -49); ctx.arc(sx, -49, 10, Math.PI, 0); ctx.closePath(); fillStroke(ctx, tier >= 4 ? '#F2C14E' : '#8E9AAF');
      top = -59;
    } else if (tier >= 2) { ink(ctx); ellipse(ctx, -w / 2 - 8, -7, 9, 7); fillStroke(ctx, '#E3C16F'); }
    // Scheunenwand
    const wall = tier === 1 ? '#C08F62' : '#C8553D';
    ink(ctx);
    rr(ctx, -w / 2, -h, w, h, 2); fillStroke(ctx, wall);
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(59,42,47,.35)'; ctx.beginPath();
    for (let x = -w / 2 + 7; x < w / 2; x += 7) { ctx.moveTo(x, -h + 2); ctx.lineTo(x, -2); }
    ctx.stroke(); ink(ctx);
    const trim = tier === 1 ? '#E9C99C' : '#FBF3E0';
    // Großes Tor mit Kreuzstreben
    rr(ctx, -12, -21, 24, 21, 1); fillStroke(ctx, tier === 1 ? '#7A5640' : '#A83F2C');
    ctx.strokeStyle = trim; ctx.lineWidth = 2.2; ctx.beginPath();
    ctx.rect(-10.5, -19.5, 21, 19); ctx.moveTo(0, -19.5); ctx.lineTo(0, -0.5);
    ctx.moveTo(-10.5, -19.5); ctx.lineTo(0, -0.5); ctx.moveTo(0, -19.5); ctx.lineTo(10.5, -0.5); ctx.stroke(); ink(ctx);
    // Mansarddach
    const k1 = -h - 13, peak = -h - 25 - tier;
    const roof = tier === 1 ? '#E3C16F' : tier >= 4 ? '#5B6B8C' : '#6B3F3A';
    poly([[-w / 2 - 6, -h + 3], [-w / 2 + 2, k1], [0, peak], [w / 2 - 2, k1], [w / 2 + 6, -h + 3]], roof);
    if (tier >= 2) { ctx.strokeStyle = trim; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-w / 2 - 3, -h + 1); ctx.lineTo(-w / 2 + 3, k1 + 1); ctx.lineTo(0, peak + 3); ctx.lineTo(w / 2 - 3, k1 + 1); ctx.lineTo(w / 2 + 3, -h + 1); ctx.stroke(); ink(ctx); }
    // Heuluke
    rr(ctx, -6, k1 - 2, 12, 10, 1.5); fillStroke(ctx, '#3B2A2F');
    ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i < 4; i++) { ctx.moveTo(-4 + i * 2.6, k1 + 8); ctx.lineTo(-5 + i * 3, k1 + 3); }
    ctx.stroke(); ink(ctx);
    top = Math.min(top ?? 0, peak);
    // Wetterhahn
    if (tier >= 3) {
      ink(ctx, 1.8); ctx.beginPath(); ctx.moveTo(0, peak); ctx.lineTo(0, peak - 12); ctx.stroke();
      const sw = Math.sin(t * 1.2) * 0.15;
      ctx.save(); ctx.translate(0, peak - 14); ctx.scale(Math.cos(sw) || 1, 1);
      ctx.beginPath(); ctx.moveTo(-6, 2); ctx.quadraticCurveTo(-2, -6, 3, -4); ctx.lineTo(6, -7); ctx.lineTo(5, -2); ctx.lineTo(7, 2); ctx.closePath();
      fillStroke(ctx, tier >= 4 ? '#F2C14E' : '#6E7682'); ctx.restore();
      top = Math.min(top, peak - 20);
    }
    return { top, w: w + 18 };
  }

  // Schmiede: niedriges Steinhaus mit Pultdach, offener Esse und großem Kamin
  function schmiede(lvl, unlocked) {
    const tier = tierOf(lvl);
    if (!tier) return ruin(unlocked);
    const w = 58, h = 26 + tier * 2;
    // Amboss
    ink(ctx, 2);
    rr(ctx, -48, -13, 17, 6, 2); fillStroke(ctx, '#6E7682');
    ctx.beginPath(); ctx.moveTo(-48, -12); ctx.lineTo(-53, -11); ctx.lineTo(-48, -8); ctx.closePath(); fillStroke(ctx, '#6E7682');
    rr(ctx, -43, -7, 8, 7, 1); fillStroke(ctx, '#6E7682');
    // Kamin links (hinter dem Dach)
    const cTop = -h - 30 - tier * 4;
    ink(ctx); rr(ctx, -w / 2 + 2, cTop, 14, -cTop - 4, 2); fillStroke(ctx, '#9C948A');
    ctx.lineWidth = 1; ctx.beginPath();
    for (let y = cTop + 7; y < -h; y += 7) { ctx.moveTo(-w / 2 + 2, y); ctx.lineTo(-w / 2 + 16, y); }
    ctx.stroke(); ink(ctx);
    rr(ctx, -w / 2, cTop - 4, 18, 6, 2); fillStroke(ctx, '#6E7682');
    smoke(-w / 2 + 9, cTop - 6, 5, 46);
    // Wand: Holz (Stufe 1-3), sonst Bruchstein
    ink(ctx);
    poly([[-w / 2, 0], [-w / 2, -h - 10], [w / 2, -h + 2], [w / 2, 0]], tier === 1 ? '#A47E5B' : '#B9B2A6');
    ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(59,42,47,.4)'; ctx.beginPath();
    if (tier === 1) { for (let x = -w / 2 + 8; x < w / 2; x += 8) { ctx.moveTo(x, -2); ctx.lineTo(x, -h - 8 + (x + w / 2) * 10 / w * 1.2 + 2); } }
    else { for (let r = 0, y = -7; y > -h - 4; y -= 7, r++) { ctx.moveTo(-w / 2 + 2, y); ctx.lineTo(w / 2 - 2, y); for (let x = -w / 2 + (r % 2 ? 6 : 12); x < w / 2; x += 12) { ctx.moveTo(x, y); ctx.lineTo(x, y + 7); } } }
    ctx.stroke(); ink(ctx);
    // Offene Esse mit Glut
    const fx = 10;
    ctx.beginPath(); ctx.moveTo(fx - 13, 0); ctx.lineTo(fx - 13, -14); ctx.arc(fx, -14, 13, Math.PI, 0); ctx.lineTo(fx + 13, 0); ctx.closePath();
    fillStroke(ctx, '#3B2A2F');
    const fl = 0.75 + Math.sin(t * 9) * 0.12 + Math.sin(t * 23) * 0.06;
    const g = ctx.createRadialGradient(fx, -4, 1, fx, -4, 16);
    g.addColorStop(0, `rgba(255,214,120,${fl})`); g.addColorStop(0.5, `rgba(243,146,55,${fl * 0.8})`); g.addColorStop(1, 'rgba(243,146,55,0)');
    ctx.fillStyle = g; ctx.fillRect(fx - 12, -26, 24, 26);
    ctx.fillStyle = '#F39237'; for (let i = 0; i < 3; i++) { circle(ctx, fx - 6 + i * 6, -3, 3 + Math.sin(t * 8 + i * 2) * 0.8); ctx.fill(); }
    // Pultdach
    const roof = tier === 1 ? '#8C6A4A' : tier >= 3 ? '#5B6B8C' : '#6E7682';
    poly([[-w / 2 - 6, -h - 8], [w / 2 + 9, -h + 4], [w / 2 + 9, -h + 9], [-w / 2 - 6, -h - 2]], roof);
    if (tier >= 4) { ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-w / 2 - 4, -h - 9); ctx.lineTo(w / 2 + 7, -h + 3); ctx.stroke(); ink(ctx); }
    // Schild mit Hammer am Ausleger
    ink(ctx, 2);
    ctx.beginPath(); ctx.moveTo(w / 2, -h + 6); ctx.lineTo(w / 2 + 12, -h + 6); ctx.stroke();
    ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(w / 2 + 6, -h + 6); ctx.lineTo(w / 2 + 6, -h + 10); ctx.moveTo(w / 2 + 16, -h + 6); ctx.lineTo(w / 2 + 16, -h + 10); ctx.stroke(); ink(ctx, 2);
    const sw = Math.sin(t * 1.6) * 0.06;
    ctx.save(); ctx.translate(w / 2 + 11, -h + 10); ctx.rotate(sw);
    rr(ctx, -8, 0, 16, 13, 3); fillStroke(ctx, tier >= 4 ? '#F2C14E' : '#E9C99C');
    ctx.save(); ctx.rotate(-0.6); rr(ctx, -0.8, 1, 1.6, 9, 0.8); fillStroke(ctx, '#7A5640'); rr(ctx, -4, 0, 8, 3.5, 1); fillStroke(ctx, '#6E7682'); ctx.restore();
    ctx.restore();
    let top = cTop - 4;
    if (tier >= 3) top = flag(-w / 2 + 9 + 12, -h - 9, '#8ECAE6') - 2;
    // Funken aus der Esse
    if (Math.random() < 0.1) parts.push({ x: curX + fx * curS, y: curY - 10 * curS, vx: (Math.random() - 0.5) * 30, vy: -45, life: 0.5, max: 0.5, color: '#F39237', r: 1.6, g: 80 });
    return { top: Math.min(top, cTop - 4), w: w + 14 };
  }

  function dorfplatz(lvl) {
    ink(ctx, 2);
    if (lvl >= 3) { // Pflaster
      ellipse(ctx, 0, -6, 46, 10); fillStroke(ctx, '#D9CDB4');
      ctx.fillStyle = 'rgba(59,42,47,.18)';
      for (let i = 0; i < 9; i++) { circle(ctx, -36 + i * 9, -6 + (i % 2 ? 3 : -3), 1.6); ctx.fill(); }
    }
    if (lvl >= 2) { // Blumenbeete
      for (const sx of [-38, 38]) {
        ellipse(ctx, sx, -4, 9, 5); fillStroke(ctx, '#7FB069');
        for (let k = 0; k < 3; k++) { ctx.fillStyle = ['#E07A5F', '#F2C14E', '#B8A1D9'][k]; circle(ctx, sx - 5 + k * 5, -7, 2.2); ctx.fill(); }
      }
    }
    let top;
    if (lvl >= 4) { // Springbrunnen
      ellipse(ctx, 0, -8, 24, 7); fillStroke(ctx, '#B9B2A6');
      ellipse(ctx, 0, -10, 19, 4.5); ctx.fillStyle = '#8ECAE6'; ctx.fill();
      rr(ctx, -4, -34, 8, 24, 3); fillStroke(ctx, '#B9B2A6');
      ellipse(ctx, 0, -34, 10, 3.5); fillStroke(ctx, '#B9B2A6');
      ctx.strokeStyle = 'rgba(142,202,230,.9)'; ctx.lineWidth = 2.5;
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -36); ctx.quadraticCurveTo(d * 10, -50 - Math.sin(t * 6) * 2, d * 15, -12); ctx.stroke(); }
      top = -52;
    } else { // Brunnen
      rr(ctx, -16, -20, 32, 20, 6); fillStroke(ctx, '#B9B2A6');
      ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-16, -10); ctx.lineTo(16, -10); ctx.moveTo(-5, -20); ctx.lineTo(-5, -10); ctx.moveTo(6, -10); ctx.lineTo(6, 0); ctx.stroke(); ink(ctx, 2);
      rr(ctx, -14, -46, 3, 26, 1); fillStroke(ctx, '#7A5640');
      rr(ctx, 11, -46, 3, 26, 1); fillStroke(ctx, '#7A5640');
      tri(ctx, -22, -42, 22, -42, 0, -58); fillStroke(ctx, '#C8553D');
      rr(ctx, -2, -40, 4, 12, 1); fillStroke(ctx, '#9C7A58');
      top = -58;
    }
    if (lvl >= 5) { // Wimpelkette
      ink(ctx, 2);
      rr(ctx, -46, -60, 3, 60, 1); fillStroke(ctx, '#7A5640');
      rr(ctx, 43, -60, 3, 60, 1); fillStroke(ctx, '#7A5640');
      ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-44, -58); ctx.quadraticCurveTo(0, -44, 44, -58); ctx.stroke();
      const cols = ['#E07A5F', '#F2C14E', '#8ECAE6', '#7FB069', '#B8A1D9'];
      for (let i = 0; i < 9; i++) {
        const u = (i + 0.5) / 9, x = -44 + 88 * u, y = -58 + 28 * u * (1 - u) + Math.sin(t * 3 + i) * 0.8;
        tri(ctx, x - 4, y, x + 4, y, x, y + 8); ctx.fillStyle = cols[i % 5]; ctx.fill(); ctx.lineWidth = 1; ctx.stroke();
      }
      top = -66;
    }
    return { top, w: 70 };
  }

  // Taverne: zweistöckiges Gasthaus mit vorkragendem Fachwerk-Obergeschoss
  // Stufe 1 noch schief; ab Stufe 2 gerade, mit Wrens Bogen und Zielscheibe.
  function taverne(lvl) {
    ctx.save();
    if (lvl <= 1) ctx.rotate(-0.04);
    const tier = Math.max(2, tierOf(lvl));
    const w = 56 + (lvl >= 4 ? 6 : 0), h1 = 22, h2 = 20, jw = w + 8;
    // Fässer links
    barrel(-w / 2 - 8, 0, 5.5);
    if (lvl >= 3) barrel(-w / 2 - 19, 0, 5.5);
    // Erdgeschoss
    ink(ctx);
    rr(ctx, -w / 2, -h1, w, h1, 2); fillStroke(ctx, tier >= 3 ? '#D9CDB4' : '#E9D3B0');
    if (tier >= 3) { ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(59,42,47,.35)'; ctx.beginPath(); for (let y = -7; y > -h1; y -= 7) { ctx.moveTo(-w / 2 + 2, y); ctx.lineTo(w / 2 - 2, y); } ctx.stroke(); ink(ctx); }
    // Doppeltür, warm leuchtend
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-9, -12); ctx.arc(0, -12, 9, Math.PI, 0); ctx.lineTo(9, 0); ctx.closePath(); fillStroke(ctx, '#7A5640');
    ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(0, 0); ctx.stroke(); ink(ctx);
    // Fenster unten (Licht)
    for (const x of [-w / 2 + 6, w / 2 - 18]) { rr(ctx, x, -16, 12, 9, 2); fillStroke(ctx, '#FFE7A0'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 6, -16); ctx.lineTo(x + 6, -7); ctx.stroke(); ink(ctx); }
    // Obergeschoss (vorkragend), Fachwerk
    rr(ctx, -jw / 2, -h1 - 4, jw, 5, 1); fillStroke(ctx, '#7A5640');
    rr(ctx, -jw / 2 + 2, -h1 - h2 - 3, jw - 4, h2, 2); fillStroke(ctx, '#F7E2C2');
    ctx.strokeStyle = '#7A5640'; ctx.lineWidth = 2.5; ctx.beginPath();
    const top2 = -h1 - h2 - 3, bot2 = -h1 - 4;
    for (const x of [-jw / 2 + 12, -6, 6, jw / 2 - 12]) { ctx.moveTo(x, top2 + 1); ctx.lineTo(x, bot2); }
    ctx.moveTo(-jw / 2 + 3, top2 + 2); ctx.lineTo(-jw / 2 + 12, bot2); ctx.moveTo(jw / 2 - 3, top2 + 2); ctx.lineTo(jw / 2 - 12, bot2);
    ctx.stroke(); ink(ctx);
    for (const x of [-20, 9]) {
      rr(ctx, x, top2 + 5, 11, 9, 2); fillStroke(ctx, '#FFE7A0');
      if (lvl >= 3) { rr(ctx, x - 1, top2 + 14, 13, 3.5, 1.5); fillStroke(ctx, '#7FB069'); ctx.fillStyle = '#E07A5F'; circle(ctx, x + 3, top2 + 14, 1.8); ctx.fill(); circle(ctx, x + 8, top2 + 14, 1.8); ctx.fill(); }
    }
    // Steiles Dach mit Gaube und Kamin
    const peak = top2 - 26 - (lvl >= 4 ? 4 : 0);
    rr(ctx, jw / 2 - 20, peak + 8, 9, 18, 2); fillStroke(ctx, '#B5835A');
    smoke(jw / 2 - 15.5, peak + 6, 3, 24); ink(ctx);
    const roof = tier >= 3 ? '#5B6B8C' : '#C8553D';
    poly([[-jw / 2 - 6, top2 + 3], [jw / 2 + 6, top2 + 3], [0, peak]], roof);
    if (tier >= 4) { ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-jw / 2 - 2, top2); ctx.lineTo(0, peak + 5); ctx.lineTo(jw / 2 + 2, top2); ctx.stroke(); ink(ctx); }
    rr(ctx, -6, peak + 12, 12, 10, 2); fillStroke(ctx, '#FFE7A0');
    // Wirtshausschild mit Krug am Ausleger
    ink(ctx, 2);
    ctx.beginPath(); ctx.moveTo(-jw / 2 + 2, bot2 - 6); ctx.lineTo(-jw / 2 - 12, bot2 - 6); ctx.stroke();
    ctx.save(); ctx.translate(-jw / 2 - 8, bot2 - 6); ctx.rotate(Math.sin(t * 1.4) * 0.07);
    ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-5, 3); ctx.moveTo(5, 0); ctx.lineTo(5, 3); ctx.stroke(); ink(ctx, 2);
    rr(ctx, -8, 3, 16, 13, 3); fillStroke(ctx, '#F2C14E');
    rr(ctx, -4, 5.5, 7, 8, 1.5); fillStroke(ctx, '#FBF3E0'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(3, 9.5, 2.5, -1.4, 1.4); ctx.stroke();
    ctx.restore(); ink(ctx);
    let top = peak;
    if (lvl >= 2) {
      // Bogen und Zielscheibe neben der Tür
      ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(w / 2 + 6, -12, 11, -1.2, 1.2); ctx.stroke();
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#B5835A'; ctx.beginPath(); ctx.arc(w / 2 + 6, -12, 11, -1.2, 1.2); ctx.stroke();
      ink(ctx, 2);
      circle(ctx, w / 2 + 16, -8, 7.5); fillStroke(ctx, '#FBF3E0'); circle(ctx, w / 2 + 16, -8, 4.2); fillStroke(ctx, '#E07A5F'); circle(ctx, w / 2 + 16, -8, 1.4); fillStroke(ctx, '#FBF3E0');
      // Laterne an der Tür
      const glow = 0.6 + Math.sin(t * 3) * 0.15;
      ctx.fillStyle = `rgba(255,231,160,${glow})`; circle(ctx, 14, -h1 + 4, 4); ctx.fill(); ctx.stroke();
    }
    if (tier >= 3) top = flag(0, peak, '#F2C14E');
    ctx.restore();
    return { top, w: jw + 24 };
  }

  let curX = 0, curY = 0, curS = 1, frameDt = 1 / 60;

  function drawBuilding(id, x, gy, s, lvl) {
    const a = anim[id];
    let sx = 1, sy = 1;
    if (a) {
      a.bounce = Math.max(0, a.bounce - frameDt * 1.6);
      const k = a.bounce;
      sy = 1 + Math.sin(k * Math.PI * 3) * 0.12 * k;
      sx = 1 - Math.sin(k * Math.PI * 3) * 0.06 * k;
    }
    curX = x; curY = gy; curS = s;
    ctx.save();
    ctx.translate(x, gy);
    ctx.scale(s * sx, s * sy);
    const state = getState();
    let info;
    switch (id) {
      case 'holzfaeller': info = holzfaeller(lvl); break;
      case 'farm': info = farm(lvl, isUnlocked(state, 'farm')); break;
      case 'schmiede': info = schmiede(lvl, isUnlocked(state, 'schmiede')); break;
      case 'dorfplatz': info = dorfplatz(lvl); break;
    }
    ctx.restore();
    return { top: gy + info.top * s, half: (info.w / 2 + 14) * s };
  }

  function label(text, x, y, sz = 12, color = '#FBF3E0') {
    ctx.font = `800 ${sz}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
    ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
  }

  function render(dt) {
    const { W, H, dpr } = size();
    if (!W) return;
    t += dt; frameDt = dt;
    const state = getState();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const gy = groundY(H);
    background(W, H, gy);
    hits = [];
    let tavHit = null;
    const s = Math.min(1.15, W / 400);

    // Hintergrundreihe: Taverne + zurückgekehrte Bewohner
    const backY = gy - 30, bs = s * 0.62;
    const homes = Math.min(BACK_HOUSES.length, level(state, 'dorfplatz'));
    const homeTier = level(state, 'dorfplatz') >= 4 ? 2 : 1;
    for (let i = 0; i < homes; i++) {
      ctx.save(); ctx.translate(W * BACK_HOUSES[i], backY); ctx.scale(bs, bs);
      house(homeTier, { w: 46, wall: ['#F4E7CF', '#FBE9D0', '#EFE3CC'][i % 3] });
      ctx.restore();
    }
    {
      const lvl = level(state, 'taverne');
      const a = anim.taverne;
      let sy = 1;
      if (a) { a.bounce = Math.max(0, a.bounce - dt * 1.6); sy = 1 + Math.sin(a.bounce * Math.PI * 3) * 0.12 * a.bounce; }
      const ts = bs * 1.1, tx = W * TAVERNE_X;
      ctx.save(); ctx.translate(tx, backY - 2); ctx.scale(ts, ts * sy); const info = taverne(lvl); ctx.restore();
      const top = backY + info.top * ts, half = (info.w / 2 + 10) * ts;
      tavHit = { id: 'taverne', kind: 'building', x0: tx - half, x1: tx + half, y0: top - 6, y1: backY + 4 };
      label(`Taverne ${lvl}`, tx, top - 8, 10);
      if (upgradeStatus(state, 'taverne').ok) {
        const ax = tx + half - 4, ay = top + 6 + Math.sin(t * 5) * 3;
        ink(ctx, 2); circle(ctx, ax, ay, 10); fillStroke(ctx, '#F2C14E');
        ctx.beginPath(); ctx.moveTo(ax - 4.5, ay + 1); ctx.lineTo(ax, ay - 4.5); ctx.lineTo(ax + 4.5, ay + 1);
        ctx.moveTo(ax, ay - 4); ctx.lineTo(ax, ay + 5); ctx.stroke();
      }
    }

    // Vordere Reihe
    for (const id of Object.keys(SPOTS)) {
      const x = W * SPOTS[id], lvl = level(state, id);
      const box = drawBuilding(id, x, gy, s, lvl);
      hits.push({ id, kind: 'building', x0: x - box.half, x1: x + box.half, y0: box.top - 10, y1: gy + 12 });
      // Namensschild
      label(lvl > 0 ? `${BUILDINGS[id].name} ${lvl}` : BUILDINGS[id].name, x, gy + 9, 11);
      // Upgrade möglich → goldener Pfeil
      if (upgradeStatus(state, id).ok) {
        const ax = x + box.half - 12, ay = box.top + 4 + Math.sin(t * 5) * 3;
        ink(ctx, 2); circle(ctx, ax, ay, 10); fillStroke(ctx, '#F2C14E');
        ctx.beginPath(); ctx.moveTo(ax - 4.5, ay + 1); ctx.lineTo(ax, ay - 4.5); ctx.lineTo(ax + 4.5, ay + 1);
        ctx.moveTo(ax, ay - 4); ctx.lineTo(ax, ay + 5); ctx.stroke();
      }
      // Holzblase über dem Holzfäller
      if (id === 'holzfaeller') {
        const stored = Math.floor(state.village.stored.holz);
        if (stored >= Math.max(1, storageCap(state) * 0.05)) {
          const bx = x - 6, by = box.top - 22 + Math.sin(t * 3) * 3;
          const full = stored >= storageCap(state);
          ink(ctx, 2.5); circle(ctx, bx, by, 19); fillStroke(ctx, full ? '#FFE7A0' : '#FFFBF0');
          tri(ctx, bx - 5, by + 16, bx + 5, by + 16, bx, by + 25); fillStroke(ctx, full ? '#FFE7A0' : '#FFFBF0');
          rr(ctx, bx - 10, by - 9, 20, 12, 5); fillStroke(ctx, '#B5835A');
          circle(ctx, bx + 5, by - 3, 4.5); fillStroke(ctx, '#E9C99C');
          label(fmt(stored), bx, by + 9, 10, '#FBF3E0');
          hits.unshift({ kind: 'collect', circle: true, x: bx, y: by, r: 26 });
        }
      }
    }

    // Taverne liegt hinten: zuletzt prüfen, damit die vorderen Gebäude Vorrang haben
    if (tavHit) hits.push(tavHit);

    // Partikel
    parts = parts.filter((p) => (p.life -= dt) > 0);
    for (const p of parts) {
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2; p.vy *= 1 - dt * 2;
      ctx.globalAlpha = Math.min(1, p.life / p.max * 1.5);
      ctx.fillStyle = p.color;
      if (p.star) { star(ctx, p.x, p.y, p.r); ctx.fill(); } else { circle(ctx, p.x, p.y, p.r); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    texts = texts.filter((x) => (x.life -= dt) > 0);
    for (const x of texts) {
      x.y -= dt * 22;
      ctx.globalAlpha = Math.min(1, x.life / x.max * 2.5);
      label(x.text, x.x, x.y, x.size, x.color);
    }
    ctx.globalAlpha = 1;
  }

  return { render, tap };
}
