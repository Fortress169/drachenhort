// Rundenbasierter Dungeon-Lauf (Prototyp P1). Reine Logik, keine Darstellung.
// Der ganze Lauf ist ein einfaches Objekt (state.tactics) und wird nach jedem Zug gespeichert.
// Jede Funktion, die etwas verändert, gibt eine Liste von Ereignissen zurück, die die Oberfläche abspielt.
import { TAC, TAC_HEROES, TAC_PARTY, TAC_ACTIONS, TAC_SUPPLIES, TAC_START_SUPPLIES, TAC_ENEMIES, TAC_RUN } from '../config/tactics.js';
import { elementMult } from '../config/content.js';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const roll = ([a, b]) => rnd(a, b);

// ---------- Lauf ----------
export function newRun() {
  const run = {
    v: 1, phase: 'cleared', room: -1, rooms: TAC_RUN.rooms.length,
    heroes: TAC_PARTY.map((id) => ({ id, hp: TAC_HEROES[id].hp, maxHp: TAC_HEROES[id].hp, down: false, cds: {}, st: {} })),
    supplies: { ...TAC_START_SUPPLIES },
    battle: null,
    stats: { rounds: 0, kills: 0, falls: 0 },
  };
  return run;
}
export const roomDef = (run) => TAC_RUN.rooms[run.room];
export const nextRoomDef = (run) => TAC_RUN.rooms[run.room + 1];

// In den nächsten Raum gehen
export function enterNext(run) {
  run.room++;
  const r = roomDef(run);
  if (r.type === 'fight') return startBattle(run, r);
  run.phase = r.type; // chest | rest
  return [{ t: 'room', room: run.room }];
}
export function claimChest(run) {
  const r = roomDef(run);
  for (const [k, n] of Object.entries(r.supplies)) run.supplies[k] = (run.supplies[k] || 0) + n;
  run.phase = 'cleared';
  return [{ t: 'chest', supplies: r.supplies }];
}
export function rest(run) {
  const ev = [];
  for (const h of run.heroes) {
    const amount = Math.min(h.maxHp - h.hp, Math.round(h.maxHp * TAC.restHeal));
    if (h.down) { h.down = false; ev.push({ t: 'revive', ref: href(h) }); }
    h.hp += amount; if (h.hp < 1) h.hp = 1;
    ev.push({ t: 'heal', ref: href(h), amount });
  }
  run.phase = 'cleared';
  return ev;
}
export function retreat(run) { run.phase = 'retreat'; return []; }

// ---------- Kampf aufbauen ----------
function makeEnemy(run, key, elite = false) {
  const d = TAC_ENEMIES[key], b = run.battle;
  const hp = Math.round(d.hp * (elite ? TAC.eliteHp : 1));
  return { uid: b.nextUid++, key, hp, maxHp: hp, elite, st: {}, cd: {}, intent: null, charging: null, acted: false };
}
function startBattle(run, r) {
  run.phase = 'battle';
  run.battle = { round: 0, order: [], turn: 0, enemies: [], nextUid: 1 };
  run.battle.enemies = r.enemies.map((k, i) => makeEnemy(run, k, r.elite && i === r.eliteIndex));
  for (const h of run.heroes) { h.st = {}; h.cds = {}; }
  return [{ t: 'room', room: run.room }, ...startRound(run)];
}

// ---------- Hilfen ----------
export const href = (h) => ({ s: 'h', id: h.id });
export const eref = (e) => ({ s: 'e', uid: e.uid });
export function unitOf(run, ref) {
  if (!ref) return null;
  if (ref.s === 'h') return run.heroes.find((h) => h.id === ref.id) || null;
  return run.battle?.enemies.find((e) => e.uid === ref.uid) || null;
}
export const heroSlot = (run, id) => run.heroes.findIndex((h) => h.id === id) + 1;
export const enemySlot = (run, uid) => run.battle.enemies.findIndex((e) => e.uid === uid) + 1;
const heroSpeed = (h) => TAC_HEROES[h.id].speed;
const enemyDef = (e) => TAC_ENEMIES[e.key];

