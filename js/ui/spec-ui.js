// Spezialisierungen: Symbole und das große Auswahlfenster ("Bruno erreicht Stufe 10!").
import { BALANCE as B } from '../config/balance.js';
import { HEROES, TALENTS, SPEC_LEVELS } from '../config/content.js';
import { specOptions, talentValues } from '../game/hero.js';
import { h } from './dom.js';
import { openModal } from './modal.js';
import { avatar } from './widgets.js';

const INK = '#3B2A2F';
// Einfache Symbole (viewBox 0 0 24 24), Farbe je Talent
const ICONS = {
  bollwerk:          ['#8ECAE6', '<path d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6z"/><path d="M12 6v12M7.5 10.5h9" fill="none"/>'],
  berserker:         ['#E07A5F', '<path d="M12 2.5c3 3.5 6 6 6 10.5a6 6 0 0 1-12 0c0-2.5 1.3-4 2.5-5 .2 2 1.2 3 2.3 3.3C10.5 8 11 5 12 2.5z"/>'],
  schildwall:        ['#B9B2A6', '<path d="M3 7h18v13H3z"/><path d="M3 11.5h18M3 16h18M9 7v4.5M15 7v4.5M6 11.5V16M12 11.5V16M18 11.5V16M9 16v4M15 16v4" fill="none"/>'],
  blutrausch:        ['#E07A5F', '<path d="M12 20.5S3.5 15 3.5 9A4.5 4.5 0 0 1 12 6.8 4.5 4.5 0 0 1 20.5 9c0 6-8.5 11.5-8.5 11.5z"/><path d="M12 10v6M9 13h6" fill="none" stroke="#FBF3E0"/>'],
  unerschuetterlich: ['#7FB069', '<path d="M2 20 9 7l4 6 3-4 6 11z"/><path d="M7.4 10 9 11.5l1.5-1.5" fill="none" stroke="#FBF3E0"/>'],
  raserei:           ['#F2C14E', '<path d="M4 5l7 7-7 7zM12 5l7 7-7 7z"/>'],
  sturmpfeile:       ['#8ECAE6', '<path d="M13.5 2 5 13.5h6L9.5 22 19 10h-6.5z"/>'],
  scharfschuetzin:   ['#F2C14E', '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5" fill="#FBF3E0"/><circle cx="12" cy="12" r="1.6"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4" fill="none"/>'],
  gewitter:          ['#B8A1D9', '<path d="M6.5 14a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 16.8 5a4.5 4.5 0 0 1 .7 9z"/><path d="M12.5 12 9.5 17h3l-1.5 5 4.5-6.5h-3l1.5-3.5z" fill="#F2C14E"/>'],
  schwachstelle:     ['#F2C14E', '<path d="M3 17 4.5 7l4.5 4.5L12 4l3 7.5L19.5 7 21 17z"/><path d="M3.5 20h17" fill="none"/>'],
  sturmauge:         ['#8ECAE6', '<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3.6" fill="#FBF3E0"/><circle cx="12" cy="12" r="1.6"/>'],
  pyromant:          ['#F39237', '<path d="M12 2.5c3 3.5 6 6 6 10.5a6 6 0 0 1-12 0c0-2.5 1.3-4 2.5-5 .2 2 1.2 3 2.3 3.3C10.5 8 11 5 12 2.5z" fill="#F2C14E"/><path d="M12 13c1.5 1.5 2.5 2.8 2.5 4.2a2.5 2.5 0 0 1-5 0c0-1.4 1-2.7 2.5-4.2z" fill="#E07A5F"/>'],
  kryomant:          ['#CDEBF5', '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5" fill="none" stroke-width="2"/>'],
  kettenmeister:     ['#F2C14E', '<path d="M8 2 3 11h4l-2 6 6-8H7z"/><path d="M17 7l-4 7h3l-1.5 5 5-7h-3z"/>'],
  arkanschild:       ['#B8A1D9', '<circle cx="12" cy="12" r="9" fill="#E6DDF5"/><path d="M12 5.5 7 7.5v4c0 3 2 5.2 5 6.3 3-1.1 5-3.3 5-6.3v-4z"/>'],
  elementarfokus:    ['#FBF3E0', '<path d="M12 2 21 12 12 22 3 12z" fill="#F2C14E"/><path d="M12 2v20M3 12h18" fill="none"/><circle cx="12" cy="12" r="2.4" fill="#E07A5F"/>'],
  zeitkruemmer:      ['#8ECAE6', '<path d="M6 2.5h12M6 21.5h12M7.5 2.5c0 5 9 6 9 9.5s-9 4.5-9 9.5M16.5 2.5c0 5-9 6-9 9.5s9 4.5 9 9.5" fill="none"/><path d="M9.5 19.5h5l-2.5-2.5z"/>'],
  hueterin:          ['#9BE08A', '<path d="M12 20.5S3.5 15 3.5 9A4.5 4.5 0 0 1 12 6.8 4.5 4.5 0 0 1 20.5 9c0 6-8.5 11.5-8.5 11.5z"/><path d="M12 9.5v6M9 12.5h6" fill="none" stroke="#FBF3E0" stroke-width="2.2"/>'],
  inquisitorin:      ['#FFE98A', '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22M4.9 4.9l2.5 2.5M16.6 16.6l2.5 2.5M4.9 19.1l2.5-2.5M16.6 7.4l2.5-2.5" fill="none" stroke-width="2"/>'],
  schutzengel:       ['#CDEBF5', '<ellipse cx="12" cy="4.5" rx="5" ry="1.8" fill="none" stroke="#F2C14E" stroke-width="2"/><circle cx="12" cy="10" r="3"/><path d="M12 13c-2 0-3 2-3 5h6c0-3-1-5-3-5zM9 14c-3-1-6-3-6.5-6 2 .5 5 2 6.5 4M15 14c3-1 6-3 6.5-6-2 .5-5 2-6.5 4"/>'],
  kreuzzug:          ['#F2C14E', '<path d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6z" fill="#FBF6EA"/><path d="M12 7v10M8 11h8" fill="none" stroke="#F2C14E" stroke-width="2.6"/>'],
  gnade:             ['#9BE08A', '<path d="M4 14c2-1 4-1 6 0l5 2c1 .5 1 2-.5 2H10M4 20l3-1h7l6-4c1-.7 0-2.2-1-1.7L14 16"/><circle cx="15" cy="6" r="3" fill="#FFE98A"/>'],
  sonnenzorn:        ['#F39237', '<circle cx="12" cy="12" r="5" fill="#F2C14E"/><path d="M12 1.5 13.5 6h-3zM12 22.5 10.5 18h3zM1.5 12 6 10.5v3zM22.5 12 18 13.5v-3zM4.6 4.6 8.8 7l-1.8 1.8zM19.4 19.4 15.2 17l1.8-1.8zM4.6 19.4 7 15.2l1.8 1.8zM19.4 4.6 17 8.8 15.2 7z"/>'],
  giftmischerin:     ['#9BE08A', '<path d="M9 2.5h6M10 2.5v5L5 17a3 3 0 0 0 2.7 4.5h8.6A3 3 0 0 0 19 17l-5-9.5v-5"/><circle cx="10" cy="15" r="1.6" fill="#FBF3E0"/><circle cx="14" cy="17.5" r="1.1" fill="#FBF3E0"/>'],
  meuchlerin:        ['#9B7FD1', '<path d="M19.5 2.5 9 13l2 2L21.5 4.5zM9 13l-3 1 4 4 1-3M6.5 16.5 3 20l1 1 3.5-3.5"/>'],
  schattentanz:      ['#B8A1D9', '<path d="M14 3a9 9 0 1 0 7 13A7 7 0 0 1 14 3z"/><path d="M3 21c3-2 6-2 9 0" fill="none"/>'],
  hinterhalt:        ['#9B7FD1', '<path d="M3 12h9M8 7l5 5-5 5" fill="none" stroke-width="2.4"/><path d="M15 4h6v16h-6" fill="none"/>'],
  nebelmeisterin:    ['#CFC8DA', '<circle cx="8" cy="14" r="5"/><circle cx="15" cy="11" r="6"/><circle cx="17" cy="17" r="4"/>'],
  klingensturm:      ['#F2C14E', '<path d="M4 20 15 9M15 9l5-5-1 4zM9 20 20 9M20 9l1.5-4.5" fill="none" stroke-width="2.2"/>'],
  todesschuss:       ['#B8A1D9', '<circle cx="15" cy="9" r="6.5"/><circle cx="15" cy="9" r="2.6" fill="#FBF3E0"/><path d="M2.5 21.5 14 10M2.5 21.5v-4M2.5 21.5h4" fill="none"/>'],
};

