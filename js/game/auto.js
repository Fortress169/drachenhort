// Auto-Kampf: die Helden spielen selbst (nur in Gebieten, deren Boss schon besiegt ist). Reine Logik.
// Gleiche Denkweise wie die Test-Simulation: erst heilen/retten, dann Boss-Kniffe, sonst die wertvollste Aktion.
import * as T from './tactics.js';
import { cleared, hardCleared } from './world.js';

// Darf in diesem Lauf automatisch gespielt werden?
export const autoAllowed = (s, run) => !!run && (run.hard ? hardCleared(s, run.area || 1) : cleared(s, run.area || 1)) > 0;

const frac = (x) => x.hp / x.maxHp;
// Zug für den Helden am Zug: [Aktion, Ziel]
export function autoAction(run) {
  const h = T.current(run);
  const acts = T.heroActions(run, h).filter((a) => a.ok && a.id !== 'tauschen' && a.id !== 'passen');
  const alive = run.heroes.filter((x) => !x.down);
  const hurt = [...run.heroes].sort((a, b) => frac(a) - frac(b))[0];
  const healA = acts.find((a) => a.heal && a.target === 'ally');
  const mainHealer = h.id === 'sela' || !run.heroes.some((x) => x.id === 'sela' && !x.down);
  if (healA && (hurt.down || frac(hurt) < (mainHealer ? 0.5 : 0.25))) return [healA.id, T.href(hurt)];
  const pois = alive.find((x) => x.st.poison);
  if (pois && healA?.purify) return [healA.id, T.href(pois)];
  if ((hurt.down || frac(hurt) < 0.3) && run.supplies.heiltrank > 0) return ['item:heiltrank', T.href(hurt)];
  const en = run.battle.enemies;
  // Gefährliche Bosse: Ausholen unterbrechen, Schutz, Hitze kühlen
  const charging = en.find((e) => e.charging);
  if (charging) {
    const stun = acts.find((a) => a.stun && T.targetsFor(run, h, a.id).some((r) => r.uid === charging.uid));
    if (stun) return [stun.id, T.eref(charging)];
    const guard = acts.find((a) => a.id === 'eiserner' || (a.guard && a.target === 'allies'));
    if (guard) return [guard.id, T.targetsFor(run, h, guard.id)[0]];
  }
  const hot = en.find((e) => (e.st.heat || 0) >= 3);
  if (hot) {
    const ice = acts.find((a) => a.element === 'eis');
    if (ice) return [ice.id, T.targetsFor(run, h, ice.id)[0]];
    if (run.supplies.frosttrank > 0) return ['item:frosttrank', T.eref(hot)];
  }
  // Heiler unter den Gegnern zuerst (Feuertrank, wenn wir selbst nicht heilen müssen)
  const isHealer = (e) => (T.enemyDef(e).moves || []).some((m) => m.heal);
  const horde = en.some((e) => T.enemyDef(e).horde);
  const foeHealer = en.find(isHealer);
  if (foeHealer && run.supplies.feuertrank > 0 && h.id !== 'sela') return ['item:feuertrank', T.eref(foeHealer)];
  let best = null, bv = -1;
  for (const a of acts) {
    for (const ref of T.targetsFor(run, h, a.id)) {
      const t = T.unitOf(run, ref);
      let v = 0;
      if (a.dmg) {
        const n = String(T.preview(run, h, a.id, ref) || '0').replace(/^\dx /, '').split('–').map(Number);
        v = ((n[0] || 0) + (n[1] || n[0] || 0)) / 2 * (a.hits || 1);
        if (a.target === 'enemies') v *= T.targetsFor(run, h, a.id).length;
        if (a.splash || a.chain) v *= 1.6;
        if (isHealer(t)) v *= 3;
        if (horde && !T.enemyDef(t).boss) v *= 1.6;
        if (t.key === 'klapperskelett' && !t.st.risen && (a.element === 'feuer' || a.element === 'licht')) v *= 1.5;
        if (t.hp <= v) v *= 1.5;
      } else if (a.bear) v = en.length >= 2 ? 9 : 3;
      else if (a.buff) v = 8;
      else if (a.id === 'eiserner') v = 5;
      else if (a.guard && a.target === 'allies') v = 7;
      else if (a.heal && a.target === 'allies') v = alive.filter((x) => frac(x) < 0.7).length * 4;
      else if (a.heal) v = 1;
      else if (a.guard && a.target === 'ally') v = t.down ? 0 : (frac(t) < 0.6 ? 6 : 2) + (charging ? 4 : 0);
      if (a.mark && t.key && !t.st.mark) v += 4;
      if (a.stun && t.key && T.enemyDef(t).armor && !t.st.broken) v += 8;
      if (a.poison && t.key && t.hp > 15) v += 6;
      if (v > bv) { bv = v; best = [a.id, ref]; }
    }
  }
  return best || ['passen', T.href(h)];
}
// Weg wählen: angeschlagen → Rast, sonst Truhe/Elite/Kampf/Ereignis
export function autoPath(run) {
  const ch = T.nextChoices(run);
  const hp = run.heroes.reduce((a, x) => a + (x.down ? 0 : x.hp), 0) / run.heroes.reduce((a, x) => a + x.maxHp, 0);
  const pref = hp < 0.55 ? ['rest', 'chest', 'event', 'fight', 'elite'] : hp > 0.8 ? ['elite', 'chest', 'fight', 'event', 'rest'] : ['chest', 'fight', 'rest', 'event', 'elite'];
  for (const p of pref) { const c = ch.find((x) => x.node.type === p); if (c) return c.i; }
  return ch[0].i;
}
// Ereignis: Möglichkeit mit dem besten Erwartungswert (Helden-Optionen sind meist sicher und gut)
export function eventValue(run, opt) {
  const hp = run.heroes.reduce((a, x) => a + (x.down ? 0 : x.hp), 0) / run.heroes.reduce((a, x) => a + x.maxHp, 0);
  return opt.outcomes.reduce((a, o) => a + o.p * (
    Object.values(o.supply || {}).reduce((x, n) => x + n, 0) + (o.heal || 0) * (hp < 0.7 ? 8 : 3) + (o.maxHp || 0) / 4
    + (o.buff || 0) * 0.4 + (o.gold || 0) / 20 + (o.secret ? 0.6 : 0) - (o.dmg || 0) * (hp < 0.5 ? 16 : 8)), 0) - (opt.cost || 0) / 20;
}
export function autoEvent(run) {
  const opts = T.eventDef(run).options;
  let best = -1, val = -Infinity;
  opts.forEach((o, i) => { if (!T.optionOk(run, o)) return; const v = eventValue(run, o); if (v > val) { val = v; best = i; } });
  return Math.max(0, best);
}
