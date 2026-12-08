// Automatischer Gruppenkampf. Rechnet nur mit Zeit-Deltas, kennt keine Darstellung.
// Ereignisse gehen über emit(type, data) nach außen.
import { BALANCE as B } from '../config/balance.js';
import { AREAS, ENEMIES, elementMult } from '../config/content.js';
import { heroStats, partyPower, gainXp, skillValues, recruit } from './hero.js';
import { bonuses, updateVillage } from './village.js';
import { rollDrops, receive } from './items.js';
import { createMeter, meterAdd, meterHeal, meterTick } from './dmgmeter.js';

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
    heroes: [],          // Kampfzustand je Gruppenmitglied, vorne (Tank) nach hinten
    buff: { crit: 0, time: 0 },
    bless: { atk: 0, speed: 0, time: 0 }, // Selas Segen
    time: 0,
    meter: createMeter(B.combat.meterWindow),
  };
  startStage(c, state);
  return c;
}

const START_CDS = { schildstoss: 2, wirbelhieb: 4, eiserner: 0, doppelschuss: 1.5, pfeilregen: 5, adlerauge: 3, feuerball: 2.5, frostnova: 5, kettenblitz: 4, heillicht: 0.5, segen: 3, laeuterung: 4.5 };

function makeHero(state, id) {
  const stats = heroStats(state, id);
  const cds = {};
  for (const k of Object.keys(state.heroes[id].skills)) cds[k] = START_CDS[k] ?? 2;
  return { id, stats, hp: stats.maxHp, atkTimer: 0.4 + c0(id), cds, down: false, revive: 0, shots: 0, leech: 0, horn: 0 };
}
function c0(id) { return { bruno: 0, wren: 0.25, fizzwick: 0.5, sela: 0.65 }[id] ?? 0.3; }

export function heroById(c, id) { return c.heroes.find((h) => h.id === id); }

export function startStage(c, state) {
  c.heroes = state.party.map((id) => makeHero(state, id));
  c.buff = { crit: 0, time: 0 };
  c.bless = { atk: 0, speed: 0, time: 0 };
  c.wave = 0;
  c.waves = isBossStage(state.progress.stage) ? 1 : C.wavesPerStage;
  c.enemies = [];
  c.phase = 'walk';
  c.timer = C.walkTime;
  c.emit('stageStart', { stage: state.progress.stage, area: state.progress.area });
}

// Nach Stufenaufstieg, Gebäude-Upgrade oder neuer Ausrüstung: Werte neu, LP anteilig mitnehmen.
// Neue Gruppenmitglieder (Taverne) kommen sofort dazu.
export function refreshHero(c, state, fullHeal = false) {
  for (const id of state.party) if (!heroById(c, id)) c.heroes.push(makeHero(state, id));
  for (const h of c.heroes) {
    const old = h.stats.maxHp;
    h.stats = heroStats(state, h.id);
    if (h.down) continue;
    h.hp = fullHeal ? h.stats.maxHp : Math.min(h.stats.maxHp, h.hp * h.stats.maxHp / old);
  }
}

export function update(c, state, dt) {
  c.time += dt;
  state.stats.playTime += dt;
  updateVillage(state, dt);
  if (c.phase === 'fight') meterTick(c.meter, dt);
  switch (c.phase) {
    case 'walk':
      for (const h of c.heroes) {
        if (h.down) standUp(c, h);
        h.hp = Math.min(h.stats.maxHp, h.hp + h.stats.maxHp * C.walkRegen * dt);
      }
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
    healTimer: def.heal ? def.heal.every * (0.6 + Math.random() * 0.4) : 0,
    skinTimer: def.stoneskin ? def.stoneskin.every * 0.6 : 0,
    skin: 0,             // Steinhaut aktiv (Sekunden)
    rageTimer: def.enrage ? def.enrage.every * 0.6 : 0,
    rage: 0,             // Kriegsschrei aktiv (Sekunden)
    slow: 0, slowPct: 0, // verlangsamt (Eis)
  };
}

