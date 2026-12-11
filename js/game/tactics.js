// Rundenbasierter Dungeon-Lauf (Prototyp P2a). Reine Logik, keine Darstellung.
// Der ganze Lauf ist ein einfaches Objekt (state.tactics) und wird nach jedem Zug gespeichert.
// Jede Funktion, die etwas verändert, gibt eine Liste von Ereignissen zurück, die die Oberfläche abspielt.
// Ablauf: prep (Vorbereitung) → map (Weg wählen) → battle | chest | rest | event → map … → boss → won
import { TAC_MATERIALS, heroActionIds } from '../config/tactics.js';
import { TAC, TAC_HEROES, TAC_PARTY, TAC_ACTIONS, TAC_SUPPLIES, TAC_START_SUPPLIES, TAC_ENEMIES, TAC_RUN, TAC_AREAS, TAC_EVENTS, TAC_BOSS_LORE, TAC_GROWTH, TAC_RANKS, TAC_COMBOS, TAC_DUOS, TAC_TRAITS as TR, TAC_HARD, TAC_ITEMS, TAC_RULES } from '../config/tactics.js';
import { rollDrop, specialDrop } from './items.js';
import { rollGem } from './gems.js';
import { rollRune } from './research.js';
import { sealDrop } from './forge.js';
import { elementMult } from '../config/content.js';

export const RUN_VERSION = 5;
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const roll = ([a, b]) => rnd(a, b);
const pick = (list) => list[rnd(0, list.length - 1)];
// Gebiets-Regel des Laufs (oder null)
export const ruleOf = (run) => (run?.noRule ? null : TAC_RULES[run?.area || 1] || null); // Tempel-Segen der Reinheit hebt die Regel auf
const ruleIs = (run, id) => ruleOf(run)?.id === id;
const alive = (run, id) => run.heroes.some((h) => h.id === id && !h.down);

// ---------- Karte ----------
function weighted(weights, exclude = []) {
  const keys = Object.keys(weights).filter((k) => !exclude.includes(k));
  let r = Math.random() * keys.reduce((s, k) => s + weights[k], 0);
  for (const k of keys) { r -= weights[k]; if (r <= 0) return k; }
  return keys[0];
}
// Gebiet eines Laufs (oder einer Zahl). Alte Läufe ohne Angabe sind die Goblin-Höhlen.
const areaNo = (x) => (typeof x === 'number' ? x : x?.area || 1);
const HARD_DEFS = {};
// Heldenmodus: dieselbe Gegend mit stärkeren Werten und mehr Beute (x.hard bei Läufen)
export const areaDef = (x) => {
  const n = TAC_AREAS[areaNo(x)] ? areaNo(x) : 1, A = TAC_AREAS[n];
  if (!x?.hard) return A;
  return (HARD_DEFS[n] ||= { ...A, scale: TAC_HARD.scale[n] || A.scale, reward: A.reward * TAC_HARD.reward, hard: true });
};
// Ausrüstung aus einem Lauf: Stufe (Gebiet) und Seltenheits-Tabelle
const lootTier = (run) => areaNo(run) + (run?.hard ? TAC_HARD.tierBonus : 0);
const dropTable = (run) => (run?.hard ? TAC_HARD.drops : TAC_ITEMS.drops);
// Beute-Gold je Raum in diesem Gebiet
export const goldRange = (x, type) => { const g = TAC_RUN.gold[type], k = areaDef(x).reward * (1 + (x?.goldBonus || 0)); return g ? [Math.round(g[0] * k), Math.round(g[1] * k)] : null; };
function makeNode(type, used, R) {
  const node = { type, name: pick(R.names[type]), links: [] };
  if (type === 'fight') node.enemies = [...pick(R.fights)];
  if (type === 'elite') { const e = pick(R.elites); node.enemies = [...e.enemies]; node.elite = e.elite; }
  if (type === 'boss') node.enemies = [...R.boss];
  if (type === 'event') {
    const all = R.events.filter((k) => TAC_EVENTS[k]), free = all.filter((k) => !used.has(k));
    node.event = pick(free.length ? free : all);
    used.add(node.event);
  }
  return node;
}
// Karte: Eingang → `forks` Ebenen mit je `lanes` Räumen → Boss. links = erreichbare Räume der nächsten Ebene.
export function makeMap(area = 1) {
  const R = { ...TAC_RUN, ...areaDef(area) }, used = new Set();
  const entry = makeNode('fight', used, R); entry.enemies = [...R.entry];
  const map = [[entry]];
  for (let i = 0; i < R.forks; i++) {
    const layer = [];
    for (let j = 0; j < R.lanes; j++) {
      const ex = i === 0 && R.noRestFirst ? ['rest'] : [];
      // nicht dreimal derselbe Raumtyp auf einer Ebene
      if (j === R.lanes - 1 && layer.every((n) => n.type === layer[0].type)) ex.push(layer[0].type);
      layer.push(makeNode(weighted(R.weights, ex), used, R));
    }
    if (i === R.forks - 1 && R.restBeforeBoss && !layer.some((n) => n.type === 'rest')) layer[rnd(0, R.lanes - 1)] = makeNode('rest', used, R);
    map.push(layer);
  }
  map.push([makeNode('boss', used, R)]);
  entry.links = map[1].map((_, j) => j);
  for (let i = 1; i < map.length - 1; i++) {
    const A = map[i], next = map[i + 1];
    A.forEach((n, j) => {
      if (next.length === 1) { n.links = [0]; return; }
      n.links = [j];
      if (Math.random() < R.crossChance) {
        // Nachbarbahn, aber ohne sich kreuzende Wege
        const opts = [j - 1, j + 1].filter((k) => k >= 0 && k < next.length && !(k === j - 1 && A[j - 1].links.includes(j)));
        if (opts.length) n.links.push(pick(opts));
      }
      n.links.sort((x, y) => x - y);
    });
  }
  return map;
}

// ---------- Lauf ----------
export function newRun(area = 1, hard = false) {
  return {
    v: RUN_VERSION, area, hard: !!hard, phase: 'prep', layer: -1, node: 0, map: makeMap(area), path: [],
    heroes: [], supplies: {}, battle: null, buffNext: 0, eventResult: null,
    loot: { gold: 0, items: [] }, result: null, settled: false,
    stats: { rounds: 0, kills: 0, falls: 0 },
  };
}
export const isCurrentRun = (run) => run && run.v === RUN_VERSION;
export const roomDef = (run) => (run.layer >= 0 ? run.map[run.layer][run.node] : null);
// Erreichbare Räume der nächsten Ebene: [{ i, node }]
export function nextChoices(run) {
  const next = run.map[run.layer + 1];
  if (!next) return [];
  const links = run.layer < 0 ? next.map((_, i) => i) : roomDef(run).links;
  return links.map((i) => ({ i, node: next[i] }));
}
export const bossKey = (x) => areaDef(x).boss[0];

// Vorbereitung abschließen: Aufstellung (Platz 1–4) und Vorräte
// stats: { id: { maxHp, hp, dmg, crit, armor, ranks } } aus game/heroes.js (fehlt es, gelten die Grundwerte)
export function beginRun(run, ids, supplies, stats = {}) {
  const party = ids.filter((id) => TAC_HEROES[id]).slice(0, TAC.partySize);
  if (!party.length) return [];
  run.heroes = party.map((id) => {
    const x = stats[id] || { maxHp: TAC_HEROES[id].hp, hp: TAC_HEROES[id].hp, dmg: 1, crit: 0, armor: 0, ranks: {} };
    return { id, hp: x.hp, maxHp: x.maxHp, down: false, cds: {}, st: {}, mods: heroMods(x) };
  });
  run.supplies = { ...supplies };
  run.phase = 'map';
  return [{ t: 'room' }];
}
export const suggestedParty = () => [...TAC_PARTY];
export const suggestedSupplies = () => ({ ...TAC_START_SUPPLIES });

