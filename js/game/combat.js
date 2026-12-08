// Automatischer Kampf. Rechnet nur mit Zeit-Deltas, kennt keine Darstellung.
// Ereignisse gehen über emit(type, data) nach außen.
import { BALANCE as B } from '../config/balance.js';
import { AREAS, ENEMIES } from '../config/content.js';
import { heroStats, heroPower, gainXp, skillValues } from './hero.js';
import { bonuses, updateVillage } from './village.js';
import { rollDrops, receive } from './items.js';

let nextId = 1;
const C = B.combat;

export function globalStage(state) {
  return state.progress.area * C.stagesPerArea + state.progress.stage;
}

export function isBossStage(stage) { return stage === C.stagesPerArea; }

export function createCombat(state, emit = () => {}, opts = {}) {
  const c = {
    emit,
    offline: !!opts.offline,
    phase: 'walk',
    timer: 0,
    wave: 0,
    waves: 0,
    enemies: [],
    hero: null,
    time: 0,
  };
  startStage(c, state);
  return c;
}

export function startStage(c, state) {
  const stats = heroStats(state);
  c.hero = {
    stats,
    hp: stats.maxHp,
    atkTimer: 0.4,
    cds: { schildstoss: 2, wirbelhieb: 4, eiserner: 0 },
  };
  c.wave = 0;
  c.waves = isBossStage(state.progress.stage) ? 1 : C.wavesPerStage;
  c.enemies = [];
  c.phase = 'walk';
  c.timer = C.walkTime;
  c.emit('stageStart', { stage: state.progress.stage, area: state.progress.area });
}

// Nach Stufenaufstieg oder Gebäude-Upgrade: Werte neu, LP anteilig mitnehmen
export function refreshHero(c, state, fullHeal = false) {
  const old = c.hero.stats.maxHp;
  c.hero.stats = heroStats(state);
  c.hero.hp = fullHeal ? c.hero.stats.maxHp : Math.min(c.hero.stats.maxHp, c.hero.hp * c.hero.stats.maxHp / old);
}

export function update(c, state, dt) {
  c.time += dt;
  state.stats.playTime += dt;
  updateVillage(state, dt);
  switch (c.phase) {
    case 'walk':
      c.hero.hp = Math.min(c.hero.stats.maxHp, c.hero.hp + c.hero.stats.maxHp * C.walkRegen * dt);
      c.timer -= dt;
      if (c.timer <= 0) spawnWave(c, state);
      break;
    case 'fight':
      updateFight(c, state, dt);
      break;
    case 'clear':
      c.timer -= dt;
      if (c.timer <= 0) afterClear(c, state);
      break;
    case 'defeat':
      c.timer -= dt;
      if (c.timer <= 0) afterDefeat(c, state);
      break;
  }
}

function spawnWave(c, state) {
  c.wave++;
  const area = AREAS[state.progress.area];
  const stage = state.progress.stage;
  const list = [];
  if (isBossStage(stage)) {
    list.push(makeEnemy(state, area.boss, 'boss'));
  } else {
    const pool = [...area.pools].reverse().find((p) => stage >= p.from).enemies;
    const pick = () => pool[Math.floor(Math.random() * pool.length)];
    if (c.wave === c.waves) {
      list.push(makeEnemy(state, pick(), 'elite'));
      if (stage >= 3) list.push(makeEnemy(state, pick()));
    } else {
      const n = 1 + (c.wave >= 2 && stage >= 2 ? 1 : 0) + (stage >= 4 && c.wave >= 4 ? 1 : 0);
      for (let i = 0; i < n; i++) list.push(makeEnemy(state, pick()));
    }
  }
  c.enemies = list;
  c.phase = 'fight';
  c.emit('wave', { wave: c.wave, waves: c.waves, enemies: list });
}