function roll(base) {
  return base * (1 - C.variance + Math.random() * 2 * C.variance);
}

// Selas Schutzengel: wirkt, solange sie steht
function reviveHelp(c) {
  let fast = 0, hp = C.reviveHp;
  for (const x of c.heroes) if (!x.down) { fast += x.stats.t.reviveFast; hp = Math.max(hp, x.stats.t.reviveHp); }
  return { fast: Math.min(0.6, fast), hp };
}

function standUp(c, h, frac = reviveHelp(c).hp) {
  h.down = false;
  h.hp = Math.max(h.hp, Math.round(h.stats.maxHp * frac));
  c.emit('heroRevive', { heroId: h.id });
}

// Wen greift ein Gegner an? Normal die vorderste stehende Figur, Flieger lieber die hintere Reihe.
function pickTarget(c, def) {
  const up = c.heroes.filter((h) => !h.down);
  if (!up.length) return null;
  if (def.backline && up.length > 1) {
    if (Math.random() < up[0].stats.t.guard) { c.emit('talent', { id: 'schildwall', heroId: up[0].id }); return up[0]; }
    const back = up.slice(1);
    return back[Math.floor(Math.random() * back.length)];
  }
  return up[0];
}

function updateFight(c, state, dt) {
  const alive = c.enemies.filter((e) => e.hp > 0);
  if (c.buff.time > 0) { c.buff.time -= dt; if (c.buff.time <= 0) c.buff.crit = 0; }
  if (c.bless.time > 0) { c.bless.time -= dt; if (c.bless.time <= 0) c.bless = { atk: 0, speed: 0, time: 0 }; }

  for (const h of c.heroes) {
    if (h.down) {
      h.revive -= dt;
      if (h.revive <= 0) standUp(c, h);
      continue;
    }
    for (const id of Object.keys(h.cds)) h.cds[id] -= dt;
    castSkills(c, state, h, alive);
    // Normaler Angriff: Bruno trifft den vordersten Gegner, Wren den schwächsten
    h.atkTimer -= dt * (1 + c.bless.speed);
    if (h.atkTimer <= 0) {
      const target = h.id === 'wren' ? weakest(c) : c.enemies.find((e) => e.hp > 0);
      if (target) {
        h.atkTimer += h.stats.interval;
        hitEnemy(c, state, h, target, h.stats.atk, 'attack', h.stats.element);
        if (h.stats.kriegshorn && ++h.horn >= B.loot.kriegshornEvery && target.hp > 0) {
          h.horn = 0;
          target.stun = Math.max(target.stun, B.loot.kriegshornStun);
          c.emit('horn', { heroId: h.id, enemy: target });
        }
        if (h.stats.t.chill > 0 && target.hp > 0) chill(target, h.stats.t.chill, 2);
        const t = h.stats.t;
        if (t.chain > 0 && ++h.shots >= t.every) {
          h.shots = 0;
          const others = c.enemies.filter((e) => e.hp > 0 && e !== target);
          if (others.length) {
            c.emit('talent', { id: 'sturmpfeile', heroId: h.id, from: target, targets: others });
            for (const e of others) hitEnemy(c, state, h, e, h.stats.atk * t.chain, 'chain', 'blitz');
          }
        }
      } else h.atkTimer = 0;
    }
  }

  // Gegner
  const s = globalStage(state);
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    const def = ENEMIES[e.key];
    if (e.skin > 0) e.skin -= dt;
    if (e.stun > 0) { e.stun -= dt; continue; }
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
    if (def.heal) {
      e.healTimer -= dt;
      if (e.healTimer <= 0) {
        e.healTimer = def.heal.every;
        const hurt = c.enemies.filter((x) => x.hp > 0 && x.hp < x.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (hurt) {
          const amount = Math.min(hurt.maxHp - hurt.hp, Math.round(hurt.maxHp * def.heal.pct));
          hurt.hp += amount;
          c.emit('enemyHeal', { by: e, enemy: hurt, amount });
        }
      }
    }
    if (def.stoneskin) {
      e.skinTimer -= dt;
      if (e.skinTimer <= 0) {
        e.skinTimer = def.stoneskin.every;
        e.skin = def.stoneskin.duration;
        c.emit('stoneskin', { enemy: e });
      }
    }
    if (def.enrage) {
      if (e.rage > 0) e.rage -= dt;
      e.rageTimer -= dt;
      if (e.rageTimer <= 0) {
        e.rageTimer = def.enrage.every;
        e.rage = def.enrage.duration;
        c.emit('enrage', { enemy: e });
      }
    }
    if (e.slow > 0) e.slow -= dt;
    e.atkTimer -= dt * (e.slow > 0 ? 1 - e.slowPct : 1) * (e.rage > 0 ? 1 + def.enrage.speed : 1);
    if (e.atkTimer <= 0) {
      e.atkTimer += e.interval;
      const h = pickTarget(c, def);
      if (!h) break;
      if (h.stats.knochenmantel && Math.random() < B.loot.knochenmantelDodge) { c.emit('dodge', { heroId: h.id, by: e }); continue; }
      const armor = h.stats.armor;
      const reduce = armor / (armor + C.armorK(s));
      const shield = Math.min(0.5, h.stats.t.dr + partyShield(c));
      const dmg = Math.max(1, Math.round(roll(e.atk) * (1 - reduce) * (1 - shield)));
      h.hp -= dmg;
      c.emit('heroHit', { heroId: h.id, amount: dmg, by: e });
      if (h.hp > 0 && h.stats.t.counter > 0 && Math.random() < h.stats.t.counter) {
        c.emit('talent', { id: 'bollwerk', heroId: h.id, target: e });
        hitEnemy(c, state, h, e, h.stats.atk * h.stats.t.counterDmg, 'counter');
        if (e.hp <= 0) continue;
      }
      if (h.stats.kochtopf && Math.random() < B.loot.kochtopfChance) {
        e.stun = Math.max(e.stun, 2);
        c.emit('laugh', { enemy: e });
      }
      if (h.hp <= 0) {
        h.hp = 0;
        h.down = true;
        h.revive = C.reviveTime * (h.stats.steinherz ? 0.5 : 1) * (1 - reviveHelp(c).fast);
        if (c.heroes.every((x) => x.down)) { defeat(c, state); return; }
        c.emit('heroDown', { heroId: h.id });
      }
    }
  }

  // Aufräumen
  c.enemies = c.enemies.filter((e) => e.hp > 0);
  if (c.enemies.length === 0) {
    if (c.wave >= c.waves) stageCleared(c, state);
    else { c.phase = 'walk'; c.timer = C.walkTime; }
  }
}

