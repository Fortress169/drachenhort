// Gruppe zusammenstellen: höchstens 4 kämpfen, der Rest wartet in der Reserve.
import { BALANCE as B } from '../config/balance.js';
import { HEROES, AREAS, FORMATION } from '../config/content.js';
import { roster, suggestParty, areaFit, heroStats, heroPower } from '../game/hero.js';
import { h, setText } from './dom.js';
import { openModal } from './modal.js';
import { avatar } from './widgets.js';
import { fmt } from './format.js';

const ROLE = { bruno: 'vorne', nyx: 'Hinterhalt', wren: 'Fernkampf', fizzwick: 'Magie', sela: 'Heilung' };

export function openPartyChooser({ getState, actions, intro = null }) {
  const s = getState();
  const all = [...FORMATION.filter((id) => roster(s).includes(id))];
  let pick = new Set(s.party);
  const max = B.hero.partySize;
  const area = AREAS[s.progress.area];
  const counter = h('span', { class: 'pill' });
  const ok = h('button', { class: 'btn btn-primary' }, 'Übernehmen');
  const rows = all.map((id) => {
    const fit = areaFit(s, id);
    const tag = fit > 1.05 ? h('span', { class: 'fit up' }, '▲ stark hier') : fit < 0.95 ? h('span', { class: 'fit down' }, '▼ schwach hier') : null;
    const mark = h('span', { class: 'pick-mark', 'aria-hidden': 'true' });
    const el = h('button', { class: 'pick-row', onClick: () => toggle(id) },
      avatar(id, 40),
      h('span', { class: 'pick-text' },
        h('b', {}, HEROES[id].name, ' ', h('small', { class: 'muted' }, `Stufe ${s.heroes[id].level}`)),
        h('small', {}, `${HEROES[id].className} · ${ROLE[id]} · Kraft ${fmt(Math.sqrt(heroPower(heroStats(s, id))))}`, tag ? ' ' : '', tag)),
      mark);
    return { id, el };
  });
  function toggle(id) {
    if (pick.has(id)) pick.delete(id);
    else if (pick.size < max) pick.add(id);
    else return;
    render();
  }
  function render() {
    for (const r of rows) r.el.classList.toggle('on', pick.has(r.id));
    setText(counter, `${pick.size} / ${Math.min(max, all.length)}`);
    ok.disabled = pick.size === 0;
  }
  const suggest = h('button', { class: 'btn btn-secondary btn-small', onClick: () => { pick = new Set(suggestParty(getState())); render(); } }, 'Vorschlag');
  const m = openModal({
    title: 'Gruppe zusammenstellen',
    className: 'party-chooser',
    body: h('div', {},
      intro ? h('p', {}, intro) : null,
      h('div', { class: 'card-head' }, h('span', { class: 'small' }, `Bis zu ${max} kämpfen in ${area.name}:`), counter),
      h('div', { class: 'pick-list' }, rows.map((r) => r.el)),
      h('div', { class: 'pick-foot' }, suggest, h('small', { class: 'muted' }, 'Vorschlag: Bruno vorne, Sela heilt, dazu wer hier am stärksten ist.')),
      h('p', { class: 'muted small' }, `Die Reserve lernt im Dorf mit (${Math.round(B.hero.benchXp * 100)} % Erfahrung). Beim Wechsel beginnt die Stufe neu.`)),
    buttons: [{ label: 'Abbrechen' }],
  });
  ok.addEventListener('click', () => { actions.setParty([...pick]); m.close(); });
  m.el.querySelector('.modal-buttons').prepend(ok);
  render();
}