// Einen der angebotenen Wege nehmen
export function choosePath(run, idx) {
  if (run.phase !== 'map' || !nextChoices(run).some((c) => c.i === idx)) return [];
  run.layer++; run.node = idx; run.path.push(idx); run.eventResult = null; run.result = null;
  const r = roomDef(run);
  if (['fight', 'elite', 'boss'].includes(r.type)) { run.phase = 'ready'; return [{ t: 'room' }]; } // erst „Vor dem Kampf“
  run.phase = r.type; // chest | rest | event
  return [{ t: 'room' }];
}
function addSupply(run, k, n, gained) {
  run.supplies[k] = Math.max(0, (run.supplies[k] || 0) + n);
  if (n > 0) gained[k] = (gained[k] || 0) + n;
}
function randomSupplies(run, n) {
  const gained = {};
  const pool = Object.keys(TAC_SUPPLIES).filter((k) => !TAC_SUPPLIES[k].lvl); // Rezepte der Kräuterhütte gibt es nicht in Truhen
  for (let i = 0; i < n; i++) addSupply(run, pick(pool), 1, gained);
  return gained;
}
export function claimChest(run) {
  const gained = randomSupplies(run, roll(TAC_RUN.chest));
  const gold = roll(goldRange(run, 'chest'));
  run.loot.gold += gold;
  run.phase = 'map';
  const item = rollDrop('chest', run.heroes.map((h) => h.id), lootTier(run), dropTable(run));
  if (item) { item.src = { k: 'chest', a: areaNo(run), hard: !!run.hard }; run.loot.items.push(item); }
  const gem = rollGem('chest', areaNo(run), !!run.hard);
  if (gem) (run.loot.gems ||= {})[gem] = (run.loot.gems[gem] || 0) + 1;
  run.result = { kind: 'chest', gold, supplies: gained, item, gems: gem ? [gem] : [] };
  return [{ t: 'chest', supplies: gained }];
}
// Kampf beginnen (nach „Vor dem Kampf“)
export function startFight(run) {
  if (run.phase !== 'ready') return [];
  run.autoFight = false; // wird gesetzt, sobald der Auto-Kampf einen Zug macht
  return startBattle(run, roomDef(run));
}
// Aufstellung ändern (nur außerhalb des Kampfes): ids = neue Reihenfolge, Platz 1 zuerst
export function setOrder(run, ids) {
  if (run.phase === 'battle' || ids.length !== run.heroes.length) return false;
  const byId = Object.fromEntries(run.heroes.map((h) => [h.id, h]));
  if (!ids.every((id) => byId[id])) return false;
  run.heroes = ids.map((id) => byId[id]);
  return true;
}
// Lauf abrechnen: Beute kommt nur bei Sieg oder Umkehren heim. down = wer am Boden liegt (wird verletzt).
export function settle(run) {
  if (run.settled || !['won', 'retreat', 'lost'].includes(run.phase)) return null;
  run.settled = true;
  const lost = run.phase === 'lost';
  return { gold: lost ? 0 : run.loot.gold, items: lost ? [] : run.loot.items || [], materials: lost ? {} : run.loot.materials || {}, gems: lost ? {} : run.loot.gems || {}, seals: lost ? {} : run.loot.seals || {}, runes: lost ? {} : run.loot.runes || {}, down: run.heroes.filter((h) => h.down).map((h) => h.id) };
}
// Grobe Stärke zum Vergleichen (LP + Schaden je Runde)
const avg = (r) => (r[0] + r[1]) / 2;
export function heroPower(id, hp, mods) {
  const d = TAC_HEROES[id], ids = heroActionIds(id, mods?.form);
  const best = Math.max(0, ...ids.map((k) => { const a = actionAt(k, mods?.ranks?.[k] || 1); return a.dmg ? avg(a.dmg) * (a.hits || 1) * actionPower({ mods }, k) * (1 + (mods?.el?.[a.element] || 0)) : 0; }));
  const healer = ids.some((k) => TAC_ACTIONS[k]?.heal);
  const tough = (hp ?? d.hp) * (1 + (mods?.armor || 0)) * (1 + (mods?.leech || 0) * 0.8);
  const hit = best * 6 * (1 + (mods?.crit || 0) * (TAC.critMult - 1)) * (1 + (mods?.leech || 0) * 0.3);
  const SPW = { boss: 0.5, critX: 0.25, elAll: 0.7, healAll: 0.4, execute: 0.45, partyArmor: 3, regen: 4, partyDmg: 3 };
  const sp = Object.entries(mods?.sp || {}).reduce((a, [k, v]) => a + (SPW[k] || 0) * v, 0) + (mods?.rune ? mods.rune.v * 0.8 : 0);
  return Math.round((tough + hit) * (1 + (mods?.speed || 0) * 0.04) * (healer ? 1 + (mods?.heal || 0) * 0.5 : 1) * (1 + sp));
}
export function enemyPower(key, elite = false, area = 1) {
  const d = TAC_ENEMIES[key], sc = areaDef(area).scale, dmg = Math.max(0, ...d.moves.map((m) => (m.dmg ? avg(m.dmg) : 0)));
  return Math.round(d.hp * sc.hp * (elite ? TAC.eliteHp : 1) + dmg * sc.dmg * TAC.enemyDmg * (elite ? TAC.eliteDmg : 1) * 6);
}
export const partyPower = (run) => run.heroes.reduce((s, h) => s + (h.down ? 0 : heroPower(h.id, h.hp, h.mods)), 0);
// Angezeigte Gegner-Stärke: auf die Stärke-Empfehlung des Gebiets geeicht (Boss-Raum = Empfehlung), damit sie mit der Gruppenstärke vergleichbar ist
export function roomShown(run, node) {
  const a = areaNo(run), need = run.hard ? TAC_HARD.power?.[a] : TAC_AREAS[a]?.power, boss = roomPower({ enemies: areaDef(run).boss, type: 'boss' }, run);
  const raw = roomPower(node, run);
  return need && boss ? Math.round(raw * need / boss / 10) * 10 : raw;
}
export const roomPower = (node, area = 1) => (node.enemies || []).reduce((s, k, i) => s + enemyPower(k, node.type === 'elite' && i === node.elite, area), 0);
export function rest(run) {
  const ev = [];
  for (const h of run.heroes) {
    if (h.down) { h.down = false; h.hp = 0; ev.push({ t: 'revive', ref: href(h) }); }
    const amount = Math.min(h.maxHp - h.hp, Math.round(h.maxHp * TAC.restHeal));
    h.hp = Math.max(1, h.hp + amount);
    ev.push({ t: 'heal', ref: href(h), amount });
  }
  run.phase = 'map';
  run.result = { kind: 'rest' };
  return ev;
}
export function retreat(run) { run.phase = 'retreat'; return []; }