// Arkaner Schild: wirkt auf alle, solange die Quelle steht
function partyShield(c) {
  let v = 0;
  for (const x of c.heroes) if (!x.down) v += x.stats.t.partyDr;
  return v;
}

function chill(e, pctSlow, time) {
  e.slowPct = e.slow > 0 ? Math.max(e.slowPct, pctSlow) : pctSlow;
  e.slow = Math.max(e.slow, time);
}

function weakest(c) {
  let best = null;
  for (const e of c.enemies) if (e.hp > 0 && (!best || e.hp < best.hp)) best = e;
  return best;
}

function castSkills(c, state, h, alive) {
  const sk = state.heroes[h.id].skills;
  if (!alive.length) return;
  const ready = (id) => sk[id] > 0 && h.cds[id] <= 0;
  const t0 = h.stats.t;
  const cdr = (id) => t0.cdr + (id === 'heillicht' ? t0.healCdr : id === 'laeuterung' ? t0.purgeCdr : 0);
  const use = (id, extra = {}) => { const v = skillValues(id, sk[id]); h.cds[id] = v.cooldown * (1 - cdr(id)); c.emit('skill', { id, heroId: h.id, ...extra }); return v; };

  if (h.id === 'bruno') {
    if (ready('eiserner')) {
      const v = skillValues('eiserner', sk.eiserner);
      if (h.hp < h.stats.maxHp * v.threshold) {
        use('eiserner');
        const amount = Math.round(h.stats.maxHp * (v.heal + h.stats.t.healPlus));
        h.hp = Math.min(h.stats.maxHp, h.hp + amount);
        c.emit('heroHeal', { heroId: h.id, amount });
      }
    }
    if (ready('schildstoss')) {
      const target = c.enemies.find((e) => e.hp > 0);
      if (target) {
        const v = use('schildstoss', { target });
        target.stun = Math.max(target.stun, v.stun);
        hitEnemy(c, state, h, target, h.stats.atk * v.dmg, 'skill');
      }
    }
    if (ready('wirbelhieb')) {
      const v = use('wirbelhieb');
      for (const e of alive) if (e.hp > 0) hitEnemy(c, state, h, e, h.stats.atk * v.dmg, 'skill');
    }
  } else if (h.id === 'wren') {
    if (ready('adlerauge')) {
      const v = use('adlerauge');
      c.buff = { crit: v.crit, time: v.duration + h.stats.t.buffPlus };
    }
    if (ready('doppelschuss')) {
      const target = weakest(c);
      if (target) {
        const v = use('doppelschuss', { target });
        for (let i = 0; i < 2; i++) {
          const t = target.hp > 0 ? target : weakest(c);
          if (t) hitEnemy(c, state, h, t, h.stats.atk * v.dmg, 'skill');
        }
      }
    }
    if (ready('pfeilregen')) {
      const v = use('pfeilregen');
      const t = h.stats.t;
      for (const e of alive) {
        if (e.hp <= 0) continue;
        if (t.stun > 0) e.stun = Math.max(e.stun, t.stun);
        hitEnemy(c, state, h, e, h.stats.atk * v.dmg * (1 + t.rainPlus), 'skill');
      }
    }
  } else if (h.id === 'fizzwick') {
    const t = h.stats.t;
    if (ready('frostnova') && (alive.length >= 2 || alive.some((e) => e.rank !== 'normal'))) {
      const v = use('frostnova');
      for (const e of alive) {
        if (e.hp <= 0) continue;
        hitEnemy(c, state, h, e, h.stats.atk * v.dmg, 'skill', 'eis');
        if (e.hp > 0) chill(e, v.slow, v.slowTime);
      }
    }
    if (ready('kettenblitz')) {
      const v = use('kettenblitz');
      const jumps = v.jumps + t.jumpsPlus;
      const order = alive.filter((e) => e.hp > 0);
      const hitList = [];
      for (let i = 0; i < jumps && order.length; i++) hitList.push(order[i % order.length]);
      c.emit('chainLightning', { heroId: h.id, targets: [...new Set(hitList)] });
      for (const e of hitList) if (e.hp > 0) hitEnemy(c, state, h, e, h.stats.atk * v.dmg * (1 + t.chainPlus) / (hitList.length > order.length ? 1.5 : 1), 'skill', 'blitz');
    }
    if (ready('feuerball')) {
      const target = c.enemies.find((e) => e.hp > 0);
      if (target) {
        const v = use('feuerball', { target });
        const others = c.enemies.filter((e) => e.hp > 0 && e !== target);
        hitEnemy(c, state, h, target, h.stats.atk * v.dmg, 'skill', 'feuer');
        for (const e of others) hitEnemy(c, state, h, e, h.stats.atk * v.dmg * (t.splashFull ? 1 : v.splash), 'skill', 'feuer');
      }
    }
  } else if (h.id === 'sela') {
    const t = h.stats.t;
    if (ready('heillicht')) {
      const v = skillValues('heillicht', sk.heillicht);
      const hurt = c.heroes.filter((x) => !x.down && x.hp < x.stats.maxHp * v.healBelow)
        .sort((a, b) => a.hp / a.stats.maxHp - b.hp / b.stats.maxHp)[0];
      if (hurt) {
        use('heillicht', { ally: hurt.id });
        const amount = h.stats.maxHp * v.heal * (1 + t.healPct);
        healHero(c, h, hurt, amount);
        if (t.healAll > 0) for (const x of c.heroes) if (x !== hurt && !x.down) healHero(c, h, x, amount * t.healAll, true);
      }
    }
    if (ready('segen')) {
      const v = use('segen');
      c.bless = { atk: v.atk + t.segenPlus, speed: t.segenSpeed, time: v.duration };
    }
    if (ready('laeuterung')) {
      const v = use('laeuterung');
      for (const e of alive) {
        if (e.hp <= 0) continue;
        if (t.purgeStun > 0) e.stun = Math.max(e.stun, t.purgeStun);
        hitEnemy(c, state, h, e, h.stats.atk * v.dmg * (1 + t.purgePlus), 'skill', 'licht');
      }
    }
  }
}