export function makeEnemy(state, key, rank = 'normal') {
  const def = ENEMIES[key];
  const s = globalStage(state);
  const E = B.enemy;
  const m = rank === 'boss' ? B.boss : rank === 'elite' ? B.elite : { hp: 1, atk: 1, gold: 1, xp: 1 };
  const maxHp = Math.round(E.hpBase * Math.pow(E.hpGrowth, s - 1) * def.hp * m.hp);
  return {
    id: nextId++,
    key,
    name: def.name,
    kind: def.kind,
    rank,
    maxHp,
    hp: maxHp,
    atk: E.atkBase * Math.pow(E.atkGrowth, s - 1) * def.atk * m.atk,
    interval: def.interval,
    atkTimer: def.interval * (0.5 + Math.random() * 0.6),
    stun: 0,
    gold: Math.max(1, Math.round(E.goldBase * Math.pow(E.goldGrowth, s - 1) * m.gold)),
    xp: Math.max(1, Math.round(E.xpBase * Math.pow(E.xpGrowth, s - 1) * m.xp)),
    ilvl: s,
    summonTimer: def.summon ? def.summon.every : 0,
  };
}

function roll(base) {
  return base * (1 - C.variance + Math.random() * 2 * C.variance);
}

function updateFight(c, state, dt) {
  const h = c.hero;
  const alive = c.enemies.filter((e) => e.hp > 0);

  // Skills
  for (const id of Object.keys(h.cds)) h.cds[id] -= dt;
  castSkills(c, state, alive);

  // Normaler Angriff
  h.atkTimer -= dt;
  if (h.atkTimer <= 0 && alive.length) {
    h.atkTimer += h.stats.interval;
    const target = c.enemies.find((e) => e.hp > 0);
    if (target) hitEnemy(c, state, target, h.stats.atk, 'attack');
  }

  // Gegner
  const s = globalStage(state);
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    if (e.stun > 0) { e.stun -= dt; continue; }
    const def = ENEMIES[e.key];
    if (def.summon) {
      e.summonTimer -= dt;
      if (e.summonTimer <= 0) {
        e.summonTimer = def.summon.every;
        const adds = c.enemies.filter((x) => x.hp > 0 && x.key === def.summon.enemy).length;
        if (adds < def.summon.max) {
          const add = makeEnemy(state, def.summon.enemy);
          c.enemies.push(add);
          c.emit('summon', { by: e, enemy: add });
        }
      }
    }
    e.atkTimer -= dt;
    if (e.atkTimer <= 0) {
      e.atkTimer += e.interval;
      const armor = h.stats.armor;
      const reduce = armor / (armor + C.armorK(s));
      const dmg = Math.max(1, Math.round(roll(e.atk) * (1 - reduce)));
      h.hp -= dmg;
      c.emit('heroHit', { amount: dmg, by: e });
      if (h.stats.kochtopf && Math.random() < B.loot.kochtopfChance) {
        e.stun = Math.max(e.stun, 2);
        c.emit('laugh', { enemy: e });
      }
      if (h.hp <= 0) { h.hp = 0; defeat(c, state); return; }
    }
  }

  // Aufräumen
  c.enemies = c.enemies.filter((e) => e.hp > 0);
  if (c.enemies.length === 0) {
    if (c.wave >= c.waves) stageCleared(c, state);
    else { c.phase = 'walk'; c.timer = C.walkTime; }
  }
}

function castSkills(c, state, alive) {
  const h = c.hero;
  const sk = state.hero.skills;
  if (!alive.length) return;
  if (sk.eiserner > 0 && h.cds.eiserner <= 0) {
    const v = skillValues('eiserner', sk.eiserner);
    if (h.hp < h.stats.maxHp * v.threshold) {
      h.cds.eiserner = v.cooldown;
      const amount = Math.round(h.stats.maxHp * v.heal);
      h.hp = Math.min(h.stats.maxHp, h.hp + amount);
      c.emit('skill', { id: 'eiserner' });
      c.emit('heroHeal', { amount });
    }
  }
  if (sk.schildstoss > 0 && h.cds.schildstoss <= 0) {
    const v = skillValues('schildstoss', sk.schildstoss);
    const target = alive[0];
    h.cds.schildstoss = v.cooldown;
    c.emit('skill', { id: 'schildstoss', target });
    target.stun = Math.max(target.stun, v.stun);
    hitEnemy(c, state, target, h.stats.atk * v.dmg, 'skill');
  }
  if (sk.wirbelhieb > 0 && h.cds.wirbelhieb <= 0) {
    const v = skillValues('wirbelhieb', sk.wirbelhieb);
    h.cds.wirbelhieb = v.cooldown;
    c.emit('skill', { id: 'wirbelhieb' });
    for (const e of alive) if (e.hp > 0) hitEnemy(c, state, e, h.stats.atk * v.dmg, 'skill');
  }
}

