// Kampfszene auf Canvas: Hintergrund mit Parallax, Figuren, Effekte, Schadenszahlen.
// Liest den Kampfzustand nur aus und reagiert auf Ereignisse.
import { AREAS, ENEMIES, SKILLS } from '../config/content.js';
import { drawHero, drawEnemy, star, INK } from './sprites.js';
import { fmt } from './format.js';

const FONT = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, sans-serif';

export function createScene(canvas, bus, getCombat, getState, getTopInset = () => 0) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  let t = 0, scroll = 0;
  const ents = new Map();   // id → Darstellungszustand
  let dying = [], parts = [], texts = [], rings = [], loot = [];
  let lastKill = { id: 0, x: 0 };
  let banner = null;
  const hero = { lunge: 0, shake: 0, cheer: 0 };

  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  }
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();

  const groundY = () => H * 0.84;
  const heroX = () => W * 0.24;
  const sunY = () => getTopInset() + (groundY() - getTopInset()) * 0.3;

  function ent(e) {
    let s = ents.get(e.id);
    if (!s) { s = { x: W + 40, shake: 0 }; ents.set(e.id, s); }
    return s;
  }
  function enemyScale(e) { return e.rank === 'boss' ? 1.7 : e.rank === 'elite' ? 1.22 : 1; }
  function targetX(c, e, i) {
    const hasBoss = c.enemies.some((x) => x.rank === 'boss');
    if (e.rank === 'boss') return W * 0.62;
    if (hasBoss) return W * (0.82 + (i - 1) * 0.1);
    return W * (0.56 + i * 0.15);
  }

  function addText(x, y, text, color, size = 17, opts = {}) {
    texts.push({ x, y, text, color, size, life: opts.life || 1.0, max: opts.life || 1.0,
      vx: opts.vx ?? (Math.random() - 0.5) * 30, vy: opts.vy ?? -90, g: opts.g ?? 120 });
  }
  function burst(x, y, n, colors, speed = 120, life = 0.8, r = 3) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.8);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: life * (0.6 + Math.random() * 0.6),
        max: life, color: colors[i % colors.length], r: r * (0.6 + Math.random() * 0.8), g: -20 });
    }
  }
  function showBanner(text, color = '#FBF3E0', dur = 1.4, sub = '') { banner = { text, sub, color, life: dur, max: dur }; }

  // ---- Ereignisse ----
  bus.on('stageStart', () => { ents.clear(); });
  bus.on('enemyHit', ({ enemy, amount, crit, source }) => {
    const s = ent(enemy);
    s.shake = 1;
    if (source === 'attack') hero.lunge = 1;
    const y = groundY() - 50 * enemyScale(enemy);
    addText(s.x, y, fmt(amount) + (crit ? '!' : ''), crit ? '#F2C14E' : '#FBF3E0', crit ? 24 : source === 'skill' ? 20 : 17);
    if (crit || source === 'skill') burst(s.x - 10, y + 20, 6, ['#FBF3E0', '#F2C14E'], 90, 0.35, 2.5);
  });
  bus.on('kill', ({ enemy, gold }) => {
    const s = ents.get(enemy.id) || { x: W * 0.6 };
    lastKill = { id: enemy.id, x: s.x };
    const sc = enemyScale(enemy);
    dying.push({ key: enemy.key, x: s.x, sc, elite: enemy.rank === 'elite', life: 0.45, max: 0.45 });
    ents.delete(enemy.id);
    burst(s.x, groundY() - 25 * sc, 18 + (enemy.rank !== 'normal' ? 20 : 0), ['#F2C14E', '#FFF6D8', '#F7D77A'], 110, 0.9, 3);
    addText(s.x, groundY() - 20, '+' + fmt(gold), '#F2C14E', 15, { vy: -60, g: 0, vx: 0, life: 0.9 });
  });
  bus.on('heroHit', ({ amount }) => {
    hero.shake = 1;
    addText(heroX() + 4, groundY() - 70, '-' + fmt(amount), '#F08A70', 16);
  });
  bus.on('heroHeal', ({ amount }) => {
    addText(heroX(), groundY() - 80, '+' + fmt(amount), '#8BD17A', 19, { vy: -50, g: 0, vx: 0 });
    burst(heroX(), groundY() - 35, 14, ['#8BD17A', '#D8F5C8'], 60, 0.8, 3);
  });
  bus.on('skill', ({ id, target }) => {
    addText(heroX(), groundY() - 100, SKILLS[id].name, '#FBF3E0', 14, { vy: -25, g: 0, vx: 0, life: 1.1 });
    if (id === 'wirbelhieb') rings.push({ x: heroX() + 10, y: groundY() - 28, r: 10, max: W * 0.6, life: 0.4, maxLife: 0.4, color: '#FBF3E0' });
    if (id === 'schildstoss' && target) { hero.lunge = 1.4; const s = ent(target); burst(s.x - 15, groundY() - 30, 10, ['#F2C14E', '#FBF3E0'], 140, 0.4, 3); }
  });
  bus.on('levelUp', ({ level }) => {
    hero.cheer = 1;
    rings.push({ x: heroX(), y: groundY() - 35, r: 10, max: 90, life: 0.7, maxLife: 0.7, color: '#F2C14E' });
    burst(heroX(), groundY() - 40, 30, ['#F2C14E', '#FFF6D8'], 150, 1.1, 3.5);
    addText(heroX(), groundY() - 110, `Stufe ${level}!`, '#F2C14E', 24, { vy: -30, g: 0, vx: 0, life: 1.6 });
  });
  bus.on('stageClear', ({ stage }) => { hero.cheer = 1; showBanner(`Stufe ${stage} geschafft!`, '#F2C14E', 1.0); });
  bus.on('newStage', ({ stage }) => { showBanner(`Neue Stufe: ${stage}`, '#8BD17A', 1.3); });
  bus.on('defeat', () => { showBanner('Bruno ist erschöpft …', '#F08A70', 2.4, 'zurück zur vorigen Stufe'); });
  bus.on('wave', ({ enemies }) => {
    if (enemies.some((e) => e.rank === 'boss')) showBanner(enemies[0].name, '#F08A70', 1.8, ENEMIES[enemies[0].key].title || 'Boss');
  });
  bus.on('loot', ({ item, enemy, kept }) => {
    const s = ents.get(enemy.id) || (lastKill.id === enemy.id ? lastKill : { x: W * 0.62 });
    const color = ['#C9C4BA', '#6BBF59', '#4F9DDE', '#A066D3', '#F39237'][item.rarity];
    loot.push({ x: s.x, y: groundY() - 30, vy: -160, color, life: 1.6, max: 1.6, kept });
    if (item.rarity >= 2) addText(s.x, groundY() - 95, ['', '', 'Selten!', 'Episch!', 'LEGENDÄR!'][item.rarity], color, item.rarity >= 3 ? 22 : 18, { vy: -40, g: 0, vx: 0, life: 1.6 });
    if (item.rarity >= 3) burst(s.x, groundY() - 40, 30, [color, '#FFF6D8'], 160, 1.2, 4);
  });
  bus.on('laugh', ({ enemy }) => {
    const s = ents.get(enemy.id); if (!s) return;
    addText(s.x, groundY() - 80, 'Hahaha!', '#F2C14E', 16, { vy: -30, g: 0, vx: 0, life: 1.2 });
  });
  bus.on('bossDefeated', () => {
    burst(W * 0.6, groundY() - 50, 80, ['#F2C14E', '#FFF6D8', '#8ECAE6', '#E07A5F'], 220, 1.6, 4);
  });

  // ---- Hintergrund ----
  function hash(i) { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); }

  function drawBackground(pal) {
    const gy = groundY();
    const g = ctx.createLinearGradient(0, 0, 0, gy);
    g.addColorStop(0, pal.skyTop); g.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Sonne
    ctx.fillStyle = 'rgba(255,246,216,.85)'; ctx.beginPath(); ctx.arc(W * 0.8, sunY(), 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,216,.35)'; ctx.beginPath(); ctx.arc(W * 0.8, sunY(), 40, 0, Math.PI * 2); ctx.fill();

    // Ferne Hügel
    const o1 = scroll * 0.12;
    ctx.fillStyle = pal.far; ctx.beginPath(); ctx.moveTo(0, gy);
    for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, gy - H * 0.32 + Math.sin((x + o1) / 80) * 14 + Math.sin((x + o1) / 31) * 5);
    ctx.lineTo(W, gy); ctx.closePath(); ctx.fill();

    // Bäume (mittlere Ebene)
    const tile = 74, o2 = scroll * 0.4;
    const first = Math.floor(o2 / tile) - 1;
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(59,42,47,.55)';
    for (let i = first; i < first + W / tile + 3; i++) {
      const x = i * tile - o2 + hash(i) * 30;
      const h = 60 + hash(i + 9) * 40;
      const base = gy - 8;
      ctx.fillStyle = pal.trunk; ctx.beginPath(); ctx.roundRect(x - 5, base - h * 0.55, 10, h * 0.55, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.mid;
      for (const [dx, dy, r] of [[-14, -h * 0.6, 18], [14, -h * 0.62, 17], [0, -h * 0.85, 22]]) {
        ctx.beginPath(); ctx.arc(x + dx, base + dy, r + hash(i + dx) * 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }

    // Büsche (nahe Ebene)
    const tile3 = 55, o3 = scroll * 0.75;
    const f3 = Math.floor(o3 / tile3) - 1;
    ctx.fillStyle = pal.near;
    for (let i = f3; i < f3 + W / tile3 + 3; i++) {
      if (hash(i + 3) < 0.45) continue;
      const x = i * tile3 - o3;
      ctx.beginPath(); ctx.arc(x, gy - 2, 13 + hash(i) * 8, Math.PI, 0); ctx.arc(x + 16, gy - 2, 10 + hash(i + 1) * 6, Math.PI, 0); ctx.fill(); ctx.stroke();
    }

    // Boden
    ctx.fillStyle = pal.ground; ctx.fillRect(0, gy, W, H - gy);
    ctx.fillStyle = pal.groundTop; ctx.beginPath(); ctx.moveTo(0, gy - 3);
    for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, gy + 5 + Math.sin((x + scroll) / 9) * 2);
    ctx.lineTo(W, gy - 3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, gy - 3); ctx.lineTo(W, gy - 3); ctx.stroke();
    // Steinchen & Blümchen
    const tile4 = 38, f4 = Math.floor(scroll / tile4) - 1;
    for (let i = f4; i < f4 + W / tile4 + 2; i++) {
      const x = i * tile4 - scroll + hash(i) * 20, y = gy + 14 + hash(i + 2) * (H - gy - 20);
      if (hash(i + 5) < 0.5) { ctx.fillStyle = 'rgba(59,42,47,.18)'; ctx.beginPath(); ctx.ellipse(x, y, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.fillStyle = hash(i + 7) < 0.5 ? '#FBF3E0' : '#F2C14E'; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  function bar(x, y, w, h, frac, color) {
    ctx.fillStyle = 'rgba(59,42,47,.55)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, h, h / 2); ctx.fill();
    if (frac > 0) { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - w / 2 + 1.5, y + 1.5, Math.max(h - 3, (w - 3) * frac), h - 3, (h - 3) / 2); ctx.fill(); }
  }

  function outlinedText(text, x, y, size, color, weight = 800, align = 'center') {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = INK; ctx.lineJoin = 'round';
    ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
  }

  // ---- Zeichnen ----
  // visible = false: Kampf läuft weiter, Effekte altern, aber es wird nichts gezeichnet (z. B. im Dorf-Tab)
  function render(dt, visible = true) {
    const c = getCombat();
    const state = getState();
    if (!c || !W) return;
    t += dt;
    if (!visible) {
      dying = dying.filter((d) => (d.life -= dt) > 0);
      parts = parts.filter((p) => (p.life -= dt) > 0);
      texts = texts.filter((x) => (x.life -= dt) > 0);
      rings = rings.filter((r) => (r.life -= dt) > 0);
      loot = loot.filter((l) => (l.life -= dt) > 0);
      if (banner && (banner.life -= dt) <= 0) banner = null;
      return;
    }
    if (c.phase === 'walk') scroll += dt * 70;

    hero.lunge = Math.max(0, hero.lunge - dt * 6);
    hero.shake = Math.max(0, hero.shake - dt * 5);
    hero.cheer = Math.max(0, hero.cheer - dt * 2.2);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBackground(AREAS[state.progress.area].palette);
    const gy = groundY();

    // Sterbende Gegner (zerfallen zu Staub)
    dying = dying.filter((d) => (d.life -= dt) > 0);
    for (const d of dying) {
      const k = d.life / d.max;
      drawEnemy(ctx, d.key, d.x, gy, { t, scale: d.sc * (0.7 + 0.3 * k), alpha: k, elite: d.elite });
    }

    // Gegner
    c.enemies.forEach((e, i) => {
      if (e.hp <= 0) return;
      const s = ent(e);
      const tx = targetX(c, e, i);
      s.x += (tx - s.x) * Math.min(1, dt * 7);
      s.shake = Math.max(0, s.shake - dt * 6);
      const sc = enemyScale(e);
      drawEnemy(ctx, e.key, s.x, gy, { t: t + e.id, shake: s.shake, scale: sc, elite: e.rank === 'elite', stunned: e.stun > 0 });
      if (e.rank !== 'boss') bar(s.x, gy - 72 * sc, 40, 7, e.hp / e.maxHp, '#E07A5F');
    });

    // Held
    const down = c.phase === 'defeat';
    drawHero(ctx, heroX(), gy, { t, walking: c.phase === 'walk', lunge: Math.min(1, hero.lunge), shake: hero.shake, down, cheer: hero.cheer });
    if (!down) bar(heroX(), gy - 92, 46, 8, c.hero.hp / c.hero.stats.maxHp, '#7FB069');

    // Boss-Leiste
    const boss = c.enemies.find((e) => e.rank === 'boss' && e.hp > 0);
    if (boss) {
      const by = getTopInset() + 22;
      bar(W / 2, by, W * 0.7, 14, boss.hp / boss.maxHp, '#E07A5F');
      outlinedText(boss.name, W / 2, by - 11, 14, '#FBF3E0');
    }

    // Ringe
    rings = rings.filter((r) => (r.life -= dt) > 0);
    for (const r of rings) {
      const k = 1 - r.life / r.maxLife;
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.color; ctx.lineWidth = 5 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r + (r.max - r.r) * k, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Partikel
    parts = parts.filter((p) => (p.life -= dt) > 0);
    for (const p of parts) {
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2.5; p.vy *= 1 - dt * 2.5;
      ctx.globalAlpha = Math.min(1, p.life / p.max * 1.5);
      ctx.fillStyle = p.color;
      if (p.r > 3.5) { star(ctx, p.x, p.y, p.r); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;

    // Beutebeutel: hüpft hoch, landet, fliegt dann zum Helden
    loot = loot.filter((l) => (l.life -= dt) > 0);
    for (const l of loot) {
      const k = 1 - l.life / l.max;
      if (k < 0.6) { l.vy += 520 * dt; l.y = Math.min(gy - 8, l.y + l.vy * dt); }
      else { l.x += (heroX() - l.x) * Math.min(1, dt * 6); l.y += (gy - 60 - l.y) * Math.min(1, dt * 6); }
      ctx.globalAlpha = Math.min(1, l.life * 3);
      ctx.save(); ctx.translate(l.x, l.y);
      ctx.fillStyle = l.color; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-8, -7, 16, 13, 5); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4, -7); ctx.lineTo(0, -12); ctx.lineTo(4, -7); ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // Schwebende Zahlen
    texts = texts.filter((x) => (x.life -= dt) > 0);
    for (const x of texts) {
      x.vy += x.g * dt; x.x += x.vx * dt; x.y += x.vy * dt;
      const k = x.life / x.max;
      const pop = k > 0.85 ? 1 + (k - 0.85) * 3 : 1;
      ctx.globalAlpha = Math.min(1, k * 2.5);
      outlinedText(x.text, x.x, x.y, x.size * pop, x.color);
    }
    ctx.globalAlpha = 1;

    // Banner
    if (banner) {
      banner.life -= dt;
      if (banner.life <= 0) banner = null;
      else {
        const k = banner.life / banner.max;
        const ease = k > 0.85 ? 1 - (k - 0.85) / 0.15 : 1;
        ctx.globalAlpha = Math.min(1, k * 4);
        const top = getTopInset(), y = top + (groundY() - 110 - top) * 0.5 + 12;
        outlinedText(banner.text, W / 2, y - (1 - ease) * 20, 24, banner.color);
        if (banner.sub) outlinedText(banner.sub, W / 2, y + 24, 14, '#FBF3E0', 700);
        ctx.globalAlpha = 1;
      }
    }
  }

  return { render, ctx, size: () => ({ W, H, dpr }), reset() { ents.clear(); dying = []; parts = []; texts = []; rings = []; loot = []; banner = null; } };
}