// Heilung durch Sela (zählt für die Anzeige als Heilung)
function healHero(c, from, x, amount, small = false) {
  const real = Math.min(Math.round(amount), x.stats.maxHp - x.hp);
  if (real <= 0) return;
  x.hp += real;
  meterHeal(c.meter, from.id, real);
  c.emit('heroHeal', { heroId: x.id, amount: real, leech: small, by: from.id });
}

function hitEnemy(c, state, h, e, base, source, element = 'phys') {
  if (e.hp <= 0) return;
  const crit = Math.random() < h.stats.crit + c.buff.crit;
  const t = h.stats.t;
  let mult = 1;
  if (t.rage > 0) mult += t.rage * (1 - Math.max(0, h.hp) / h.stats.maxHp);
  if (t.bigDmg > 0 && e.rank !== 'normal') mult += t.bigDmg;
  if (t.exec > 0 && e.hp / e.maxHp < t.below) mult += t.exec;
  if (element === 'feuer') mult += t.firePct;
  if (element === 'eis') mult += t.icePct;
  if (element === 'licht') mult += t.lightPct;
  mult += c.bless.atk;
  const eff = elementMult(element, e.key);
  if (eff > 1) mult += t.weakDmg;
  let dmg = roll(base) * mult * eff * (crit ? h.stats.critMult : 1);
  const sk = ENEMIES[e.key].stoneskin;
  const skin = e.skin > 0 && !(sk.physOnly && element !== 'phys') ? sk.reduce : 0;
  dmg = Math.max(1, Math.round(dmg * (1 - skin)));
  meterAdd(c.meter, h.id, Math.min(dmg, e.hp)); // nur echter Schaden, kein Überschuss
  e.hp -= dmg;
  // Blutrausch: Heilung sammeln und gebündelt anzeigen
  if (t.leech > 0 && !h.down) {
    h.leech += dmg * t.leech;
    const amount = Math.min(Math.floor(h.leech), h.stats.maxHp - h.hp);
    if (h.leech >= h.stats.maxHp * 0.04 || (amount > 0 && h.hp + amount >= h.stats.maxHp)) {
      h.hp += Math.max(0, amount);
      h.leech = 0;
      if (amount > 0) c.emit('heroHeal', { heroId: h.id, amount, leech: true });
    }
  }
  c.emit('enemyHit', { enemy: e, amount: dmg, crit, source, heroId: h.id, blocked: skin > 0, element, eff });
  if (e.hp <= 0) {
    e.hp = 0;
    let goldPct = 0;
    for (const x of c.heroes) goldPct += x.stats.goldMult;
    const gold = Math.round(e.gold * (bonuses(state).goldMult + goldPct));
    state.gold += gold;
    state.stats.goldEarned += gold;
    state.stats.kills++;
    c.emit('kill', { enemy: e, gold, xp: e.xp, heroId: h.id });
    for (const item of rollDrops(state, e)) c.emit('loot', { item, enemy: e, ...receive(state, item) });
    // Erfahrung bekommt die ganze Gruppe, jede und jeder mit eigenem Bonus
    for (const x of c.heroes) {
      const levels = gainXp(state, x.id, Math.round(e.xp * x.stats.xpMult));
      if (levels > 0) {
        refreshHero(c, state);
        const fresh = heroById(c, x.id);
        if (!fresh.down) fresh.hp = fresh.stats.maxHp;
        c.emit('levelUp', { heroId: x.id, level: state.heroes[x.id].level, levels });
      }
    }
  }
}