// ---------- Ereignisse ----------
export const eventDef = (run) => TAC_EVENTS[roomDef(run)?.event];
export const heroHere = (run, id) => run.heroes.some((h) => h.id === id && !h.down);
// Option sichtbar? Helden-Optionen nur, wenn der Held in der Gruppe ist
export const optionShown = (run, opt) => !opt.hero || run.heroes.some((h) => h.id === opt.hero);
// Grund, warum eine Option gerade nicht geht ('' = geht)
export function optionBlock(run, opt) {
  if (opt.hero && !heroHere(run, opt.hero)) return 'liegt am Boden';
  if (opt.needs && !((run.supplies[opt.needs] || 0) > 0)) return 'needs';
  if (opt.cost && (run.loot.gold || 0) < opt.cost) return 'zu wenig Gold';
  return '';
}
export function optionOk(run, opt) { return optionShown(run, opt) && !optionBlock(run, opt); }
// Einschätzung für die Anzeige: riskant, wenn etwas schiefgehen kann; dazu, was es bringen kann
export function optionRisk(opt) {
  const bad = opt.outcomes.filter((o) => o.dmg).reduce((a, o) => a + o.p, 0);
  const gains = new Set();
  for (const o of opt.outcomes) {
    for (const [k, n] of Object.entries(o.supply || {})) if (n > 0) gains.add('supply:' + k);
    if (o.heal) gains.add('heal'); if (o.maxHp) gains.add('maxHp'); if (o.buff) gains.add('buff');
    if (o.gold > 0) gains.add('gold'); if (o.secret) gains.add('secret');
  }
  return { risky: bad > 0, bad, maybe: opt.outcomes.length > 1, gains: [...gains] };
}
export function resolveEvent(run, optIdx) {
  const def = eventDef(run), opt = def?.options[optIdx];
  if (run.phase !== 'event' || !opt || !optionOk(run, opt) || run.eventResult) return [];
  let r = Math.random(), out = opt.outcomes[opt.outcomes.length - 1];
  for (const o of opt.outcomes) { r -= o.p; if (r <= 0) { out = o; break; } }
  const ev = [{ t: 'outcome', good: !out.dmg, nothing: !(out.heal || out.maxHp || out.supply || out.buff || out.gold || out.secret || out.dmg) }], gained = {};
  if (opt.cost) run.loot.gold -= opt.cost;
  if (out.gold) { run.loot.gold = Math.max(0, run.loot.gold + out.gold); ev.push({ t: 'gold', amount: out.gold }); }
  if (out.maxHp) for (const h of run.heroes) { h.maxHp += out.maxHp; if (!h.down) h.hp += out.maxHp; }
  let healed = 0, hurt = 0;
  if (out.heal) for (const h of run.heroes) if (!h.down) { const a = Math.min(h.maxHp - h.hp, Math.round(h.maxHp * out.heal)); h.hp += a; healed += a; ev.push({ t: 'heal', ref: href(h), amount: a }); }
  if (out.dmg) for (const h of run.heroes) if (!h.down) {
    const a = Math.min(h.hp - 1, Math.round(h.maxHp * out.dmg)); // Ereignisse lassen niemanden fallen
    h.hp -= a; hurt += a; ev.push({ t: 'hit', ref: href(h), amount: a, eff: 1, element: 'phys' });
  }
  if (out.supply) for (const [k, n] of Object.entries(out.supply)) addSupply(run, k, n, gained);
  if (out.buff) { run.buffNext = Math.max(run.buffNext || 0, out.buff); ev.push({ t: 'buff', n: out.buff }); }
  if (out.maxHp) ev.push({ t: 'maxhp', n: out.maxHp });
  if (Object.keys(gained).length) ev.push({ t: 'chest', supplies: gained });
  // Was es konkret gebracht hat (für die Ergebniskarte)
  const fx = [];
  if (out.heal) fx.push(healed ? { icon: '❤️', text: `Geheilt: +${healed} LP für die Gruppe` } : { icon: '❤️', text: 'Heilung – aber alle waren schon fit' });
  if (out.maxHp) fx.push({ icon: '💗', text: `Alle +${out.maxHp} max. LP (bis zum Ende des Laufs)` });
  for (const [k, n] of Object.entries(gained)) fx.push({ icon: TAC_SUPPLIES[k].icon, text: `+${n} ${TAC_SUPPLIES[k].name} im Rucksack` });
  if (out.supply) for (const [k, n] of Object.entries(out.supply)) if (n < 0) fx.push({ icon: TAC_SUPPLIES[k].icon, text: `${n} ${TAC_SUPPLIES[k].name} geopfert` });
  if (out.buff) fx.push({ icon: '💪', text: `Nächster Kampf: ${out.buff} Runden mehr Schaden` });
  if (out.gold) fx.push({ icon: '🪙', text: `+${out.gold} Gold zur Beute` });
  if (opt.cost) fx.push({ icon: '🪙', text: `−${opt.cost} Gold bezahlt` });
  if (out.secret) fx.push({ icon: '📖', text: 'Neues über den Boss (siehe unten)' });
  if (out.dmg) fx.push({ icon: '💥', text: `Autsch: −${hurt} LP für die Gruppe` });
  if (!fx.length) fx.push({ icon: '·', text: 'Keine Wirkung' });
  run.eventResult = { option: opt.label, text: out.text, hero: opt.hero || null, good: !out.dmg, fx };
  if (out.secret) { run.eventResult.secret = true; ev.push({ t: 'secret', key: bossKey(run), id: null }); }
  return ev;
}
export function leaveEvent(run) { if (run.phase === 'event' && run.eventResult) run.phase = 'map'; return []; }

// ---------- Kampf aufbauen ----------
function makeEnemy(run, key, elite = false) {
  const d = TAC_ENEMIES[key], b = run.battle;
  const hp = Math.round(d.hp * areaDef(run).scale.hp * (elite ? TAC.eliteHp : 1));
  const e = { uid: b.nextUid++, key, hp, maxHp: hp, elite, st: {}, cd: {}, intent: null, charging: null, acted: false };
  if (run.hard && d.boss && TAC_HARD.bossMoves[key]) e.hard = true;
  return e;
}
function startBattle(run, r) {
  run.phase = 'battle';
  run.battle = { round: 0, order: [], turn: 0, enemies: [], nextUid: 1 };
  run.battle.enemies = r.enemies.map((k, i) => makeEnemy(run, k, r.type === 'elite' && i === r.elite));
  for (const h of run.heroes) {
    h.st = {}; h.cds = {};
    if (run.buffNext && !h.down) { h.st.buff = run.buffNext; h.st.buffV = 0.3; }
  }
  run.buffNext = 0;
  const pre = [];
  if (ruleIs(run, 'furcht')) {
    const brave = ruleOf(run).counter.find((id) => alive(run, id)), up = run.heroes.filter((h) => !h.down && !wardOf(h, 'furcht'));
    if (brave) pre.push({ t: 'rule', text: '😤 Mut statt Furcht!' });
    else if (up.length) { const v = pick(up); v.st.stun = 1; pre.push({ t: 'rule', text: '😱 Drachenfurcht!' }, { t: 'status', ref: href(v), text: '😱 erstarrt' }); }
  }
  return [{ t: 'room' }, { t: 'seen', keys: run.battle.enemies.map((e) => e.key) }, ...pre, ...startRound(run)];
}

