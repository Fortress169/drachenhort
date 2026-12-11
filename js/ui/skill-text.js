// Fähigkeiten in Zahlen: was sie auf einem Rang bewirken und was der nächste Rang ändert.
import { TAC_GROWTH } from '../config/tactics.js';
import { actionAt } from '../game/tactics.js';

const pc = (v) => `${Math.round(v * 100)} %`;
// Liste von [Schlüssel, Text]. dmgMult = Stufen-/Ausrüstungs-Bonus des Helden (1 = ohne)
export function effects(id, rank, dmgMult = 1) {
  const a = actionAt(id, rank), P = dmgMult * (1 + TAC_GROWTH.rankBonus * (rank - 1)), out = [];
  const span = (r) => { const lo = Math.round(r[0] * P), hi = Math.round(r[1] * P); return lo === hi ? `${lo}` : `${lo}–${hi}`; };
  if (a.dmg) out.push(['dmg', `Schaden ${a.hits ? a.hits + '× ' : ''}${span(a.dmg)}`]);
  if (a.heal) out.push(['heal', `Heilung ${span(a.heal)}${a.target === 'allies' ? ' für alle' : ''}`]);
  if (a.bear) out.push(['bear', `Bär für ${a.bear - 1} Runden`]);
  if (a.guard) out.push(['guard', `${a.target === 'allies' ? 'alle nehmen' : 'nimmt'} ${pc(a.guard)} weniger Schaden`]);
  if (a.buff) out.push(['buff', `+${pc(a.buff)} Schaden für alle`]);
  if (a.stun) out.push(['stun', `betäubt ${a.stun} Runde${a.stun > 1 ? 'n' : ''}`]);
  if (a.mark) out.push(['mark', `markiert ${a.mark} Runden`]);
  if (a.slow) out.push(['slow', `verlangsamt ${a.slow} Runden`]);
  if (a.blind) out.push(['blind', `blendet ${a.blind} Runden`]);
  if (a.poison) out.push(['poison', `Gift ${a.poison} je Runde, ${a.turns} Runden`]);
  if (a.splash) out.push(['splash', `Nachbarn ${pc(a.splash)}`]);
  if (a.chain) out.push(['chain', `springt auf ${a.chain} weitere`]);
  if ((a.guard || a.buff) && a.turns) out.push(['turns', `${a.turns} Runden`]);
  if (a.pierce) out.push(['pierce', 'durch Panzer']);
  if (a.raise) out.push(['raise', 'weckt Gefallene auf']);
  if (a.cd) out.push(['cd', `Abklingzeit ${a.cd}`]);
  return out;
}
export const effectText = (id, rank, dmgMult) => effects(id, rank, dmgMult).map((x) => x[1]).join(' · ');
// Nur was sich vom Rang zum nächsten ändert: [{ from, to }]
export function rankDiff(id, rank, dmgMult = 1) {
  const a = Object.fromEntries(effects(id, rank, dmgMult)), b = effects(id, rank + 1, dmgMult);
  const out = b.filter(([k, t]) => a[k] !== t).map(([k, t]) => ({ from: a[k] || '', to: t }));
  // Kleine Werte ändern sich nach dem Runden manchmal nicht sichtbar: dann den Bonus selbst nennen
  if (!out.length && (a.dmg || a.heal)) out.push({ from: '', to: `+${pc(TAC_GROWTH.rankBonus)} ${a.heal ? 'Heilung' : 'Schaden'}` });
  return out;
}

// Kurzform für die Rang-Wahl: höchstens 2 knappe Gewinne, z. B. „+3 Schaden · −1 Abklingzeit“
export function rankGain(id, rank, dmgMult = 1) {
  const a = actionAt(id, rank), b = actionAt(id, rank + 1);
  const P = (r) => dmgMult * (1 + TAC_GROWTH.rankBonus * (r - 1));
  const avg = (x, r, n = 1) => (x ? (x[0] + x[1]) / 2 * P(r) * n : 0);
  const out = [], d = (k) => (b[k] || 0) - (a[k] || 0);
  const dmg = Math.round(avg(b.dmg, rank + 1, b.hits || 1) - avg(a.dmg, rank, a.hits || 1));
  if (dmg > 0) out.push(`+${dmg} Schaden`);
  const heal = Math.round(avg(b.heal, rank + 1) - avg(a.heal, rank));
  if (heal > 0) out.push(`+${heal} Heilung`);
  if (d('guard') > 0) out.push(`+${Math.round(d('guard') * 100)} % Schutz`);
  if (d('buff') > 0) out.push(`+${Math.round(d('buff') * 100)} % Stärkung`);
  if (d('poison') > 0) out.push(`+${d('poison')} Gift`);
  if (d('splash') > 0) out.push(`+${Math.round(d('splash') * 100)} % Nachbarn`);
  if (d('chain') > 0) out.push(`+${d('chain')} Sprung`);
  for (const k of ['stun', 'mark', 'slow', 'blind', 'bear', 'turns']) if (d(k) > 0) { out.push(`+${d(k)} Runde${d(k) > 1 ? 'n' : ''}`); break; }
  if (d('cd') < 0) out.push(`${d('cd')} Abklingzeit`.replace('-', '−'));
  if (b.pierce && !a.pierce) out.push('durch Panzer');
  if (b.raise && !a.raise) out.push('weckt auf');
  if (!out.length) out.push(`+${Math.round(TAC_GROWTH.rankBonus * 100)} % ${a.heal ? 'Heilung' : 'Wirkung'}`);
  return out.slice(0, 2).join(' · ');
}