export function currentRef(run) { const b = run.battle; return b ? b.order[b.turn] || null : null; }
export function current(run) { return unitOf(run, currentRef(run)); }

// ---------- Runden ----------
function startRound(run) {
  const b = run.battle;
  b.round++; run.stats.rounds++;
  const units = [
    ...run.heroes.filter((h) => !h.down).map((h) => ({ ref: href(h), sp: heroSpeed(h) - (h.st.slow ? TAC.slowSpeed : 0), hero: 1 })),
    ...b.enemies.map((e) => ({ ref: eref(e), sp: enemyDef(e).speed - (e.st.slow ? TAC.slowSpeed : 0), hero: 0 })),
  ];
  for (const u of units) u.ini = u.sp + Math.random() * (TAC.speedRoll + 0.99);
  units.sort((a, b2) => b2.ini - a.ini || b2.hero - a.hero);
  b.order = units.map((u) => u.ref);
  b.turn = 0;
  for (const e of b.enemies) { e.acted = false; decideIntent(run, e); }
  return [{ t: 'round', n: b.round }, ...beginTurn(run)];
}
function endRound(run) {
  // Zustände laufen am Rundenende ab
  for (const u of [...run.heroes, ...run.battle.enemies]) {
    for (const k of ['mark', 'guard', 'taunt', 'buff', 'slow']) if (u.st[k] > 0 && --u.st[k] === 0) delete u.st[k];
  }
}

// Nächsten handlungsfähigen Zug suchen; Betäubte setzen aus.
function beginTurn(run) {
  const b = run.battle, ev = [];
  for (;;) {
    if (b.turn >= b.order.length) { endRound(run); return [...ev, ...startRound(run)]; }
    const ref = b.order[b.turn], u = unitOf(run, ref);
    if (!u || u.hp <= 0 || u.down) { b.turn++; continue; }
    if (u.st.stun > 0) {
      u.st.stun--; if (!u.st.stun) delete u.st.stun;
      if (ref.s === 'e') { u.acted = true; if (u.charging) { u.charging = null; u.intent = null; ev.push({ t: 'interrupt', ref }); } }
      ev.push({ t: 'stunned', ref });
      b.turn++; continue;
    }
    if (ref.s === 'h') for (const k in u.cds) if (u.cds[k] > 0) u.cds[k]--;
    ev.push({ t: 'turn', ref });
    return ev;
  }
}
function finishTurn(run, ev) {
  const b = run.battle;
  if (!b.enemies.length) return [...ev, ...winBattle(run)];
  if (run.heroes.every((h) => h.down)) { run.phase = 'lost'; return [...ev, { t: 'lose' }]; }
  b.turn++;
  return [...ev, ...beginTurn(run)];
}
function winBattle(run) {
  const boss = roomDef(run).boss;
  run.battle = null;
  for (const h of run.heroes) h.st = {};
  run.phase = boss ? 'won' : 'cleared';
  return [{ t: 'win', boss: !!boss }];
}

