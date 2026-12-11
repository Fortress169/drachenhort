// Dorf-Tab: Schatztruhe, Taverne (Missionen, Söldner), Tempel, Kräuterhütte. Logik in game/village.js.
import { TAC_VILLAGE as V, TAC_SUPPLIES, TAC_RECRUIT, TAC_EPOCHS, TAC_SPECIAL as SP, TAC_AREAS, TAC_ITEMS } from '../config/tactics.js';
import { ENEMIES } from '../config/content.js';
import { HEROES } from '../config/content.js';
import * as VL from '../game/village.js';
import { ART_ICONS } from '../config/art.js';
import { ico, icoOr, hasIco, itemIco } from './ico.js';
import { slotIco } from './item-card.js';
import { gemIco, openGem } from './gem-ui.js';
import * as GM from '../game/gems.js';
import { statText } from '../game/items.js';
import { TAC_GEMS } from '../config/tactics.js';
import * as H from '../game/heroes.js';
import { avatar } from './widgets.js';
import { h, setText } from './dom.js';
import { drawVillage, drawVillageBanner, spotXY } from './village-scene.js';
import { openModal, toast } from './modal.js';

export const fmtTime = (ms) => {
  const m = Math.max(0, Math.ceil(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)} Std. ${String(m % 60).padStart(2, '0')} Min.` : `${m} Min.`;
};
const num = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');

export function createVillageUI({ getState, persist, rerender }) {
  const done = () => { persist(); rerender(); };
  const B = (k) => V.buildings[k] || SP.buildings[k];

  function building(k, body, upgradeNote) {
    const s = getState(), lvl = VL.level(s, k), cost = VL.upgradeCost(s, k), next = VL.nextEpoch(s);
    const stars = h('span', { class: 'bld-stars' }, Array.from({ length: VL.isSpecial(k) ? SP.maxLevel : V.maxLevel }, (_, i) => h('i', { class: i < lvl ? 'on' : i < VL.capLevel(s, k) ? '' : 'lock' }, '★')));
    const up = cost == null && VL.epochCapped(s, k) && next
      ? h('div', { class: 'bld-upbox max' }, h('b', {}, ico('gesperrt', 'in-text'), ` Stufe ${lvl + 1} gibt es erst in der ${next.name}`),
        h('button', { class: 'btn btn-secondary bld-epbtn', onClick: () => openBuilding('epoch') }, `${next.icon} Zum Ausbau zur ${next.name}`))
      : cost != null
      ? h('div', { class: 'bld-upbox' + (s.gold >= cost ? ' ready' : '') },
        h('div', { class: 'bld-uptext' }, h('b', {}, `Ausbau auf Stufe ${lvl + 1}`), h('small', {}, upgradeNote)),
        h('button', { class: 'btn btn-primary bld-upbtn', disabled: s.gold < cost, onClick: () => { if (VL.upgrade(s, k)) { toast(`⬆ ${B(k).name} ist jetzt Stufe ${VL.level(s, k)}!`); done(); } } },
          h('b', {}, ico('aufsteigen', 'in-btn'), 'Ausbauen'), h('small', {}, s.gold >= cost ? `${cost} Gold` : `${cost} Gold · fehlen ${cost - s.gold}`)))
      : h('div', { class: 'bld-upbox max' }, h('b', {}, '★ Höchste Stufe erreicht'));
    return h('div', { class: 'card bld' },
      h('div', { class: 'bld-head' }, h('div', {}, h('b', {}, `Stufe ${lvl} `, stars), h('small', {}, B(k).desc))),
      up,
      ...body);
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
      h('p', { class: 'chest-loot' }, ico('gold', 'in-text'), ` ${c.gold} Gold · `, ico('erfahrung', 'in-text'), ` ${c.xp} EP · `, ico('kraeuter', 'in-text'), ` ${c.herbs} Kräuter`),
      h('p', { class: 'muted small' }, `Je Stunde: ${num(r.gold)} Gold, ${num(r.xp)} EP, ${num(r.herbs)} Kräuter`),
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
        h('p', { class: 'center' }, ico('erfahrung', 'in-text'), ` +${res.xp} EP für ${s.party.map((id) => HEROES[id].name).join(', ')}`),
        res.herbs ? h('p', { class: 'center' }, ico('kraeuter', 'in-text'), ` +${res.herbs} Kräuter`) : null,
        ups.length ? h('p', { class: 'center tac-up' }, ico('aufsteigen', 'in-text'), ` ${ups.join(', ')} ${ups.length > 1 ? 'können' : 'kann'} aufsteigen!`) : null),
      buttons: [{ label: 'Prima', primary: true, onClick: () => rerender() }],
    });
    rerender();
  }

  // ---------- Taverne ----------
  const AREA_ICO = (n) => ico('g-' + n, 'in-text');
  const MR = V.mercs;
  let tavTab = 'mis';
  const TAL_BG = { kraeuter: '#CFE8B8', feilscher: '#F6DC8A', spuren: '#E6D2B5', flink: '#C4E2F2', glueck: '#D8F0C2' };
  const whoName = (s, who) => (HEROES[who] ? HEROES[who].name : VL.workerName(s, who));
  // Porträt-Bild, solange es noch keins gibt: Emoji
  const face = (m) => { const n = `merc-${m.talent}-${m.face}`; return ART_ICONS.includes(n) ? ico(n, 'face') : MR.pics[m.pic || 0]; };
  const TAL_ALT = { kraeuter: 'm-kraeuter', feilscher: 'goldsack', spuren: 'm-jagd' };
  const talIco = (t, key) => icoOr(ART_ICONS.includes('tal-' + key) ? 'tal-' + key : TAL_ALT[key] || '', t?.icon || '');
  const kindIco = (k) => icoOr('m-' + k, V.mission.kinds[k].icon);
  const mercPic = (m) => h('span', { class: 'merc-pic' }, face(m));
  const whoPic = (s, who) => (HEROES[who] ? avatar(who, 30) : mercPic(VL.merc(s, who) || {}));
  const rewardText = (rw) => [rw.gold ? `${rw.gold} Gold` : '', rw.herbs ? `${rw.herbs} Kräuter` : '', rw.itemChance ? `${Math.round(rw.itemChance * 100)} % Teil` : '',
    rw.matChance ? `${Math.round(rw.matChance * 100)} % Glutschuppe` : ''].filter(Boolean).join(' · ');
  const talentLine = (m) => { const t = MR.talents[m.talent]; return t ? `${t.icon} ${t.name}: ${t.text}` : ''; };
  function tavern() {
    const s = getState(); VL.ensureOffers(s);
    const m = s.village.missions, now = Date.now(), slots = VL.missionSlots(s);
    const active = m.active.map((a) => {
      const K = V.mission.kinds[a.kind], ready = VL.missionDone(a, now);
      return h('div', { class: 'mis-row' + (ready ? ' ready' : '') }, whoPic(s, a.who),
        h('div', {}, h('b', {}, `${K.icon} ${VL.missionName(a)}`), h('small', {}, `${whoName(s, a.who)} · ${ready ? 'zurück!' : 'noch ' + fmtTime(a.end - now)}`)),
        ready ? h('button', { class: 'btn btn-primary mis-btn', onClick: () => collectMission(a.id) }, 'Abholen')
          : h('div', { class: 'mis-bar' }, h('i', { style: `width:${Math.round(100 * (now - a.start) / (a.end - a.start))}%` })));
    });
    const free = VL.freeWorkers(s), full = m.active.length >= slots;
    const offers = m.offers.map((o) => {
      const K = V.mission.kinds[o.kind], rw = VL.missionReward(s, o, null), need = VL.missionNeed(o);
      return h('div', { class: 'mis-row offer' }, h('span', { class: 'mis-ico' }, kindIco(o.kind)),
        h('div', {}, h('b', {}, VL.missionName(o)),
          h('small', {}, AREA_ICO(o.area || 1), ` ${TAC_AREAS[o.area || 1].name} · ${o.hours} Std.${need > 1 ? ` · ab Stufe ${need}` : ''}`),
          h('small', {}, `ab ${rewardText(rw)}`)),
        h('button', { class: 'btn btn-secondary mis-btn', disabled: full || !free.length, onClick: () => send(o) }, 'Losschicken'));
    });
    const mercs = s.village.mercs, mmax = VL.mercMax(s), cap = VL.mercCap(s);
    const mercCard = (x, foot, cls = '') => {
      const t = MR.talents[x.talent] || {};
      return h('div', { class: 'merc-card ' + cls },
        h('span', { class: 'mc-lvl' }, `St. ${x.level}`),
        h('span', { class: 'mc-pic', style: `background:${TAL_BG[x.talent] || '#F3E6C8'}` }, face(x)),
        h('b', { class: 'mc-name' }, x.name),
        h('span', { class: 'mc-tal' }, talIco(t, x.talent), ` ${t.name || ''}`),
        h('small', { class: 'mc-text' }, t.text || ''),
        foot);
    };
    const mine = mercs.map((x) => {
      const maxed = x.level >= cap, p = maxed ? 1 : Math.min(1, (x.xp || 0) / VL.mercNeed(x.level));
      const away = m.active.find((a) => a.who === x.id);
      return mercCard(x, h('div', { class: 'mc-foot' },
        h('div', { class: 'mc-xp', title: 'Erfahrung' }, h('i', { style: `width:${Math.round(p * 100)}%` })),
        h('small', { class: 'muted' }, maxed ? (x.level >= MR.maxLevel ? 'Höchststufe' : `max. Stufe ${cap} (Taverne)`) : `${Math.floor(x.xp || 0)}/${VL.mercNeed(x.level)} Std. bis Stufe ${x.level + 1}`),
        away ? h('span', { class: 'mc-away' }, VL.missionDone(away, now) ? [ico('erledigt', 'in-text'), ' zurück!'] : [ico('unterwegs', 'in-text'), ` unterwegs · ${fmtTime(away.end - now)}`])
          : h('button', { class: 'btn btn-secondary mc-btn', onClick: () => dismiss(x) }, 'Entlassen')), away ? 'away' : '');
    });
    const freeN = mmax - mercs.length;
    if (freeN > 0) mine.push(h('button', { class: 'merc-card empty', onClick: () => { tavTab = 'markt'; rerender(); } }, h('span', { class: 'mc-pic' }, '＋'), h('b', {}, freeN > 1 ? `${freeN} freie Plätze` : 'Freier Platz'), h('small', {}, 'Zum Markt')));
    const market = VL.mercMarket(s).map((o) => {
      const c = VL.mercCost(o.level);
      return mercCard(o, h('div', { class: 'mc-foot' },
        h('button', { class: 'btn btn-primary mc-btn', disabled: mercs.length >= mmax || s.gold < c, onClick: () => { if (VL.hireMerc(s, o.id)) { toast(`${o.name} arbeitet jetzt für dich.`); tavTab = 'mine'; done(); } } },
          mercs.length >= mmax ? 'Kein Platz' : h('span', {}, h('span', { class: 'coin' }), ` ${c}`))));
    });
    const recruits = heroOffers(s), readyN = m.active.filter((a) => VL.missionDone(a, now)).length;
    const tabs = [['mis', 'Aufträge', readyN > 0], ['mine', 'Söldner', false], ['markt', 'Markt', false]];
    if (recruits) tabs.push(['helden', 'Helden', Object.keys(TAC_RECRUIT).some((id) => !H.owned(s, id) && H.recruitInfo(s, id).ok)]);
    if (!tabs.some((x) => x[0] === tavTab)) tavTab = 'mis';
    const seg = h('div', { class: 'seg tav-seg' }, tabs.map(([k, label, dot]) => h('button', { class: (tavTab === k ? 'active' : '') + (dot ? ' badge' : ''), onClick: () => { tavTab = k; rerender(); } }, label)));
    const pages = {
      mis: [
        h('p', { class: 'sub' }, `Unterwegs (${m.active.length}/${slots})`),
        active.length ? h('div', { class: 'mis-list' }, active) : h('p', { class: 'muted small' }, 'Niemand ist unterwegs.'),
        h('p', { class: 'sub' }, 'Aushang'),
        h('div', { class: 'mis-list' }, offers),
        !free.length ? h('p', { class: 'muted small' }, 'Losschicken kann man Söldner und Helden außerhalb der Gruppe.') : null],
      mine: [h('p', { class: 'sub' }, `Deine Söldner (${mercs.length}/${mmax})`), h('div', { class: 'merc-grid' }, mine),
        !mmax ? h('p', { class: 'muted small' }, 'Baue die Taverne aus, um Söldner anzuwerben.') : null],
      markt: [h('p', { class: 'sub' }, 'Heute in der Taverne'),
        market.length ? h('div', { class: 'merc-grid' }, market) : h('p', { class: 'muted small' }, 'Heute kommt niemand mehr. Morgen gibt es neue Gesichter.'),
        h('button', { class: 'btn btn-secondary tav-reroll', disabled: s.gold < MR.reroll, onClick: () => { if (VL.rerollMarket(s)) done(); } }, icoOr('neue-gesichter', '🔄', 'in-text'), ` Neue Gesichter · ${MR.reroll} Gold`),
        h('p', { class: 'muted small' }, `Söldner lernen auf Missionen dazu – bis Stufe ${cap} (Taverne Stufe ${VL.level(s, 'taverne')}).`)],
      helden: [recruits],
    };
    const nextL = VL.level(s, 'taverne') + 1;
    return building('taverne', [seg, ...pages[tavTab]],
      `+6 % Ertrag${V.mission.slots[nextL] > slots ? ', +1 Mission gleichzeitig' : ''}${MR.max[nextL] > mmax ? ', +1 Söldner-Platz' : ''}, Söldner bis Stufe ${Math.min(MR.maxLevel, MR.levelPerTavern * nextL)}`);
  }
  function dismiss(x) {
    const md = openModal({ title: `${x.name} entlassen?`, body: h('p', {}, `${x.name} (Stufe ${x.level}) verlässt die Taverne. Das Gold gibt es nicht zurück.`),
      buttons: [{ label: 'Behalten' }, { label: 'Entlassen', onClick: () => { VL.dismissMerc(getState(), x.id); done(); } }] });
    return md;
  }
  // Neue Helden anwerben (erscheinen nach dem jeweiligen Boss)
  function heroOffers(s) {
    const ids = Object.keys(TAC_RECRUIT).filter((id) => !H.owned(s, id));
    if (!ids.length) return null;
    return h('div', {},
      h('div', { class: 'mis-list' }, ids.map((id) => {
        const r = H.recruitInfo(s, id), R = TAC_RECRUIT[id];
        if (!r.seen) return h('div', { class: 'mis-row recruit locked' }, h('span', { class: 'recruit-q' }, '?'),
          h('div', {}, h('b', {}, 'Ein Fremder in der Ecke …'), h('small', {}, `Zeigt sich nach dem Boss von Gebiet ${R.boss}.`)));
        return h('div', { class: 'mis-row recruit' }, avatar(id, 40),
          h('div', {}, h('b', {}, `${HEROES[id].name} · ${HEROES[id].className}`), h('small', {}, `„${R.line}“`),
            h('small', { class: 'muted' }, `${HEROES[id].role} Startet auf Stufe ${R.level}.`)),
          h('button', { class: 'btn btn-primary mis-btn', disabled: !r.ok, onClick: () => {
            if (H.recruit(getState(), id)) { toast(`${HEROES[id].name} schließt sich euch an!`, { duration: 3000 }); done(); }
          } }, r.ok ? `Anwerben · ${R.gold} Gold` : r.reason));
      })));
  }
  function send(o) {
    const s = getState(), K = V.mission.kinds[o.kind], need = VL.missionNeed(o);
    const free = VL.freeWorkers(s).map((who) => ({ who, rw: VL.missionReward(s, o, who), ok: VL.canGo(s, o, who) }))
      .sort((a, b) => b.ok - a.ok || b.rw.gold + b.rw.herbs * 3 - (a.rw.gold + a.rw.herbs * 3));
    const m = openModal({
      title: `${K.icon} ${VL.missionName(o)}`,
      body: h('div', {}, h('p', { class: 'small' }, `${o.hours} Std. · ${TAC_AREAS[o.area || 1].name}${need > 1 ? ` · ab Stufe ${need}` : ''}. Wer geht?`),
        h('div', { class: 'rank-pick' }, free.map(({ who, rw, ok }) => {
          const t = VL.talentOf(s, who);
          return h('button', { class: 'btn btn-secondary who-btn', disabled: !ok, onClick: () => { VL.startMission(s, o.id, who); m.close(); done(); } },
            whoPic(s, who), h('span', {}, h('b', {}, `${whoName(s, who)} · Stufe ${VL.workerLevel(s, who)}${t ? ' ' + t.icon : ''}`),
              h('small', {}, ok ? rewardText(rw) + (rw.hours !== o.hours ? ` · nur ${num(rw.hours)} Std.` : '') : `braucht Stufe ${need}`)));
        })),
        h('p', { class: 'muted small' }, 'Höhere Stufe und passendes Talent bringen mehr. Wer unterwegs ist, kann nicht in die Gruppe.')),
      buttons: [{ label: 'Abbrechen' }],
    });
  }
  function collectMission(id) {
    const s = getState(), res = VL.collectMission(s, id);
    if (!res) return;
    const parts = [`+${res.gold} Gold`, res.herbs ? `+${res.herbs} Kräuter` : '', res.item ? `${res.item.name}!` : '', res.material ? '🔶 Glutschuppe!' : ''].filter(Boolean);
    toast(parts.join(', ') + (res.up ? ` · ${whoName(s, res.who)} ist jetzt Stufe ${res.up}!` : ''), { duration: 3500 });
    done();
  }

  // ---------- Tempel ----------
  function temple() {
    const s = getState(), inj = H.roster(s).filter((id) => H.injured(s, id)), freeOk = VL.freeHealReady(s);
    return building('tempel', [
      h('p', { class: 'small' }, `Angeschlagen heißt: ${VL.injuryHours(s)} Std. lang mit weniger LP in den Lauf. ${freeOk ? '✨ Heute ist eine Heilung kostenlos.' : 'Die kostenlose Heilung für heute ist verbraucht.'}`),
      inj.length ? h('div', { class: 'mis-list' }, inj.map((id) => h('div', { class: 'mis-row' }, avatar(id, 30),
        h('div', {}, h('b', {}, HEROES[id].name), h('small', {}, `noch ${fmtTime(s.heroes[id].injuredUntil - Date.now())}`)),
        h('button', { class: 'btn btn-primary mis-btn', disabled: !freeOk && s.gold < VL.templeHealCost(s, id), onClick: () => { if (VL.templeHeal(s, id)) { toast(`${HEROES[id].name} ist wieder fit.`); done(); } } },
          freeOk ? 'Heilen · frei' : `Heilen · ${VL.templeHealCost(s, id)} G`)))) : h('p', { class: 'muted small' }, 'Alle sind fit.'),
    ], `−${num(V.temple.injuryCut)} Std. Verletzung, −${Math.round(V.temple.costCut * 100)} % Heilkosten`);
  }

  // ---------- Kräuterhütte ----------
  function herbs() {
    const s = getState(), lvl = VL.level(s, 'kraeuter');
    return building('kraeuter', [
      h('p', { class: 'small' }, ico('kraeuter', 'in-text'), ` ${s.herbs} Kräuter. Der Rucksack für jeden Lauf wird aus diesem Lager gepackt; was übrig bleibt, kommt bei Sieg oder Umkehren zurück.`),
      h('div', { class: 'mis-list' }, Object.entries(V.recipes).map(([k]) => {
        const d = TAC_SUPPLIES[k], c = VL.recipeCost(s, k), ok = s.herbs >= c.herbs && s.gold >= c.gold;
        return h('div', { class: 'mis-row' }, h('span', { class: 'mis-ico' }, d.icon),
          h('div', {}, h('b', {}, `${d.name} · im Lager ${s.stock[k] || 0}`), h('small', {}, d.desc)),
          h('button', { class: 'btn ' + (ok ? 'btn-primary' : 'btn-secondary') + ' mis-btn', disabled: !ok, onClick: () => { if (VL.brew(s, k)) { toast(`+1 ${d.name}`); done(); } } },
            `🌿${c.herbs}${c.gold ? ` +${c.gold}G` : ''}`));
      })),
    ], V.herbCut[lvl + 1] > V.herbCut[lvl] ? 'Rezepte brauchen 1 Kraut weniger' : 'nächste Stufe: noch günstiger (ab Stufe ' + (lvl + 2) + ')');
  }

  // ---------- Epochen: Dorf → Stadt → Burg ----------
  function epochCard() {
    const s = getState(), cur = VL.epochDef(s), next = VL.nextEpoch(s);
    const steps = h('div', { class: 'ep-steps' }, TAC_EPOCHS.map((e, i) => h('span', { class: 'ep-step' + (i === VL.epoch(s) ? ' on' : i < VL.epoch(s) ? ' done' : '') }, `${e.icon} ${e.name}`)));
    if (!next) return h('div', { class: 'card bld' }, steps, h('p', {}, `${cur.icon} Euer Zuhause ist eine prächtige Burg. Höher hinaus geht es (noch) nicht.`));
    const needs = VL.epochNeeds(s);
    const row = (x) => {
      let extra = '';
      if (x.key === 'lvl' && !x.ok) extra = 'noch: ' + x.missing.map((b) => `${B(b).name} (${VL.level(s, b)})`).join(', ');
      if (x.key === 'boss') { const A = TAC_AREAS[x.area]; extra = `${ENEMIES[A.boss[0]]?.name || 'Boss'} · ${A.name}`; }
      if (x.key === 'gold' && !x.ok) extra = `fehlen ${next.gold - s.gold}`;
      return h('div', { class: 'ep-need' + (x.ok ? ' ok' : '') }, h('span', { class: 'ep-check' }, x.ok ? ico('erledigt') : '○'), h('div', {}, h('b', {}, x.text), extra ? h('small', {}, extra) : null));
    };
    return h('div', { class: 'card bld' }, steps,
      h('p', { class: 'small' }, `Aus dem ${cur.name} wird eine ${next.name}. Dafür braucht es:`),
      h('div', { class: 'ep-needs' }, needs.map(row)),
      h('p', { class: 'sub' }, `Die ${next.name} bringt`),
      h('ul', { class: 'ep-gain' }, next.gain.map((g) => h('li', {}, g))),
      h('button', { class: 'btn btn-primary ep-btn', disabled: !VL.canAdvance(s), onClick: () => {
        if (VL.advance(getState())) { toast(`${next.icon} Willkommen in der ${next.name}!`, { duration: 3000 }); done(); }
      } }, VL.canAdvance(s) ? `${next.icon} Zur ${next.name} ausbauen · ${next.gold} Gold` : `${next.icon} Noch nicht bereit`));
  }

  // ---------- Bauplatz ----------
  function plotCard(i) {
    const s = getState(), free = i < VL.plots(s);
    if (!free) {
      const e = TAC_EPOCHS.find((x) => x.plots > i);
      return h('div', { class: 'card bld' }, h('p', {}, ico('gesperrt', 'in-text'), ` Dieser Bauplatz wird frei, sobald euer Zuhause eine ${e.name} ist.`),
        h('button', { class: 'btn btn-secondary', onClick: () => openBuilding('epoch') }, `${e.icon} Was braucht die ${e.name}?`));
    }
    const opts = Object.keys(SP.buildings).filter((b) => !VL.built(s, b));
    return h('div', { class: 'card bld' },
      h('p', { class: 'small' }, `Freier Bauplatz! Was soll hier stehen? ${VL.epoch(s) < TAC_EPOCHS.length - 1 ? 'Das andere Gebäude bekommt ihr mit dem nächsten Bauplatz in der Burg.' : ''}`),
      h('div', { class: 'mis-list' }, opts.map((b) => h('div', { class: 'mis-row plot-opt' }, h('span', { class: 'mis-ico' }, B(b).icon),
        h('div', {}, h('b', {}, B(b).name), h('small', {}, B(b).pick)),
        h('button', { class: 'btn btn-primary mis-btn', disabled: s.gold < SP.build, onClick: () => {
          if (VL.build(getState(), b)) { toast(`${B(b).icon} ${B(b).name} ist gebaut!`, { duration: 3000 }); view = b; done(); }
        } }, `Bauen · ${SP.build} G`)))));
  }

  // ---------- Schmiede ----------
  // Edelsteine schleifen: 3 gleiche → 1 bessere; die Schmiede-Stufe begrenzt die Güte
  function gemForge(s) {
    const lv = VL.level(s, 'schmiede'), top = Math.max(1, ...Object.entries(TAC_GEMS.cutNeed).filter(([, n]) => lv >= n).map(([q]) => +q));
    const QN = ['Splitter', 'normale Steine', 'edle Steine', 'strahlende Steine'];
    const bag = GM.owned(s).filter(([k, n]) => n >= TAC_GEMS.combine && GM.parse(k).q < 4);
    return h('div', { class: 'gem-forge' }, h('h3', {}, icoOr('schleifstein', '', 'h3-ico'), ' Edelsteine schleifen'),
      h('p', { class: 'small' }, `${TAC_GEMS.combine} gleiche → 1 bessere. Auf dieser Stufe bis ${QN[top - 1]}.`),
      bag.length ? h('div', { class: 'gem-grid' }, bag.map(([k, n]) => h('button', { class: 'gem-chip big' + (GM.canCut(s, k) ? ' ready' : ''), onClick: () => openGem(s, k, done) }, gemIco(k, 'gem-chip-ico'), h('small', {}, `×${n}`))))
        : h('p', { class: 'muted small' }, `Noch keine ${TAC_GEMS.combine} gleichen Steine.`));
  }
  function forgeCard() {
    const s = getState(), max = VL.forgeMax(s);
    const worn = new Map();
    for (const id of H.roster(s)) for (const it of H.equipped(s, id)) if (it) worn.set(it.id, id);
    const list = [...s.items].filter((it) => worn.has(it.id) || it.rarity >= 1)
      .sort((a, b) => (worn.has(b.id) - worn.has(a.id)) || b.rarity - a.rarity);
    const R = TAC_ITEMS.rarities;
    return building('schmiede', [
      h('p', { class: 'small' }, `Jede Verbesserung: +${Math.round(SP.forge.step * 100)} % auf alle Werte des Teils. Höchstens +${max} auf dieser Stufe. Getragene Teile stehen oben; gewöhnliche Teile in der Tasche sind ausgeblendet.`),
      list.length ? h('div', { class: 'mis-list' }, list.map((it) => {
        const c = VL.forgeCost(it), can = VL.canForge(s, it), who = worn.get(it.id);
        return h('div', { class: 'mis-row' }, who ? avatar(who, 30) : h('span', { class: 'mis-ico' }, itemIco(it, slotIco(it.slot))),
          h('div', {}, h('b', { class: 'rar-' + it.rarity }, it.name), h('small', {}, `${R[it.rarity].name} · ${statTxt(it)}`)),
          h('button', { class: 'btn btn-primary mis-btn', disabled: !can || s.gold < c, onClick: () => { if (VL.forge(getState(), it.id)) { toast(`⚒️ ${it.name}`); done(); } } },
            can ? `+1 · ${c} G` : (it.plus || 0) >= SP.forge.maxPlus[SP.maxLevel] ? 'fertig' : 'Ausbau nötig'));
      })) : h('p', { class: 'muted small' }, 'Noch keine Ausrüstung da.'),
      gemForge(s),
    ], `bis +${SP.forge.maxPlus[VL.level(s, 'schmiede') + 1] || max} je Teil`);
  }
  const statTxt = (it) => statText(it.stats);

  // ---------- Magierturm ----------
  function towerCard() {
    const s = getState(), c = VL.respecCost(s);
    return building('turm', [
      h('p', { class: 'small' }, `✨ +${Math.round(VL.xpBonus(s) * 100)} % Erfahrung aus Läufen und der Schatztruhe.`),
      h('p', { class: 'sub' }, 'Fähigkeiten neu verteilen'),
      h('p', { class: 'muted small' }, `Alle Ränge eines Helden zurück auf 1, die Punkte bekommt er zurück. ${c ? `Kostet ${c} Gold (ab Stufe 2 kostenlos).` : 'Kostenlos.'}`),
      h('div', { class: 'mis-list' }, H.roster(s).map((id) => {
        const n = VL.spentPoints(s, id);
        return h('div', { class: 'mis-row' }, avatar(id, 30), h('div', {}, h('b', {}, HEROES[id].name), h('small', {}, n ? `${n} Punkte verteilt` : 'nichts verteilt')),
          h('button', { class: 'btn btn-secondary mis-btn', disabled: !n || s.gold < c, onClick: () => {
            if (VL.respec(getState(), id)) { toast(`🔮 ${HEROES[id].name} hat ${n} Punkte zum Verteilen`, { duration: 3000 }); done(); }
          } }, 'Neu verteilen'));
      })),
    ], `+${Math.round(((SP.tower.xp[VL.level(s, 'turm') + 1] || 0) - VL.xpBonus(s)) * 100)} % Erfahrung${c ? ', Neu verteilen kostenlos' : ''}`);
  }

  // ---------- Dorfszene: Gebäude antippen → Innenansicht ----------
  const ORDER = ['tempel', 'taverne', 'plot0', 'plot1', 'kraeuter', 'truhe'];
  const CARDS = { truhe: chest, taverne: tavern, tempel: temple, kraeuter: herbs, schmiede: forgeCard, turm: towerCard, epoch: epochCard, plot0: () => plotCard(0), plot1: () => plotCard(1) };
  let view = null, t = 0;
  // Bauplatz i → Gebäude darauf (oder null)
  const onPlot = (s, k) => (k.startsWith('plot') ? (s.village.built || [])[+k[4]] || null : k);
  const canvas = h('canvas', { class: 'vl-canvas' });
  const plates = Object.fromEntries(ORDER.map((k) => [k, h('button', { class: 'vl-plate', onClick: () => openBuilding(onPlot(getState(), k) || k) },
    h('b', {}, h('img', { class: 'vl-pico', alt: '', hidden: true }), h('span', {}, '')), h('small', {}, ''), h('i', { class: 'vl-badge' }))]));
  // Schild-Titel: gemaltes Symbol, falls vorhanden, sonst Emoji
  const PLATE_ICO = { taverne: 'bierkrug', truhe: 'truhe', kraeuter: 'kraeuter', tempel: 'tempel', schmiede: 'werkzeug', turm: 'neu-verteilen', plot: 'sockel', locked: 'gesperrt' };
  function plateTitle(p, emoji, name, key) {
    const img = p.querySelector('.vl-pico'), n = PLATE_ICO[key], has = n && hasIco(n);
    img.hidden = !has; if (has && !img.src.endsWith(`/${n}.png`)) img.src = `./assets/icons/${n}.png`;
    setText(p.querySelector('b > span'), has ? name : `${emoji} ${name}`);
  }
  const epochPlate = h('button', { class: 'vl-plate vl-epoch', onClick: () => openBuilding('epoch') }, h('b', {}, ''), h('small', {}, ''), h('i', { class: 'vl-badge' }));
  const sceneEl = h('div', { class: 'vl-scene' }, canvas, epochPlate, ...Object.values(plates));
  const banner = h('canvas', { class: 'vl-banner' });
  let lay = null; // Abbildung Bild → Bildschirm der letzten Zeichnung
  canvas.addEventListener('click', (ev) => {
    if (!lay) return;
    const r = canvas.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
    let best = null, bd = r.width * 0.22;
    for (const k of ORDER) { if (plates[k].hidden) continue; const [x, y] = spotXY(lay, k), d = Math.hypot(px - x, (py - (y - r.width * 0.12)) * 0.8); if (d < bd) { bd = d; best = k; } }
    if (best) openBuilding(onPlot(getState(), best) || best);
  });
  function openBuilding(k) { view = k; rerender(); }
  function back() { view = null; rerender(); }
  // Hinweise an den Schildern: was gerade zu tun ist
  function status(s, k, now) {
    if (k === 'schmiede') return [`bis +${VL.forgeMax(s)} je Teil`, ''];
    if (k === 'turm') return [`+${Math.round(VL.xpBonus(s) * 100)} % Erfahrung`, ''];
    if (k === 'truhe') { const c = VL.chestContent(s, now); return [c.full ? 'voll!' : `${Math.round(100 * c.hours / VL.chestCapHours(s))} % gefüllt`, c.full ? '!' : '']; }
    if (k === 'taverne') { const m = s.village.missions.active, d = m.filter((a) => VL.missionDone(a, now)).length; return [m.length ? `${m.length} unterwegs` : 'Aushang lesen', d ? String(d) : '']; }
    if (k === 'tempel') { const n = H.roster(s).filter((id) => H.injured(s, id, now)).length; return [n ? `${n} angeschlagen` : 'alle fit', n && VL.freeHealReady(s) ? '+' : '']; }
    return [`🌿 ${s.herbs} Kräuter`, ''];
  }
  function sizeCanvas(c) {
    const dpr = Math.min(devicePixelRatio || 1, 3), W = c.clientWidth, Hh = c.clientHeight;
    if (W && (c.width !== Math.round(W * dpr) || c.height !== Math.round(Hh * dpr))) { c.width = Math.round(W * dpr); c.height = Math.round(Hh * dpr); }
    return [W, Hh, dpr];
  }
  function looks(s, k, now) {
    if (k === 'truhe') { const c = VL.chestContent(s, now); return { fill: c.hours / VL.chestCapHours(s), full: c.full }; }
    if (k === 'taverne') return { busy: s.village.missions.active.length > 0 };
    if (k === 'tempel') return { freeHeal: VL.freeHealReady(s) && H.roster(s).some((id) => H.injured(s, id, now)) };
    return {};
  }
  function draw(dt) {
    t += dt;
    const s = getState(), now = Date.now();
    const ep = VL.epoch(s);
    if (view) {
      const [W, Hh, dpr] = sizeCanvas(banner); if (!W) return;
      const ctx = banner.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (view === 'epoch') { drawVillageBanner(ctx, W, Hh, t, ep); return; }
      const plot = view.startsWith('plot'), spot = plot ? view : ORDER.find((k) => onPlot(s, k) === view) || view;
      drawVillageBanner(ctx, W, Hh, t, ep, spot, plot ? 'plot' : view, VL.level(s, view),
        plot ? { locked: +view[4] >= VL.plots(s), ready: +view[4] < VL.plots(s) } : looks(s, view, now));
      return;
    }
    const [W, Hh, dpr] = sizeCanvas(canvas); if (!W) return;
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const items = [];
    for (const k of ORDER) {
      const b = onPlot(s, k), p = plates[k];
      if (!b) { // leerer Bauplatz (gesperrte erst zeigen, wenn die nächste Epoche sie freigibt)
        const i = +k[4], locked = i >= VL.plots(s), hide = locked && i >= (VL.nextEpoch(s)?.plots ?? 0);
        p.hidden = hide; if (hide) continue;
        items.push({ spot: k, k: 'plot', lvl: 0, o: { locked, ready: !locked } });
        plateTitle(p, '', 'Bauplatz', locked ? 'locked' : 'plot');
        setText(p.querySelector('small'), locked ? `ab der ${TAC_EPOCHS.find((e) => e.plots > i).name}` : 'frei');
        setText(p.querySelector('i'), locked ? '' : '!'); p.classList.toggle('alert', !locked); p.classList.remove('canup'); p.classList.toggle('locked', locked);
        continue;
      }
      p.classList.remove('locked'); p.hidden = false;
      items.push({ spot: k, k: b, lvl: VL.level(s, b), o: looks(s, b, now) });
      const [, badge] = status(s, b, now);
      plateTitle(p, B(b).icon, B(b).name, b);
      setText(p.querySelector('small'), `Stufe ${VL.level(s, b)}`);
      const c = VL.upgradeCost(s, b), canUp = c != null && s.gold >= c;
      setText(p.querySelector('i'), badge || ''); p.classList.toggle('alert', !!badge); p.classList.toggle('canup', !badge && canUp);
    }
    lay = drawVillage(ctx, W, Hh, t, ep, items);
    // Schilder unter die Gebäude (Bildpunkte, da das Bild die Fläche füllt und beschnitten sein kann)
    for (const k of ORDER) {
      const [x, y] = spotXY(lay, k), st = plates[k].style, l = `${Math.round(x)}px`, tp = `${Math.round(Math.min(y, Hh - 50))}px`;
      if (st.left !== l) st.left = l;
      if (st.top !== tp) st.top = tp;
    }
    const cur = VL.epochDef(s), next = VL.nextEpoch(s), ready = VL.canAdvance(s);
    setText(epochPlate.querySelector('b'), `${cur.icon} ${cur.name}`);
    setText(epochPlate.querySelector('small'), ready ? `bereit für die ${next.name}!` : '');
    setText(epochPlate.querySelector('i'), ''); epochPlate.classList.toggle('canup', ready);
  }
  function tab() {
    if (!view) return [sceneEl];
    const s = getState(), cur = VL.epochDef(s);
    const title = view === 'epoch' ? `${cur.icon} ${cur.name}` : view.startsWith('plot') ? '🏗️ Bauplatz' : `${B(view).icon} ${B(view).name}`;
    return [h('div', { class: 'vl-top' }, h('button', { class: 'btn btn-secondary vl-back', onClick: back }, `‹ ${cur.name}`), h('b', {}, title)),
      banner, CARDS[view]()];
  }

  return { tab, collect, draw, openBuilding, reset: () => { view = null; }, isScene: () => !view, sceneEl };
}
