// Zauber- und Fernkampf-Effekte für die Kampfszene (Canvas).
// Jede Fähigkeit hat einen Stil (FX_STYLE); Geschosse fliegen vom Werfer zum Ziel und schlagen genau
// zum Trefferzeitpunkt ein (impact = Sekunden ab jetzt, in Spielzeit inkl. Tempo).

// Stil je Fähigkeit (Helden + Gegner). Alles, was hier nicht steht, ist Nahkampf (Sprung + Hieb).
export const FX_STYLE = {
  // Pfeile, Speere, Würfe
  schuss: 'arrow', doppelschuss: 'arrow', adlerauge: 'arrow', sturmpfeil: 'arrow', knochenpfeil: 'arrow', speer: 'arrow',
  schleuder: 'rock', erdklumpen: 'rock', schaedelwurf: 'rock',
  pfeilregen: 'rain', funkenregen: 'rainFire',
  // Feuer
  feuerball: 'fireball', feuerblitz: 'fireball', feuerwurf: 'fireball', funkenspucke: 'fireball',
  meteor: 'meteor', ausbruch: 'meteor', lawinenwurf: 'snowball', lavaschwall: 'wave',
  // Blitz
  funke: 'zap', ahnenblitz: 'zap', kettenblitz: 'chain',
  // Eis
  frostnova: 'frost', eiszapfen: 'shard', eisblick: 'shard', frosthauch: 'breath', frostatem: 'breath',
  // Licht / Schatten
  laeuterung: 'sunray', gottesurteil: 'sunray', schattenschritt: 'shadow', schattentanz: 'shadow',
  // Natur
  dornen: 'thorn', ranken: 'vines', wildwuchs: 'vines', ranke: 'vines', sporen: 'spores',
  // Barde, Bär, Geister, Rauch
  spottvers: 'notes', schlaflied: 'notes', bruellen: 'roar',
  spukhauch: 'ghost', flackern: 'ghost', aschewolke: 'smoke', rauchbombe: 'smoke', glutblick: 'zap',
  knochensturm: 'storm',
};
// Flugzeit bis zum Einschlag je Stil (Sekunden)
export const FX_TIME = {
  arrow: 0.36, rock: 0.42, rain: 0.55, rainFire: 0.55, fireball: 0.5, meteor: 0.6, snowball: 0.55, wave: 0.45,
  zap: 0.24, chain: 0.24, frost: 0.34, shard: 0.38, breath: 0.42, sunray: 0.38, shadow: 0.3,
  thorn: 0.38, vines: 0.36, spores: 0.5, notes: 0.5, roar: 0.3, ghost: 0.45, smoke: 0.38, storm: 0.42,
};
const CAST = 0.1; // so lange holt der Werfer aus, dann fliegt das Geschoss