// ---------- Schaden ----------
function damage(run, from, target, base, element = 'phys', isHero = true) {
  let m = 1 + (from?.st?.buff ? (from.st.buffV || 0) : 0);
  if (target.st.mark) m *= TAC.markMult;
  let eff = 1, shield = false;
  if (target.key) {
    eff = elementMult(element, target.key); m *= eff;
    const sb = enemyDef(target).shieldBy;
    if (sb && run.battle.enemies.some((e) => e.key === sb && e.hp > 0)) { m *= 1 - TAC.shamanShield; shield = true; }
  }
  if (target.st.guard) m *= 1 - (target.st.guardV || 0);
  const crit = Math.random() < TAC.crit;
  if (crit) m *= TAC.critMult;
  return { amount: Math.max(1, Math.round(base * m)), crit, eff, shield };
}
function applyHit(run, target, d, ev, element) {
  const ref = target.key ? eref(target) : href(target);
  target.hp -= d.amount;
  ev.push({ t: 'hit', ref, amount: d.amount, crit: d.crit, eff: d.eff, shield: d.shield, element });
  if (target.hp <= 0) {
    if (target.key) {
      run.battle.enemies = run.battle.enemies.filter((e) => e !== target);
      run.stats.kills++;
      ev.push({ t: 'kill', ref, key: target.key });
    } else {
      target.hp = 0; target.down = true; target.st = {};
      run.stats.falls++;
      ev.push({ t: 'down', ref });
    }
  }
}
function healUnit(target, amount, ev) {
  const ref = target.key ? eref(target) : href(target);
  if (target.down) { target.down = false; target.hp = 0; amount = Math.max(1, Math.round(amount * 0.5)); ev.push({ t: 'revive', ref }); }
  const a = Math.min(target.maxHp - target.hp, amount);
  target.hp += a;
  ev.push({ t: 'heal', ref, amount: a });
}

// ---------- Helden-Aktionen ----------
// Liste der Aktionen für den Helden am Zug, mit Grund, falls nicht nutzbar
export function heroActions(run, hero) {
  const ids = [...TAC_HEROES[hero.id].actions];
  return ids.map((id) => {
    const a = TAC_ACTIONS[id];
    const slot = heroSlot(run, hero.id);
    let reason = '';
    if (!a.from.includes(slot)) reason = `nur von Platz ${a.from.length > 1 ? a.from[0] + '–' + a.from[a.from.length - 1] : a.from[0]}`;
    else if (hero.cds[id] > 0) reason = `noch ${hero.cds[id]} ${hero.cds[id] === 1 ? 'Zug' : 'Züge'}`;
    else if (!targetsFor(run, hero, id).length) reason = 'kein Ziel in Reichweite';
    return { id, ...a, reason, ok: !reason };
  });
}
const actionDef = (id) => id.startsWith('item:') ? TAC_SUPPLIES[id.slice(5)] : TAC_ACTIONS[id];

// Gültige Ziele für eine Aktion (Liste von refs)
export function targetsFor(run, hero, id) {
  const a = actionDef(id);
  if (!a) return [];
  const b = run.battle;
  const inReach = () => b.enemies.filter((e, i) => (a.reach || [1, 2, 3, 4]).includes(i + 1)).map(eref);
  switch (a.target) {
    case 'enemy': case 'enemies': return inReach();
    case 'ally': return run.heroes.map(href);
    case 'allies': return run.heroes.filter((h) => !h.down).map(href);
    case 'self': return [href(hero)];
    case 'swap': { const i = heroSlot(run, hero.id) - 1; return [run.heroes[i - 1], run.heroes[i + 1]].filter(Boolean).map(href); }
    default: return [];
  }
}

// Vorschau: Schadensspanne bzw. Heilung für ein Ziel (ohne Krit/Zufall)
export function preview(run, hero, id, ref) {
  const a = actionDef(id), t = unitOf(run, ref);
  if (!a || !t) return '';
  if (a.heal) return t.down ? 'aufwecken' : `+${a.heal[0]}–${a.heal[1]}`;
  if (!a.dmg) return '';
  const lo = damageNoCrit(run, hero, t, a.dmg[0], a.element), hi = damageNoCrit(run, hero, t, a.dmg[1], a.element);
  return (a.hits ? `${a.hits}× ` : '') + (lo === hi ? `${lo}` : `${lo}–${hi}`);
}
function damageNoCrit(run, from, t, base, element = 'phys') {
  let m = 1 + (from.st.buff ? from.st.buffV : 0);
  if (t.st.mark) m *= TAC.markMult;
  if (t.key) {
    m *= elementMult(element, t.key);
    const sb = enemyDef(t).shieldBy;
    if (sb && run.battle.enemies.some((e) => e.key === sb)) m *= 1 - TAC.shamanShield;
  }
  return Math.max(1, Math.round(base * m));
}

