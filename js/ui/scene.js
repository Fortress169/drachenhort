// Kampfszene auf Canvas: Hintergrund mit Parallax, Figuren, Effekte, Schadenszahlen.
// Liest den Kampfzustand nur aus und reagiert auf Ereignisse.
import { AREAS, ENEMIES, SKILLS, HEROES, ELEMENTS, elementMult } from '../config/content.js';
import { BALANCE as B } from '../config/balance.js';
import { meterSnapshot } from '../game/dmgmeter.js';
import { HERO_COLORS } from './widgets.js';
import { drawHero, drawEnemy, star, INK } from './sprites.js';
import { fmt } from './format.js';

const FONT = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, sans-serif';

export function createScene(canvas, bus, getCombat, getState, getTopInset = () => 0) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  let t = 0, scroll = 0;
  const ents = new Map();   // id → Darstellungszustand
  let dying = [], parts = [], texts = [], rings = [], loot = [], arrows = [], bolts = [], orbs = [], pillars = [], breaths = [];
  let lastKill = { id: 0, x: 0 };
  let banner = null;
  const fx = {}; // Darstellungszustand je Held
  const hfx = (id = 'bruno') => (fx[id] ||= { lunge: 0, shake: 0, cheer: 0 });
  const shown = {}; // weich nachlaufende Schadensanteile je Held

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
  // Bruno vorne, dahinter Wren, ganz hinten Fizzwick
  const SLOTS_X = { 1: [0.24], 2: [0.31, 0.13], 3: [0.355, 0.225, 0.1], 4: [0.4, 0.29, 0.18, 0.07] };
  const heroX = (id = 'bruno') => {
    const party = getState().party || ['bruno'];
    const xs = SLOTS_X[Math.min(4, party.length)] || SLOTS_X[1];
    return W * (xs[Math.max(0, party.indexOf(id))] ?? xs[0]);
  };
  // Texte über den Köpfen leicht versetzen, damit sie sich nicht überlappen
  const textLift = (id) => Math.max(0, (getState().party || []).indexOf(id)) * 14;
  const frontX = () => heroX(getState().party[0]);
  const sunY = () => getTopInset() + (groundY() - getTopInset()) * 0.3;

  function ent(e) {
    let s = ents.get(e.id);
    if (!s) { s = { x: W + 40, shake: 0 }; ents.set(e.id, s); }
    return s;
  }
  function enemyScale(e) { return e.rank === 'boss' ? (ENEMIES[e.key].scale || 1.7) : e.rank === 'elite' ? 1.22 : 1; }
  function targetX(c, e, i) {
    const hasBoss = c.enemies.some((x) => x.rank === 'boss');
    if (e.rank === 'boss') return W * 0.62;
    if (hasBoss) return W * (0.82 + (i - 1) * 0.1);
    return W * (0.56 + i * 0.15);
  }

  function addText(x, y, text, color, size = 17, opts = {}) {
    y = Math.max(y, getTopInset() + size * 0.7 + 4); // nie unter der Kopfzeile beginnen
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
  // Zauberkugel von Fizzwicks Stab zum Ziel
  function cast(fromId, enemy, color, size = 6, delay = 0) {
    const s = ent(enemy);
    const y1 = groundY() - (ENEMIES[enemy.key].flying ? 48 : 30) * enemyScale(enemy);
    orbs.push({ x0: heroX(fromId) + 16, y0: groundY() - 56, x1: s.x - 6, y1, life: 0.26 + delay, max: 0.26, delay, color, size });
  }
  // Nyx' Wurfdolch: dunkler Strich mit türkisem Schimmer zum hintersten Gegner
  function knife(enemy, delay = 0) {
    const s = ent(enemy);
    const y1 = groundY() - (ENEMIES[enemy.key].flying ? 48 : 30) * enemyScale(enemy);
    arrows.push({ x0: heroX('nyx') + 14, y0: groundY() - 26, x1: s.x - 8, y1, life: 0.14 + delay, max: 0.14, delay, color: '#4FB3A9' });
  }
  bus.on('enemyHit', ({ enemy, amount, crit, source, heroId, blocked, element = 'phys', eff = 1 }) => {
    const s = ent(enemy);
    s.shake = 1;
    if (source === 'attack') {
      hfx(heroId).lunge = 1;
      if (heroId === 'wren') shoot('wren', enemy);
      if (heroId === 'fizzwick') cast('fizzwick', enemy, ELEMENTS[element].color);
      if (heroId === 'sela') cast('sela', enemy, '#FFE98A', 5);
      if (heroId === 'nyx') knife(enemy);
    }
    if (source === 'poison') {
      addText(s.x + 10, groundY() - 44 * enemyScale(enemy), fmt(amount), '#A7E07A', 13, { vy: -40, g: 0, vx: 8, life: 0.7 });
      burst(s.x, groundY() - 30 * enemyScale(enemy), 3, ['#A7E07A', '#6FBF4A'], 40, 0.5, 2.5);
      return;
    }
    const y = groundY() - 50 * enemyScale(enemy) - (ENEMIES[enemy.key].flying ? 20 : 0);
    // Schwäche getroffen: Zahl in Elementfarbe und größer, Widerstand: grau und kleiner
    const color = blocked ? '#B9C2CC' : eff > 1 ? ELEMENTS[element].color : eff < 1 ? '#A9A3B8' : crit ? '#F2C14E' : '#FBF3E0';
    const size = (crit ? 24 : source === 'skill' ? 20 : 17) + (eff > 1 ? 3 : eff < 1 ? -3 : 0);
    addText(s.x, y, fmt(amount) + (crit ? '!' : ''), color, size);
    if (eff > 1 && Math.random() < 0.35) addText(s.x + 14, y - 18, 'Schwachstelle!', ELEMENTS[element].color, 12, { vy: -35, g: 0, vx: 0, life: 0.8 });
    if (crit || source === 'skill') burst(s.x - 10, y + 20, 6, ['#FBF3E0', '#F2C14E'], 90, 0.35, 2.5);
  });
  bus.on('enemyHeal', ({ by, enemy, amount, link }) => {
    const s = ent(enemy), b = ent(by);
    if (link) { // Schamanen-Schutz: leiser, aber stetig
      addText(s.x + 20, groundY() - 70 * enemyScale(enemy), '+' + fmt(amount), '#8BD17A', 15, { vy: -40, g: 0, vx: 6, life: 0.8 });
      burst(s.x, groundY() - 40, 5, ['#8BD17A', '#D8F5C8'], 40, 0.6, 2.5);
      return;
    }
    addText(s.x, groundY() - 70 * enemyScale(enemy), '+' + fmt(amount), '#8BD17A', 18, { vy: -45, g: 0, vx: 0 });
    burst(s.x, groundY() - 30, 12, ['#8BD17A', '#D8F5C8'], 60, 0.8, 3);
    rings.push({ x: b.x, y: groundY() - 40, r: 6, max: 34, life: 0.5, maxLife: 0.5, color: '#8BD17A' });
  });
  bus.on('stoneskin', ({ enemy }) => {
    const s = ent(enemy);
    const sk = ENEMIES[enemy.key].stoneskin;
    const ty = Math.max(getTopInset() + 48, groundY() - 140);
    addText(s.x, ty, sk.label || 'Steinhaut!', sk.physOnly ? '#D8CCF0' : '#C9D1D9', 18, { vy: -8, g: 0, vx: 0, life: 1.5 });
    if (sk.physOnly) addText(s.x, ty + 20, 'Nur Magie wirkt', '#FBF3E0', 12, { vy: -8, g: 0, vx: 0, life: 1.7 });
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
  bus.on('skill', ({ id, heroId, target, ally }) => {
    const x = heroX(heroId);
    addText(x, groundY() - 98 - textLift(heroId) * 0.6, SKILLS[id].name, '#FBF3E0', 12.5, { vy: -18, g: 0, vx: 0, life: 1.0 });
    if (id === 'feuerball' && target) {
      hfx(heroId).lunge = 1.2;
      cast(heroId, target, '#F39237', 11);
      setTimeout(() => {
        for (const e of getCombat().enemies) { const s = ent(e); burst(s.x, groundY() - 30, 12, ['#F39237', '#F2C14E', '#E07A5F'], 130, 0.5, 3.5); }
        const s = ent(target); rings.push({ x: s.x, y: groundY() - 30, r: 8, max: 46, life: 0.35, maxLife: 0.35, color: '#F39237' });
      }, 260);
    }
    if (id === 'frostnova') {
      hfx(heroId).lunge = 1.2;
      for (const e of getCombat().enemies) {
        const s = ent(e);
        rings.push({ x: s.x, y: groundY() - 26, r: 6, max: 40, life: 0.5, maxLife: 0.5, color: '#8ECAE6' });
        burst(s.x, groundY() - 36, 10, ['#8ECAE6', '#FFFFFF', '#CDEBF5'], 90, 0.7, 3);
      }
    }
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
    if (id === 'heillicht' && ally) {
      hfx(heroId).cheer = 0.6;
      const ax = heroX(ally);
      pillars.push({ x: ax, w: 22, life: 0.6, max: 0.6, color: '255,243,176' });
      rings.push({ x: ax, y: groundY() - 36, r: 6, max: 30, life: 0.5, maxLife: 0.5, color: '#FFE98A' });
    }
    if (id === 'segen') {
      hfx(heroId).cheer = 1;
      for (const h of getCombat().heroes) {
        rings.push({ x: heroX(h.id), y: groundY() - 40, r: 8, max: 50, life: 0.7, maxLife: 0.7, color: '#FFE98A' });
        burst(heroX(h.id), groundY() - 50, 8, ['#FFF3B0', '#F2C14E'], 70, 0.8, 2.5);
      }
    }
    if (id === 'laeuterung') {
      hfx(heroId).lunge = 1.2;
      for (const e of getCombat().enemies) {
        const s = ent(e);
        pillars.push({ x: s.x, w: 34 * enemyScale(e), life: 0.55, max: 0.55, color: '255,243,176' });
        burst(s.x, groundY() - 20, 10, ['#FFF3B0', '#FFFFFF', '#F2C14E'], 110, 0.6, 3);
      }
    }
    if (id === 'giftklinge' && target) {
      hfx(heroId).lunge = 1;
      knife(target);
      const list = getState().heroes.nyx && getCombat().enemies.filter((e) => e.poison);
      for (const e of list.length ? list : [target]) { const s = ent(e); burst(s.x, groundY() - 34, 10, ['#A7E07A', '#6FBF4A', '#D8F5C8'], 70, 0.6, 3); }
    }
    if (id === 'schattenschritt' && target) {
      hfx(heroId).lunge = 1.4;
      const s = ent(target);
      burst(heroX(heroId), groundY() - 30, 12, ['#4A4560', '#9B7FD1', '#3B2A2F'], 90, 0.5, 4);
      burst(s.x + 16, groundY() - 34, 16, ['#4A4560', '#9B7FD1', '#4FB3A9'], 110, 0.55, 4);
      bolts.push({ x0: heroX(heroId), y0: groundY() - 34, x1: s.x + 14, y1: groundY() - 40, life: 0.25, max: 0.25, seed: Math.random() * 100, color: '#9B7FD1' });
    }
    if (id === 'rauchbombe') {
      hfx(heroId).lunge = 1;
      for (const e of getCombat().enemies) { const s = ent(e); burst(s.x, groundY() - 30, 16, ['#CFC8DA', '#A9A3B8', '#EDE8F2'], 60, 1.1, 7); }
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
  bus.on('levelUp', ({ heroId, level, bench }) => {
    if (bench) return; // Reserve steht nicht auf dem Weg
    const x = heroX(heroId);
    hfx(heroId).cheer = 1;
    rings.push({ x, y: groundY() - 35, r: 10, max: 90, life: 0.7, maxLife: 0.7, color: '#F2C14E' });
    burst(x, groundY() - 40, 30, ['#F2C14E', '#FFF6D8'], 150, 1.1, 3.5);
    const two = getState().party.length > 1;
    addText(x, groundY() - 110 - textLift(heroId) * 1.5, two ? `${HEROES[heroId].name}: Stufe ${level}!` : `Stufe ${level}!`, '#F2C14E', two ? 18 : 24, { vy: -30, g: 0, vx: 0, life: 1.6 });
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
  bus.on('chainLightning', ({ heroId, targets }) => {
    hfx(heroId).lunge = 1.2;
    let x0 = heroX(heroId) + 16, y0 = groundY() - 56;
    for (const e of targets) {
      const s = ent(e), y1 = groundY() - 32 - (ENEMIES[e.key].flying ? 18 : 0);
      bolts.push({ x0, y0, x1: s.x, y1, life: 0.32, max: 0.32, seed: Math.random() * 100, color: '#F2C14E' });
      burst(s.x, y1, 6, ['#F2C14E', '#FFF6D8'], 100, 0.35, 2.5);
      x0 = s.x; y0 = y1;
    }
  });
  bus.on('horn', ({ enemy }) => {
    const s = ents.get(enemy.id); if (!s) return;
    addText(s.x, groundY() - 84, 'Hornstoß!', '#F2C14E', 14, { vy: -30, g: 0, vx: 0, life: 1 });
  });
  bus.on('enrage', ({ enemy }) => {
    const s = ent(enemy);
    const ty = Math.max(getTopInset() + 48, groundY() - 140);
    addText(s.x, ty, ENEMIES[enemy.key].enrage.label, '#F08A70', 18, { vy: -8, g: 0, vx: 0, life: 1.5 });
    addText(s.x, ty + 20, 'Greift schneller an', '#FBF3E0', 12, { vy: -8, g: 0, vx: 0, life: 1.7 });
    rings.push({ x: s.x, y: groundY() - 50, r: 10, max: 90, life: 0.6, maxLife: 0.6, color: '#E07A5F' });
  });
  bus.on('dodge', ({ heroId, shadow }) => {
    addText(heroX(heroId), groundY() - 80, shadow ? 'Ausgewichen!' : 'Durchgerasselt!', shadow ? '#9FD8D0' : '#D8CCF0', 13, { vy: -35, g: 0, vx: 0, life: 1 });
  });
  bus.on('frostbite', ({ enemy }) => {
    const s = ents.get(enemy.id); if (!s) return;
    addText(s.x, groundY() - 84, 'Eingefroren!', '#BFE6F5', 13, { vy: -30, g: 0, vx: 0, life: 1 });
  });
  // Frostatem: blauer Kegel vom Drachenmaul über die ganze Gruppe
  bus.on('breath', ({ enemy }) => {
    const s = ent(enemy), sc = enemyScale(enemy);
    const ty = Math.max(getTopInset() + 48, groundY() - 150);
    addText(s.x, ty, ENEMIES[enemy.key].breath.label, '#BFE6F5', 18, { vy: -8, g: 0, vx: 0, life: 1.5 });
    addText(s.x, ty + 20, 'Trifft alle, macht langsamer', '#FBF3E0', 12, { vy: -8, g: 0, vx: 0, life: 1.7 });
    breaths.push({ x0: s.x - 30 * sc, y0: groundY() - 72 * sc, x1: W * 0.03, life: 0.9, max: 0.9 });
    for (const h of getCombat().heroes) burst(heroX(h.id), groundY() - 36, 10, ['#FFFFFF', '#BFE6F5', '#8ECAE6'], 90, 0.8, 3);
  });
  function bossText(enemy, text, color, sub, subColor = '#FBF3E0') {
    const s = ent(enemy);
    const ty = Math.max(getTopInset() + 48, groundY() - 150);
    addText(s.x, ty, text, color, 18, { vy: -8, g: 0, vx: 0, life: 1.5 });
    if (sub) addText(s.x, ty + 20, sub, subColor, 12, { vy: -8, g: 0, vx: 0, life: 1.7 });
    return s;
  }
  bus.on('summon', ({ by, enemy, guard }) => {
    if (!guard) return;
    const s = ent(enemy);
    addText(s.x, groundY() - 90, 'Schamane eilt herbei!', '#8BD17A', 14, { vy: -25, g: 0, vx: 0, life: 1.4 });
    burst(s.x, groundY() - 30, 14, ['#8BD17A', '#FFF6D8'], 80, 0.6, 3);
  });
  bus.on('doom', ({ enemy }) => {
    const s = bossText(enemy, ENEMIES[enemy.key].doom.label, '#F2C14E', 'Der Sand ist durch');
    rings.push({ x: s.x, y: groundY() - 50, r: 10, max: W * 0.7, life: 0.8, maxLife: 0.8, color: '#E8DDC8' });
    for (const h of getCombat().heroes) { hfx(h.id).shake = 1; burst(heroX(h.id), groundY() - 36, 10, ['#E8DDC8', '#FBF3E0', '#B9A88C'], 110, 0.7, 3); }
  });
  bus.on('iceBreak', ({ enemy }) => {
    const s = ent(enemy);
    addText(s.x, groundY() - 120 * enemyScale(enemy), 'Eis schmilzt!', '#F39237', 16, { vy: -25, g: 0, vx: 0, life: 1.3 });
    burst(s.x, groundY() - 60, 24, ['#CFEFFF', '#FFFFFF', '#8ECAE6'], 160, 0.8, 3.5);
  });
  bus.on('iceForm', ({ enemy }) => {
    const s = ent(enemy);
    addText(s.x, groundY() - 120 * enemyScale(enemy), 'Eispanzer!', '#BFE6F5', 15, { vy: -20, g: 0, vx: 0, life: 1.2 });
    rings.push({ x: s.x, y: groundY() - 55, r: 70, max: 40, life: 0.5, maxLife: 0.5, color: '#CFEFFF' });
  });
  bus.on('fury', ({ enemy }) => {
    const s = bossText(enemy, 'Wird wütend!', '#F08A70', 'Lange Kämpfe werden gefährlich');
    rings.push({ x: s.x, y: groundY() - 50, r: 10, max: 90, life: 0.6, maxLife: 0.6, color: '#E07A5F' });
  });
  bus.on('recruit', ({ id }) => {
    setTimeout(() => showBanner(`${HEROES[id].name} kämpft mit!`, '#B8A1D9', 2.2, 'Neu in der Gruppe'), 2600);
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

  // Nebelfriedhof: Lavendelhimmel mit Mond, Kapelle, krumme Bäume, Grabsteine, Nebelschwaden, Irrlichter
  function drawGraveyard(pal) {
    const gy = groundY();
    const g = ctx.createLinearGradient(0, 0, 0, gy);
    g.addColorStop(0, pal.skyTop); g.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Sterne
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 18; i++) { const x = hash(i + 50) * W, y = getTopInset() + hash(i + 70) * (gy - getTopInset()) * 0.45; const tw = 0.6 + Math.sin(t * 2 + i) * 0.4; ctx.globalAlpha = tw; ctx.fillRect(x, y, 2, 2); }
    ctx.globalAlpha = 1;
    // Mond mit Hof
    const mx = W * 0.78, my = sunY();
    const mg = ctx.createRadialGradient(mx, my, 10, mx, my, 70);
    mg.addColorStop(0, 'rgba(244,241,255,.55)'); mg.addColorStop(1, 'rgba(244,241,255,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 70, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.moon; ctx.beginPath(); ctx.arc(mx, my, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(169,164,188,.45)';
    for (const [dx, dy, r] of [[-7, -5, 5], [6, 6, 3.5], [8, -9, 2.5]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, Math.PI * 2); ctx.fill(); }

    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(59,42,47,.55)';
    // Ferne Hügel mit Kapelle
    const o1 = scroll * 0.12;
    ctx.fillStyle = pal.far; ctx.beginPath(); ctx.moveTo(0, gy);
    for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, gy - H * 0.3 + Math.sin((x + o1) / 90) * 16 + Math.sin((x + o1) / 37) * 5);
    ctx.lineTo(W, gy); ctx.closePath(); ctx.fill();
    const cw = 900, cx = ((W * 0.35 - o1) % cw + cw) % cw - 60;
    if (cx < W + 60) {
      const by = gy - H * 0.3 + Math.sin((cx + o1) / 90) * 16 + 8;
      ctx.fillStyle = pal.mid;
      ctx.beginPath(); ctx.rect(cx - 20, by - 30, 40, 32); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 24, by - 30); ctx.lineTo(cx, by - 50); ctx.lineTo(cx + 24, by - 30); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.rect(cx + 8, by - 64, 12, 34); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 6, by - 64); ctx.lineTo(cx + 14, by - 80); ctx.lineTo(cx + 22, by - 64); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,231,160,.8)'; ctx.beginPath(); ctx.roundRect(cx - 6, by - 20, 7, 10, 3); ctx.fill();
    }

    // Krumme Bäume und Zaun (mittlere Ebene)
    const tile = 96, o2 = scroll * 0.4, first = Math.floor(o2 / tile) - 1;
    for (let i = first; i < first + W / tile + 3; i++) {
      const x = i * tile - o2 + hash(i) * 30, base = gy - 6;
      if (hash(i + 7) < 0.55) {
        const hgt = 55 + hash(i + 9) * 35, lean = (hash(i + 4) - 0.5) * 14;
        ctx.strokeStyle = pal.trunk; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, base); ctx.quadraticCurveTo(x + lean, base - hgt * 0.6, x + lean * 1.6, base - hgt);
        ctx.moveTo(x + lean * 0.8, base - hgt * 0.55); ctx.quadraticCurveTo(x + 18, base - hgt * 0.7, x + 24, base - hgt * 0.85);
        ctx.moveTo(x + lean * 1.2, base - hgt * 0.8); ctx.quadraticCurveTo(x - 12, base - hgt * 0.9, x - 18, base - hgt * 1.02);
        ctx.stroke(); ctx.lineWidth = 2; ctx.lineCap = 'butt'; ctx.strokeStyle = 'rgba(59,42,47,.55)';
      } else {
        // Eisenzaun
        ctx.strokeStyle = 'rgba(59,42,47,.65)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x - 30, base - 22); ctx.lineTo(x + 30, base - 22); ctx.moveTo(x - 30, base - 8); ctx.lineTo(x + 30, base - 8);
        for (let k = -28; k <= 28; k += 8) { ctx.moveTo(x + k, base); ctx.lineTo(x + k, base - 30); }
        ctx.stroke();
        ctx.fillStyle = 'rgba(59,42,47,.65)';
        for (let k = -28; k <= 28; k += 8) { ctx.beginPath(); ctx.moveTo(x + k - 2.5, base - 30); ctx.lineTo(x + k, base - 35); ctx.lineTo(x + k + 2.5, base - 30); ctx.fill(); }
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(59,42,47,.55)';
      }
    }

    // Grabsteine (nahe Ebene)
    const tile3 = 62, o3 = scroll * 0.75, f3 = Math.floor(o3 / tile3) - 1;
    for (let i = f3; i < f3 + W / tile3 + 3; i++) {
      if (hash(i + 3) < 0.35) continue;
      const x = i * tile3 - o3 + hash(i + 1) * 16, kind = hash(i + 8), lean = (hash(i + 2) - 0.5) * 0.25;
      ctx.save(); ctx.translate(x, gy - 2); ctx.rotate(lean);
      ctx.fillStyle = pal.stone;
      if (kind < 0.5) { ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-9, -18); ctx.arc(0, -18, 9, Math.PI, 0); ctx.lineTo(9, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-4, -16); ctx.lineTo(4, -16); ctx.moveTo(-4, -11); ctx.lineTo(3, -11); ctx.stroke(); }
      else if (kind < 0.8) { ctx.beginPath(); ctx.rect(-2.5, -28, 5, 28); ctx.rect(-9, -21, 18, 5); ctx.fill(); ctx.stroke(); }
      else { ctx.beginPath(); ctx.roundRect(-12, -12, 24, 12, 3); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }

    // Boden mit Mint-Gras
    ctx.fillStyle = pal.ground; ctx.fillRect(0, gy, W, H - gy);
    ctx.fillStyle = pal.groundTop; ctx.fillRect(0, gy - 3, W, 7);
    ctx.beginPath(); ctx.moveTo(0, gy - 3); ctx.lineTo(W, gy - 3); ctx.stroke();
    const tile4 = 30, f4 = Math.floor(scroll / tile4) - 1;
    ctx.fillStyle = 'rgba(30,20,40,.25)';
    for (let i = f4; i < f4 + W / tile4 + 2; i++) {
      const x = i * tile4 - scroll + hash(i) * 20, y = gy + 12 + hash(i + 2) * (H - gy - 18);
      ctx.beginPath(); ctx.ellipse(x, y, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Nebelschwaden und Irrlicht-Funken
    for (let k = 0; k < 3; k++) {
      const yy = gy - 10 - k * 16, sp = 14 + k * 8;
      ctx.fillStyle = `rgba(230,240,245,${0.16 - k * 0.04})`;
      for (let i = -1; i < W / 90 + 2; i++) {
        const xx = i * 90 + ((t * sp + k * 40) % 90);
        ctx.beginPath(); ctx.ellipse(xx, yy, 60, 9, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (let i = 0; i < 6; i++) {
      const x = (hash(i + 90) * W + t * 9 * (i % 2 ? 1 : -1) + W) % W, y = gy - 30 - hash(i + 91) * H * 0.25 + Math.sin(t * 1.5 + i) * 6;
      const a = 0.4 + Math.sin(t * 3 + i * 2) * 0.3;
      ctx.fillStyle = `rgba(159,229,200,${a})`; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Ork-Steppe: Abendhimmel, tief stehende Sonne, Tafelberge, Zelte und Totems, trockenes Gras
  function drawSteppe(pal) {
    const gy = groundY();
    const g = ctx.createLinearGradient(0, 0, 0, gy);
    g.addColorStop(0, pal.skyTop); g.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // große, tiefe Sonne mit Hof
    const sx = W * 0.72, sy = gy - H * 0.3;
    const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 90);
    sg.addColorStop(0, 'rgba(255,226,168,.9)'); sg.addColorStop(1, 'rgba(255,226,168,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 90, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
    // Wolkenstreifen
    ctx.fillStyle = 'rgba(255,240,220,.45)';
    for (let i = 0; i < 4; i++) {
      const y = getTopInset() + 30 + i * 22, x = ((hash(i + 3) * W + t * (4 + i)) % (W + 160)) - 80;
      ctx.beginPath(); ctx.ellipse(x, y, 60 + hash(i) * 40, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(59,42,47,.5)';
    // Tafelberge (ferne Ebene)
    const tileF = 170, oF = scroll * 0.1, fF = Math.floor(oF / tileF) - 1;
    ctx.fillStyle = pal.far;
    for (let i = fF; i < fF + W / tileF + 3; i++) {
      const x = i * tileF - oF + hash(i + 40) * 50, hh = H * (0.2 + hash(i + 41) * 0.14), w = 60 + hash(i + 42) * 60;
      ctx.beginPath(); ctx.moveTo(x - w, gy); ctx.lineTo(x - w * 0.62, gy - hh); ctx.lineTo(x + w * 0.55, gy - hh - 4); ctx.lineTo(x + w, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,226,168,.25)'; ctx.fillRect(x - w * 0.6, gy - hh + 6, w * 1.1, 3); ctx.fillStyle = pal.far;
    }
    // Hügelkette
    const o1 = scroll * 0.2;
    ctx.fillStyle = pal.mid; ctx.beginPath(); ctx.moveTo(0, gy);
    for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, gy - H * 0.1 + Math.sin((x + o1) / 70) * 8 + Math.sin((x + o1) / 27) * 3);
    ctx.lineTo(W, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Zelte, Totems, Dornbüsche (mittlere Ebene)
    const tile = 130, o2 = scroll * 0.4, first = Math.floor(o2 / tile) - 1;
    for (let i = first; i < first + W / tile + 3; i++) {
      const x = i * tile - o2 + hash(i + 61) * 40, kind = hash(i + 62), base = gy - 6;
      if (kind < 0.35) {
        // Ork-Zelt mit Stangen
        ctx.fillStyle = pal.tent; ctx.beginPath(); ctx.moveTo(x - 26, base); ctx.lineTo(x, base - 42); ctx.lineTo(x + 26, base); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(59,42,47,.55)'; ctx.beginPath(); ctx.moveTo(x - 6, base); ctx.lineTo(x, base - 18); ctx.lineTo(x + 6, base); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - 4, base - 48); ctx.lineTo(x, base - 40); ctx.moveTo(x + 5, base - 49); ctx.lineTo(x, base - 40); ctx.stroke();
        ctx.fillStyle = '#E07A5F'; ctx.beginPath(); ctx.moveTo(x + 5, base - 49); ctx.lineTo(x + 15, base - 46 + Math.sin(t * 4 + i) * 2); ctx.lineTo(x + 5, base - 43); ctx.closePath(); ctx.fill();
      } else if (kind < 0.6) {
        // Totem mit Schädel
        ctx.fillStyle = pal.trunk; ctx.beginPath(); ctx.roundRect(x - 4, base - 50, 8, 50, 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F1ECE0'; ctx.beginPath(); ctx.arc(x, base - 54, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#3B2A2F'; ctx.fillRect(x - 4, base - 56, 2.5, 2.5); ctx.fillRect(x + 1.5, base - 56, 2.5, 2.5);
        ctx.fillStyle = '#C9A65A'; ctx.beginPath(); ctx.moveTo(x - 4, base - 40); ctx.lineTo(x - 16, base - 44); ctx.lineTo(x - 4, base - 34); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        // Dornbusch
        ctx.fillStyle = pal.near;
        ctx.beginPath(); ctx.arc(x, base, 14 + hash(i) * 6, Math.PI, 0); ctx.arc(x + 14, base, 9, Math.PI, 0); ctx.fill(); ctx.stroke();
      }
    }
    // Boden: Ocker mit Rissen und Grasbüscheln
    ctx.fillStyle = pal.ground; ctx.fillRect(0, gy, W, H - gy);
    ctx.fillStyle = pal.groundTop; ctx.fillRect(0, gy - 3, W, 7);
    ctx.beginPath(); ctx.moveTo(0, gy - 3); ctx.lineTo(W, gy - 3); ctx.stroke();
    const tile4 = 36, f4 = Math.floor(scroll / tile4) - 1;
    for (let i = f4; i < f4 + W / tile4 + 2; i++) {
      const x = i * tile4 - scroll + hash(i) * 20, y = gy + 12 + hash(i + 2) * (H - gy - 18);
      if (hash(i + 5) < 0.55) {
        ctx.strokeStyle = 'rgba(59,42,47,.25)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x, y + 2); ctx.lineTo(x + 7, y - 1); ctx.stroke();
      } else {
        ctx.strokeStyle = pal.grass; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y + 3); ctx.lineTo(x - 4, y - 5); ctx.moveTo(x, y + 3); ctx.lineTo(x + 1, y - 7); ctx.moveTo(x, y + 3); ctx.lineTo(x + 5, y - 4); ctx.stroke();
      }
    }
    // Grasbüschel am Horizont (vorne)
    const tile5 = 48, o5 = scroll * 0.85, f5 = Math.floor(o5 / tile5) - 1;
    ctx.strokeStyle = pal.grass; ctx.lineWidth = 2.2;
    for (let i = f5; i < f5 + W / tile5 + 2; i++) {
      if (hash(i + 77) < 0.5) continue;
      const x = i * tile5 - o5, sway = Math.sin(t * 2 + i) * 2;
      ctx.beginPath();
      for (const dx of [-5, 0, 5]) { ctx.moveTo(x + dx, gy - 2); ctx.lineTo(x + dx * 1.6 + sway, gy - 14 - Math.abs(dx)); }
      ctx.stroke();
    }
  }

  function drawFrost(pal) {
    const gy = groundY();
    const g = ctx.createLinearGradient(0, 0, 0, gy);
    g.addColorStop(0, pal.skyTop); g.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // blasse Wintersonne
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(W * 0.24, sunY() - 10, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(W * 0.24, sunY() - 10, 36, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(59,42,47,.45)';
    // ferne Zacken-Gipfel mit Schneekappen
    const tileF = 120, oF = scroll * 0.1, fF = Math.floor(oF / tileF) - 1;
    for (let i = fF; i < fF + W / tileF + 3; i++) {
      const x = i * tileF - oF + hash(i + 90) * 40, hh = H * (0.28 + hash(i + 91) * 0.16), w = 70 + hash(i + 92) * 40;
      ctx.fillStyle = pal.far; ctx.beginPath(); ctx.moveTo(x - w, gy); ctx.lineTo(x, gy - hh); ctx.lineTo(x + w, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.snow; ctx.beginPath(); ctx.moveTo(x - w * 0.3, gy - hh * 0.7); ctx.lineTo(x, gy - hh); ctx.lineTo(x + w * 0.3, gy - hh * 0.7);
      ctx.lineTo(x + w * 0.12, gy - hh * 0.76); ctx.lineTo(x, gy - hh * 0.68); ctx.lineTo(x - w * 0.14, gy - hh * 0.76); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // Schneehügel
    const o1 = scroll * 0.2;
    ctx.fillStyle = pal.mid; ctx.beginPath(); ctx.moveTo(0, gy);
    for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, gy - H * 0.12 + Math.sin((x + o1) / 60) * 9 + Math.sin((x + o1) / 23) * 3);
    ctx.lineTo(W, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Tannen mit Schnee und Eiskristalle (mittlere Ebene)
    const tile = 90, o2 = scroll * 0.4, first = Math.floor(o2 / tile) - 1;
    for (let i = first; i < first + W / tile + 3; i++) {
      const x = i * tile - o2 + hash(i + 70) * 40, base = gy - 6, kind = hash(i + 71);
      if (kind < 0.65) {
        const hh = 46 + hash(i + 72) * 26;
        ctx.fillStyle = pal.trunk; ctx.fillRect(x - 3, base - 8, 6, 8); ctx.strokeRect(x - 3, base - 8, 6, 8);
        for (let k = 0; k < 3; k++) {
          const y0 = base - 6 - k * hh * 0.28, ww = 20 - k * 5;
          ctx.fillStyle = pal.pine; ctx.beginPath(); ctx.moveTo(x - ww, y0); ctx.lineTo(x, y0 - hh * 0.42); ctx.lineTo(x + ww, y0); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = pal.snow; ctx.beginPath(); ctx.moveTo(x - ww * 0.45, y0 - hh * 0.23); ctx.lineTo(x, y0 - hh * 0.42); ctx.lineTo(x + ww * 0.45, y0 - hh * 0.23); ctx.closePath(); ctx.fill();
        }
      } else {
        ctx.fillStyle = pal.ice;
        for (const [dx, hh, rot] of [[-6, 26, -0.25], [4, 34, 0.1], [12, 20, 0.35]]) {
          ctx.save(); ctx.translate(x + dx, base); ctx.rotate(rot);
          ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(0, -hh); ctx.lineTo(5, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        }
      }
    }
    // Boden: Schnee mit Glitzer
    ctx.fillStyle = pal.ground; ctx.fillRect(0, gy, W, H - gy);
    ctx.fillStyle = pal.groundTop; ctx.beginPath(); ctx.moveTo(0, gy - 3);
    for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, gy + 6 + Math.sin((x + scroll) / 11) * 2.5);
    ctx.lineTo(W, gy - 3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, gy - 3); ctx.lineTo(W, gy - 3); ctx.stroke();
    const tile4 = 30, f4 = Math.floor(scroll / tile4) - 1;
    for (let i = f4; i < f4 + W / tile4 + 2; i++) {
      const x = i * tile4 - scroll + hash(i) * 20, y = gy + 14 + hash(i + 2) * (H - gy - 18);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
      ctx.fillStyle = hash(i + 5) < 0.6 ? `rgba(255,255,255,${tw})` : 'rgba(78,106,130,.18)';
      ctx.beginPath(); ctx.arc(x, y, hash(i + 5) < 0.6 ? 1.8 : 3, 0, Math.PI * 2); ctx.fill();
    }
    // Schneefall
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 26; i++) {
      const sx = ((hash(i + 200) * W + Math.sin(t * 0.8 + i) * 14 - scroll * 0.3) % W + W) % W;
      const sy = getTopInset() + ((hash(i + 300) * gy + t * (18 + hash(i) * 16)) % (gy - getTopInset()));
      ctx.beginPath(); ctx.arc(sx, sy, 1.4 + hash(i + 7) * 1.4, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawBackground(pal, area) {
    if (area.frost) return drawFrost(pal);
    if (area.cave) return drawCave(pal);
    if (area.steppe) return drawSteppe(pal);
    if (area.graveyard) return drawGraveyard(pal);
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

  // Kleine Element-Hinweise unter dem Lebensbalken: Schwäche (grün, ▲) und Widerstand (rot, ▼)
  // für die Elemente, die die Gruppe gerade einsetzen kann
  function elementMarks(e, x, y) {
    const els = partyElements();
    const marks = [];
    for (const el of els) { const m = elementMult(el, e.key); if (m !== 1) marks.push([el, m > 1]); }
    if (!marks.length) return;
    const w = 15, x0 = x - (marks.length * w) / 2 + w / 2;
    marks.forEach(([el, good], i) => {
      const cx = x0 + i * w;
      ctx.fillStyle = ELEMENTS[el].color; ctx.strokeStyle = good ? '#3F7A31' : '#B5523A'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, y + 5, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = good ? '#3F7A31' : '#B5523A';
      ctx.beginPath();
      if (good) { ctx.moveTo(cx - 3, y + 7); ctx.lineTo(cx + 3, y + 7); ctx.lineTo(cx, y + 2.5); }
      else { ctx.moveTo(cx - 3, y + 3); ctx.lineTo(cx + 3, y + 3); ctx.lineTo(cx, y + 7.5); }
      ctx.closePath(); ctx.fill();
    });
  }
  let elCache = { key: '', els: [] };
  function partyElements() {
    const c = getCombat();
    const fz = getState().heroes.fizzwick?.skills || {};
    const key = c.heroes.map((h) => h.id + h.stats.element + h.stats.t.chain).join() + (fz.frostnova || 0) + (fz.kettenblitz || 0);
    if (key === elCache.key) return elCache.els;
    const set = new Set();
    for (const h of c.heroes) {
      set.add(h.stats.element);
      if (h.id === 'wren' && h.stats.t.chain > 0) set.add('blitz');
      if (h.id === 'fizzwick') { set.add('feuer'); if (getState().heroes.fizzwick.skills.frostnova) set.add('eis'); if (getState().heroes.fizzwick.skills.kettenblitz) set.add('blitz'); }
    }
    elCache = { key, els: [...set] };
    return elCache.els;
  }

  // ---- Boss-Prüfungen: sichtbare Hinweise (bewusst ohne Erklärtext) ----
  function bossBehind(c, e, s, sc, gy) {
    const def = ENEMIES[e.key];
    if (def.guard) {
      // grünes, pulsierendes Band vom Schamanen zum Boss
      const g = c.enemies.find((x) => x.hp > 0 && x.key === def.guard.enemy);
      const gs = g && ents.get(g.id);
      if (gs) {
        ctx.save(); ctx.strokeStyle = `rgba(139,209,122,${0.55 + Math.sin(t * 5) * 0.25})`; ctx.lineWidth = 4;
        ctx.setLineDash([8, 7]); ctx.lineDashOffset = t * 30;
        ctx.beginPath(); ctx.moveTo(gs.x, gy - 46); ctx.quadraticCurveTo((gs.x + s.x) / 2, gy - 110 * sc, s.x + 10, gy - 60 * sc); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = 'rgba(139,209,122,.25)'; ctx.beginPath(); ctx.ellipse(s.x, gy - 50 * sc, 44 * sc, 58 * sc, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (def.horde && e.horde > 0) {
      // rote Aura, wächst mit der Horde
      const k = Math.min(1, e.horde / 5), r = (46 + 30 * k + Math.sin(t * 6) * 4) * sc;
      const gr = ctx.createRadialGradient(s.x, gy - 50 * sc, 6, s.x, gy - 50 * sc, r);
      gr.addColorStop(0, `rgba(230,60,40,${0.55 + 0.35 * k})`); gr.addColorStop(0.7, `rgba(230,70,50,${0.4 + 0.35 * k})`); gr.addColorStop(1, 'rgba(224,122,95,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(s.x, gy - 50 * sc, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  function bossFront(e, s, sc, gy) {
    const def = ENEMIES[e.key], F = B.bossFury;
    if (def.iceArmor) {
      const ice = e.melt <= 0;
      ctx.save(); ctx.globalAlpha = ice ? 0.55 + Math.sin(t * 2) * 0.08 : 0.12;
      ctx.fillStyle = '#CFEFFF'; ctx.strokeStyle = '#4F9DDE'; ctx.lineWidth = 2;
      for (let k = 0; k < 7; k++) {
        const a = -Math.PI * 0.95 + k * 0.32, rx = 52 * sc, ry = 60 * sc;
        const x = s.x + Math.cos(a) * rx * 0.85, y = gy - 46 * sc + Math.sin(a) * ry * 0.75;
        ctx.beginPath(); ctx.moveTo(x, y - 14 * sc); ctx.lineTo(x + 7 * sc, y); ctx.lineTo(x, y + 12 * sc); ctx.lineTo(x - 7 * sc, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      if (!ice) for (let k = 0; k < 2; k++) { // Dampf, solange geschmolzen
        const ph = (t * 0.8 + k / 2) % 1;
        ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - ph)})`;
        ctx.beginPath(); ctx.arc(s.x - 20 + k * 40, gy - 90 * sc - ph * 30, 6 + ph * 8, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (def.doom) {
      // Stundenglas über dem Boss, Sand läuft ab
      const frac = Math.max(0, Math.min(1, e.doomTimer / def.doom.every));
      const x = s.x + 46 * sc, y = Math.max(getTopInset() + 26, gy - 120 * sc), w = 12, h = 17;
      const warn = frac < 0.2 ? Math.sin(t * 18) * 0.5 + 0.5 : 0;
      ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = '#3B2A2F';
      ctx.fillStyle = 'rgba(251,243,224,.85)';
      ctx.beginPath(); ctx.moveTo(x - w, y - h); ctx.lineTo(x + w, y - h); ctx.lineTo(x + 2, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x - w, y + h); ctx.lineTo(x - 2, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = warn ? `rgb(240,${Math.round(193 - 90 * warn)},78)` : '#F2C14E';
      const top = frac * (h - 3); // oben verbleibender Sand
      ctx.beginPath(); ctx.moveTo(x - w * top / h, y - top); ctx.lineTo(x + w * top / h, y - top); ctx.lineTo(x + 1, y - 1); ctx.lineTo(x - 1, y - 1); ctx.closePath(); ctx.fill();
      const bot = (1 - frac) * (h - 3);
      ctx.beginPath(); ctx.moveTo(x - w + 2, y + h - 1); ctx.lineTo(x + w - 2, y + h - 1); ctx.lineTo(x + (w - 2) * (1 - bot / h), y + h - 1 - bot); ctx.lineTo(x - (w - 2) * (1 - bot / h), y + h - 1 - bot); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - w, y - h); ctx.lineTo(x + w, y - h); ctx.lineTo(x + 2, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x - w, y + h); ctx.lineTo(x - 2, y); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = '#8A5A3B'; ctx.fillRect(x - w - 3, y - h - 4, 2 * w + 6, 4); ctx.fillRect(x - w - 3, y + h, 2 * w + 6, 4);
      ctx.restore();
    }
    if ((e.fight || 0) > F.after) {
      // Boss-Wut: roter Dampf, wird dichter
      const k = Math.min(1, (e.fight - F.after) / 60);
      for (let i = 0; i < 4; i++) {
        const ph = (t * 1.3 + i / 4) % 1;
        ctx.fillStyle = `rgba(224,90,70,${(0.25 + 0.35 * k) * (1 - ph)})`;
        ctx.beginPath(); ctx.arc(s.x + (i - 1.5) * 16 * sc, gy - 85 * sc - ph * 35, 6 + ph * 9, 0, Math.PI * 2); ctx.fill();
      }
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

  // Schadensanzeige: kleines Schild unter jedem Helden (Anteil der letzten Minute oder Schaden/s)
  function dmgPlates(c, dt) {
    const m = meterSnapshot(c.meter);
    if (m.time < 3 || m.total <= 0) return;
    const party = getState().party;
    const perSec = !!getState().settings.dmgPerSec || party.length === 1;
    const gy = groundY(), y = gy + (H - gy) / 2;
    const top = party.reduce((a, id) => ((m.heroes[id]?.sum || 0) > (m.heroes[a]?.sum || 0) ? id : a), party[0]);
    for (const id of party) {
      const hm = m.heroes[id] || { share: 0, dps: 0 };
      shown[id] = (shown[id] ?? hm.share) + (hm.share - (shown[id] ?? hm.share)) * Math.min(1, dt * 3);
      // Heilerin: zeigt ihre Heilung pro Sekunde statt Schaden
      const heals = id === 'sela';
      const label = heals ? '+' + fmt(Math.round(m.hps[id] || 0)).replace(' ', '') + '/s'
        : perSec ? fmt(Math.round(hm.dps)).replace(' ', '') + '/s' : Math.round(shown[id] * 100) + ' %';
      // Breite nach Text, aber nie breiter als der Abstand zwischen den Helden
      const maxW = (party.length >= 4 ? W * 0.11 : party.length >= 3 ? W * 0.125 : W * 0.17) - 4;
      let fs = 12.5;
      ctx.font = `800 ${fs}px ${FONT}`;
      const tw = ctx.measureText(label).width;
      if (tw + 12 > maxW) { fs *= (maxW - 12) / tw; ctx.font = `800 ${fs}px ${FONT}`; }
      const x = heroX(id), w = Math.min(maxW, Math.max(40, Math.min(tw, maxW - 12) + 14)), hgt = 21;
      ctx.fillStyle = 'rgba(59,42,47,.82)'; ctx.strokeStyle = HERO_COLORS[id]; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x - w / 2, y - hgt / 2, w, hgt, 7); ctx.fill(); ctx.stroke();
      // Füllstand in Heldenfarbe am unteren Rand
      ctx.fillStyle = HERO_COLORS[id];
      ctx.beginPath(); ctx.roundRect(x - w / 2 + 3, y + hgt / 2 - 5, Math.max(3, (w - 6) * shown[id]), 3, 1.5); ctx.fill();
      ctx.font = `800 ${fs}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = heals ? '#9BE08A' : id === top && party.length > 1 ? '#F2C14E' : '#FBF3E0';
      ctx.fillText(label, x, y - 2);
    }
  }
  // Antippen des Bodens wechselt zwischen Anteil und Schaden/s
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    if (e.clientY - r.top < groundY() || !getCombat()?.heroes.length || canvas.dataset.mode === 'village') return;
    const st = getState().settings;
    st.dmgPerSec = !st.dmgPerSec;
  });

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
      orbs = orbs.filter((o) => (o.life -= dt) > 0);
      pillars = pillars.filter((p) => (p.life -= dt) > 0);
      breaths = breaths.filter((b) => (b.life -= dt) > 0);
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
      const skinDef = ENEMIES[e.key].stoneskin;
      if (e.rank === 'boss') bossBehind(c, e, s, sc, gy);
      drawEnemy(ctx, e.key, s.x, gy, { t: t + e.id, shake: s.shake, scale: sc, elite: e.rank === 'elite', stunned: e.stun > 0,
        skin: e.skin > 0 ? (skinDef.physOnly ? '#D8CCF0' : true) : false, slowed: e.slow > 0 });
      if (e.rank === 'boss') bossFront(e, s, sc, gy);
      if (e.poison) {
        // Gift: grüne Bläschen steigen auf
        for (let k = 0; k < 3; k++) {
          const ph = (t * 0.9 + k / 3 + e.id * 0.37) % 1;
          ctx.fillStyle = `rgba(167,224,122,${0.9 * (1 - ph)})`; ctx.strokeStyle = 'rgba(59,42,47,.5)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(s.x - 10 + k * 10, gy - 20 * sc - ph * 40 * sc, 2.5 + k * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }
      if (e.blind > 0) {
        // Rauch: graue Wölkchen um den Kopf
        ctx.save(); ctx.globalAlpha = Math.min(0.7, e.blind * 0.5);
        ctx.fillStyle = '#CFC8DA';
        for (let k = 0; k < 4; k++) { const a = t * 0.8 + k * 1.6; ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * 14 * sc, gy - 48 * sc + Math.sin(a) * 5, 9 * sc, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }
      if (e.rage > 0) {
        // Kriegsschrei: roter Dampf über dem Kopf
        ctx.fillStyle = `rgba(224,122,95,${0.35 + Math.sin(t * 12) * 0.15})`;
        for (let k = 0; k < 3; k++) { const ph = (t * 1.5 + k / 3) % 1; ctx.beginPath(); ctx.arc(s.x + (k - 1) * 12, gy - 80 * sc - ph * 30, 6 + ph * 6, 0, Math.PI * 2); ctx.fill(); }
      }
      const barY = e.rank === 'boss' ? gy + 6 : gy - 72 * sc;
      if (e.rank !== 'boss') bar(s.x, barY, 40, 7, e.hp / e.maxHp, '#E07A5F');
      if (e.rank === 'boss') elementMarks(e, W * 0.5, gy + (H - gy) / 2 - 5);
      else elementMarks(e, s.x, barY + 11);
    });

    // Helden (von hinten nach vorne)
    for (const h of [...c.heroes].reverse()) {
      const f = hfx(h.id), x = heroX(h.id);
      const down = c.phase === 'defeat' || h.down;
      drawHero(ctx, h.id, x, gy, { t, walking: c.phase === 'walk', lunge: Math.min(1, f.lunge), shake: f.shake, down, cheer: f.cheer, orb: ELEMENTS[h.stats.element].color });
      if (!down) bar(x, gy - 92, c.heroes.length >= 4 ? 30 : c.heroes.length >= 3 ? 34 : 42, 8, h.hp / h.stats.maxHp, '#7FB069');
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
      for (const h of c.heroes) if (!h.down) { ctx.fillStyle = '#F2C14E'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; star(ctx, heroX(h.id) + (c.heroes.length >= 4 ? 18 : c.heroes.length >= 3 ? 21 : 26), gy - 92 + Math.sin(t * 5) * 2, 6); ctx.fill(); ctx.stroke(); }
    }
    // Selas Segen: kleine Sonne links am Lebensbalken
    if (c.bless.time > 0) {
      for (const h of c.heroes) if (!h.down) {
        const sx = heroX(h.id) - (c.heroes.length >= 4 ? 18 : c.heroes.length >= 3 ? 21 : 26), sy = gy - 88 + Math.sin(t * 4 + 1) * 1.5;
        ctx.fillStyle = 'rgba(255,233,138,.45)'; ctx.beginPath(); ctx.arc(sx, sy, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFE98A'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sx, sy, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    // Lichtsäulen (Heillicht, Läuterung)
    pillars = pillars.filter((p) => (p.life -= dt) > 0);
    for (const p of pillars) {
      const k = p.life / p.max, top = getTopInset();
      const pg = ctx.createLinearGradient(0, top, 0, gy);
      pg.addColorStop(0, `rgba(${p.color},0)`); pg.addColorStop(1, `rgba(${p.color},${0.75 * k})`);
      ctx.fillStyle = pg; ctx.fillRect(p.x - p.w / 2 * (0.6 + 0.4 * k), top, p.w * (0.6 + 0.4 * k), gy - top);
      ctx.fillStyle = `rgba(255,255,255,${0.6 * k})`; ctx.beginPath(); ctx.ellipse(p.x, gy - 2, p.w * 0.7, 5, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Frostatem
    breaths = breaths.filter((b) => (b.life -= dt) > 0);
    for (const b of breaths) {
      const k = b.life / b.max, grow = Math.min(1, (1 - k) * 4);
      const x1 = b.x0 + (b.x1 - b.x0) * grow;
      const bg = ctx.createLinearGradient(b.x0, 0, x1, 0);
      bg.addColorStop(0, `rgba(255,255,255,${0.85 * k})`); bg.addColorStop(1, `rgba(142,202,230,${0.35 * k})`);
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.moveTo(b.x0, b.y0 - 6); ctx.quadraticCurveTo((b.x0 + x1) / 2, b.y0 - 30, x1, gy - 95); ctx.lineTo(x1, gy + 2); ctx.quadraticCurveTo((b.x0 + x1) / 2, gy - 10, b.x0, b.y0 + 8); ctx.closePath(); ctx.fill();
      if (Math.random() < 0.7) parts.push({ x: b.x0 + (x1 - b.x0) * Math.random(), y: gy - 10 - Math.random() * 70, vx: -60, vy: (Math.random() - 0.5) * 30, life: 0.5, max: 0.5, color: '#FFFFFF', r: 2.5, g: 0 });
    }

    // Pfeile
    arrows = arrows.filter((a) => (a.life -= dt) > 0);
    for (const a of arrows) {
      if (a.life > a.max) continue; // noch verzögert
      const k = 1 - a.life / a.max;
      const x = a.x0 + (a.x1 - a.x0) * k, y = a.y0 + (a.y1 - a.y0) * k - Math.sin(k * Math.PI) * 14;
      const ang = Math.atan2(a.y1 - a.y0 - Math.cos(k * Math.PI) * 14 * Math.PI, a.x1 - a.x0);
      ctx.save(); ctx.translate(x, y);
      if (a.color) {
        // Wurfdolch: dreht sich, mit türkisem Schweif
        ctx.strokeStyle = a.color; ctx.globalAlpha = 0.5; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-18 * Math.cos(ang), -18 * Math.sin(ang)); ctx.lineTo(0, 0); ctx.stroke(); ctx.globalAlpha = 1;
        ctx.rotate(t * 30); ctx.fillStyle = '#D9E2EA'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(0, -8); ctx.lineTo(2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#5A4636'; ctx.fillRect(-1.5, 0, 3, 4);
        ctx.restore(); continue;
      }
      ctx.rotate(ang);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(4, 0); ctx.stroke();
      ctx.fillStyle = '#D5DCE3'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(2, -3.5); ctx.lineTo(2, 3.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E07A5F'; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-18, -3); ctx.lineTo(-11, 0); ctx.lineTo(-18, 3); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Zauberkugeln (Fizzwick)
    orbs = orbs.filter((o) => (o.life -= dt) > 0);
    for (const o of orbs) {
      if (o.life > o.max) continue;
      const k = 1 - o.life / o.max;
      const x = o.x0 + (o.x1 - o.x0) * k, y = o.y0 + (o.y1 - o.y0) * k - Math.sin(k * Math.PI) * 10;
      const g = ctx.createRadialGradient(x, y, 1, x, y, o.size * 2.4);
      g.addColorStop(0, o.color); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, o.size * 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF6D8'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, o.size * 0.55, 0, Math.PI * 2); ctx.fill();
      if (Math.random() < 0.5) parts.push({ x, y, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20, life: 0.3, max: 0.3, color: o.color, r: 2, g: 0 });
    }

    // Blitze (Sturmpfeile, Kettenblitz)
    bolts = bolts.filter((b) => (b.life -= dt) > 0);
    for (const b of bolts) {
      const n = 6;
      ctx.globalAlpha = Math.min(1, b.life / b.max * 1.6);
      for (const [w, col] of [[5, b.color === '#F2C14E' ? 'rgba(242,193,78,.6)' : 'rgba(142,202,230,.6)'], [2, '#FFF6D8']]) {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(b.x0, b.y0);
        for (let i = 1; i < n; i++) {
          const k = i / n;
          ctx.lineTo(b.x0 + (b.x1 - b.x0) * k, b.y0 + (b.y1 - b.y0) * k + Math.sin(b.seed + i * 2.7) * 9);
        }
        ctx.lineTo(b.x1, b.y1); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    dmgPlates(c, dt);

    // Boss-Leiste
    // Boss-Leiste unten auf dem Weg (rechts neben den Schadens-Schildern), damit sie den Boss nicht verdeckt
    const boss = c.enemies.find((e) => e.rank === 'boss' && e.hp > 0);
    if (boss) {
      const x0 = W * 0.54, x1 = W - 10, by = gy + (H - gy) / 2 - 9;
      bar((x0 + x1) / 2, by, x1 - x0, 18, boss.hp / boss.maxHp, '#E07A5F');
      outlinedText(boss.name, (x0 + x1) / 2, by + 9.5, 12, '#FBF3E0');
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

  return { render, ctx, size: () => ({ W, H, dpr }), reset() { ents.clear(); dying = []; parts = []; texts = []; rings = []; loot = []; arrows = []; bolts = []; orbs = []; pillars = []; breaths = []; banner = null; } };
}