export function talentIcon(tid, size = 40) {
  const [bg, paths] = ICONS[tid] || ['#E6D9BC', ''];
  const el = h('span', { class: 'talent-icon', style: `width:${size}px;height:${size}px;background:${bg}` });
  el.innerHTML = `<svg viewBox="0 0 24 24" width="${Math.round(size * 0.62)}" height="${Math.round(size * 0.62)}" fill="${INK}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${paths}</svg>`;
  return el;
}

export function lockIcon(size = 40) {
  const el = h('span', { class: 'talent-icon locked', style: `width:${size}px;height:${size}px` });
  el.innerHTML = `<svg viewBox="0 0 24 24" width="${Math.round(size * 0.5)}" height="${Math.round(size * 0.5)}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="#D9CDB4"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>`;
  return el;
}

// Großes Auswahlfenster. auto: wurde durch den Stufenaufstieg geöffnet (feierlicher Text).
export function openSpecChooser({ getState, actions, heroId, tier, auto = false, onClose = null }) {
  const s = getState();
  const hero = s.heroes[heroId];
  const name = HEROES[heroId].name;
  const lv = SPEC_LEVELS[tier];
  const cur = hero.spec[tier];
  const rank = hero.talent[tier] || 0;
  let pick = cur;

  const confirm = h('button', { class: 'btn btn-primary' });
  const later = h('button', { class: 'btn btn-secondary', onClick: () => close() }, auto || !cur ? 'Später' : 'Schließen');
  const cards = specOptions(heroId, tier).map((tid) => {
    const card = h('button', { class: 'spec-card', onClick: () => { pick = tid; refresh(); } },
      talentIcon(tid, 48),
      h('div', { class: 'spec-card-main' },
        h('div', { class: 'spec-card-name' }, h('b', {}, TALENTS[tid].name), tid === cur ? h('span', { class: 'spec-tag' }, 'aktuell') : null),
        h('p', {}, TALENTS[tid].desc(talentValues(tid, Math.max(1, rank))))));
    card.dataset.tid = tid;
    return card;
  });
  const portrait = h('div', { class: 'spec-portrait' }, h('div', { class: 'spec-rays' }), avatar(heroId, 92));
  const body = h('div', { class: 'spec-chooser' },
    portrait,
    h('div', { class: 'spec-big' }, auto ? `${name} erreicht Stufe ${lv}!` : `${name} · Stufe ${lv}`),
    h('p', { class: 'spec-sub' }, auto ? 'Wähle einen Weg. Du kannst später jederzeit kostenlos wechseln.' : cur ? 'Wechseln ist kostenlos, gelernte Ränge bleiben.' : 'Wähle einen Weg.'),
    h('div', { class: 'spec-cards' }, cards[0], h('div', { class: 'spec-or' }, h('span', {}, 'oder')), cards[1]),
    rank > 0 ? h('p', { class: 'muted small center' }, `Werte bei Rang ${rank}/${B.talents.maxRank}.`) : h('p', { class: 'muted small center' }, 'Jeder Skillpunkt danach verstärkt den Weg (bis Rang 5).'),
    h('div', { class: 'modal-buttons' }, confirm, later));
  const modal = openModal({ title: '', body, buttons: [], className: 'spec-modal', dismissable: !auto });
  const close = () => { modal.close(); if (onClose) setTimeout(onClose, 250); };

  confirm.addEventListener('click', () => {
    if (!pick || pick === cur) { close(); return; }
    actions.chooseSpec(heroId, tier, pick);
    // Kleine Feier: Karte hebt sich, Porträt hüpft, dann zu
    body.classList.add('chosen');
    cards.forEach((c) => c.classList.toggle('fade', c.dataset.tid !== pick));
    confirm.textContent = `${name} ist jetzt ${TALENTS[pick].name}!`;
    confirm.classList.add('done'); later.style.visibility = 'hidden';
    setTimeout(close, 1100);
  });

  function refresh() {
    cards.forEach((c) => c.classList.toggle('sel', c.dataset.tid === pick));
    confirm.disabled = !pick || null;
    confirm.textContent = !pick ? 'Weg antippen' : pick === cur ? 'Beibehalten' : `${name} wird ${TALENTS[pick].name}`;
  }
  refresh();
  return modal;
}