export function heroAct(run, id, targetRef) {
  const hero = current(run);
  const a = actionDef(id);
  if (!hero || hero.key || !a) return [];
  const ev = [{ t: 'act', ref: href(hero), id, name: a.name, icon: a.icon }];
  if (id.startsWith('item:')) {
    const k = id.slice(5);
    if (!(run.supplies[k] > 0)) return [];
    run.supplies[k]--;
  } else if (a.cd) hero.cds[id] = a.cd + 1;
  const target = unitOf(run, targetRef);
  const el = a.element || 'phys';

  if (a.target === 'swap' && target) {
    const i = heroSlot(run, hero.id) - 1, j = heroSlot(run, target.id) - 1;
    [run.heroes[i], run.heroes[j]] = [run.heroes[j], run.heroes[i]];
    ev.push({ t: 'swap', a: href(hero), b: href(target) });
  } else if (a.target === 'self') {
    if (a.guard) { hero.st.guard = a.turns; hero.st.guardV = a.guard; }
    if (a.taunt) hero.st.taunt = a.turns;
    if (a.guard || a.taunt) ev.push({ t: 'status', ref: href(hero), text: a.name });
  } else if (a.target === 'allies') {
    for (const h of run.heroes) if (!h.down && a.buff) { h.st.buff = a.turns; h.st.buffV = a.buff; ev.push({ t: 'status', ref: href(h), text: '+Schaden' }); }
  } else if (a.target === 'ally' && target) {
    healUnit(target, roll(a.heal), ev);
  } else if (a.target === 'enemies') {
    for (const ref of targetsFor(run, hero, id)) {
      const e = unitOf(run, ref); if (!e) continue;
      applyHit(run, e, damage(run, hero, e, roll(a.dmg), el), ev, el);
      if (a.slow && e.hp > 0) { e.st.slow = a.slow; ev.push({ t: 'status', ref, text: 'verlangsamt' }); }
    }
  } else if (a.target === 'enemy' && target) {
    const slot = enemySlot(run, target.uid);
    const hits = a.hits || 1;
    for (let k = 0; k < hits && target.hp > 0; k++) {
      if (enemyDef(target).dodge && Math.random() < enemyDef(target).dodge) { ev.push({ t: 'miss', ref: eref(target) }); continue; }
      applyHit(run, target, damage(run, hero, target, roll(a.dmg), el), ev, el);
    }
    if (target.hp > 0) {
      if (a.stun) { target.st.stun = a.stun; ev.push({ t: 'status', ref: eref(target), text: 'betäubt' }); }
      if (a.mark) { target.st.mark = a.mark; ev.push({ t: 'status', ref: eref(target), text: 'markiert' }); }
    }
    if (a.splash) {
      // Nachbarn des ursprünglichen Platzes (die Reihe kann nachgerückt sein)
      const list = run.battle.enemies;
      const near = target.hp > 0 ? [list[slot - 2], list[slot]] : [list[slot - 2], list[slot - 1]];
      for (const n of near.filter((x) => x && x !== target)) applyHit(run, n, damage(run, hero, n, Math.round(roll(a.dmg) * a.splash), el), ev, el);
    }
    if (a.chain) {
      const others = run.battle.enemies.filter((x) => x !== target).slice(0, a.chain);
      for (const n of others) applyHit(run, n, damage(run, hero, n, Math.round(roll(a.dmg) * 0.5), el), ev, el);
    }
  }
  return finishTurn(run, ev);
}

