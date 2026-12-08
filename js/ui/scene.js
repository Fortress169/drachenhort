// Kampfszene auf Canvas: Hintergrund mit Parallax, Figuren, Effekte, Schadenszahlen.
// Liest den Kampfzustand nur aus und reagiert auf Ereignisse.
import { AREAS, ENEMIES, SKILLS, HEROES } from '../config/content.js';
import { drawHero, drawEnemy, star, INK } from './sprites.js';
import { fmt } from './format.js';

const FONT = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, sans-serif';

export function createScene(canvas, bus, getCombat, getState, getTopInset = () => 0) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  let t = 0, scroll = 0;
  const ents = new Map();   // id → Darstellungszustand
  let dying = [], parts = [], texts = [], rings = [], loot = [], arrows = [], bolts = [];
  let lastKill = { id: 0, x: 0 };
  let banner = null;
  const fx = {}; // Darstellungszustand je Held
  const hfx = (id = 'bruno') => (fx[id] ||= { lunge: 0, shake: 0, cheer: 0 });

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
  // Bruno vorne, Wren dahinter
  const heroX = (id = 'bruno') => {
    const party = getState().progress && getState().party;
    if (!party || party.length < 2) return W * 0.24;
    return id === 'bruno' ? W * 0.31 : W * 0.13;
  };
  const frontX = () => heroX(getState().party[0]);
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
  function shoot(fromId, enemy, delay = 0) {
    const s = ent(enemy);
    const y1 = groundY() - (ENEMIES[enemy.key].flying ? 48 : 30) * enemyScale(enemy);
    arrows.push({ x0: heroX(fromId) + 14, y0: groundY() - 30, x1: s.x - 8, y1, life: 0.18 + delay, max: 0.18, delay });
  }
  bus.on('enemyHit', ({ enemy, amount, crit, source, heroId, blocked }) => {
    const s = ent(enemy);
    s.shake = 1;
    if (source === 'attack') { hfx(heroId).lunge = 1; if (heroId === 'wren') shoot('wren', enemy); }
    const y = groundY() - 50 * enemyScale(enemy) - (ENEMIES[enemy.key].flying ? 20 : 0);
    const color = blocked ? '#B9C2CC' : crit ? '#F2C14E' : '#FBF3E0';
    addText(s.x, y, fmt(amount) + (crit ? '!' : ''), color, crit ? 24 : source === 'skill' ? 20 : 17);
    if (crit || source === 'skill') burst(s.x - 10, y + 20, 6, ['#FBF3E0', '#F2C14E'], 90, 0.35, 2.5);
  });
  bus.on('enemyHeal', ({ by, enemy, amount }) => {
    const s = ent(enemy), b = ent(by);
    addText(s.x, groundY() - 70 * enemyScale(enemy), '+' + fmt(amount), '#8BD17A', 18, { vy: -45, g: 0, vx: 0 });
    burst(s.x, groundY() - 30, 12, ['#8BD17A', '#D8F5C8'], 60, 0.8, 3);
    rings.push({ x: b.x, y: groundY() - 40, r: 6, max: 34, life: 0.5, maxLife: 0.5, color: '#8BD17A' });
  });
  bus.on('stoneskin', ({ enemy }) => {
    const s = ent(enemy);
    addText(s.x, groundY() - 140, 'Steinhaut!', '#C9D1D9', 18, { vy: -25, g: 0, vx: 0, life: 1.3 });
    burst(s.x, groundY() - 60, 20, ['#9AA3AE', '#C9D1D9', '#6B7480'], 130, 0.7, 4);
  });
  bus.on('heroDown', ({ heroId }) => {
    addText(heroX(heroId), groundY() - 80, `${HEROES[heroId].name} fällt!`, '#F08A70', 15, { vy: -30, g: 0, vx: 0, life: 1.4 });
  });
  bus.on('heroRevive', ({ heroId }) => {
    burst(heroX(heroId), groundY() - 30, 14, ['#8BD17A', '#FFF6D8'], 80, 0.7, 3);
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
  bus.on('heroHit', ({ heroId, amount }) => {
    hfx(heroId).shake = 1;
    addText(heroX(heroId) + 4, groundY() - 70, '-' + fmt(amount), '#F08A70', 16);
  });
  bus.on('heroHeal', ({ heroId, amount, leech }) => {
    addText(heroX(heroId), groundY() - 80, '+' + fmt(amount), '#8BD17A', leech ? 15 : 19, { vy: -50, g: 0, vx: 0 });
    burst(heroX(heroId), groundY() - 35, leech ? 6 : 14, ['#8BD17A', '#D8F5C8'], 60, 0.8, 3);
  });
  bus.on('skill', ({ id, heroId, target }) => {
    const x = heroX(heroId);
    addText(x, groundY() - 100 - (heroId === 'wren' ? 16 : 0), SKILLS[id].name, '#FBF3E0', 14, { vy: -25, g: 0, vx: 0, life: 1.1 });
    if (id === 'wirbelhieb') rings.push({ x: x + 10, y: groundY() - 28, r: 10, max: W * 0.6, life: 0.4, maxLife: 0.4, color: '#FBF3E0' });
    if (id === 'schildstoss' && target) { hfx(heroId).lunge = 1.4; const s = ent(target); burst(s.x - 15, groundY() - 30, 10, ['#F2C14E', '#FBF3E0'], 140, 0.4, 3); }
    if (id === 'doppelschuss' && target) { hfx(heroId).lunge = 1; shoot(heroId, target); shoot(heroId, target, 0.09); }
    if (id === 'pfeilregen') {
      hfx(heroId).lunge = 1;
      for (const e of getCombat().enemies) {
        const s = ent(e);
        for (let i = 0; i < 4; i++) arrows.push({ x0: s.x - 40 + Math.random() * 30, y0: getTopInset() + 10, x1: s.x - 12 + i * 8, y1: groundY() - 10 - Math.random() * 30, life: 0.25 + i * 0.05, max: 0.25, delay: i * 0.05 });
      }
    }
    if (id === 'adlerauge') {
      for (const h of getCombat().heroes) rings.push({ x: heroX(h.id), y: groundY() - 40, r: 8, max: 46, life: 0.6, maxLife: 0.6, color: '#F2C14E' });
    }
  });
  // Spezialisierungen
  bus.on('talent', ({ id, heroId, target, from, targets }) => {
    const x = heroX(heroId);
    if (id === 'bollwerk') {
      hfx(heroId).lunge = 1.3;
      addText(x + 6, groundY() - 96, 'Konter!', '#F2C14E', 14, { vy: -25, g: 0, vx: 0, life: 0.9 });
    } else if (id === 'schildwall') {
      addText(x, groundY() - 96, 'Abgefangen!', '#8ECAE6', 14, { vy: -25, g: 0, vx: 0, life: 0.9 });
      rings.push({ x: x + 6, y: groundY() - 36, r: 8, max: 34, life: 0.4, maxLife: 0.4, color: '#8ECAE6' });
    } else if (id === 'sturmpfeile' && from) {
      const a = ent(from);
      for (const e of targets) {
        const b = ent(e);
        bolts.push({ x0: a.x, y0: groundY() - 34, x1: b.x, y1: groundY() - 30 - (ENEMIES[e.key].flying ? 18 : 0), life: 0.28, max: 0.28, seed: Math.random() * 100 });
      }
      burst(a.x, groundY() - 34, 8, ['#8ECAE6', '#FFF6D8'], 110, 0.35, 2.5);
    }
  });
  bus.on('levelUp', ({ heroId, level }) => {
    const x = heroX(heroId);
    hfx(heroId).cheer = 1;
    rings.push({ x, y: groundY() - 35, r: 10, max: 90, life: 0.7, maxLife: 0.7, color: '#F2C14E' });
    burst(x, groundY() - 40, 30, ['#F2C14E', '#FFF6D8'], 150, 1.1, 3.5);
    const two = getState().party.length > 1;
    addText(x, groundY() - 110 - (heroId === 'wren' ? 22 : 0), two ? `${HEROES[heroId].name}: Stufe ${level}!` : `Stufe ${level}!`, '#F2C14E', two ? 18 : 24, { vy: -30, g: 0, vx: 0, life: 1.6 });
  });
  bus.on('stageClear', ({ stage }) => { for (const id of getState().party) hfx(id).cheer = 1; showBanner(`Stufe ${stage} geschafft!`, '#F2C14E', 1.0); });
  bus.on('newStage', ({ stage }) => { showBanner(`Neue Stufe: ${stage}`, '#8BD17A', 1.3); });
  bus.on('newArea', ({ area }) => { setTimeout(() => showBanner(AREAS[area].name, '#8ECAE6', 2.2, 'Neues Gebiet!'), 1100); });
  bus.on('defeat', () => {
    const two = getState().party.length > 1;
    showBanner(two ? 'Die Gruppe ist erschöpft …' : 'Bruno ist erschöpft …', '#F08A70', 2.4, 'zurück zur vorigen Stufe');
  });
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

  function drawCave(pal) {
    const gy = groundY();
    const g = ctx.createLinearGradient(0, 0, 0, gy);
    g.addColorStop(0, pal.skyTop); g.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(59,42,47,.55)';

    // Hintere Felswand mit Wellen
    const o1 = scroll * 0.12;
    ctx.fillStyle = pal.far; ctx.beginPath(); ctx.moveTo(0, gy);
    for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, gy - H * 0.36 + Math.sin((x + o1) / 60) * 18 + Math.sin((x + o1) / 23) * 6);
    ctx.lineTo(W, gy); ctx.closePath(); ctx.fill();

    // Tropfsteine von oben (unter der Kopfzeile sichtbar)
    const top = getTopInset() - 8;
    const tileS = 46, oS = scroll * 0.4, fS = Math.floor(oS / tileS) - 1;
    ctx.fillStyle = pal.mid;
    for (let i = fS; i < fS + W / tileS + 3; i++) {
      const x = i * tileS - oS + hash(i) * 20, len = 18 + hash(i + 4) * 40, w = 9 + hash(i + 2) * 10;
      ctx.beginPath(); ctx.moveTo(x - w, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x + w * 0.5, top + len * 0.6); ctx.lineTo(x, top + len); ctx.lineTo(x - w * 0.4, top + len * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // Säulen, Fackeln und Kristalle (mittlere Ebene)
    const tile = 120, o2 = scroll * 0.4, first = Math.floor(o2 / tile) - 1;
    for (let i = first; i < first + W / tile + 3; i++) {
      const x = i * tile - o2 + hash(i + 11) * 40;
      const kind = hash(i + 21);
      if (kind < 0.4) {
        // Stalagmit
        const hgt = 50 + hash(i + 3) * 45;
        ctx.fillStyle = pal.mid; ctx.beginPath(); ctx.moveTo(x - 18, gy - 4); ctx.lineTo(x - 4, gy - hgt); ctx.lineTo(x + 3, gy - hgt + 6); ctx.lineTo(x + 18, gy - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (kind < 0.75) {
        // Fackel an der Wand
        const ty = gy - H * 0.3;
        const fl = 1 + Math.sin(t * 13 + i) * 0.08 + Math.sin(t * 7.3 + i * 2) * 0.06;
        const glow = ctx.createRadialGradient(x, ty - 10, 2, x, ty - 10, 60 * fl);
        glow.addColorStop(0, 'rgba(242,166,90,.55)'); glow.addColorStop(1, 'rgba(242,166,90,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, ty - 10, 60 * fl, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7A5640'; ctx.beginPath(); ctx.roundRect(x - 3, ty - 4, 6, 22, 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = pal.torch; ctx.beginPath(); ctx.ellipse(x, ty - 10, 6 * fl, 10 * fl, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFE7A0'; ctx.beginPath(); ctx.ellipse(x, ty - 8, 3, 5 * fl, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        // Kristallgruppe
        const pulse = 0.5 + Math.sin(t * 2 + i) * 0.2;
        const glow = ctx.createRadialGradient(x, gy - 20, 2, x, gy - 20, 44);
        glow.addColorStop(0, `rgba(142,227,224,${0.35 * pulse + 0.1})`); glow.addColorStop(1, 'rgba(142,227,224,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, gy - 20, 44, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pal.crystal;
        for (const [dx, hh, a] of [[-10, 26, -0.35], [0, 40, 0], [10, 22, 0.4]]) {
          ctx.save(); ctx.translate(x + dx, gy - 4); ctx.rotate(a);
          ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-5, -hh * 0.75); ctx.lineTo(0, -hh); ctx.lineTo(5, -hh * 0.75); ctx.lineTo(5, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Felsbrocken (nahe Ebene)
    const tile3 = 70, o3 = scroll * 0.75, f3 = Math.floor(o3 / tile3) - 1;
    ctx.fillStyle = pal.near;
    for (let i = f3; i < f3 + W / tile3 + 3; i++) {
      if (hash(i + 3) < 0.5) continue;
      const x = i * tile3 - o3;
      ctx.beginPath(); ctx.ellipse(x, gy - 2, 16 + hash(i) * 10, 10 + hash(i + 1) * 6, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // Boden
    ctx.fillStyle = pal.ground; ctx.fillRect(0, gy, W, H - gy);
    ctx.fillStyle = pal.groundTop; ctx.fillRect(0, gy - 3, W, 7);
    ctx.beginPath(); ctx.moveTo(0, gy - 3); ctx.lineTo(W, gy - 3); ctx.stroke();
    const tile4 = 34, f4 = Math.floor(scroll / tile4) - 1;
    for (let i = f4; i < f4 + W / tile4 + 2; i++) {
      const x = i * tile4 - scroll + hash(i) * 20, y = gy + 12 + hash(i + 2) * (H - gy - 18);
      if (hash(i + 5) < 0.75) { ctx.fillStyle = 'rgba(30,20,25,.25)'; ctx.beginPath(); ctx.ellipse(x, y, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.fillStyle = pal.crystal; ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 2); ctx.lineTo(x - 3, y); ctx.closePath(); ctx.fill(); }
    }
  }

  function drawBackground(pal, area) {
    if (area.cave) return drawCave(pal);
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
      arrows = arrows.filter((a) => (a.life -= dt) > 0);
      bolts = bolts.filter((b) => (b.life -= dt) > 0);
      if (banner && (banner.life -= dt) <= 0) banner = null;
      return;
    }
    if (c.phase === 'walk') scroll += dt * 70;

    for (const f of Object.values(fx)) {
      f.lunge = Math.max(0, f.lunge - dt * 6);
      f.shake = Math.max(0, f.shake - dt * 5);
      f.cheer = Math.max(0, f.cheer - dt * 2.2);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const area = AREAS[state.progress.area];
    drawBackground(area.palette, area);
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
      drawEnemy(ctx, e.key, s.x, gy, { t: t + e.id, shake: s.shake, scale: sc, elite: e.rank === 'elite', stunned: e.stun > 0, skin: e.skin > 0 });
      if (e.rank !== 'boss') bar(s.x, gy - 72 * sc, 40, 7, e.hp / e.maxHp, '#E07A5F');
    });

    // Helden (von hinten nach vorne)
    for (const h of [...c.heroes].reverse()) {
      const f = hfx(h.id), x = heroX(h.id);
      const down = c.phase === 'defeat' || h.down;
      drawHero(ctx, h.id, x, gy, { t, walking: c.phase === 'walk', lunge: Math.min(1, f.lunge), shake: f.shake, down, cheer: f.cheer });
      if (!down) bar(x, gy - 92, 42, 8, h.hp / h.stats.maxHp, '#7FB069');
      else if (h.down && c.phase !== 'defeat') {
        // Aufsteh-Uhr
        const k = 1 - Math.max(0, h.revive) / 10;
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(59,42,47,.5)';
        ctx.beginPath(); ctx.arc(x, gy - 48, 11, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#8BD17A';
        ctx.beginPath(); ctx.arc(x, gy - 48, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, k)); ctx.stroke();
        outlinedText('z', x + 14, gy - 64 - Math.sin(t * 3) * 3, 13, '#FBF3E0');
      }
    }
    if (c.buff.time > 0) {
      for (const h of c.heroes) if (!h.down) { ctx.fillStyle = '#F2C14E'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; star(ctx, heroX(h.id) + 26, gy - 92 + Math.sin(t * 5) * 2, 6); ctx.fill(); ctx.stroke(); }
    }

    // Pfeile
    arrows = arrows.filter((a) => (a.life -= dt) > 0);
    for (const a of arrows) {
      if (a.life > a.max) continue; // noch verzögert
      const k = 1 - a.life / a.max;
      const x = a.x0 + (a.x1 - a.x0) * k, y = a.y0 + (a.y1 - a.y0) * k - Math.sin(k * Math.PI) * 14;
      const ang = Math.atan2(a.y1 - a.y0 - Math.cos(k * Math.PI) * 14 * Math.PI, a.x1 - a.x0);
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(4, 0); ctx.stroke();
      ctx.fillStyle = '#D5DCE3'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(2, -3.5); ctx.lineTo(2, 3.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E07A5F'; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-18, -3); ctx.lineTo(-11, 0); ctx.lineTo(-18, 3); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Blitze (Sturmpfeile)
    bolts = bolts.filter((b) => (b.life -= dt) > 0);
    for (const b of bolts) {
      const n = 6;
      ctx.globalAlpha = Math.min(1, b.life / b.max * 1.6);
      for (const [w, col] of [[5, 'rgba(142,202,230,.6)'], [2, '#FFF6D8']]) {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(b.x0, b.y0);
        for (let i = 1; i < n; i++) {
          const k = i / n;
          ctx.lineTo(b.x0 + (b.x1 - b.x0) * k, b.y0 + (b.y1 - b.y0) * k + Math.sin(b.seed + i * 2.7) * 9);
        }
        ctx.lineTo(b.x1, b.y1); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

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
      else { l.x += (frontX() - l.x) * Math.min(1, dt * 6); l.y += (gy - 60 - l.y) * Math.min(1, dt * 6); }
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

  return { render, ctx, size: () => ({ W, H, dpr }), reset() { ents.clear(); dying = []; parts = []; texts = []; rings = []; loot = []; arrows = []; bolts = []; banner = null; } };
}
