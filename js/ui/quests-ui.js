// Fenster „Aufgaben“: Tagesaufgaben (3 pro Tag + Bonus) und Erfolge. Logik in game/quests.js.
import { TAC_ACHIEVEMENTS, TAC_DAILY, TAC_ITEMS } from '../config/tactics.js';
import { HEROES } from '../config/content.js';
import * as Q from '../game/quests.js';
import { h } from './dom.js';
import { ico } from './ico.js';
import { avatar } from './widgets.js';
import { openModal, toast } from './modal.js';

export function openQuests({ getState, persist, changed = () => {} }) {
  let page = 'heute';
  const body = h('div', { class: 'qs' });
  const save = () => { persist(); changed(); render(); };

  function bar(have, n) {
    return h('div', { class: 'qs-bar' }, h('i', { style: `width:${Math.round(100 * Math.min(1, have / n))}%` }), h('span', {}, `${Math.min(have, n)}/${n}`));
  }
  function today() {
    const s = getState(), q = Q.daily(s), rw = Q.taskReward(s);
    const rows = q.tasks.map((t, i) => {
      const done = Q.taskDone(t);
      const btn = t.claimed ? h('span', { class: 'qs-ok' }, ico('erledigt'))
        : done ? h('button', { class: 'btn btn-primary qs-btn', onClick: () => { const r = Q.claimTask(getState(), i); if (r) { toast(`+${r.gold} Gold, +${r.herbs} Kräuter`); save(); } } }, 'Abholen')
          : q.rerolls > 0 ? h('button', { class: 'btn btn-secondary qs-btn qs-swap', onClick: () => { if (Q.reroll(getState(), i)) save(); } }, ico('nochmal', 'in-btn'), 'Tauschen') : null;
      return h('div', { class: 'qs-row' + (t.claimed ? ' claimed' : done ? ' ready' : '') },
        t.hero ? h('span', { class: 'qs-ico' }, avatar(t.hero, 30)) : h('span', { class: 'qs-ico' }, Q.taskIcon(t)),
        h('div', { class: 'qs-mid' }, h('b', {}, Q.taskText(t, (id) => HEROES[id].name)), bar(t.have, t.n)), btn);
    });
    const allClaimed = q.tasks.every((t) => t.claimed);
    const bonus = h('div', { class: 'qs-row qs-bonus' + (Q.bonusReady(s) ? ' ready' : q.bonus ? ' claimed' : '') },
      h('span', { class: 'qs-ico' }, ico('belohnung')),
      h('div', { class: 'qs-mid' }, h('b', {}, 'Alle drei geschafft'), h('small', {}, `Belohnung: ein ${TAC_ITEMS.rarities[TAC_DAILY.bonus.rarity].name.toLowerCase()}es Ausrüstungsteil`)),
      q.bonus ? h('span', { class: 'qs-ok' }, ico('erledigt'))
        : h('button', { class: 'btn btn-primary qs-btn', disabled: !allClaimed, onClick: () => { const r = Q.claimBonus(getState()); if (r) { toast(`🎁 ${r.item.name}!`, { duration: 3000 }); save(); } } }, 'Öffnen'));
    return [
      h('p', { class: 'muted small' }, `Jede Aufgabe: ${rw.gold} Gold + ${rw.herbs} Kräuter. Morgen gibt es neue.${q.rerolls > 0 ? ' Eine Aufgabe darfst du heute tauschen.' : ''}`),
      h('div', { class: 'qs-list' }, rows), bonus,
    ];
  }
  function achievements() {
    const s = getState();
    const list = [...TAC_ACHIEVEMENTS].map((a) => ({ a, got: Q.achieved(s, a), p: Q.progress(s, a) }))
      .sort((x, y) => (x.got - y.got) || ((y.p >= y.a.goal) - (x.p >= x.a.goal)));
    const n = list.filter((x) => x.got).length;
    return [
      h('p', { class: 'muted small' }, `${n} von ${list.length} geschafft.`),
      h('div', { class: 'qs-list' }, list.map(({ a, got, p }) => {
        const ready = !got && p >= a.goal;
        return h('div', { class: 'qs-row' + (got ? ' claimed' : ready ? ' ready' : '') },
          h('span', { class: 'qs-ico' }, a.icon),
          h('div', { class: 'qs-mid' }, h('b', {}, a.name), h('small', {}, `${a.text} · ${a.gold} Gold`), !got && a.goal > 1 ? bar(p, a.goal) : null),
          got ? h('span', { class: 'qs-ok' }, ico('erledigt'))
            : ready ? h('button', { class: 'btn btn-primary qs-btn', onClick: () => { const r = Q.claimAchievement(getState(), a.id); if (r) { toast(`🏆 ${a.name}: +${r.gold} Gold`); save(); } } }, 'Abholen') : null);
      })),
    ];
  }
  function render() {
    const s = getState(), q = Q.daily(s);
    const readyToday = q.tasks.filter((t) => Q.taskDone(t) && !t.claimed).length + (Q.bonusReady(s) ? 1 : 0), readyAch = Q.achievementsReady(s).length;
    const tab = (k, label, n) => h('button', { class: 'qs-tab' + (page === k ? ' on' : ''), onClick: () => { page = k; render(); } }, label, n ? h('i', {}, String(n)) : null);
    body.replaceChildren(h('div', { class: 'qs-tabs' }, tab('heute', [ico('aufgaben', 'in-text'), ' Heute'], readyToday), tab('erfolge', [ico('erfolg', 'in-text'), ' Erfolge'], readyAch)),
      ...(page === 'heute' ? today() : achievements()));
  }
  persist(); render();
  openModal({ title: 'Aufgaben', body, buttons: [{ label: 'Schließen' }], className: 'qs-modal' });
}