function hitEnemy(c, state, e, base, source) {
  if (e.hp <= 0) return;
  const crit = Math.random() < c.hero.stats.crit;
  const dmg = Math.max(1, Math.round(roll(base) * (crit ? c.hero.stats.critMult : 1)));
  e.hp -= dmg;
  c.emit('enemyHit', { enemy: e, amount: dmg, crit, source });
  if (e.hp <= 0) {
    e.hp = 0;
    const gold = Math.round(e.gold * (bonuses(state).goldMult + c.hero.stats.goldMult));
    const xp = Math.round(e.xp * c.hero.stats.xpMult);
    state.gold += gold;
    state.stats.goldEarned += gold;
    state.stats.kills++;
    c.emit('kill', { enemy: e, gold, xp });
    for (const item of rollDrops(state, e)) c.emit('loot', { item, enemy: e, ...receive(state, item) });
    const levels = gainXp(state, xp);
    if (levels > 0) {
      refreshHero(c, state, true);
      c.emit('levelUp', { level: state.hero.level, levels });
    }
  }
}

function stageCleared(c, state) {
  const p = state.progress;
  if (isBossStage(p.stage) && !p.bossDefeated[p.area]) {
    p.bossDefeated[p.area] = true;
    state.stats.bossKills++;
    c.emit('bossDefeated', { area: p.area });
  }
  if (p.blocked && p.blocked.stage <= p.stage) p.blocked = null;
  c.phase = 'clear';
  c.timer = C.clearTime;
  c.emit('stageClear', { stage: p.stage });
}

export function canAdvanceTo(c, state, stage) {
  const p = state.progress;
  if (stage > C.stagesPerArea) return false;
  if (p.blocked && stage >= p.blocked.stage &&
      heroPower(heroStats(state)) < p.blocked.power * C.retryPowerFactor) return false;
  // Offline keine Boss-Versuche: den Moment soll man live erleben
  if (c.offline && isBossStage(stage) && !p.bossDefeated[p.area]) return false;
  return true;
}

function afterClear(c, state) {
  const p = state.progress;
  const next = p.stage + 1;
  if (p.autoAdvance && canAdvanceTo(c, state, next)) {
    if (p.blocked && next >= p.blocked.stage) p.blocked = null; // stark genug → neuer Versuch
    p.stage = next;
    if (next > p.highestStage) {
      p.highestStage = next;
      c.emit('newStage', { stage: next });
    }
  }
  startStage(c, state);
}

function defeat(c, state) {
  const p = state.progress;
  p.blocked = { stage: p.stage, power: heroPower(heroStats(state)) };
  c.phase = 'defeat';
  c.timer = C.defeatTime;
  c.emit('defeat', { stage: p.stage });
}

function afterDefeat(c, state) {
  const p = state.progress;
  p.stage = Math.max(1, p.stage - 1);
  startStage(c, state);
}

// Spieler-Aktionen
export function retryBlocked(c, state) {
  const p = state.progress;
  if (!p.blocked) return;
  p.stage = p.blocked.stage;
  p.blocked = null;
  p.autoAdvance = true;
  startStage(c, state);
}

export function selectStage(c, state, stage) {
  const p = state.progress;
  if (stage < 1 || stage > p.highestStage) return;
  p.stage = stage;
  if (stage < p.highestStage) p.autoAdvance = false;
  startStage(c, state);
}
