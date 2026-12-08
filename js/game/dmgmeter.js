// Schadenszähler je Held: gleitendes Fenster über die letzten N Sekunden Kampfzeit.
// Laufwege zwischen den Wellen zählen nicht mit, damit die Werte ruhig bleiben.
export function createMeter(windowSec = 60) {
  return { windowSec, buckets: [], cur: {}, curHeal: {}, curT: 0 };
}

export function meterAdd(m, heroId, amount) {
  if (amount > 0) m.cur[heroId] = (m.cur[heroId] || 0) + amount;
}

export function meterHeal(m, heroId, amount) {
  m.curHeal ||= {};
  if (amount > 0) m.curHeal[heroId] = (m.curHeal[heroId] || 0) + amount;
}

export function meterTick(m, dt) {
  m.curT += dt;
  if (m.curT >= 1) {
    m.buckets.push({ t: m.curT, dmg: m.cur, heal: m.curHeal || {} });
    m.cur = {};
    m.curHeal = {};
    m.curT = 0;
    if (m.buckets.length > m.windowSec) m.buckets.shift();
  }
}

// { time, total, heroes: { id: { sum, dps, share } } }
export function meterSnapshot(m) {
  let time = m.curT;
  const sums = { ...m.cur };
  const heals = { ...(m.curHeal || {}) };
  for (const b of m.buckets) {
    time += b.t;
    for (const [id, v] of Object.entries(b.dmg)) sums[id] = (sums[id] || 0) + v;
    for (const [id, v] of Object.entries(b.heal || {})) heals[id] = (heals[id] || 0) + v;
  }
  let total = 0;
  for (const v of Object.values(sums)) total += v;
  const heroes = {};
  for (const [id, sum] of Object.entries(sums)) heroes[id] = { sum, dps: time > 0 ? sum / time : 0, share: total > 0 ? sum / total : 0 };
  const hps = Object.fromEntries(Object.entries(heals).map(([id, v]) => [id, time > 0 ? v / time : 0]));
  return { time, total, dps: time > 0 ? total / time : 0, heroes, hps };
}
