// Dorf-Tab: Schatztruhe, Taverne (Missionen, Söldner), Tempel, Kräuterhütte. Logik in game/village.js.
import { TAC_VILLAGE as V, TAC_SUPPLIES, TAC_ROSTER } from '../config/tactics.js';
import { HEROES } from '../config/content.js';
import * as VL from '../game/village.js';
import * as H from '../game/heroes.js';
import { avatar } from './widgets.js';
import { h } from './dom.js';
import { openModal, toast } from './modal.js';

export const fmtTime = (ms) => {
  const m = Math.max(0, Math.ceil(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)} Std. ${String(m % 60).padStart(2, '0')} Min.` : `${m} Min.`;
};
const num = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');

export function createVillageUI({ getState, persist, rerender }) {
  const done = () => { persist(); rerender(); };
  const B = (k) => V.buildings[k];

  function building(k, body, upgradeNote) {
    const s = getState(), lvl = VL.level(s, k), cost = VL.upgradeCost(s, k);
    return h('div', { class: 'card bld' },
      h('div', { class: 'bld-head' }, h('span', { class: 'bld-ico' }, B(k).icon),
        h('div', {}, h('b', {}, B(k).name), h('small', {}, `Stufe ${lvl} · ${B(k).desc}`))),
      ...body,
      cost != null ? h('button', { class: 'btn btn-secondary bld-up', disabled: s.gold < cost, onClick: () => { if (VL.upgrade(s, k)) { toast(`${B(k).name} ist jetzt Stufe ${VL.level(s, k)}`); done(); } } },
        h('span', {}, `⬆ Ausbauen · ${cost} Gold`), h('small', {}, upgradeNote)) : h('p', { class: 'muted small' }, 'Höchste Stufe erreicht.'));
  }

  // ---------- Schatztruhe ----------
  function chest() {
    const s = getState(), c = VL.chestContent(s), r = VL.chestRates(s), cap = VL.chestCapHours(s);
    const nextR = { ...r }; // Vorschau nächste Stufe
    const k1 = 1 + V.chest.step * VL.level(s, 'truhe'), k0 = 1 + V.chest.step * (VL.level(s, 'truhe') - 1);
    return building('truhe', [
      h('div', { class: 'chest-row' },
        h('div', { class: 'chest-fill' }, h('i', { style: `width:${Math.round(100 * c.hours / cap)}%` })),
        h('small', {}, c.full ? `Voll! (${cap} Std.)` : `${num(c.hours)} / ${cap} Std.`)),
      h('p', { class: 'chest-loot' }, `💰 ${c.gold} Gold · ⭐ ${c.xp} EP · 🌿 ${c.herbs} Kräuter`),
      h('p', { class: 'muted small' }, `Je Stunde: ${num(r.gold)} Gold, ${num(r.xp)} EP für jeden in der Gruppe, ${num(r.herbs)} Kräuter.${s.progress.bossKills ? ' (+50 % seit dem Sieg über Brockenbauch)' : ' Nach dem ersten Boss-Sieg +50 %.'}`),
      h('button', { class: 'btn btn-primary', disabled: !c.gold && !c.xp && !c.herbs, onClick: () => collect() }, 'Abholen'),
    ], `+${Math.round((k1 / k0 - 1) * 100)} % Ertrag, +${V.chest.capPerLevel} Std. Platz`);
  }
  function collect() {
    const s = getState(), res = VL.collectChest(s);
    if (!res) return;
    persist();
    const ups = s.party.filter((id) => H.canLevel(s, id)).map((id) => HEROES[id].name);
    openModal({
      title: '🧰 Schatztruhe geleert',
      body: h('div', {}, h('p', { class: 'center big-gold' }, `+${res.gold} Gold`),
        h('p', { class: 'center' }, `⭐ +${res.xp} EP für ${s.party.map((id) => HEROES[id].name).join(', ')}`),
        res.herbs ? h('p', { class: 'center' }, `🌿 +${res.herbs} Kräuter`) : null,
        ups.length ? h('p', { class: 'center tac-up' }, `⬆ ${ups.join(', ')} ${ups.length > 1 ? 'können' : 'kann'} aufsteigen!`) : null),
      buttons: [{ label: 'Prima', primary: true, onClick: () => rerender() }],
    });
    rerender();
  }

  // ---------- Taverne ----------
  const whoName = (s, who) => (HEROES[who] ? HEROES[who].name : `Söldner ${VL.workerName(s, who)}`);
  const whoPic = (s, who) => (HEROES[who] ? avatar(who, 30) : h('span', { class: 'merc-pic' }, '🧑‍🌾'));
  function tavern() {
    const s = getState(); VL.ensureOffers(s);
    const m = s.village.missions, now = Date.now(), slots = VL.missionSlots(s);
    const active = m.active.map((a) => {
      const K = V.mission.kinds[a.kind], ready = VL.missionDone(a, now);
      return h('div', { class: 'mis-row' + (ready ? ' ready' : '') }, whoPic(s, a.who),
        h('div', {}, h('b', {}, `${K.icon} ${K.name}`), h('small', {}, `${whoName(s, a.who)} · ${ready ? 'zurück!' : 'noch ' + fmtTime(a.end - now)}`)),
        ready ? h('button', { class: 'btn btn-primary mis-btn', onClick: () => collectMission(a.id) }, 'Abholen')
          : h('div', { class: 'mis-bar' }, h('i', { style: `width:${Math.round(100 * (now - a.start) / (a.end - a.start))}%` })));
    });
    const free = VL.freeWorkers(s), full = m.active.length >= slots;
    const offers = m.offers.map((o) => {
      const K = V.mission.kinds[o.kind], rw = VL.missionReward(s, o, null);
      return h('div', { class: 'mis-row offer' }, h('span', { class: 'mis-ico' }, K.icon),
        h('div', {}, h('b', {}, `${K.name} ${o.place}`), h('small', {}, `${o.hours} Std. · ab ${rw.gold} Gold, ${rw.herbs} Kräuter${rw.itemChance ? `, ${Math.round(rw.itemChance * 100)} % Ausrüstung` : ''}`)),
        h('button', { class: 'btn btn-secondary mis-btn', disabled: full || !free.length, onClick: () => send(o) }, 'Losschicken'));
    });
    const mercs = s.village.mercs, mmax = VL.mercMax(s);
    return building('taverne', [
      h('p', { class: 'sub' }, `Unterwegs (${m.active.length}/${slots})`),
      active.length ? h('div', { class: 'mis-list' }, active) : h('p', { class: 'muted small' }, 'Niemand ist unterwegs.'),
      h('p', { class: 'sub' }, 'Aushang'),
      h('div', { class: 'mis-list' }, offers),
      !free.length ? h('p', { class: 'muted small' }, 'Missionen machen nur Helden, die nicht in der Gruppe sind, und Söldner. Missionen geben Gold und Kräuter, aber keine Erfahrung.') : null,
      h('p', { class: 'sub' }, `Söldner (${mercs.length}/${mmax})`),
      mercs.length ? h('p', { class: 'small' }, mercs.map((x) => `🧑‍🌾 ${x.name}${VL.busy(s, x.id) ? ' (unterwegs)' : ''}`).join(' · ')) : null,
      h('button', { class: 'btn btn-secondary', disabled: mercs.length >= mmax || s.gold < V.mercs.cost, onClick: () => { if (VL.hireMerc(s)) { toast('Ein Söldner sitzt jetzt in der Taverne.'); done(); } } },
        mercs.length >= mmax ? 'Kein Platz für mehr Söldner' : `Söldner anwerben · ${V.mercs.cost} Gold`),
    ], `+1 Söldner-Platz${V.mission.slots[VL.level(s, 'taverne') + 1] > slots ? ', +1 Mission gleichzeitig' : ''}`);
  }
  function send(o) {
    const s = getState(), free = VL.freeWorkers(s), K = V.mission.kinds[o.kind];
    const m = openModal({
      title: `${K.icon} ${K.name}`,
      body: h('div', {}, h('p', { class: 'small' }, `${o.hours} Std. ${o.place}. Wer geht?`),
        h('div', { class: 'rank-pick' }, free.map((who) => {
          const rw = VL.missionReward(s, o, who);
          return h('button', { class: 'btn btn-secondary who-btn', onClick: () => { VL.startMission(s, o.id, who); m.close(); done(); } },
            whoPic(s, who), h('span', {}, h('b', {}, whoName(s, who) + (s.heroes[who] ? ` · Stufe ${s.heroes[who].level}` : '') + ' · '),
              h('small', {}, `${rw.gold} Gold · ${rw.herbs} Kräuter${rw.itemChance ? ` · ${Math.round(rw.itemChance * 100)} % Teil` : ''}`)));
        })),
        h('p', { class: 'muted small' }, 'Helden mit höherer Stufe bringen mehr mit. Wer unterwegs ist, kann nicht in die Gruppe.')),
      buttons: [{ label: 'Abbrechen' }],
    });
  }
  function collectMission(id) {
    const s = getState(), res = VL.collectMission(s, id);
    if (!res) return;
    toast(`+${res.gold} Gold, +${res.herbs} Kräuter${res.item ? `, ${res.item.name}!` : ''}`, { duration: 3000 });
    done();
  }

  // ---------- Tempel ----------
  function temple() {
    const s = getState(), inj = TAC_ROSTER.filter((id) => H.injured(s, id)), freeOk = VL.freeHealReady(s);
    return building('tempel', [
      h('p', { class: 'small' }, `Angeschlagen heißt: ${VL.injuryHours(s)} Std. lang mit weniger LP in den Lauf. ${freeOk ? '✨ Heute ist eine Heilung kostenlos.' : 'Die kostenlose Heilung für heute ist verbraucht.'}`),
      inj.length ? h('div', { class: 'mis-list' }, inj.map((id) => h('div', { class: 'mis-row' }, avatar(id, 30),
        h('div', {}, h('b', {}, HEROES[id].name), h('small', {}, `noch ${fmtTime(s.heroes[id].injuredUntil - Date.now())}`)),
        h('button', { class: 'btn btn-primary mis-btn', disabled: !freeOk && s.gold < VL.templeHealCost(s, id), onClick: () => { if (VL.templeHeal(s, id)) { toast(`${HEROES[id].name} ist wieder fit.`); done(); } } },
          freeOk ? 'Heilen · frei' : `Heilen · ${VL.templeHealCost(s, id)} G`)))) : h('p', { class: 'muted small' }, 'Alle sind fit.'),
    ], `−${V.temple.injuryCut} Std. Verletzung, −${Math.round(V.temple.costCut * 100)} % Heilkosten`);
  }

  // ---------- Kräuterhütte ----------
  function herbs() {
    const s = getState(), lvl = VL.level(s, 'kraeuter');
    return building('kraeuter', [
      h('p', { class: 'small' }, `🌿 ${s.herbs} Kräuter. Der Rucksack für jeden Lauf wird aus diesem Lager gepackt; was übrig bleibt, kommt bei Sieg oder Umkehren zurück.`),
      h('div', { class: 'mis-list' }, Object.entries(V.recipes).map(([k]) => {
        const d = TAC_SUPPLIES[k], c = VL.recipeCost(s, k), ok = s.herbs >= c.herbs && s.gold >= c.gold;
        return h('div', { class: 'mis-row' }, h('span', { class: 'mis-ico' }, d.icon),
          h('div', {}, h('b', {}, `${d.name} · im Lager ${s.stock[k] || 0}`), h('small', {}, d.desc)),
          h('button', { class: 'btn ' + (ok ? 'btn-primary' : 'btn-secondary') + ' mis-btn', disabled: !ok, onClick: () => { if (VL.brew(s, k)) { toast(`+1 ${d.name}`); done(); } } },
            `🌿${c.herbs}${c.gold ? ` +${c.gold}G` : ''}`));
      })),
    ], V.herbCut[lvl + 1] > V.herbCut[lvl] ? 'Rezepte brauchen 1 Kraut weniger' : 'nächste Stufe: noch günstiger (ab Stufe ' + (lvl + 2) + ')');
  }

  return { tab: () => [chest(), tavern(), temple(), herbs()], collect };
}
