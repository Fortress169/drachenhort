// Gebiets-Regel als kleiner Knopf (Abenteuer-Seite, Vorbereitung). Antippen erklärt sie.
import { TAC_RULES } from '../config/tactics.js';
import { HEROES } from '../config/content.js';
import { h } from './dom.js';
import { avatar } from './widgets.js';
import { openModal } from './modal.js';
import { icoOr } from './ico.js';

// Wer aus der Gruppe hilft gegen die Regel?
export const ruleHelpers = (area, ids) => (TAC_RULES[area]?.counter || []).filter((id) => ids.includes(id));

export function ruleChip(area, ids, cls = '') {
  const R = TAC_RULES[area]; if (!R) return null;
  const help = ruleHelpers(area, ids);
  return h('button', { class: 'rule-chip ' + (help.length ? 'ok ' : '') + cls, onClick: (e) => { e.stopPropagation(); openRule(area, ids); } },
    h('span', { class: 'rule-ico' }, icoOr('r-' + R.id, R.icon)), h('b', {}, R.name),
    help.length ? h('span', { class: 'rule-help' }, help.map((id) => avatar(id, 20))) : null);
}

export function openRule(area, ids) {
  const R = TAC_RULES[area], help = ruleHelpers(area, ids);
  openModal({
    title: [icoOr('r-' + R.id, R.icon, 'h3-ico'), ` ${R.name}`],
    body: h('div', { class: 'rule-body' }, h('p', {}, R.text),
      h('p', { class: 'small' }, h('b', {}, 'Hilft dagegen: ')),
      h('div', { class: 'rule-heroes' }, R.counter.map((id) => h('span', { class: 'rule-hero' + (help.includes(id) ? ' in' : '') }, avatar(id, 30), h('small', {}, HEROES[id].name + (help.includes(id) ? ' ✓' : ''))))),
      h('p', { class: 'small muted' }, help.length ? 'Gut gewählt – die Gruppe ist vorbereitet.' : 'Niemand aus der Gruppe hilft dagegen.')),
    buttons: [{ label: 'Alles klar' }],
  });
}