// ---------- Bestiarium (bleibt über alle Läufe) ----------
export function noteSeen(bestiary, keys) { for (const k of keys) (bestiary[k] ||= { kills: 0 }); }
export function noteKill(bestiary, key) { (bestiary[key] ||= { kills: 0 }).kills++; }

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
const heroSpeed = (h) => TAC_HEROES[h.id].speed + (h.mods?.speed || 0);
const HARD_ENEMY = {};
// Werte eines Gegners; Bosse im Heldenmodus haben einen zusätzlichen Trick
export const enemyDef = (e) => {
  const d = TAC_ENEMIES[e.key];
  if (!e.hard) return d;
  const x = TAC_HARD.bossMoves[e.key];
  return (HARD_ENEMY[e.key] ||= { ...d, moves: [...d.moves, ...x.moves], special: { ...(d.special || {}), ...(x.special || {}) } });
};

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
  const d = drums(run), extra = d > 0 ? [{ t: 'rule', text: `🥁 Trommeln: Gegner +${Math.round(d * 100)} %` }] : [];
  return [{ t: 'round', n: b.round }, ...extra, ...beginTurn(run)];
}
function endRound(run) {
  const ev = [];
  // Gift wirkt am Rundenende
  for (const u of [...run.battle.enemies, ...run.heroes.filter((h) => !h.down)]) {
    if (u.st.poison > 0) applyHit(run, u, { amount: u.st.poisonV || 1, crit: false, eff: 1 }, ev, 'poison');
  }
  // Eisige Kälte (Frostgipfel): alle verlieren etwas, außer jemand hat Feuer eingesetzt; umgefallen wird davon nicht
  const b = run.battle;
  if (ruleIs(run, 'kaelte') && b.enemies.length) {
    if (b.warm) ev.push({ t: 'rule', text: '🔥 Feuer wärmt die Gruppe' });
    else for (const h of run.heroes.filter((x) => !x.down && x.hp > 1 && !wardOf(x, 'kaelte'))) applyHit(run, h, { amount: Math.min(h.hp - 1, Math.max(1, Math.round(h.maxHp * ruleOf(run).loss))), crit: false, eff: 1 }, ev, 'kaelte');
  }
  b.warm = 0;
  // Weltenbaumstab (Linde): die Gruppe heilt sich am Rundenende etwas
  const rg = partySp(run, 'regen');
  if (rg && b.enemies.length) for (const h of run.heroes.filter((x) => !x.down && x.hp < x.maxHp)) healUnit(h, Math.max(1, Math.round(h.maxHp * rg)), ev);
  for (const k of ['lit', 'cool']) if (b[k] > 0) b[k]--;
  // Zustände laufen am Rundenende ab
  for (const u of [...run.heroes, ...run.battle.enemies]) {
    for (const k of ['mark', 'guard', 'taunt', 'buff', 'slow', 'blind', 'poison', 'broken', 'melted', 'bear']) if (u.st[k] > 0 && --u.st[k] === 0) delete u.st[k];
  }
  return ev;
}

