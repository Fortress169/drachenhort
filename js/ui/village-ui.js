// Dorf-Tab: Schatztruhe, Taverne (Missionen, Söldner), Tempel, Kräuterhütte. Logik in game/village.js.
import { TAC_VILLAGE as V, TAC_SUPPLIES, TAC_RECRUIT, TAC_EPOCHS, TAC_SPECIAL as SP, TAC_AREAS, TAC_ITEMS } from '../config/tactics.js';
import { ENEMIES } from '../config/content.js';
import { HEROES } from '../config/content.js';
import * as VL from '../game/village.js';
import { ART_ICONS, ART_BACKS } from '../config/art.js';
import { ico, icoOr, hasIco, itemIco, supIco } from './ico.js';
import { slotIco } from './item-card.js';
import { gemIco, openGem } from './gem-ui.js';
import * as GM from '../game/gems.js';
import { statText } from '../game/items.js';
import { TAC_GEMS, TAC_SETS, TAC_RESEARCH, TAC_RUNES } from '../config/tactics.js';
import { ELEMENTS } from '../config/content.js';
import * as FG from '../game/forge.js';
import * as TV from '../game/tavern.js';
import { artThumb } from './art.js';
import { TAC_TAVERN, TAC_CHEST } from '../config/tactics.js';
import * as RS from '../game/research.js';
import * as WD from '../game/world.js';
import { levelRange } from '../game/items.js';
import { itemCard } from './item-card.js';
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
    const k1 = 1 + V.chest.step * VL.level(s, 'truhe'), k0 = 1 + V.chest.step * (VL.level(s, 'truhe') - 1), lvT = VL.level(s, 'truhe');
    return building('truhe', [
      h('div', { class: 'chest-row' },
        h('div', { class: 'chest-fill' }, h('i', { style: `width:${Math.round(100 * c.hours / cap)}%` })),
        h('small', {}, c.full ? `Voll! (${cap} Std.)` : `${num(c.hours)} / ${cap} Std.`)),
      h('p', { class: 'chest-loot' }, ico('gold', 'in-text'), ` ${c.gold} Gold · `, ico('erfahrung', 'in-text'), ` ${c.xp} EP · `, ico('kraeuter', 'in-text'), ` ${c.herbs} Kräuter`),
      h('p', { class: 'muted small' }, `Je Stunde: ${num(r.gold)} Gold, ${num(r.xp)} EP, ${num(r.herbs)} Kräuter${VL.chestGemEvery(s) ? ` · alle ${VL.chestGemEvery(s)} Std. ein Edelstein` : ''}`),
      h('button', { class: 'btn btn-primary', disabled: !c.gold && !c.xp && !c.herbs, onClick: () => collect() }, 'Abholen'),
      giftRow(s),
    ], [`+${Math.round((k1 / k0 - 1) * 100)} % Ertrag, +${V.chest.capPerLevel} Std. Platz`,
      TAC_CHEST.gemEvery[lvT + 1] ? (TAC_CHEST.gemEvery[lvT] ? `alle ${TAC_CHEST.gemEvery[lvT + 1]} Std. ein Edelstein` : 'Edelsteine') : '',
      (TAC_CHEST.gift.epic[lvT + 1] || 0) > (TAC_CHEST.gift.epic[lvT] || 0) ? 'bessere Geschenke' : ''].filter(Boolean).join(', '));
  }
  function giftRow(s) {
    const ready = VL.giftReady(s), ep = TAC_CHEST.gift.epic[VL.level(s, 'truhe')] || 0;
    return h('div', { class: 'gift-row' + (ready ? ' ready' : '') }, h('span', { class: 'gift-ico' }, ico('tagesgeschenk')),
      h('div', {}, h('b', {}, 'Tagesgeschenk'), h('small', {}, ready ? `Ein Teil für die Gruppe${ep ? `, ${Math.round(ep * 100)} % episch` : ''}` : 'Morgen gibt es das nächste.')),
      h('button', { class: 'btn ' + (ready ? 'btn-primary' : 'btn-secondary') + ' mis-btn', disabled: !ready, onClick: () => openGift() }, ready ? 'Öffnen' : 'geöffnet'));
  }
  function openGift() {
    const s = getState(), r = VL.openGift(s);
    if (!r) return;
    persist();
    openModal({ title: 'Tagesgeschenk', body: h('div', {}, itemCard(s, r.item), r.herbs ? h('p', { class: 'center' }, ico('kraeuter', 'in-text'), ` +${r.herbs} Kräuter`) : null),
      buttons: [{ label: 'Prima', primary: true, onClick: () => rerender() }] });
    rerender();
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
        ...Object.entries(res.gems || {}).map(([k, n]) => h('p', { class: 'center' }, gemIco(k), ` ${n > 1 ? n + ' × ' : ''}${GM.gemName(k)}`)),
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
      const away = m.active.find((a) => a.who === x.id) || TV.expeditions(s).find((e) => e.crew.includes(x.id));
      return mercCard(x, h('div', { class: 'mc-foot' },
        h('div', { class: 'mc-xp', title: 'Erfahrung' }, h('i', { style: `width:${Math.round(p * 100)}%` })),
        h('small', { class: 'muted' }, maxed ? (x.level >= MR.maxLevel ? 'Höchststufe' : `max. Stufe ${cap} (Taverne)`) : `${Math.floor(x.xp || 0)}/${VL.mercNeed(x.level)} Std. bis Stufe ${x.level + 1}`),
        away ? h('span', { class: 'mc-away' }, VL.missionDone(away, now) ? [ico('erledigt', 'in-text'), ' zurück!'] : [ico('unterwegs', 'in-text'), ` unterwegs · ${fmtTime(away.end - now)}`])
          : h('button', { class: 'btn btn-secondary mc-btn', onClick: () => dismiss(x) }, 'Entlassen')), away ? 'away' : '');
    });
    const freeN = mmax - mercs.length;
    if (freeN > 0) mine.push(h('button', { class: 'merc-card empty', onClick: () => document.querySelector('.tav-market')?.scrollIntoView({ behavior: 'smooth' }) }, h('span', { class: 'mc-pic' }, '＋'), h('b', {}, freeN > 1 ? `${freeN} freie Plätze` : 'Freier Platz'), h('small', {}, 'Zum Markt')));
    const market = VL.mercMarket(s).map((o) => {
      const c = VL.mercCost(o.level);
      return mercCard(o, h('div', { class: 'mc-foot' },
        h('button', { class: 'btn btn-primary mc-btn', disabled: mercs.length >= mmax || s.gold < c, onClick: () => { if (VL.hireMerc(s, o.id)) { toast(`${o.name} arbeitet jetzt für dich.`); done(); } } },
          mercs.length >= mmax ? 'Kein Platz' : h('span', {}, h('span', { class: 'coin' }), ` ${c}`))));
    });
    const recruits = heroOffers(s), readyN = m.active.filter((a) => VL.missionDone(a, now)).length + TV.expeditionsReady(s, now);
    TV.bounties(s, now);
    const tabs = [['mis', 'Aufträge', readyN > 0], ['kopf', 'Kopfgeld', TV.bountiesReady(s) > 0]];
    if (TV.traderOpen(s)) tabs.push(['handel', 'Händler', false]);
    tabs.push(['mine', 'Söldner', !!recruits && Object.keys(TAC_RECRUIT).some((id) => !H.owned(s, id) && H.recruitInfo(s, id).ok)]);
    if (!tabs.some((x) => x[0] === tavTab)) tavTab = 'mis';
    const seg = h('div', { class: 'seg tav-seg' }, tabs.map(([k, label, dot]) => h('button', { class: (tavTab === k ? 'active' : '') + (dot ? ' badge' : ''), onClick: () => { tavTab = k; rerender(); } }, label)));
    const pages = {
      mis: [
        h('p', { class: 'sub' }, `Unterwegs (${m.active.length}/${slots})`),
        active.length ? h('div', { class: 'mis-list' }, active) : h('p', { class: 'muted small' }, 'Niemand ist unterwegs.'),
        h('p', { class: 'sub' }, 'Aushang'),
        h('div', { class: 'mis-list' }, offers),
        !free.length ? h('p', { class: 'muted small' }, 'Losschicken kann man Söldner und Helden außerhalb der Gruppe.') : null,
        ...expeditionPage(s, now)],
      kopf: bountyPage(s),
      handel: traderPage(s),
      mine: [recruits ? h('p', { class: 'sub' }, 'Neue Helden') : null, recruits,
        h('p', { class: 'sub' }, `Deine Söldner (${mercs.length}/${mmax})`), h('div', { class: 'merc-grid' }, mine),
        !mmax ? h('p', { class: 'muted small' }, 'Baue die Taverne aus, um Söldner anzuwerben.') : null,
        h('p', { class: 'sub tav-market' }, 'Heute in der Taverne'),
        market.length ? h('div', { class: 'merc-grid' }, market) : h('p', { class: 'muted small' }, 'Heute kommt niemand mehr. Morgen gibt es neue Gesichter.'),
        h('button', { class: 'btn btn-secondary tav-reroll', disabled: s.gold < MR.reroll, onClick: () => { if (VL.rerollMarket(s)) done(); } }, icoOr('neue-gesichter', '🔄', 'in-text'), ` Neue Gesichter · ${MR.reroll} Gold`),
        h('p', { class: 'muted small' }, `Söldner lernen auf Missionen dazu – bis Stufe ${cap} (Taverne Stufe ${VL.level(s, 'taverne')}).`)],
    };
    const nextL = VL.level(s, 'taverne') + 1, TT = TAC_TAVERN;
    const gains = [nextL === TT.trader.from ? 'Wanderhändler' : '', nextL === TT.expedition.from ? 'Expeditionen' : '',
      TT.expedition.slots[nextL] > (TT.expedition.slots[nextL - 1] || 0) && nextL !== TT.expedition.from ? '+1 Expedition' : '',
      TT.bounty.count[nextL] > TT.bounty.count[nextL - 1] ? '+1 Steckbrief' : '', '+6 % Ertrag',
      V.mission.slots[nextL] > slots ? '+1 Mission gleichzeitig' : '', MR.max[nextL] > mmax ? '+1 Söldner-Platz' : ''].filter(Boolean);
    return building('taverne', [seg, ...pages[tavTab]], gains.join(', '));
  }
  // ---------- Kopfgeld-Brett ----------
  const foeThumb = (k, size = 56) => artThumb(k, 'ruhe', size) || ico('steckbrief');
  function extraIco(b, r) {
    if (r.ore) return [ico('erz', 'in-text'), ` ${r.ore}`];
    if (r.herbs) return [ico('kraeuter', 'in-text'), ` ${r.herbs}`];
    if (r.gem) return [ico('gem-rubin-1', 'in-text'), ' Edelstein'];
    if (r.rune) return [ico('verzaubern', 'in-text'), ' Rune'];
    if (r.seal) return [ico('siegel-' + r.seal, 'in-text'), ' Siegel'];
    return [];
  }
  function bountyPage(s) {
    const list = TV.bounties(s);
    if (!list.length) return [h('p', { class: 'muted small' }, 'Das Brett ist leer.')];
    const cards = list.map((b) => {
      const T = TV.bountyText(b), r = TV.bountyReward(s, b), ready = TV.bountyDone(b) && !b.claimed;
      const pic = b.kind === 'kill' ? foeThumb(b.foe) : b.kind === 'boss' ? foeThumb(TAC_AREAS[b.area].boss[0]) : ico('elite');
      return h('div', { class: 'bounty' + (b.claimed ? ' claimed' : ready ? ' ready' : '') + (b.kind === 'boss' ? ' boss' : '') },
        h('span', { class: 'bounty-pic' }, pic),
        h('div', { class: 'bounty-txt' },
          h('small', { class: 'bounty-tag' }, b.kind === 'boss' ? 'Gesucht: Boss' : b.kind === 'elite' ? 'Gesucht: Elite' : 'Gesucht'),
          h('b', {}, T.title), h('small', {}, AREA_ICO(b.area), ` ${T.sub}`),
          h('div', { class: 'bounty-bar' }, h('i', { style: `width:${Math.round(100 * b.have / b.n)}%` }), h('span', {}, `${b.have}/${b.n}`)),
          h('span', { class: 'bounty-rw' }, h('span', { class: 'coin' }), ` ${r.gold}  `, ...extraIco(b, r))),
        b.claimed ? h('span', { class: 'bounty-stamp' }, ico('kopfgeld-erfuellt'))
          : h('button', { class: 'btn ' + (ready ? 'btn-primary' : 'btn-secondary') + ' mis-btn', disabled: !ready, onClick: () => claimBounty(b) }, ready ? 'Einlösen' : 'offen'));
    });
    return [h('div', { class: 'bounty-list' }, cards), h('p', { class: 'muted small' }, 'Zählt in jedem Lauf, auch im Auto-Kampf. Morgen hängen neue Steckbriefe.')];
  }
  function claimBounty(b) {
    const s = getState(), r = TV.claimBounty(s, b.id);
    if (!r) return;
    const parts = [`+${r.gold} Gold`, r.ore ? `+${r.ore} Erz` : '', r.herbs ? `+${r.herbs} Kräuter` : '', r.gem ? GM.gemName(r.gem) : '',
      r.rune ? `Rune (${ELEMENTS[r.rune]?.name || r.rune})` : '', r.seal ? `Siegel ${TAC_AREAS[r.seal].name}` : ''].filter(Boolean);
    toast('Kopfgeld eingelöst: ' + parts.join(', '), { duration: 3200 });
    done();
  }

  // ---------- Wanderhändler ----------
  function offerView(s, o) {
    let pic, title, sub;
    if (o.k === 'item') { pic = itemIco(o.item, slotIco(o.item.slot)); title = o.item.name; sub = `${TAC_ITEMS.rarities[o.item.rarity].name} · Stufe ${o.item.level}`; }
    if (o.k === 'gem') { pic = gemIco(o.gem); title = GM.gemName(o.gem); sub = 'Edelstein für Sockel'; }
    if (o.k === 'rune') { pic = ico('rune-' + o.el); title = `Rune: ${ELEMENTS[o.el]?.name || o.el}`; sub = 'zum Verzaubern im Turm'; }
    if (o.k === 'ore') { pic = ico('erz'); title = `${o.n} Erz`; sub = 'für die Schmiede'; }
    if (o.k === 'supply') { const d = TAC_SUPPLIES[o.sup]; pic = icoOr(supIco(o.sup), d.icon); title = `${o.n} × ${d.name}`; sub = d.desc; }
    return { pic, title, sub };
  }
  function traderPage(s) {
    const offers = TV.trader(s);
    return [h('p', { class: 'small' }, ico('haendler', 'in-text'), ' Ein Wanderhändler hat heute seine Waren ausgebreitet. Morgen bringt er neue.'),
      h('div', { class: 'mis-list' }, offers.map((o) => {
        const v = offerView(s, o), r = o.k === 'item' ? ' r' + o.item.rarity : '';
        return h('div', { class: 'mis-row offer trade' + r + (o.sold ? ' sold' : ''), style: o.k === 'item' ? `--rc:${TAC_ITEMS.rarities[o.item.rarity].color}` : '' },
          h('button', { class: 'mis-ico trade-pic', onClick: () => o.k === 'item' && openModal({ title: 'Ware ansehen', body: itemCard(s, o.item), buttons: [{ label: 'Zurück' }] }) }, v.pic),
          h('div', {}, h('b', {}, v.title), h('small', {}, v.sub)),
          o.sold ? h('span', { class: 'trade-sold' }, 'verkauft')
            : h('button', { class: 'btn btn-primary mis-btn', disabled: s.gold < o.price, onClick: () => buyOffer(o) }, h('span', {}, h('span', { class: 'coin' }), ` ${o.price}`)));
      }))];
  }
  function buyOffer(o) {
    const s = getState(), r = TV.buy(s, o.id);
    if (!r) return;
    if (r.item) { persist(); showNew(r.item, 'Gekauft!'); }
    else toast(`Gekauft: ${offerView(s, o).title}`);
    done();
  }

  // ---------- Expeditionen ----------
  let expArea = null;
  function expeditionPage(s, now) {
    if (!TV.expeditionOpen(s)) return [h('p', { class: 'sub' }, 'Expeditionen'), h('p', { class: 'muted small' }, `Ab Taverne Stufe ${TAC_TAVERN.expedition.from}: zwei Leute ziehen ${TAC_TAVERN.expedition.hours} Std. los und bringen Erz, Edelsteine und mehr.`)];
    const list = TV.expeditions(s), slots = TV.expeditionSlots(s), areas = TV.expeditionAreas(s);
    const rows = list.map((x) => {
      const ready = TV.expeditionDone(x, now);
      return h('div', { class: 'mis-row exp' + (ready ? ' ready' : '') }, h('span', { class: 'exp-crew' }, x.crew.map((w) => whoPic(s, w))),
        h('div', {}, h('b', {}, `Expedition: ${TAC_AREAS[x.area].name}`), h('small', {}, `${x.crew.map((w) => whoName(s, w)).join(' & ')} · ${ready ? 'zurück!' : 'noch ' + fmtTime(x.end - now)}`)),
        ready ? h('button', { class: 'btn btn-primary mis-btn', onClick: () => collectExp(x.id) }, 'Abholen')
          : h('div', { class: 'mis-bar' }, h('i', { style: `width:${Math.round(100 * (now - x.start) / (x.end - x.start))}%` })));
    });
    const out = [h('p', { class: 'sub' }, `Expeditionen (${list.length}/${slots})`)];
    if (rows.length) out.push(h('div', { class: 'mis-list' }, rows));
    if (list.length < slots) {
      if (!areas.length) out.push(h('p', { class: 'muted small' }, 'Erst wenn ein Boss besiegt ist, kann man sein Gebiet erkunden.'));
      else out.push(h('button', { class: 'mis-row offer exp-new', onClick: () => planExpedition() }, h('span', { class: 'mis-ico' }, ico('expedition')),
        h('div', {}, h('b', {}, 'Expedition ausrüsten'), h('small', {}, `2 Leute · ${TAC_TAVERN.expedition.hours} Std. · Erz, Edelsteine, Runen, Siegel`)), h('span', { class: 'exp-go' }, '›')));
    }
    return out;
  }
  function planExpedition() {
    const s = getState(), areas = TV.expeditionAreas(s);
    if (!areas.includes(expArea)) expArea = areas[areas.length - 1];
    let crew = [];
    const body = h('div', { class: 'exp-plan' });
    const m = openModal({ title: 'Expedition', body, buttons: [{ label: 'Abbrechen' }] });
    const paint = () => {
      const need = TV.expeditionNeed(expArea), pv = TV.expeditionPreview(s, expArea);
      const free = VL.freeWorkers(s).map((w) => ({ w, ok: VL.workerLevel(s, w) >= need })).sort((a, b) => b.ok - a.ok || VL.workerLevel(s, b.w) - VL.workerLevel(s, a.w));
      const loot = [[ico('gold', 'in-text'), ` ~${pv.gold}`], pv.ore ? [ico('erz', 'in-text'), ' Erz'] : null, [ico('gem-smaragd-1', 'in-text'), ` ${pv.gems[0]}–${pv.gems[1]} Steine`],
        pv.rune ? [ico('verzaubern', 'in-text'), ` ${Math.round(pv.rune * 100)} % Rune`] : null, pv.seal ? [ico('siegel-' + expArea, 'in-text'), ` ${Math.round(pv.seal * 100)} % Siegel`] : null,
        pv.material ? [ico('glutschuppe', 'in-text'), ` ${Math.round(pv.material * 100)} % Glutschuppe`] : null].filter(Boolean);
      const ok = TV.canExpedition(s, expArea, crew);
      body.replaceChildren(
        h('p', { class: 'sub' }, 'Wohin?'),
        h('div', { class: 'fpick' }, areas.map((a) => h('button', { class: 'pick-chip' + (a === expArea ? ' on' : ''), onClick: () => { expArea = a; crew = crew.filter((w) => VL.workerLevel(s, w) >= TV.expeditionNeed(a)); paint(); } }, AREA_ICO(a), ` ${TAC_AREAS[a].name}`))),
        h('p', { class: 'exp-loot' }, ...loot.map((x) => h('span', {}, ...x))),
        h('p', { class: 'sub' }, `Wer geht mit? (${crew.length}/2${need > 1 ? ` · ab Stufe ${need}` : ''})`),
        free.length ? h('div', { class: 'rank-pick' }, free.map(({ w, ok: can }) => {
          const on = crew.includes(w), t = VL.talentOf(s, w);
          return h('button', { class: 'btn btn-secondary who-btn' + (on ? ' sel' : ''), disabled: !can, onClick: () => { crew = on ? crew.filter((x) => x !== w) : [...crew, w].slice(-2); paint(); } },
            whoPic(s, w), h('span', {}, h('b', {}, `${whoName(s, w)} · Stufe ${VL.workerLevel(s, w)}`), h('small', {}, can ? (t ? t.name : 'Held') : `braucht Stufe ${need}`)));
        })) : h('p', { class: 'muted small' }, 'Niemand ist frei. Mitgehen können Söldner und Helden außerhalb der Gruppe.'),
        h('button', { class: 'btn btn-primary exp-start', disabled: !ok, onClick: () => { if (TV.startExpedition(s, expArea, crew)) { m.close(); toast('Die Expedition bricht auf!'); done(); } } },
          ico('expedition', 'in-btn'), ` Aufbrechen · ${num(TV.expeditionHours(s, crew.length ? crew : []))} Std.`));
    };
    paint();
  }
  function collectExp(id) {
    const s = getState(), r = TV.collectExpedition(s, id);
    if (!r) return;
    const tiles = [[ico('gold'), `+${r.gold} Gold`], r.ore ? [ico('erz'), `+${r.ore} Erz`] : null,
      ...Object.entries(r.gems).map(([k, n]) => [gemIco(k), `${n > 1 ? n + ' × ' : ''}${GM.gemName(k)}`]),
      r.rune ? [ico('rune-' + r.rune), `Rune: ${ELEMENTS[r.rune]?.name || r.rune}`] : null, r.seal ? [ico('siegel-' + r.seal), 'Siegel'] : null,
      r.material ? [ico('glutschuppe'), 'Glutschuppe!'] : null].filter(Boolean);
    openModal({ title: 'Expedition zurück', body: h('div', {}, h('p', { class: 'center small' }, TAC_AREAS[r.area].name),
      h('div', { class: 'exp-tiles' }, tiles.map(([p, txt]) => h('div', { class: 'exp-tile' }, p, h('small', {}, txt)))),
      ...(r.ups || []).map((u) => h('p', { class: 'center tac-up' }, ico('aufsteigen', 'in-text'), ` ${whoName(s, u.who)} ist jetzt Stufe ${u.level}!`))),
      buttons: [{ label: 'Prima', primary: true }] });
    done();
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
  let templeTab = 'segen';
  function temple() {
    const s = getState(), inj = H.roster(s).filter((id) => H.injured(s, id)), freeOk = VL.freeHealReady(s);
    const tabs = [['segen', 'Segen', false], ['heil', 'Heilen', inj.length > 0]];
    const heal = [
      h('p', { class: 'small' }, `Angeschlagen heißt: ${VL.injuryHours(s)} Std. lang mit weniger LP in den Lauf. ${freeOk ? 'Heute ist eine Heilung kostenlos.' : 'Die kostenlose Heilung für heute ist verbraucht.'}`),
      inj.length ? h('div', { class: 'mis-list' }, inj.map((id) => h('div', { class: 'mis-row' }, avatar(id, 30),
        h('div', {}, h('b', {}, HEROES[id].name), h('small', {}, `noch ${fmtTime(s.heroes[id].injuredUntil - Date.now())}`)),
        h('button', { class: 'btn btn-primary mis-btn', disabled: !freeOk && s.gold < VL.templeHealCost(s, id), onClick: () => { if (VL.templeHeal(s, id)) { toast(`${HEROES[id].name} ist wieder fit.`); done(); } } },
          freeOk ? 'Heilen · frei' : `Heilen · ${VL.templeHealCost(s, id)} G`)))) : h('p', { class: 'muted small' }, 'Alle sind fit.')];
    const area = s.progress.area || 1, cur = VL.chosenBlessing(s);
    const bless = [
      h('p', { class: 'small' }, 'Ein Segen hilft einen ganzen Lauf lang. Er wird beim Start bezahlt und bleibt gewählt, bis du ihn änderst.'),
      h('div', { class: 'mis-list' }, Object.entries(V.blessings).map(([k, b]) => {
        const open = VL.blessingOpen(s, k), on = cur === k;
        return h('div', { class: 'mis-row bless' + (on ? ' on' : '') + (open ? '' : ' locked') }, h('span', { class: 'mis-ico' }, ico('segen-' + k)),
          h('div', {}, h('b', {}, b.name), h('small', {}, open ? `${b.text} · ${VL.blessingCost(k, area)} Gold` : `${b.text} · ab Stufe ${b.lvl}`)),
          open ? h('button', { class: 'btn ' + (on ? 'btn-primary' : 'btn-secondary') + ' mis-btn', onClick: () => { VL.chooseBlessing(getState(), on ? null : k); done(); } }, on ? 'Gewählt' : 'Wählen')
            : h('span', { class: 'bless-lock' }, ico('gesperrt', 'in-text')));
      })),
    ];
    const lv = VL.level(s, 'tempel'), nextB = Object.values(V.blessings).find((b) => b.lvl === lv + 1);
    return building('tempel', [segOf(templeTab, tabs, (k) => { templeTab = k; }), ...(templeTab === 'segen' ? bless : heal)],
      `${nextB ? nextB.name + ', ' : ''}−${num(V.temple.injuryCut)} Std. Verletzung, −${Math.round(V.temple.costCut * 100)} % Heilkosten`);
  }

  // ---------- Kräuterhütte ----------
  function herbs() {
    const s = getState(), lvl = VL.level(s, 'kraeuter');
    const nextR = Object.entries(TAC_SUPPLIES).filter(([, d]) => d.lvl === lvl + 1).map(([, d]) => d.name);
    return building('kraeuter', [
      h('p', { class: 'small' }, ico('kraeuter', 'in-text'), ` ${s.herbs} Kräuter. Gebraute Vorräte kommen ins Lager, daraus wird der Rucksack gepackt.`),
      h('div', { class: 'mis-list' }, Object.keys(V.recipes).map((k) => {
        const d = TAC_SUPPLIES[k], c = VL.recipeCost(s, k), open = VL.recipeOpen(s, k), ok = open && s.herbs >= c.herbs && s.gold >= c.gold;
        return h('div', { class: 'mis-row' + (open ? '' : ' locked') }, h('span', { class: 'mis-ico' }, icoOr(supIco(k), d.icon)),
          h('div', {}, h('b', {}, `${d.name}${open ? ` · im Lager ${s.stock[k] || 0}` : ''}`), h('small', {}, d.desc)),
          open ? h('button', { class: 'btn ' + (ok ? 'btn-primary' : 'btn-secondary') + ' mis-btn', disabled: !ok, onClick: () => { if (VL.brew(s, k)) { toast(`+1 ${d.name}`); done(); } } },
            h('span', {}, ico('kraeuter', 'in-btn'), `${c.herbs}`, c.gold ? h('span', {}, ' ', h('span', { class: 'coin' }), `${c.gold}`) : null))
            : h('span', { class: 'bless-lock' }, ico('gesperrt', 'in-text'), h('small', {}, ` Stufe ${d.lvl}`)));
      })),
    ], [nextR.length ? `Neues Rezept: ${nextR.join(', ')}` : '', V.herbCut[lvl + 1] > V.herbCut[lvl] ? 'alles 1 Kraut günstiger' : ''].filter(Boolean).join(', ') || 'günstigere Rezepte');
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
  // Reiter innerhalb eines Gebäudes
  const segOf = (cur, tabs, set) => h('div', { class: 'seg tav-seg' }, tabs.map(([k, label, dot]) => h('button', { class: (cur === k ? 'active' : '') + (dot ? ' badge' : ''), onClick: () => { set(k); rerender(); } }, label)));
  const chip = (on, label, onClick, extra = {}) => h('button', { class: 'pick-chip' + (on ? ' on' : ''), onClick, ...extra }, label);
  let forgeTab = 'werk', fRar = 2, fArea = 0, fSlot = 'waffe', fHero = null;
  function forgeCard() {
    const s = getState();
    const tabs = [['werk', 'Werkstatt'], ['up', 'Verbessern'], ['stein', 'Edelsteine']];
    const pages = { werk: () => workshop(s), up: () => upgradeList(s), stein: () => [gemForge(s)] };
    const lv = VL.level(s, 'schmiede');
    const note = lv === 1 ? `bis +${SP.forge.maxPlus[2]} je Teil, epische Teile und Set-Teile schmieden` : `bis +${SP.forge.maxPlus[3]} je Teil, geschmiedete Teile mit Sockel`;
    return building('schmiede', [segOf(forgeTab, tabs, (k) => { forgeTab = k; }), ...pages[forgeTab]()], note);
  }
  const resRow = (items) => h('div', { class: 'res-row' }, items.filter(Boolean).map(([icon, n, label]) => h('span', { class: 'res-chip' }, ico(icon, 'res-ico'), h('b', {}, String(n)), label ? h('small', {}, label) : null)));
  function workshop(s) {
    const lv = VL.level(s, 'schmiede'), maxR = FG.maxRarity(s), R = TAC_ITEMS.rarities;
    const areas = WD.AREA_IDS.filter((a) => a === 1 || WD.cleared(s, a - 1) > 0 || WD.cleared(s, a) > 0);
    if (!areas.includes(fArea)) fArea = areas[areas.length - 1];
    if (fRar > maxR) fRar = maxR;
    const roster = H.roster(s); if (!roster.includes(fHero)) fHero = roster[0];
    const cost = FG.craftCost(fRar, fArea), ok = FG.canCraft(s, fRar, fArea);
    const sealAreas = WD.AREA_IDS.filter((a) => TAC_SETS[a] && (FG.seals(s, a) > 0 || WD.cleared(s, a) > 0));
    const junk = H.sellable(s), junkOre = junk.reduce((n, it) => n + FG.oreOf(it), 0);
    const bag = s.items.filter((it) => FG.canSalvage(s, it)).sort((a, b) => a.rarity - b.rarity || (a.tier || 1) - (b.tier || 1));
    return [
      resRow([['erz', s.ore || 0, 'Erz'], ...sealAreas.map((a) => [`siegel-${a}`, FG.seals(s, a), null])]),
      // Schmieden
      h('h3', { class: 'bld-h3' }, ico('schmieden', 'h3-ico'), ' Schmieden'),
      h('div', { class: 'fpick' }, [1, 2, 3].map((r) => chip(fRar === r, h('span', { class: 'rar-' + r }, R[r].name), () => { fRar = r; rerender(); }, { disabled: r > maxR }))),
      r_lock(maxR < 3, 'Episch ab Schmiede Stufe 2'),
      h('div', { class: 'fpick' }, areas.map((a) => chip(fArea === a, ico('g-' + a, 'pick-ico'), () => { fArea = a; rerender(); }, { title: TAC_AREAS[a].name }))),
      h('div', { class: 'fpick' }, TAC_ITEMS.slotOrder.map((sl) => chip(fSlot === sl, slotIco(sl, 'pick-ico'), () => { fSlot = sl; rerender(); }))),
      fSlot === 'waffe' ? h('div', { class: 'fpick' }, roster.map((id) => chip(fHero === id, avatar(id, 30), () => { fHero = id; rerender(); }))) : null,
      h('p', { class: 'muted small' }, `${R[fRar].name}: ${fSlot === 'waffe' ? `Waffe für ${HEROES[fHero].name}` : TAC_ITEMS.slots[fSlot].name} · ${TAC_AREAS[fArea].name} (Stufe ${levelRange(fArea).join('–')})`),
      h('button', { class: 'btn btn-primary', disabled: !ok, onClick: () => {
        const it = FG.craft(getState(), { rarity: fRar, area: fArea, slot: fSlot, hero: fSlot === 'waffe' ? fHero : undefined });
        if (it) { persist(); showNew(it, 'Geschmiedet!'); }
      } }, h('span', {}, `Schmieden · `, ico('erz', 'in-btn'), ` ${cost.ore} · `, h('span', { class: 'coin' }), ` ${cost.gold}`)),
      // Set-Teile
      sealAreas.length ? h('h3', { class: 'bld-h3' }, ico('set-bonus', 'h3-ico'), ' Set-Teile aus Siegeln') : null,
      sealAreas.length ? h('p', { class: 'muted small' }, FG.setOpen(s) ? `Jeder Boss-Sieg bringt ein Siegel seines Gebiets. ${FG.setCost(1).seals} Siegel + ${FG.setCost(1).ore} Erz + Gold = ein Set-Teil nach Wahl.` : 'Set-Teile schmieden ab Schmiede Stufe 2. Siegel sammeln sich schon.') : null,
      sealAreas.length ? h('div', { class: 'set-list' }, sealAreas.map((a) => {
        const S = TAC_SETS[a], c = FG.setCost(a), can = FG.canCraftSet(s, a);
        return h('div', { class: 'set-card' }, h('div', { class: 'set-card-head' }, ico(`siegel-${a}`),
            h('div', {}, h('b', {}, `${S.name} · ${FG.seals(s, a)}/${c.seals} Siegel`), h('small', {}, `${TAC_AREAS[a].name} · ${c.ore} Erz · ${c.gold} Gold`))),
          h('div', { class: 'fpick' }, Object.entries(S.items).map(([sl, name]) => h('button', { class: 'btn btn-secondary set-btn', disabled: !can, onClick: () => {
            const it = FG.craftSet(getState(), a, sl); if (it) { persist(); showNew(it, 'Set-Teil geschmiedet!'); }
          } }, slotIco(sl, 'in-btn'), ` ${name}`))));
      })) : null,
      // Zerlegen
      h('h3', { class: 'bld-h3' }, ico('zerlegen', 'h3-ico'), ' Zerlegen'),
      h('p', { class: 'muted small' }, 'Teile aus der Tasche werden zu Erz. Edelsteine kommen zurück.'),
      h('button', { class: 'btn btn-secondary', disabled: !junk.length, onClick: () => {
        const n = FG.salvageMany(getState(), junk); toast(`+${n} Erz`); done();
      } }, junk.length ? h('span', {}, `Schlechtere zerlegen (${junk.length}) · +${junkOre} `, ico('erz', 'in-btn')) : 'Nichts Schlechteres in der Tasche'),
      bag.length ? h('div', { class: 'mis-list salv-list' }, bag.map((it) => h('div', { class: 'mis-row' }, h('span', { class: 'mis-ico' }, itemIco(it, slotIco(it.slot))),
        h('div', {}, h('b', { class: 'rar-' + it.rarity }, it.name), h('small', {}, `${R[it.rarity].name} · Stufe ${it.level || 1}${it.set ? ' · Set' : ''}`)),
        h('button', { class: 'btn btn-secondary mis-btn', onClick: () => salvageOne(it) }, h('span', {}, `+${FG.oreOf(it)} `, ico('erz', 'in-btn')))))) : null,
    ];
  }
  const r_lock = (on, text) => (on ? h('p', { class: 'muted small lock-note' }, ico('gesperrt', 'in-text'), ' ', text) : null);
  function salvageOne(it) {
    const go = () => { const n = FG.salvage(getState(), it.id); if (n) { toast(`${it.name} → +${n} Erz`); done(); } };
    if (it.rarity < 3) return go();
    openModal({ title: `${it.name} zerlegen?`, body: h('p', {}, `Wird zu ${FG.oreOf(it)} Erz. Das Teil ist dann weg.`), buttons: [{ label: 'Behalten' }, { label: 'Zerlegen', onClick: go }] });
  }
  function showNew(it, title) {
    openModal({ title, body: itemCard(getState(), it), buttons: [{ label: 'Prima', primary: true, onClick: () => rerender() }] });
    rerender();
  }
  function upgradeList(s) {
    const max = VL.forgeMax(s), worn = new Map();
    for (const id of H.roster(s)) for (const it of H.equipped(s, id)) if (it) worn.set(it.id, id);
    const list = [...s.items].filter((it) => worn.has(it.id) || it.rarity >= 1)
      .sort((a, b) => (worn.has(b.id) - worn.has(a.id)) || b.rarity - a.rarity);
    const R = TAC_ITEMS.rarities;
    return [
      h('p', { class: 'small' }, `Jede Verbesserung: +${Math.round(SP.forge.step * 100)} % auf alle Werte des Teils, höchstens +${max} auf dieser Stufe. Getragene Teile stehen oben.`),
      list.length ? h('div', { class: 'mis-list' }, list.map((it) => {
        const c = VL.forgeCost(it), can = VL.canForge(s, it), who = worn.get(it.id);
        return h('div', { class: 'mis-row' }, who ? avatar(who, 30) : h('span', { class: 'mis-ico' }, itemIco(it, slotIco(it.slot))),
          h('div', {}, h('b', { class: 'rar-' + it.rarity }, it.name), h('small', {}, `${R[it.rarity].name} · ${statTxt(it)}`)),
          h('button', { class: 'btn btn-primary mis-btn', disabled: !can || s.gold < c, onClick: () => { if (VL.forge(getState(), it.id)) { toast(it.name); done(); } } },
            can ? `+1 · ${c} G` : (it.plus || 0) >= SP.forge.maxPlus[SP.maxLevel] ? 'fertig' : 'Ausbau nötig'));
      })) : h('p', { class: 'muted small' }, 'Noch keine Ausrüstung da.'),
    ];
  }
  const statTxt = (it) => statText(it.stats);

  // ---------- Magierturm ----------
  let towerTab = 'forsch';
  function towerCard() {
    const s = getState(), done1 = RS.resolve(s);
    if (done1) { persist(); toast(`${TAC_RESEARCH.topics[done1].name} erforscht!`, { duration: 3000 }); }
    const a = RS.active(s);
    const tabs = [['forsch', 'Forschung', false], ['rune', 'Verzaubern', TAC_RUNES.elements.some((el) => RS.runeCount(s, el) > 0)], ['respec', 'Neu verteilen', false]];
    const pages = { forsch: () => research(s, a), rune: () => runes(s), respec: () => respecList(s) };
    const lv = VL.level(s, 'turm');
    return building('turm', [h('p', { class: 'small' }, ico('erfahrung', 'in-text'), ` +${Math.round((VL.xpBonus(s) + RS.bonus(s, 'xp')) * 100)} % Erfahrung aus Läufen und der Truhe.`),
      segOf(towerTab, tabs, (k) => { towerTab = k; }), ...pages[towerTab]()],
      `+${Math.round(((SP.tower.xp[lv + 1] || 0) - VL.xpBonus(s)) * 100)} % Erfahrung, Forschung bis Rang ${TAC_RESEARCH.maxRank[lv + 1] || ''}, stärkere Runen`);
  }
  const pct = (v) => `${Math.round(v * 100)} %`;
  function research(s, a) {
    const now = Date.now(), busy = a && now < a.end, cap = RS.maxRank(s);
    const cur = busy ? h('div', { class: 'res-active' }, ico('sanduhr', 'res-big'),
      h('div', {}, h('b', {}, `${TAC_RESEARCH.topics[a.k].name} · Rang ${RS.rank(s, a.k) + 1}`), h('small', {}, `fertig in ${fmtTime(a.end - now)}`),
        h('div', { class: 'mis-bar' }, h('i', { style: `width:${Math.round(100 * (now - a.start) / (a.end - a.start))}%` }))),
      h('button', { class: 'btn btn-secondary mis-btn', onClick: () => openModal({ title: 'Forschung abbrechen?', body: h('p', {}, 'Das Gold bekommst du zurück, die Zeit ist verloren.'),
        buttons: [{ label: 'Weiterforschen' }, { label: 'Abbrechen', onClick: () => { RS.cancel(getState()); done(); } }] }) }, 'Abbrechen'))
      : h('p', { class: 'muted small' }, 'Immer nur eine Forschung zur Zeit. Sie läuft weiter, auch wenn das Spiel zu ist.');
    return [cur, h('div', { class: 'mis-list' }, Object.entries(TAC_RESEARCH.topics).map(([k, T]) => {
      const r = RS.rank(s, k), next = r + 1, full = r >= RS.topicMax(), locked = !full && next > cap;
      const txt = T.text.replace('{v}', pct(T.v * r)), nxt = T.text.replace('{v}', pct(T.v * next));
      return h('div', { class: 'mis-row research' + (a?.k === k && busy ? ' busy' : '') }, h('span', { class: 'mis-ico' }, icoOr(T.ico, '')),
        h('div', {}, h('b', {}, `${T.name} · Rang ${r}/${RS.topicMax()}`), h('small', {}, r ? txt : nxt.replace(/^\+/, 'Rang 1: +'))),
        full ? h('span', { class: 'res-done' }, ico('forschung-fertig', 'in-text'))
          : h('button', { class: 'btn btn-primary mis-btn', disabled: busy || locked || s.gold < RS.cost(next), onClick: () => { if (RS.start(getState(), k)) { toast(`${T.name} wird erforscht`); done(); } } },
            locked ? `Turm Stufe ${TAC_RESEARCH.maxRank.findIndex((m) => m >= next)}` : h('span', {}, h('b', {}, `${RS.cost(next)} G`), h('small', {}, ` · ${RS.hours(next)} Std.`))));
    }))];
  }
  function runes(s) {
    const worn = new Map();
    for (const id of H.roster(s)) { const w = H.equipped(s, id)[0]; if (w) worn.set(w.id, id); }
    const weapons = s.items.filter((it) => it.slot === 'waffe' && (worn.has(it.id) || it.rarity >= 2)).sort((a, b) => worn.has(b.id) - worn.has(a.id) || b.rarity - a.rarity);
    return [
      resRow(TAC_RUNES.elements.map((el) => [`rune-${el}`, RS.runeCount(s, el), null])),
      h('p', { class: 'muted small' }, `Runen findet ihr selten bei Elite-Gegnern und Bossen. Eine Rune gibt der Waffe +${pct(RS.runePower(s))} Schaden im Element – gegen anfällige Gegner mehr. Eine neue Rune ersetzt die alte.`),
      weapons.length ? h('div', { class: 'mis-list' }, weapons.map((it) => {
        const who = worn.get(it.id);
        return h('div', { class: 'mis-row' }, who ? avatar(who, 30) : h('span', { class: 'mis-ico' }, itemIco(it, slotIco('waffe'))),
          h('div', {}, h('b', { class: 'rar-' + it.rarity }, it.name), it.rune ? h('small', {}, icoOr('rune-' + it.rune.el, '', 'in-text'), ` ${ELEMENTS[it.rune.el].name} +${pct(it.rune.v)}`) : h('small', { class: 'muted' }, 'nicht verzaubert')),
          h('button', { class: 'btn btn-secondary mis-btn', disabled: !TAC_RUNES.elements.some((el) => RS.runeCount(s, el) > 0), onClick: () => pickRune(it) }, h('span', {}, ico('verzaubern', 'in-btn'), ' Verzaubern')));
      })) : h('p', { class: 'muted small' }, 'Noch keine Waffe da.'),
    ];
  }
  function pickRune(it) {
    const s = getState(), c = RS.enchantCost(it);
    const m = openModal({ title: `${it.name} verzaubern`,
      body: h('div', {}, h('p', { class: 'small' }, `Kostet 1 Rune + ${c} Gold.${it.rune ? ` Die ${ELEMENTS[it.rune.el].name}-Rune wird ersetzt.` : ''}`),
        h('div', { class: 'rank-pick' }, TAC_RUNES.elements.map((el) => h('button', { class: 'btn btn-secondary who-btn', disabled: !RS.canEnchant(s, it, el), onClick: () => {
          if (RS.enchant(getState(), it.id, el)) { m.close(); toast(`${it.name}: ${ELEMENTS[el].name}-Rune`); done(); }
        } }, ico('rune-' + el, 'face'), h('span', {}, h('b', {}, `${ELEMENTS[el].name} · ${RS.runeCount(s, el)} da`), h('small', {}, ELEM_HINT[el])))))),
      buttons: [{ label: 'Abbrechen' }] });
  }
  const ELEM_HINT = { feuer: 'stark gegen Natur, Frost und Untote', eis: 'stark gegen Feuerwesen', blitz: 'stark gegen Gepanzerte', licht: 'stark gegen Untote', schatten: 'stark gegen Humanoide' };
  function respecList(s) {
    const c = VL.respecCost(s);
    return [h('p', { class: 'muted small' }, `Alle Ränge eines Helden zurück auf 1, die Punkte bekommt er zurück. ${c ? `Kostet ${c} Gold (ab Stufe 2 kostenlos).` : 'Kostenlos.'}`),
      h('div', { class: 'mis-list' }, H.roster(s).map((id) => {
        const n = VL.spentPoints(s, id);
        return h('div', { class: 'mis-row' }, avatar(id, 30), h('div', {}, h('b', {}, HEROES[id].name), h('small', {}, n ? `${n} Punkte verteilt` : 'nichts verteilt')),
          h('button', { class: 'btn btn-secondary mis-btn', disabled: !n || s.gold < c, onClick: () => {
            if (VL.respec(getState(), id)) { toast(`${HEROES[id].name} hat ${n} Punkte zum Verteilen`, { duration: 3000 }); done(); }
          } }, 'Neu verteilen'));
      }))];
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
    if (k === 'schmiede') return [`${s.ore || 0} Erz`, ''];
    if (k === 'turm') { const a = RS.active(s); return a ? (now >= a.end ? ['Forschung fertig!', '!'] : [`forscht · ${fmtTime(a.end - now)}`, '']) : ['Forschung frei', '']; }
    if (k === 'truhe') { const c = VL.chestContent(s, now), g = VL.giftReady(s, now); return [c.full ? 'voll!' : g ? 'Geschenk!' : `${Math.round(100 * c.hours / VL.chestCapHours(s))} % gefüllt`, c.full || g ? '!' : '']; }
    if (k === 'taverne') { const m = s.village.missions.active, x = TV.expeditions(s), d = m.filter((a) => VL.missionDone(a, now)).length + TV.expeditionsReady(s, now) + TV.bountiesReady(s);
      return [m.length + x.length ? `${m.length + x.length} unterwegs` : 'Aushang lesen', d ? String(d) : '']; }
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
      if (ART_BACKS['innen-' + view]) return;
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
      setText(p.querySelector('small'), String(VL.level(s, b)));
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
    const inner = ART_BACKS['innen-' + view] ? h('div', { class: 'vl-innen', style: `background-image:url(./assets/bg/innen-${view}.jpg)` }) : banner;
    return [h('div', { class: 'vl-top' }, h('button', { class: 'btn btn-secondary vl-back', onClick: back }, `‹ ${cur.name}`), h('b', {}, title)),
      inner, CARDS[view]()];
  }

  return { tab, collect, draw, openBuilding, reset: () => { view = null; }, isScene: () => !view, sceneEl };
}