function stageCleared(c, state) {
  const p = state.progress;
  if (isBossStage(p.stage) && !p.bossDefeated[p.area]) {
    p.bossDefeated[p.area] = true;
    state.stats.bossKills++;
    c.emit('bossDefeated', { area: p.area });
    const joiner = B.bossRecruit[p.area];
    if (joiner && recruit(state, joiner)) { refreshHero(c, state, true); c.emit('recruit', { id: joiner }); }
    if (AREAS[p.area + 1] && p.highest.length === p.area + 1) {
      p.highest.push(1);
      c.emit('newArea', { area: p.area + 1 });
    }
  }
  if (p.blocked && p.blocked.area === p.area && p.blocked.stage <= p.stage) p.blocked = null;
  c.phase = 'clear';
  c.timer = C.clearTime;
  c.emit('stageClear', { stage: p.stage });
}

export function canAdvanceTo(c, state, stage) {
  const p = state.progress;
  if (stage > C.stagesPerArea) return false;
  if (p.blocked && p.blocked.area === p.area && stage >= p.blocked.stage &&
      partyPower(state) < p.blocked.power * C.retryPowerFactor) return false;
  // Offline keine Boss-Versuche: den Moment soll man live erleben
  if (c.offline && isBossStage(stage) && !p.bossDefeated[p.area]) return false;
  return true;
}