const ELC = { feuer: '#F39237', eis: '#8ECAE6', blitz: '#F2C14E', licht: '#FFE58A', schatten: '#9B7FD1', poison: '#A7E07A', phys: '#E8E2D0' };
const rnd = (a, b) => a + Math.random() * (b - a);
// Weiche Wolken-Tupfer: einmal je Farbe vorgezeichnet (Mitte kräftig, Rand verlaufend, heller Glanz oben)
const PUFF = new Map();
function puffSprite(color) {
  let c = PUFF.get(color); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = color; g.beginPath(); g.arc(32, 32, 31, 0, Math.PI * 2); g.fill();
  const hl = g.createRadialGradient(24, 22, 2, 24, 22, 22); hl.addColorStop(0, 'rgba(255,255,255,.35)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hl; g.fillRect(0, 0, 64, 64);
  g.globalCompositeOperation = 'destination-in';
  const m = g.createRadialGradient(32, 32, 4, 32, 32, 31); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.55, 'rgba(0,0,0,.75)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = m; g.fillRect(0, 0, 64, 64);
  PUFF.set(color, c); return c;
}

export function createSpellFx() {
  let list = [], parts = [];

  // ---------- Partikel ----------
  function part(o) { parts.push({ wait: 0, g: 0, drag: 0, size: 3, glow: false, shape: 'sq', rot: 0, vr: 0, ...o, max: o.life }); }
  function burst(x, y, color, n, o = {}) {
    for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), v = rnd(o.vmin ?? 50, o.vmax ?? 150);
      part({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up ?? 30), life: rnd(0.3, o.life ?? 0.55), color, size: rnd(2.5, o.size ?? 5), g: o.g ?? 220, glow: o.glow ?? true, wait: o.wait ?? 0, shape: o.shape || 'sq', drag: o.drag ?? 0 }); }
  }
  function puff(x, y, color, n, o = {}) {
    const cols = Array.isArray(color) ? color : [color];
    for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), sp = rnd(20, o.spread ?? 60);
      part({ x: x + rnd(-10, 10), y: y + rnd(-8, 8), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - rnd(10, 35), life: rnd(0.7, o.life ?? 1.0), color: cols[i % cols.length], size: rnd(10, o.size ?? 17), g: -14, shape: 'puff', wait: (o.wait ?? 0) + i * (o.stagger ?? 0.02), drag: 2.2 }); }
  }

  // ---------- Effekte anlegen ----------
  // o: { x0,y0 (Werfer), x1,y1 (Ziel, Körpermitte), gy (Boden), impact, first, prev (x,y des vorigen Ziels), dir, color, crit }
  function spawn(style, o) {
    const dir = o.dir || (o.x1 >= o.x0 ? 1 : -1), t0 = -Math.max(0, o.impact - (FX_TIME[style] || 0.3) + CAST);
    const e = { style, t: t0, ...o, dir, fly: Math.max(0.12, o.impact - CAST), done: false };
    // Werfer-Seite nur beim ersten Ziel (sonst stapeln sich Geschosse)
    if (!o.first && ['fireball', 'arrow', 'rock', 'thorn', 'shard', 'snowball', 'spores', 'notes', 'ghost', 'zap'].includes(style)) e.noFly = true;
    if (style === 'chain' && o.prev) { e.x0 = o.prev[0]; e.y0 = o.prev[1]; }
    list.push(e);
  }

  // ---------- Zeichnen ----------
  function draw(ctx, dt, ad) {
    list = list.filter((e) => !e.done);
    for (const e of list) { e.t += ad; if (e.t >= 0) stepAll(ctx, e, ad); }
    parts = parts.filter((p) => p.wait > 0 || (p.life -= ad) > 0);
    for (const p of parts) {
      if (p.wait > 0) { p.wait -= ad; continue; }
      p.x += p.vx * ad; p.y += p.vy * ad; p.vy += p.g * ad;
      if (p.drag) { p.vx *= 1 - p.drag * ad; p.vy *= 1 - p.drag * ad; }
      p.rot += p.vr * ad;
      const k = p.life / p.max;
      ctx.save();
      if (p.glow) ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = p.shape === 'puff' ? Math.min(1, (1 - k) * 6, k * 1.6) * 0.85 : Math.min(1, k * 1.8);
      ctx.fillStyle = p.color;
      if (p.shape === 'puff') { const sz = p.size * (1.9 - k * 0.9); ctx.drawImage(puffSprite(p.color), p.x - sz, p.y - sz, sz * 2, sz * 2); }
      else if (p.shape === 'note') { ctx.font = `bold ${p.size}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(p.char || '♪', p.x, p.y); }
      else if (p.shape === 'shard') { ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.lineTo(p.size * 0.4, 0); ctx.lineTo(0, p.size); ctx.lineTo(-p.size * 0.4, 0); ctx.closePath(); ctx.fill(); }
      else { const s = p.size * (0.4 + 0.6 * k); ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s); }
      ctx.restore();
    }
  }

  const lerp = (a, b, k) => a + (b - a) * k;
  function glowBall(ctx, x, y, r, inner, outer) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
    g.addColorStop(0, inner); g.addColorStop(0.35, outer); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  function zigzag(ctx, x0, y0, x1, y1, seed, color, width) {
    const n = 7; ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let i = 1; i < n; i++) { const k = i / n, off = Math.sin(seed * 13.7 + i * 7.3) * 12; ctx.lineTo(lerp(x0, x1, k) + off * 0.3, lerp(y0, y1, k) + off); }
    ctx.lineTo(x1, y1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = color; ctx.globalAlpha = 0.45; ctx.lineWidth = width * 3; ctx.stroke();
    ctx.globalAlpha = 1; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = width; ctx.stroke(); ctx.restore();
  }
  // Position eines Geschosses auf dem Flug (k 0..1), mit Bogen
  function flyPos(e, k, arc = 18) { return [lerp(e.x0, e.x1, k), lerp(e.y0, e.y1, k) - Math.sin(k * Math.PI) * arc]; }

  function impactOnce(e, fn) { if (!e.hit) { e.hit = true; fn(); } }

  function step(ctx, e, ad) {
    const t = e.t, k = Math.min(1, t / e.fly), arrived = t >= e.fly;
    const S = e.style;
    switch (S) {
      case 'arrow': case 'rock': case 'thorn': case 'shard': case 'snowball': {
        if (!e.noFly && !arrived) {
          const arc = S === 'rock' || S === 'snowball' ? 40 : S === 'arrow' ? 14 : 8;
          const [x, y] = flyPos(e, k, arc), [xn, yn] = flyPos(e, Math.min(1, k + 0.05), arc), ang = Math.atan2(yn - y, xn - x);
          ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(1.35, 1.35);
          if (S === 'arrow') { ctx.strokeStyle = 'rgba(255,248,225,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-10, 0); ctx.stroke();
            ctx.strokeStyle = '#6B4A2E'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(6, 0); ctx.stroke();
            ctx.fillStyle = '#E8E2D0'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(4, -3.5); ctx.lineTo(4, 3.5); ctx.fill();
            ctx.fillStyle = '#F2C14E'; ctx.fillRect(-16, -3, 4, 6); }
          else if (S === 'rock') { ctx.rotate(t * 14); ctx.fillStyle = '#8A7A68'; ctx.strokeStyle = '#3A2E28'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
          else if (S === 'thorn') { ctx.fillStyle = '#7FB069'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-8, -3); ctx.lineTo(-8, 3); ctx.fill(); }
          else if (S === 'snowball') { ctx.fillStyle = '#F4FBFF'; ctx.strokeStyle = '#8ECAE6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
          else { ctx.fillStyle = '#DFF4FF'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(0, -4); ctx.lineTo(-10, 0); ctx.lineTo(0, 4); ctx.fill(); glowBall(ctx, 0, 0, 5, 'rgba(200,240,255,.7)', 'rgba(142,202,230,.25)'); }
          ctx.restore();
          if (S === 'shard' && Math.random() < 0.6) part({ x, y, vx: rnd(-20, 20), vy: rnd(-20, 20), life: 0.3, color: '#BFE6F5', size: 3, glow: true });
          if (S === 'snowball' && Math.random() < 0.5) part({ x, y, vx: rnd(-30, 30), vy: rnd(-10, 30), life: 0.4, color: '#FFFFFF', size: 3 });
        }
        if (arrived) impactOnce(e, () => {
          if (S === 'rock') burst(e.x1, e.y1, '#9A8A76', 9, { glow: false, g: 300 });
          else if (S === 'shard') { for (let i = 0; i < 9; i++) part({ x: e.x1, y: e.y1, vx: rnd(-140, 140), vy: rnd(-160, 40), life: rnd(0.35, 0.6), color: '#CFEFFF', size: rnd(4, 8), g: 300, shape: 'shard', vr: rnd(-12, 12), glow: true }); }
          else if (S === 'snowball') { burst(e.x1, e.y1, '#FFFFFF', 22, { glow: false, g: 260, size: 7 }); puff(e.x1, e.y1 + 10, ['#F4FBFF', '#DDEFF8'], 7, { spread: 50 }); }
          else if (S === 'thorn') burst(e.x1, e.y1, '#8BD17A', 8, { g: 200 });
          e.done = true;
        });
        break;
      }
      case 'fireball': case 'meteor': {
        const big = S === 'meteor';
        if (!e.noFly && !arrived) {
          let x, y;
          if (big) { const sx = e.x1 - e.dir * 70, sy = -30; x = lerp(sx, e.x1, k * k); y = lerp(sy, e.y1, k * k); }
          else [x, y] = flyPos(e, k, 22);
          const r = big ? 15 : 10;
          glowBall(ctx, x, y, r, 'rgba(255,250,220,1)', big ? 'rgba(240,110,40,.75)' : 'rgba(243,146,55,.7)');
          ctx.fillStyle = '#FFF3C4'; ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(x + e.dir * 2, y - 2, r * 0.25, 0, Math.PI * 2); ctx.fill();
          for (let i = 0; i < (big ? 6 : 4); i++) part({ x: x + rnd(-4, 4), y: y + rnd(-4, 4), vx: rnd(-25, 25) - e.dir * 50, vy: rnd(-40, -5), life: rnd(0.25, 0.5), color: Math.random() < 0.5 ? '#F39237' : '#F2C14E', size: rnd(4, big ? 10 : 8), g: -60, glow: true });
          if (Math.random() < 0.3) part({ x, y, vx: -e.dir * 20, vy: -20, life: 0.6, color: '#5E5456', size: 6, g: -30, shape: 'puff', drag: 1 });
        }
        if (arrived) {
          // Explosion: wachsender Feuerball, Glut, Rauch
          const ex = t - e.fly, D = big ? 0.55 : 0.45;
          impactOnce(e, () => {
            burst(e.x1, e.y1, '#F2C14E', big ? 30 : (e.first ? 22 : 12), { vmax: big ? 260 : 200, g: 180, size: 7 });
            burst(e.x1, e.y1, '#F39237', big ? 16 : 8, { vmax: 120, g: 120, size: 7 });
            puff(e.x1, e.y1 - 6, ['#5E5456', '#4A4244'], big ? 9 : 5, { wait: 0.08, life: 1.1, spread: 40 });
          });
          if (ex < D) { const q = ex / D, R = (big ? 64 : e.first ? 44 : 30) * (0.4 + 0.6 * Math.sqrt(q));
            ctx.save(); ctx.globalAlpha = 1 - q * q; glowBall(ctx, e.x1, e.y1, R * 0.6, 'rgba(255,250,210,1)', 'rgba(243,120,40,.9)'); glowBall(ctx, e.x1, e.y1, R * 0.3, 'rgba(255,255,240,1)', 'rgba(255,200,90,.8)'); ctx.restore(); }
          else e.done = true;
        }
        break;
      }
      case 'zap': case 'chain': {
        // Blitz zuckt vom Werfer (bzw. vorigen Ziel) zum Ziel, kurz nach dem Ausholen
        const st = e.fly - 0.1;
        if (t < st) break;
        const q = (t - st) / 0.22;
        if (q < 1) {
          if (!e.noFly || S === 'chain') zigzag(ctx, e.x0, e.y0, e.x1, e.y1, Math.floor(t * 30) + e.x1, e.color || '#F2C14E', 2.5 * (1 - q) + 1);
          ctx.save(); ctx.globalAlpha = 1 - q; glowBall(ctx, e.x1, e.y1, 14 * (1 - q * 0.5), 'rgba(255,255,240,1)', 'rgba(242,193,78,.6)'); ctx.restore();
        } else e.done = true;
        if (arrived) impactOnce(e, () => burst(e.x1, e.y1, e.color || '#F2C14E', 12, { vmax: 200, g: 100, size: 4, life: 0.35 }));
        break;
      }
      case 'frost': {
        // Eiszacken wachsen aus dem Boden und zerspringen
        const st = e.fly - 0.18;
        if (t < st) break;
        const q = (t - st) / 0.55;
        if (q >= 1) { e.done = true; break; }
        const grow = Math.min(1, q / 0.32), fade = q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4;
        ctx.save(); ctx.globalAlpha = fade;
        for (let i = -2; i <= 2; i++) {
          const hgt = (34 - Math.abs(i) * 7) * grow, bx = e.x1 + i * 9;
          ctx.fillStyle = i % 2 ? '#BFE6F5' : '#E6F7FF'; ctx.strokeStyle = '#5E9FD6'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(bx - 5, e.gy); ctx.lineTo(bx + i * 2, e.gy - hgt); ctx.lineTo(bx + 5, e.gy); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
        glowBall(ctx, e.x1, e.gy - 14, 16 * fade, 'rgba(220,245,255,.5)', 'rgba(142,202,230,.25)');
        if (q > 0.55) impactOnce(e, () => { for (let i = 0; i < 12; i++) part({ x: e.x1 + rnd(-18, 18), y: e.gy - rnd(4, 30), vx: rnd(-120, 120), vy: rnd(-180, -40), life: rnd(0.35, 0.6), color: '#DFF4FF', size: rnd(4, 7), g: 380, shape: 'shard', vr: rnd(-14, 14), glow: true }); });
        break;
      }
      case 'breath': {
        // Strom aus Frost-/Ascheteilchen vom Werfer zu den Zielen
        if (!e.first) { if (arrived) e.done = true; break; }
        if (!arrived) for (let i = 0; i < 3; i++) { const kk = rnd(0, 0.25); part({ x: lerp(e.x0, e.x1, kk), y: lerp(e.y0, e.y1, kk) + rnd(-6, 6), vx: (e.x1 - e.x0) * rnd(1.6, 2.4), vy: rnd(-30, 30), life: rnd(0.35, 0.55), color: e.color || '#DFF4FF', size: rnd(5, 12), shape: 'puff', drag: 0.8 }); }
        else e.done = true;
        break;
      }
      case 'sunray': {
        const st = e.fly - 0.12;
        if (t < st) break;
        const q = (t - st) / 0.55;
        if (q >= 1) { e.done = true; break; }
        const w = 30 * (q < 0.25 ? q / 0.25 : 1 - (q - 0.25) / 0.75 * 0.6), a = q < 0.25 ? 1 : 1 - (q - 0.25) / 0.75;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
        const g = ctx.createLinearGradient(e.x1 - w, 0, e.x1 + w, 0);
        g.addColorStop(0, 'rgba(255,229,138,0)'); g.addColorStop(0.5, 'rgba(255,248,210,.95)'); g.addColorStop(1, 'rgba(255,229,138,0)');
        ctx.fillStyle = g; ctx.fillRect(e.x1 - w, 0, w * 2, e.gy);
        ctx.restore();
        glowBall(ctx, e.x1, e.gy - 6, 18 * a, 'rgba(255,250,220,.9)', 'rgba(255,229,138,.3)');
        if (Math.random() < 0.7) part({ x: e.x1 + rnd(-14, 14), y: e.gy - rnd(0, 40), vx: 0, vy: rnd(-90, -40), life: 0.5, color: '#FFF3B0', size: 3, glow: true });
        if (arrived) impactOnce(e, () => burst(e.x1, e.y1, '#FFE58A', 10, { g: 60, up: 60, size: 4 }));
        break;
      }
      case 'shadow': {
        impactOnce(e, () => { if (e.first) puff(e.x0, e.y0 + 6, ['#4A3470', '#5E4590'], 8, { spread: 40 }); });
        if (arrived && !e.hit2) { e.hit2 = true; puff(e.x1, e.y1, ['#4A3470', '#6E55A8'], 7, { spread: 45 }); burst(e.x1, e.y1, '#9B7FD1', 12, { g: 60, vmax: 170 }); }
        const ex = t - e.fly;
        if (arrived && ex < 0.3) { const q = ex / 0.3; ctx.save(); ctx.translate(e.x1, e.y1); ctx.scale(-e.dir, 1);
          ctx.strokeStyle = `rgba(190,160,255,${1 - q})`; ctx.lineWidth = 6 * (1 - q) + 1.5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-24 + q * 6, -22); ctx.lineTo(22 - q * 6, 20); ctx.stroke(); ctx.beginPath(); ctx.moveTo(22 - q * 6, -22); ctx.lineTo(-24 + q * 6, 20); ctx.stroke(); ctx.restore(); }
        else if (arrived) e.done = true;
        break;
      }
      case 'vines': {
        const st = e.fly - 0.2;
        if (t < st) break;
        const q = (t - st) / 0.7;
        if (q >= 1) { e.done = true; break; }
        const grow = Math.min(1, q / 0.35), a = q < 0.65 ? 1 : 1 - (q - 0.65) / 0.35;
        ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const bx = e.x1 + (i - 1) * 12, hgt = (40 + i * 6) * grow, sw = Math.sin(t * 6 + i) * 8;
          ctx.strokeStyle = '#4E7F3A'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(bx, e.gy);
          ctx.bezierCurveTo(bx + 14 + sw, e.gy - hgt * 0.35, bx - 14 - sw, e.gy - hgt * 0.7, bx + sw * 0.5, e.gy - hgt); ctx.stroke();
          ctx.strokeStyle = '#8BD17A'; ctx.lineWidth = 2; ctx.stroke();
        }
        ctx.restore();
        if (arrived) impactOnce(e, () => burst(e.x1, e.gy - 20, '#8BD17A', 8, { g: 200, glow: false }));
        break;
      }
      case 'spores': case 'ghost': case 'notes': {
        // mehrere kleine Teile schweben in Wellen zum Ziel
        if (!e.noFly && !arrived && !e.sent) {
          e.sent = true;
          const n = S === 'notes' ? 3 : 5;
          for (let i = 0; i < n; i++) e['p' + i] = rnd(0, 6);
        }
        if (!e.noFly && !arrived) {
          const n = S === 'notes' ? 3 : 5;
          for (let i = 0; i < n; i++) {
            const kk = Math.max(0, Math.min(1, k * 1.3 - i * 0.14)), [x, y0] = flyPos(e, kk, 20 + i * 8), y = y0 + Math.sin(t * 9 + e['p' + i]) * 7;
            if (S === 'notes') { ctx.save(); ctx.fillStyle = i % 2 ? '#F49AC1' : '#F2C14E'; ctx.strokeStyle = '#2B2133'; ctx.lineWidth = 2.5; ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'center'; ctx.strokeText(i % 2 ? '♫' : '♪', x, y); ctx.fillText(i % 2 ? '♫' : '♪', x, y); ctx.restore(); }
            else if (S === 'ghost') glowBall(ctx, x, y, 8, 'rgba(230,245,255,.95)', 'rgba(150,200,255,.35)');
            else { ctx.save(); ctx.globalAlpha = 0.75; ctx.fillStyle = '#A7E07A'; ctx.beginPath(); ctx.arc(x, y, 7 + (i % 2) * 3, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
          }
        }
        if (arrived) impactOnce(e, () => {
          if (S === 'spores') puff(e.x1, e.y1, ['#A7E07A', '#8BC965', '#C4EE9E'], 8, { size: 14, spread: 45 });
          else if (S === 'ghost') burst(e.x1, e.y1, '#CFE6FF', 10, { g: -40, vmax: 90 });
          else for (let i = 0; i < 3; i++) part({ x: e.x1 + rnd(-10, 10), y: e.y1 - 10, vx: rnd(-30, 30), vy: rnd(-70, -40), life: 0.7, color: i % 2 ? '#F49AC1' : '#F2C14E', size: 22, shape: 'note', char: i % 2 ? '♫' : '♪' });
          e.done = true;
        });
        break;
      }
      case 'roar': case 'storm': case 'smoke': case 'wave': case 'rain': case 'rainFire': {
        if (S === 'roar' && e.first && !e.r0) { e.r0 = true; e.rings = [0, 0.08, 0.16]; }
        if (S === 'roar' && e.first) {
          const q = t / (e.fly + 0.15);
          if (q < 1) { ctx.save(); ctx.strokeStyle = '#F2E2C0'; ctx.lineCap = 'round';
            for (const d of e.rings) { const qq = Math.max(0, Math.min(1, (t - d) / e.fly)); if (!qq) continue;
              ctx.globalAlpha = (1 - qq) * 0.85; ctx.lineWidth = 5 * (1 - qq) + 1;
              ctx.beginPath(); ctx.arc(e.x0, e.y0, 14 + qq * Math.abs(e.x1 - e.x0) * 1.1, e.dir > 0 ? -0.7 : Math.PI - 0.7, e.dir > 0 ? 0.7 : Math.PI + 0.7); ctx.stroke(); }
            ctx.restore(); }
        }
        if (S === 'wave' && e.first && !arrived) { const x = lerp(e.x0, e.x1, k);
          for (let i = 0; i < 3; i++) part({ x: x + rnd(-8, 8), y: e.gy - rnd(0, 6), vx: rnd(-20, 20), vy: rnd(-120, -50), life: 0.4, color: i ? '#F39237' : '#F2C14E', size: rnd(4, 8), g: 300, glow: true }); }
        if ((S === 'rain' || S === 'rainFire') && t < e.fly && Math.random() < 0.9) {
          const x = e.x1 + rnd(-16, 16);
          part({ x: x - e.dir * 30, y: e.y1 - 150, vx: e.dir * 60, vy: 420, life: 0.34, color: S === 'rain' ? '#E8E2D0' : '#F2C14E', size: S === 'rain' ? 4 : 5, glow: S !== 'rain' });
        }
        if (S === 'storm' && t < e.fly + 0.3) for (let i = 0; i < 2; i++) { const a = t * 10 + i * Math.PI; part({ x: e.x1 + Math.cos(a) * 20, y: e.y1 + Math.sin(a) * 10, vx: -Math.sin(a) * 60, vy: -30, life: 0.3, color: '#EFE6D2', size: 4, glow: false }); }
        if (arrived) impactOnce(e, () => {
          if (S === 'smoke') {
            const ash = e.color && e.color !== '#E8E2D0';
            glowPop(e.x1, e.y1);
            puff(e.x1, e.y1 + 4, ash ? ['#6E6266', '#857A7C', '#5B5155'] : ['#C9C6D2', '#ADA9B8', '#E4E1EA', '#9893A6'], 14, { life: 1.5, size: 20, spread: 70, stagger: 0.025 });
            puff(e.x1, e.gy - 6, ash ? ['#5B5155'] : ['#B5B1C0'], 5, { life: 1.2, size: 14, spread: 90 });
          }
          else if (S === 'wave') burst(e.x1, e.gy - 10, '#F39237', 14, { vmax: 160, up: 120 });
          else if (S === 'rainFire') burst(e.x1, e.y1, '#F2C14E', 8, { g: 200 });
          else if (S === 'roar') burst(e.x1, e.y1, '#F2E2C0', 6, { glow: false, g: 100 });
        });
        if (t > e.fly + 0.35) e.done = true;
        break;
      }
      default: e.done = true;
    }
  }

  function glowPop(x, y) { part({ x, y, vx: 0, vy: 0, life: 0.18, color: '#FFFFFF', size: 26, glow: true }); }
  // Heilen: grüne Lichtsäule und aufsteigende Funken
  function heal(x, gy, impact = 0) {
    list.push({ style: 'healcol', t: -impact, x1: x, gy, done: false });
    for (let i = 0; i < 10; i++) part({ x: x + rnd(-16, 16), y: gy - rnd(0, 30), vx: rnd(-10, 10), vy: rnd(-80, -40), life: rnd(0.6, 0.9), color: i % 3 ? '#A8E59A' : '#FFF3B0', size: rnd(3, 5), glow: true, wait: impact + rnd(0, 0.25) });
  }
  // Stärkung/Schutz: goldener Schimmer
  function glimmer(x, gy, color = '#F2C14E') {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; part({ x: x + Math.cos(a) * 18, y: gy - 30 + Math.sin(a) * 10, vx: -Math.sin(a) * 40, vy: -30 + Math.cos(a) * 10, life: 0.6, color, size: 4, glow: true }); }
  }
  // Heilsäule ist ein eigener einfacher Effekt
  function stepAll(ctx, e, ad) {
    if (e.style !== 'healcol') return step(ctx, e, ad);
    const q = e.t / 0.6; if (q >= 1) { e.done = true; return; }
    const a = q < 0.2 ? q / 0.2 : 1 - (q - 0.2) / 0.8, w = 20;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.8;
    const g = ctx.createLinearGradient(0, e.gy - 90, 0, e.gy); g.addColorStop(0, 'rgba(139,209,122,0)'); g.addColorStop(1, 'rgba(170,235,150,.85)');
    ctx.fillStyle = g; ctx.fillRect(e.x1 - w, e.gy - 90, w * 2, 90); ctx.restore();
  }

  return {
    spawn, heal, glimmer,
    draw,
    clear() { list = []; parts = []; },
    get busy() { return list.length > 0; },
  };
}