// ---------- Gegner ----------
function heroTargets(run, reach) {
  const all = run.heroes.map((h, i) => ({ h, slot: i + 1 })).filter((x) => !x.h.down);
  const taunt = all.find((x) => x.h.st.taunt);
  if (taunt) return [taunt.h];
  const inR = all.filter((x) => reach.includes(x.slot)).map((x) => x.h);
  return inR.length ? inR : all.map((x) => x.h);
}
function decideIntent(run, e) {
  const d = enemyDef(e), b = run.battle;
  if (e.charging) { e.intent = { move: e.charging, special: true }; return; }
  const moves = d.moves.filter((m) => {
    if (m.needsHurt && !b.enemies.some((x) => x.hp / x.maxHp < m.needsHurt)) return false;
    if (m.needsNo && (b.enemies.some((x) => x.key === m.needsNo) || b.enemies.length >= 4)) return false;
    if (m.cooldown && b.round - (e.cd[m.id] ?? -99) < m.cooldown) return false;
    if (m.every && (b.round < 2 || b.round - (e.cd[m.id] ?? -99) < m.every)) return false;
    return true;
  });
  let r = Math.random() * moves.reduce((s, m) => s + m.weight, 0), pick = moves[0];
  for (const m of moves) { r -= m.weight; if (r <= 0) { pick = m; break; } }
  const intent = { move: pick.id };
  if (pick.reach && !pick.all) { const ts = heroTargets(run, pick.reach); intent.target = ts[rnd(0, ts.length - 1)].id; }
  if (pick.heal) intent.target = mostHurt(run)?.uid;
  e.intent = intent;
}
const mostHurt = (run) => [...run.battle.enemies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
export function moveOf(e) {
  if (!e.intent) return null;
  const d = enemyDef(e);
  return e.intent.special ? d.special[e.intent.move] : d.moves.find((m) => m.id === e.intent.move);
}
// Wen trifft die Absicht gerade? (für die Anzeige)
export function intentTargets(run, e) {
  const m = moveOf(e);
  if (!m || !m.reach) return [];
  if (m.all) return run.heroes.filter((h, i) => !h.down && m.reach.includes(i + 1)).map((h) => h.id);
  const t = run.heroes.find((h) => h.id === e.intent.target && !h.down);
  return t ? [t.id] : [];
}

export function enemyAct(run) {
  const e = current(run);
  if (!e || !e.key) return [];
  const m = moveOf(e), d = enemyDef(e), b = run.battle;
  const ev = [{ t: 'act', ref: eref(e), id: m.id, name: m.name, icon: m.icon }];
  e.acted = true;
  e.cd[m.id] = b.round;
  const mult = (e.elite ? TAC.eliteDmg : 1) * TAC.enemyDmg;
  if (m.charge) {
    e.charging = m.charge;
    ev.push({ t: 'charge', ref: eref(e) });
  } else if (m.summon) {
    const add = makeEnemy(run, m.summon);
    add.acted = true;
    decideIntent(run, add);
    b.enemies.push(add);
    ev.push({ t: 'summon', ref: eref(add), key: add.key });
  } else if (m.heal) {
    const t = b.enemies.find((x) => x.uid === e.intent.target) || mostHurt(run);
    if (t) healUnit(t, roll(m.heal), ev);
  } else if (m.reach) {
    if (e.intent.special) e.charging = null;
    let targets;
    if (m.all) targets = run.heroes.filter((h, i) => !h.down && m.reach.includes(i + 1));
    else {
      let t = run.heroes.find((h) => h.id === e.intent.target && !h.down);
      const taunt = run.heroes.find((h) => !h.down && h.st.taunt);
      if (taunt) t = taunt;
      if (!t) { const ts = heroTargets(run, m.reach); t = ts[rnd(0, ts.length - 1)]; }
      targets = t ? [t] : [];
    }
    for (const t of targets) {
      applyHit(run, t, damage(run, e, t, Math.round(roll(m.dmg) * mult), m.element || 'phys', false), ev, m.element || 'phys');
      if (m.slow && !t.down) { t.st.slow = m.slow; ev.push({ t: 'status', ref: href(t), text: 'verlangsamt' }); }
    }
  }
  return finishTurn(run, ev);
}