function afterClear(c, state) {
  const p = state.progress;
  // Nach dem Boss weiter ins nächste Gebiet (falls offen und Auto-Vorrücken an)
  if (p.autoAdvance && isBossStage(p.stage) && p.highest[p.area + 1]) {
    p.area++;
    p.stage = p.highest[p.area];
    startStage(c, state);
    return;
  }
  const next = p.stage + 1;
  if (p.autoAdvance && canAdvanceTo(c, state, next)) {
    if (p.blocked && p.blocked.area === p.area && next >= p.blocked.stage) p.blocked = null; // stark genug → neuer Versuch
    p.stage = next;
    if (next > p.highest[p.area]) {
      p.highest[p.area] = next;
      c.emit('newStage', { stage: next, area: p.area });
    }
  }
  startStage(c, state);
}

function defeat(c, state) {
  const p = state.progress;
  p.blocked = { area: p.area, stage: p.stage, power: partyPower(state) };
  c.phase = 'defeat';
  c.timer = C.defeatTime;
  c.emit('defeat', { stage: p.stage, area: p.area });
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
  p.area = p.blocked.area ?? p.area;
  p.stage = p.blocked.stage;
  p.blocked = null;
  p.autoAdvance = true;
  startStage(c, state);
}

export function selectStage(c, state, stage) {
  const p = state.progress;
  if (stage < 1 || stage > p.highest[p.area]) return;
  p.stage = stage;
  if (stage < p.highest[p.area]) p.autoAdvance = false;
  startStage(c, state);
}

export function selectArea(c, state, area) {
  const p = state.progress;
  if (area < 0 || area >= p.highest.length || area === p.area) return;
  p.area = area;
  p.stage = p.highest[area];
  p.autoAdvance = area === p.highest.length - 1;
  startStage(c, state);
}