// Nächsten handlungsfähigen Zug suchen; Betäubte setzen aus.
function beginTurn(run) {
  const b = run.battle, ev = [];
  for (;;) {
    if (b.turn >= b.order.length) {
      const pe = endRound(run);
      if (!b.enemies.length) return [...ev, ...pe, ...winBattle(run)];
      if (run.heroes.every((h) => h.down)) { run.phase = 'lost'; return [...ev, ...pe, { t: 'lose' }]; }
      return [...ev, ...pe, ...startRound(run)];
    }
    const ref = b.order[b.turn], u = unitOf(run, ref);
    if (!u || u.hp <= 0 || u.down) { b.turn++; continue; }
    if (u.st.stun > 0) {
      u.st.stun--; if (!u.st.stun) delete u.st.stun;
      if (ref.s === 'e') { u.acted = true; if (u.charging && !enemyDef(u).special?.[u.charging]?.unstoppable) { u.charging = null; u.intent = null; ev.push({ t: 'interrupt', ref }); } }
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
  const type = roomDef(run).type, boss = type === 'boss';
  run.battle = null;
  for (const h of run.heroes) h.st = {};
  run.phase = boss ? 'won' : 'map';
  const gold = roll(goldRange(run, type));
  run.loot.gold += gold;
  // Auto-Kampf gibt keine Erfahrung (nur Gold und Beute)
  const xp = run.autoFight ? 0 : Math.round((TAC_GROWTH.xp[type] || 0) * areaDef(run).xp * (1 + (run.xpBonus || 0)));
  const ev = [{ t: 'win', boss, xp, type }];
  const hu = (run.hunt ||= { kills: {}, elite: 0 });
  if (type === 'elite') hu.elite++;
  if (boss) hu.boss = true;
  let supplies = {};
  if (type === 'elite') { supplies = randomSupplies(run, TAC_RUN.eliteReward); ev.push({ t: 'chest', supplies }); }
  const ids = run.heroes.map((h) => h.id);
  const item = specialDrop(type, areaNo(run), !!run.hard, lootTier(run), ids) || rollDrop(type, ids, lootTier(run), dropTable(run));
  if (item) { item.src = { k: type, a: areaNo(run), hard: !!run.hard }; run.loot.items.push(item); }
  // Entwicklungs-Material: selten vom Boss (nicht im Heldenmodus)
  const mk = boss && !run.hard && areaDef(run).material, material = mk && Math.random() < TAC_MATERIALS[mk].chance ? mk : null;
  if (material) (run.loot.materials ||= {})[material] = (run.loot.materials[material] || 0) + 1;
  const gems = [rollGem(type, areaNo(run), !!run.hard), boss ? rollGem(type, areaNo(run), !!run.hard) : null].filter(Boolean);
  for (const g of gems) (run.loot.gems ||= {})[g] = (run.loot.gems[g] || 0) + 1;
  // Schmiede-Siegel vom Boss, Runen von Elite und Boss
  const seals = sealDrop(boss, !!run.hard), rune = rollRune(type, !!run.hard);
  if (seals) (run.loot.seals ||= {})[areaNo(run)] = (run.loot.seals[areaNo(run)] || 0) + seals;
  if (rune) (run.loot.runes ||= {})[rune] = (run.loot.runes[rune] || 0) + 1;
  run.result = { kind: boss ? 'boss' : 'win', gold, supplies, kills: run.stats.kills, xp, auto: !!run.autoFight, item, material, gems, seals, rune };
  return ev;
}

// ---------- Gebiets-Regeln im Kampf ----------
// Dunkelheit: hintere Helden schwächer, solange niemand Licht/Feuer eingesetzt hat
export const dark = (run, hero) => ruleIs(run, 'dunkel') && !!run.battle && !(run.battle.lit > 0) && heroSlot(run, hero.id) >= 3;
// Kriegstrommeln: Gegner-Bonus dieser Runde
export function drums(run) {
  const R = ruleOf(run), b = run.battle;
  if (R?.id !== 'trommeln' || !b) return 0;
  const v = Math.min(R.max, Math.max(0, b.round - R.from + 1) * R.step);
  return alive(run, 'pip') ? 0 : v;
}
// Gluthitze: Heilung schwächer, außer Eis hat gerade gekühlt
export const healMult = (run, target) => (ruleIs(run, 'hitze') && run.battle && !(run.battle.cool > 0) && !wardOf(target, 'hitze') ? ruleOf(run).heal : 1);
// Ein Treffer mit einem Element verändert die Regel (Licht/Feuer erhellt, Feuer wärmt, Eis kühlt)
function ruleElement(run, element, ev) {
  const R = ruleOf(run), b = run.battle; if (!R || !b) return;
  if (R.id === 'dunkel' && (element === 'feuer' || element === 'licht')) { if (!(b.lit > 0)) ev.push({ t: 'rule', text: '💡 Die Höhle wird hell!' }); b.lit = R.turns + 1; }
  if (R.id === 'kaelte' && element === 'feuer') b.warm = 1;
  if (R.id === 'hitze' && element === 'eis') { if (!(b.cool > 0)) ev.push({ t: 'rule', text: '❄️ Kühle Luft – volle Heilung' }); b.cool = R.turns + 1; }
}

// Kampf-Werte aus Ausrüstung/Stufe (game/heroes.js stats) → mods eines Helden im Lauf
export const heroMods = (x) => ({ dmg: x.dmg ?? 1, crit: x.crit || 0, armor: x.armor || 0, ranks: x.ranks || {}, form: x.form || 1,
  speed: x.speedBonus || 0, leech: x.leech || 0, heal: x.heal || 0, el: x.el || {}, sp: x.sp || {}, rune: x.rune || null, wards: x.wards || [] });
const wardOf = (u, id) => !!u?.mods?.wards?.includes(id);
// Gruppen-Wirkung legendärer Waffen (Theo, Pip): Summe der stehenden Helden
const partySp = (run, k) => run.heroes.reduce((a, h) => a + (h.down ? 0 : h.mods?.sp?.[k] || 0), 0);
// Verzauberte Waffe: Zusatz-Schaden im Element der Rune (gegen anfällige Gegner mehr, gegen widerstandsfähige weniger)
export const runeBonus = (from, t) => from.mods.rune.v * elementMult(from.mods.rune.el, t.key);
// ---------- Schaden ----------
function damage(run, from, target, base, element = 'phys', sureCrit = false, pierce = false) {
  let m = 1 + (from?.st?.buff ? (from.st.buffV || 0) : 0);
  if (from?.key && from.st.blind) m *= TAC.blindMult;
  if (from && !from.key && dark(run, from) && !wardOf(from, 'dunkel') && element !== 'feuer' && element !== 'licht') m *= ruleOf(run).mult;
  if (from?.key) { if (!wardOf(target, 'trommeln')) m *= 1 + drums(run); }
  else if (from) {
    if (from.mods?.el?.[element]) m *= 1 + from.mods.el[element];
    const sp = from.mods?.sp || {};
    if (sp.elAll && element !== 'phys' && element !== 'poison') m *= 1 + sp.elAll;
    if (sp.boss && target.key && enemyDef(target).boss) m *= 1 + sp.boss;
    if (sp.execute && target.key && target.hp < target.maxHp / 2) m *= 1 + sp.execute;
    if (from.mods?.rune && target.key) m *= 1 + runeBonus(from, target);
    const pd = partySp(run, 'partyDmg'); if (pd) m *= 1 + pd;
  }
  if (from?.key && !target.key) { const pa = partySp(run, 'partyArmor'); if (pa) m *= 1 - Math.min(0.3, pa); }
  if (target.st.mark) m *= TAC.markMult;
  let eff = 1, shield = false, armor = false;
  if (target.key) {
    eff = elementMult(element, target.key); m *= eff;
    const sb = enemyDef(target).shieldBy;
    if (sb && run.battle.enemies.some((e) => e.key === sb && e.hp > 0)) { m *= 1 - TAC.shamanShield; shield = true; }
    if (!pierce && armored(target, element)) { m *= 1 - enemyDef(target).armor; armor = true; }
    if (iced(target, element)) { m *= 1 - enemyDef(target).iceArmor; armor = true; }
  }
  if (target.st.guard) m *= 1 - (target.st.guardV || 0);
  if (target.st.bear) m *= 0.7;
  if (!target.key) { const ar = (target.mods?.armor || 0) + duoMods(run, target).armor; if (ar) m *= 1 - ar; }
  const steady = from?.id === 'wren' && !from.st.hit ? TR.wren.crit : 0;
  const crit = sureCrit || Math.random() < TAC.crit + steady + (from?.mods?.crit || 0) + (from && !from.key ? duoMods(run, from).crit : 0);
  if (crit) m *= TAC.critMult + (from?.mods?.sp?.critX || 0);
  return { amount: Math.max(1, Math.round(base * m)), crit, eff, shield, armor, from };
}
// Panzer schluckt Schaden – außer Blitz, Gift oder wenn er durch Betäuben gebrochen ist
const armored = (t, element) => !!(t.key && enemyDef(t).armor && element !== 'blitz' && element !== 'poison' && !t.st.broken);
// Eispanzer schluckt Schaden – außer Feuer oder wenn er gerade geschmolzen ist
const iced = (t, element) => !!(t.key && enemyDef(t).iceArmor && element !== 'feuer' && !t.st.melted);
// Geheimnis eines Bosses wurde sichtbar (die Oberfläche trägt es ins Bestiarium ein)
// Hitze (Glutmaul): Eis oder Betäuben kühlt ganz ab
function cool(t, ev) {
  if (!enemyDef(t).heat || !t.st.heat) return;
  t.st.heat = 0; ev.push({ t: 'status', ref: eref(t), text: '❄️ kühlt ab!' }); secret(ev, t.key, 'hitze');
}
function secret(ev, key, id) { if (TAC_BOSS_LORE[key]?.secrets.some((x) => x.id === id)) ev.push({ t: 'secret', key, id }); }
function applyHit(run, target, d, ev, element) {
  const ref = target.key ? eref(target) : href(target);
  if (!target.key && target.st.ward > 0) {
    const w = Math.min(target.st.ward, d.amount); target.st.ward -= w; if (!target.st.ward) delete target.st.ward;
    d = { ...d, amount: d.amount - w }; ev.push({ t: 'status', ref, text: `🔆 −${w} aufgefangen` });
  }
  target.hp -= d.amount;
  if (target.key) ruleElement(run, element, ev);
  const lf = d.from; // Lebensraub: Held heilt sich um einen Teil des Schadens
  if (target.key && lf && !lf.key && !lf.down && lf.mods?.leech && d.amount > 0) { const v = Math.round(d.amount * lf.mods.leech); if (v > 0 && lf.hp < lf.maxHp) healUnit(lf, v, ev); }
  if (!target.key && element !== 'poison' && element !== 'kaelte' && d.amount > 0) {
    if (target.id === 'wren') target.st.hit = 1;
    if (target.id === 'bruno' && target.hp > 0 && (target.st.wut || 0) < TR.bruno.max) { target.st.wut = (target.st.wut || 0) + 1; ev.push({ t: 'status', ref, text: `😠 Wut ${target.st.wut}` }); }
  }
  ev.push({ t: 'hit', ref, amount: d.amount, crit: d.crit, eff: d.eff, shield: d.shield, armor: d.armor, element });
  if (d.shield) secret(ev, target.key, 'schutz');
  if (d.armor) secret(ev, target.key, enemyDef(target).iceArmor ? 'eispanzer' : 'panzer');
  if (target.key && element === 'feuer' && enemyDef(target).iceArmor && target.hp > 0) {
    if (!target.st.melted) ev.push({ t: 'status', ref, text: '🔥 Eispanzer schmilzt!' });
    target.st.melted = TAC.brokenTurns; secret(ev, target.key, 'eispanzer');
  }
  if (target.key && element === 'eis' && target.hp > 0) cool(target, ev);
  if (target.key && target.hp > 0 && enemyDef(target).rage && !target.st.rage && target.hp < target.maxHp * TAC.rageAt) {
    target.st.rage = 1;
    ev.push({ t: 'enrage', ref });
    secret(ev, target.key, 'wut');
  }
  if (target.hp <= 0) {
    const rise = target.key && (enemyDef(target).reassemble || (ruleIs(run, 'ruhelos') && !enemyDef(target).boss ? ruleOf(run).rise : 0));
    if (rise && !target.st.risen && element !== 'feuer' && element !== 'licht' && !wardOf(d.from, 'ruhelos')) {
      // Klapperskelett: setzt sich einmal wieder zusammen (Feuer und Licht verhindern es)
      target.st = { risen: 1 }; target.hp = Math.max(1, Math.round(target.maxHp * rise)); target.charging = null;
      ev.push({ t: 'rise', ref, hp: target.hp });
      if (run.battle.enemies.some((e) => e.key === 'rasselbein')) secret(ev, 'rasselbein', 'aufstehen');
      return;
    }
    if (target.key) {
      run.battle.enemies = run.battle.enemies.filter((e) => e !== target);
      run.stats.kills++;
      const hu = (run.hunt ||= { kills: {}, elite: 0 }); hu.kills[target.key] = (hu.kills[target.key] || 0) + 1; // Kopfgeld-Brett
      ev.push({ t: 'kill', ref, key: target.key });
    } else {
      if (run.angel && !run.angelUsed) { // Tempel-Segen: der erste Fall wird aufgefangen
        run.angelUsed = true; target.hp = Math.max(1, Math.round(target.maxHp * run.angel));
        ev.push({ t: 'status', ref, text: 'Schutzengel!' }); ev.push({ t: 'heal', ref, amount: target.hp });
        return;
      }
      target.hp = 0; target.down = true; target.st = {};
      run.stats.falls++;
      ev.push({ t: 'down', ref });
    }
  }
}
function healUnit(target, amount, ev, healer = null) {
  const ref = target.key ? eref(target) : href(target);
  if (target.down) { target.down = false; target.hp = 0; amount = Math.max(1, Math.round(amount * 0.5)); ev.push({ t: 'revive', ref }); }
  const a = Math.min(target.maxHp - target.hp, amount);
  target.hp += a;
  ev.push({ t: 'heal', ref, amount: a });
  if (healer?.id === 'sela' && amount > a && !target.key) {
    const w = Math.min(TR.sela.max, (target.st.ward || 0) + amount - a);
    if (w > (target.st.ward || 0)) { target.st.ward = w; ev.push({ t: 'status', ref, text: `🔆 Lichtschild ${w}` }); }
  }
}

// ---------- Zusammenspiel: Duos und Kombos ----------
// Aktive Duos: Paare, die gerade nebeneinander stehen (beide auf den Beinen)
export function activeDuos(heroes) {
  const out = [];
  for (let i = 0; i < heroes.length - 1; i++) {
    const x = heroes[i], y = heroes[i + 1];
    if (!x || !y || x.down || y.down) continue;
    const d = TAC_DUOS.find((q) => (q.a === x.id && q.b === y.id) || (q.a === y.id && q.b === x.id));
    if (d) out.push({ ...d, slot: i + 1 });
  }
  return out;
}
// Bonus eines Helden aus seinen aktiven Duos
export function duoMods(run, hero) {
  const m = { dmg: 0, crit: 0, armor: 0, heal: 0 };
  if (!hero || hero.key) return m;
  for (const d of activeDuos(run.heroes)) for (const [k, v] of Object.entries(d.bonus[hero.id] || {})) m[k] += v;
  return m;
}
// Löst diese Aktion gegen dieses Ziel eine Kombo aus?
export function comboFor(hero, id, target) {
  if (!hero || hero.key || !target?.key || id.startsWith('item:')) return null;
  for (const [k, c] of Object.entries(TAC_COMBOS)) {
    if (c.by !== hero.id || (c.actions && !c.actions.includes(id))) continue;
    if (!TAC_ACTIONS[id]?.dmg) continue;
    if (target.st[c.needs] > 0) return { id: k, ...c };
  }
  return null;
}
// Kann die Aktion gerade irgendwo eine Kombo auslösen? (für die Knöpfe)
export function comboReady(run, hero, id) {
  return targetsFor(run, hero, id).some((ref) => comboFor(hero, id, unitOf(run, ref)));
}
// Vorräte wachsen mit dem Gebiet mit (sonst heilt ein Heiltrank im Glutschlund fast nichts mehr)
export const itemPower = (run) => Math.pow(areaDef(run).scale.dmg, 0.6);
const powerIn = (run, hero, id) => (id.startsWith('item:') ? itemPower(run) : actionPower(hero, id) * traitMult(hero, id) * (1 + duoMods(run, hero).dmg));

// ---------- Helden-Aktionen ----------
// Liste der Aktionen für den Helden am Zug, mit Grund, falls nicht nutzbar
const BEAR_ACTIONS = ['prankenhieb', 'bruellen'];
// Eigenheiten: Faktor auf die Stärke einer Aktion (Wut, Elementmischung, Schattenpunkte)
export function traitMult(hero, id) {
  if (!hero || hero.key || id.startsWith('item:')) return 1;
  const a = TAC_ACTIONS[id] || {};
  if (hero.id === 'bruno' && hero.st.wut) return 1 + TR.bruno.per * hero.st.wut;
  if (hero.id === 'fizzwick' && isMix(hero, a.element)) return TR.fizzwick.mult;
  if (hero.id === 'nyx' && id === TR.nyx.spend && hero.st.shadow) return 1 + TR.nyx.per * hero.st.shadow;
  return 1;
}
const MAGIC = ['feuer', 'eis', 'blitz'];
const isMix = (hero, el) => MAGIC.includes(el) && MAGIC.includes(hero.st.lastEl) && hero.st.lastEl !== el;
// Pip: volle Melodie – das nächste Lied wirkt auf alle
export const melodyFull = (hero, id) => hero?.id === 'pip' && (hero.st.melody || 0) >= TR.pip.max && TR.pip.songs.includes(id);
export function heroActions(run, hero) {
  const ids = hero.st?.bear ? [...BEAR_ACTIONS] : heroActionIds(hero.id, hero.mods?.form);
  return ids.map((id) => {
    const a = actionDef(id, hero);
    const slot = heroSlot(run, hero.id);
    let reason = '';
    if (!a.from.includes(slot)) reason = `nur von Platz ${a.from.length > 1 ? a.from[0] + '–' + a.from[a.from.length - 1] : a.from[0]}`;
    else if (hero.cds[id] > 0) reason = `noch ${hero.cds[id]} ${hero.cds[id] === 1 ? 'Zug' : 'Züge'}`;
    else if (!targetsFor(run, hero, id).length) reason = 'kein Ziel in Reichweite';
    return { id, ...a, reason, ok: !reason, combo: !reason && comboReady(run, hero, id), all: !reason && melodyFull(hero, id) };
  });
}
// Stärke einer Aktion: Stufe/Ausrüstung (mods.dmg) × Fähigkeits-Rang. Vorräte wirken immer gleich.
export function actionPower(hero, id) {
  if (!hero?.mods || id.startsWith('item:')) return 1;
  return hero.mods.dmg * (1 + TAC_GROWTH.rankBonus * ((hero.mods.ranks?.[id] || 1) - 1));
}
// Aktion auf einem Rang (1–5): Grundwerte plus Änderungen aus TAC_RANKS
export function actionAt(id, rank = 1) {
  const a = TAC_ACTIONS[id], rk = TAC_RANKS[id] || {};
  let out = a;
  for (let r = 2; r <= rank; r++) if (rk[r]) out = { ...out, ...rk[r] };
  return out;
}
const actionDef = (id, hero) => (id.startsWith('item:') ? TAC_SUPPLIES[id.slice(5)] : actionAt(id, hero?.mods?.ranks?.[id] || 1));

// Gültige Ziele für eine Aktion (Liste von refs)
export function targetsFor(run, hero, id) {
  const a = actionDef(id, hero);
  if (!a) return [];
  const b = run.battle;
  const inReach = () => b.enemies.filter((e, i) => (a.reach || [1, 2, 3, 4]).includes(i + 1)).map(eref);
  switch (a.target) {
    case 'enemy': case 'enemies': return inReach();
    case 'ally': return run.heroes.filter((h) => !((a.cleanse || (a.guard && !a.heal)) && h.down)).map(href);
    case 'allies': return run.heroes.filter((h) => !h.down).map(href);
    case 'self': return [href(hero)];
    case 'swap': { const i = heroSlot(run, hero.id) - 1; return [run.heroes[i - 1], run.heroes[i + 1]].filter(Boolean).map(href); }
    default: return [];
  }
}

// Vorschau: Schadensspanne bzw. Heilung für ein Ziel (ohne Krit/Zufall)
export function preview(run, hero, id, ref) {
  const a = actionDef(id, hero), t = unitOf(run, ref);
  if (!a || !t) return '';
  const P = powerIn(run, hero, id);
  if (a.heal) { const H = P * (1 + duoMods(run, hero).heal); return t.down ? (a.cleanse ? '–' : 'aufwecken') : `+${Math.round(a.heal[0] * H)}–${Math.round(a.heal[1] * H)}`; }
  if (!a.dmg) return '';
  const c = comboFor(hero, id, t);
  const cm = (a.sureCrit || c?.sureCrit ? TAC.critMult : 1) * P * (c?.mult || 1);
  const lo = damageNoCrit(run, hero, t, a.dmg[0] * cm, a.element, a.pierce), hi = damageNoCrit(run, hero, t, a.dmg[1] * cm, a.element, a.pierce);
  return (c ? '⚡ ' : '') + (a.hits ? `${a.hits}× ` : '') + (lo === hi ? `${lo}` : `${lo}–${hi}`);
}
function damageNoCrit(run, from, t, base, element = 'phys', pierce = false) {
  let m = 1 + (from.st.buff ? from.st.buffV : 0);
  if (!from.key && dark(run, from) && !wardOf(from, 'dunkel') && element !== 'feuer' && element !== 'licht') m *= ruleOf(run).mult;
  if (!from.key) {
    const sp = from.mods?.sp || {};
    if (from.mods?.el?.[element]) m *= 1 + from.mods.el[element];
    if (sp.elAll && element !== 'phys' && element !== 'poison') m *= 1 + sp.elAll;
    if (sp.boss && t.key && enemyDef(t).boss) m *= 1 + sp.boss;
    if (sp.execute && t.key && t.hp < t.maxHp / 2) m *= 1 + sp.execute;
    if (from.mods?.rune && t.key) m *= 1 + runeBonus(from, t);
    const pd = partySp(run, 'partyDmg'); if (pd) m *= 1 + pd;
  }
  if (t.st.mark) m *= TAC.markMult;
  if (t.key) {
    m *= elementMult(element, t.key);
    const sb = enemyDef(t).shieldBy;
    if (sb && run.battle.enemies.some((e) => e.key === sb)) m *= 1 - TAC.shamanShield;
    if (!pierce && armored(t, element)) m *= 1 - enemyDef(t).armor;
    if (iced(t, element)) m *= 1 - enemyDef(t).iceArmor;
  }
  return Math.max(1, Math.round(base * m));
}

function comboStart(run, e, c, ev) { ev.push({ t: 'combo', ref: eref(e), id: c.id, name: c.name, icon: c.icon }); run.stats.combos = (run.stats.combos || 0) + 1; }
function comboEnd(run, e, c, ev) {
  if (!run.battle.enemies.includes(e) || e.hp <= 0) return;
  if (c.breakArmor && enemyDef(e).armor) { e.st.broken = TAC.brokenTurns; ev.push({ t: 'status', ref: eref(e), text: 'Panzer gebrochen!' }); }
  if (c.burst && e.st.poison > 0) {
    const amount = (e.st.poisonV || 1) * e.st.poison;
    delete e.st.poison; delete e.st.poisonV;
    applyHit(run, e, { amount, crit: false, eff: 1 }, ev, 'poison');
  }
}
export function heroAct(run, id, targetRef) {
  const hero = current(run);
  let a = actionDef(id, hero);
  if (!hero || hero.key || !a) return [];
  const ev = [{ t: 'act', ref: href(hero), id, name: a.name, icon: a.icon }];
  const full = melodyFull(hero, id);
  if (full) { a = { ...a, target: a.target === 'enemy' ? 'enemies' : 'allies', reach: [1, 2, 3, 4] }; ev.push({ t: 'status', ref: href(hero), text: '🎵 Volle Melodie – auf alle!' }); }
  if (hero.id === 'fizzwick' && isMix(hero, a.element)) ev.push({ t: 'status', ref: href(hero), text: '🌀 Elementmischung!' });
  if (id.startsWith('item:')) {
    const k = id.slice(5);
    if (!(run.supplies[k] > 0)) return [];
    run.supplies[k]--;
  } else if (a.cd) hero.cds[id] = a.cd + 1;
  const target = unitOf(run, targetRef);
  const el = a.element || 'phys';
  const P = powerIn(run, hero, id), dmgRoll = () => Math.round(roll(a.dmg) * P);

  const out = heroActCore(run, hero, id, a, target, ev, P, dmgRoll, el);
  // Eigenheiten nach der Aktion
  if (!id.startsWith('item:') && id !== 'tauschen' && id !== 'passen') {
    if (hero.id === 'wren') delete hero.st.hit;
    if (hero.id === 'fizzwick' && MAGIC.includes(a.element)) hero.st.lastEl = a.element;
    if (hero.id === 'nyx') {
      if (id === TR.nyx.spend) delete hero.st.shadow;
      else if (TR.nyx.gain.includes(id)) hero.st.shadow = Math.min(TR.nyx.max, (hero.st.shadow || 0) + 1);
    }
    if (hero.id === 'pip') hero.st.melody = full ? 0 : Math.min(TR.pip.max, (hero.st.melody || 0) + 1);
  }
  return finishTurn(run, out);
}
function heroActCore(run, hero, id, a, target, ev, P, dmgRoll, el) {
  if (a.target === 'swap' && target) {
    const i = heroSlot(run, hero.id) - 1, j = heroSlot(run, target.id) - 1;
    [run.heroes[i], run.heroes[j]] = [run.heroes[j], run.heroes[i]];
    ev.push({ t: 'swap', a: href(hero), b: href(target) });
  } else if (a.target === 'self') {
    if (a.guard) { hero.st.guard = a.turns; hero.st.guardV = a.guard; hero.st.guardBy = hero.id; }
    if (a.taunt) hero.st.taunt = a.turns;
    if (a.bear) { hero.st.bear = a.bear; ev.push({ t: 'status', ref: href(hero), text: '🐻 Bärengestalt!' }); }
    else if (a.guard || a.taunt) ev.push({ t: 'status', ref: href(hero), text: a.name });
  } else if (a.target === 'allies') {
    for (const h of run.heroes) if (!h.down && a.buff) { h.st.buff = a.turns; h.st.buffV = a.buff; ev.push({ t: 'status', ref: href(h), text: '+Schaden' }); }
    for (const h of run.heroes) if (!h.down && a.guard && !(h.st.guard && (h.st.guardV || 0) > a.guard)) { h.st.guard = a.turns; h.st.guardV = a.guard; h.st.guardBy = hero.id; ev.push({ t: 'status', ref: href(h), text: a.name }); }
    if (a.heal) { const H = P * (1 + duoMods(run, hero).heal); for (const h of run.heroes) if (!h.down || a.raise) {
      if (a.purify && (h.st.poison || h.st.slow)) { delete h.st.slow; delete h.st.poison; }
      healUnit(h, Math.round(roll(a.heal) * H * healMult(run, h) * (1 + (hero.mods?.heal || 0) + (hero.mods?.sp?.healAll || 0))), ev, hero); } }
  } else if (a.target === 'ally' && target) {
    if ((a.cleanse || a.purify) && (target.st.poison || target.st.slow)) { delete target.st.slow; delete target.st.poison; ev.push({ t: 'status', ref: href(target), text: 'gereinigt' }); }
    if (a.guard && !target.down) { target.st.guard = a.turns; target.st.guardV = a.guard; target.st.guardBy = hero.id; ev.push({ t: 'status', ref: href(target), text: a.name }); }
    if (a.heal && !(a.cleanse && target.down)) healUnit(target, Math.round(roll(a.heal) * P * (1 + duoMods(run, hero).heal) * healMult(run, target) * (1 + (hero.mods?.heal || 0) + (hero.mods?.sp?.healAll || 0))), ev, hero); // Verband weckt niemanden auf
  } else if (a.target === 'enemies') {
    for (const ref of targetsFor(run, hero, id)) {
      const e = unitOf(run, ref); if (!e) continue;
      const c = a.dmg && comboFor(hero, id, e);
      if (c) comboStart(run, e, c, ev);
      if (a.dmg) applyHit(run, e, damage(run, hero, e, Math.round(dmgRoll() * (c?.mult || 1)), el, !!c?.sureCrit, a.pierce), ev, el);
      if (c) comboEnd(run, e, c, ev);
      if (a.slow && e.hp > 0) { e.st.slow = a.slow; ev.push({ t: 'status', ref, text: 'verlangsamt' }); }
      if (a.blind && e.hp > 0) { e.st.blind = a.blind; ev.push({ t: 'status', ref, text: 'geblendet' }); }
      if (a.mark && e.hp > 0) { e.st.mark = a.mark; ev.push({ t: 'status', ref, text: 'markiert' }); }
      if (a.poison && e.hp > 0) { e.st.poison = a.turns; e.st.poisonV = a.poison; ev.push({ t: 'status', ref, text: 'vergiftet' }); }
      if (a.stun && e.hp > 0) {
        e.st.stun = a.stun; ev.push({ t: 'status', ref, text: 'betäubt' }); cool(e, ev);
        if (enemyDef(e).armor) e.st.broken = TAC.brokenTurns;
      }
    }
    if (a.taunt) { hero.st.taunt = a.taunt + 1; ev.push({ t: 'status', ref: href(hero), text: 'zieht Angriffe auf sich' }); }
  } else if (a.target === 'enemy' && target) {
    const slot = enemySlot(run, target.uid);
    const hits = a.hits || 1, c = comboFor(hero, id, target);
    if (c) comboStart(run, target, c, ev);
    for (let k = 0; k < hits && target.hp > 0; k++) {
      if (!c && enemyDef(target).dodge && Math.random() < enemyDef(target).dodge) { ev.push({ t: 'miss', ref: eref(target) }); continue; }
      applyHit(run, target, damage(run, hero, target, Math.round(dmgRoll() * (c?.mult || 1)), el, !!(a.sureCrit || c?.sureCrit), a.pierce), ev, el);
    }
    if (c) comboEnd(run, target, c, ev);
    if (target.hp > 0) {
      if (a.poison) { target.st.poison = a.turns; target.st.poisonV = a.poison; ev.push({ t: 'status', ref: eref(target), text: 'vergiftet' }); }
      if (a.stun) {
        target.st.stun = a.stun; ev.push({ t: 'status', ref: eref(target), text: 'betäubt' }); cool(target, ev);
        if (enemyDef(target).armor) { target.st.broken = TAC.brokenTurns; ev.push({ t: 'status', ref: eref(target), text: 'Panzer gebrochen!' }); }
      }
      if (a.mark) { target.st.mark = a.mark; ev.push({ t: 'status', ref: eref(target), text: 'markiert' }); }
    }
    if (a.splash) {
      // Nachbarn des ursprünglichen Platzes (die Reihe kann nachgerückt sein)
      const list = run.battle.enemies;
      const near = target.hp > 0 ? [list[slot - 2], list[slot]] : [list[slot - 2], list[slot - 1]];
      for (const n of near.filter((x) => x && x !== target)) applyHit(run, n, damage(run, hero, n, Math.round(dmgRoll() * (c?.fullSplash ? 1 : a.splash)), el), ev, el);
    }
    if (a.chain) {
      const others = run.battle.enemies.filter((x) => x !== target).slice(0, a.chain);
      for (const n of others) applyHit(run, n, damage(run, hero, n, Math.round(dmgRoll() * 0.5), el), ev, el);
    }
  }
  return ev;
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
    if (m.maxCount && (b.enemies.length >= 4 || Object.entries(m.maxCount).some(([k, n]) => b.enemies.filter((x) => x.key === k).length >= n))) return false;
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
  const others = b.enemies.filter((x) => x !== e).length;
  const mult = (e.elite ? TAC.eliteDmg : 1) * TAC.enemyDmg * areaDef(run).scale.dmg * (e.st.rage ? TAC.rageMult : 1) * (d.horde ? 1 + d.horde * others : 1) * (d.heat ? 1 + d.heat * (e.st.heat || 0) : 1);
  if (d.horde && others && m.dmg) secret(ev, e.key, 'horde');
  if (m.charge) {
    e.charging = m.charge;
    ev.push({ t: 'charge', ref: eref(e) });
    secret(ev, e.key, m.charge);
  } else if (m.summon) {
    const add = makeEnemy(run, m.summon);
    add.acted = true;
    decideIntent(run, add);
    b.enemies.push(add);
    ev.push({ t: 'summon', ref: eref(add), key: add.key });
    secret(ev, e.key, 'rufen');
  } else if (m.rally) {
    for (const x of b.enemies) { x.st.buff = m.turns; x.st.buffV = m.rally; ev.push({ t: 'status', ref: eref(x), text: `+${Math.round(m.rally * 100)} % Schaden` }); }
  } else if (m.heal) {
    const t = b.enemies.find((x) => x.uid === e.intent.target) || mostHurt(run);
    if (t) healUnit(t, Math.round(roll(m.heal) * areaDef(run).scale.hp), ev);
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
      const guarded = t.st.guard && t.st.guardBy === 'theo';
      applyHit(run, t, damage(run, e, t, Math.round(roll(m.dmg) * mult), m.element || 'phys', false), ev, m.element || 'phys');
      const theo = guarded && run.heroes.find((x) => x.id === 'theo' && !x.down);
      if (theo && b.enemies.includes(e)) {
        ev.push({ t: 'status', ref: href(theo), text: '⚖️ Vergeltung!' });
        applyHit(run, e, damage(run, theo, e, Math.round(roll(TR.theo.dmg) * actionPower(theo, 'lichthieb')), 'licht'), ev, 'licht');
      }
      if (m.slow && !t.down) { t.st.slow = m.slow; ev.push({ t: 'status', ref: href(t), text: 'verlangsamt' }); }
      if (m.poison && !t.down) { t.st.poison = m.turns; t.st.poisonV = m.poison; ev.push({ t: 'status', ref: href(t), text: 'vergiftet' }); }
    }
  }
  // Hitze steigt nach jedem eigenen Zug (Glutmaul)
  if (d.heat && b.enemies.includes(e) && (e.st.heat || 0) < (d.heatMax || 6)) {
    e.st.heat = (e.st.heat || 0) + 1;
    ev.push({ t: 'status', ref: eref(e), text: `🌡️ Hitze ${e.st.heat}` });
    if (e.st.heat >= 2) secret(ev, e.key, 'hitze');
  }
  return finishTurn(run, ev);
}
