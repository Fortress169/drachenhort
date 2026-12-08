// Schadenszähler je Held: gleitendes Fenster über die letzten N Sekunden Kampfzeit.
// Laufwege zwischen den Wellen zählen nicht mit, damit die Werte ruhig bleiben.
export function createMeter(windowSec = 60, bucketSec = 1) {
  return { windowSec, bucketSec, buckets: [], cur: {}, curT: 0 };
}

export function meterAdd(m, heroId, amount) {
  if (amount > 0) m.cur[heroId] = (m.cur[heroId] || 0) + amount;
}

export function meterTick(m, dt) {
  m.curT += dt;
  if (m.curT >= (m.bucketSec || 1)) {
    m.buckets.push({ t: m.curT, dmg: m.cur });
    m.cur = {};
    m.curT = 0;
    if (m.buckets.length > m.windowSec / (m.bucketSec || 1)) m.buckets.shift();
  }
}

// { time, total, heroes: { id: { sum, dps, share } } }
// Zählt nur abgeschlossene Abschnitte (bucketSec): so ändert sich der Wert in festem Takt
// und nicht bei jedem einzelnen Treffer.
export function meterSnapshot(m) {
  let time = 0;
  const sums = {};
  for (const b of m.buckets) {
    time += b.t;
    for (const [id, v] of Object.entries(b.dmg)) sums[id] = (sums[id] || 0) + v;
  }
  let total = 0;
  for (const v of Object.values(sums)) total += v;
  const heroes = {};
  for (const [id, sum] of Object.entries(sums)) heroes[id] = { sum, dps: time > 0 ? sum / time : 0, share: total > 0 ? sum / total : 0 };
  return { time, total, dps: time > 0 ? total / time : 0, heroes };
}
