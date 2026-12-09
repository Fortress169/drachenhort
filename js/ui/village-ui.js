// Dorf-Tab: Schatztruhe, Taverne (Missionen, Söldner), Tempel, Kräuterhütte. Logik in game/village.js.
import { TAC_VILLAGE as V, TAC_SUPPLIES, TAC_RECRUIT } from '../config/tactics.js';
import { HEROES } from '../config/content.js';
import * as VL from '../game/village.js';
import * as H from '../game/heroes.js';
import { avatar } from './widgets.js';
import { h, setText } from './dom.js';
import { drawBuilding, drawVillageGround, SPOTS } from './village-scene.js';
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
    const stars = h('span', { class: 'bld-stars' }, Array.from({ length: V.maxLevel }, (_, i) => h('i', { class: i < lvl ? 'on' : '' }, '★')));
    const up = cost != null
      ? h('div', { class: 'bld-upbox' + (s.gold >= cost ? ' ready' : '') },
        h('div', { class: 'bld-uptext' }, h('b', {}, `Ausbau auf Stufe ${lvl + 1}`), h('small', {}, upgradeNote)),
        h('button', { class: 'btn btn-primary bld-upbtn', disabled: s.gold < cost, onClick: () => { if (VL.upgrade(s, k)) { toast(`⬆ ${B(k).name} ist jetzt Stufe ${VL.level(s, k)}!`); done(); } } },
          h('b', {}, '⬆ Ausbauen'), h('small', {}, s.gold >= cost ? `${cost} Gold` : `${cost} Gold · fehlen ${cost - s.gold}`)))
      : h('div', { class: 'bld-upbox max' }, h('b', {}, '★ Höchste Stufe erreicht'));
    return h('div', { class: 'card bld' },
      h('div', { class: 'bld-head' }, h('span', { class: 'bld-ico' }, B(k).icon),
        h('div', {}, h('b', {}, B(k).name, ' ', stars), h('small', {}, `Stufe ${lvl} · ${B(k).desc}`))),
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
      heroOffers(s),
      h('p', { class: 'sub' }, `Söldner (${mercs.length}/${mmax})`),
      mercs.length ? h('p', { class: 'small' }, mercs.map((x) => `🧑‍🌾 ${x.name}${VL.busy(s, x.id) ? ' (unterwegs)' : ''}`).join(' · ')) : null,
      h('button', { class: 'btn btn-secondary', disabled: mercs.length >= mmax || s.gold < V.mercs.cost, onClick: () => { if (VL.hireMerc(s)) { toast('Ein Söldner sitzt jetzt in der Taverne.'); done(); } } },
        mercs.length >= mmax ? 'Kein Platz für mehr Söldner' : `Söldner anwerben · ${V.mercs.cost} Gold`),
    ], `+1 Söldner-Platz${V.mission.slots[VL.level(s, 'taverne') + 1] > slots ? ', +1 Mission gleichzeitig' : ''}`);
  }
  // Neue Helden anwerben (erscheinen nach dem jeweiligen Boss)
  function heroOffers(s) {
    const ids = Object.keys(TAC_RECRUIT).filter((id) => !H.owned(s, id));
    if (!ids.length) return null;
    return h('div', {}, h('p', { class: 'sub' }, 'Neue Helden'),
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

  // ---------- Dorfszene: Gebäude antippen → Innenansicht ----------
  const ORDER = ['tempel', 'taverne', 'kraeuter', 'truhe'];
  const CARDS = { truhe: chest, taverne: tavern, tempel: temple, kraeuter: herbs };
  let view = null, t = 0;
  const canvas = h('canvas', { class: 'vl-canvas' });
  const plates = Object.fromEntries(ORDER.map((k) => [k, h('button', { class: 'vl-plate', style: `left:${SPOTS[k].x * 100}%;top:${SPOTS[k].y * 100}%`, onClick: () => openBuilding(k) },
    h('b', {}, `${B(k).icon} ${B(k).name}`), h('small', {}, ''), h('i', { class: 'vl-badge' }))]));
  const sceneEl = h('div', { class: 'vl-scene' }, canvas, ...Object.values(plates));
  const banner = h('canvas', { class: 'vl-banner' });
  canvas.addEventListener('click', (ev) => {
    const r = canvas.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height;
    let best = null, bd = 0.2;
    for (const k of ORDER) { const sp = SPOTS[k], d = Math.hypot(px - sp.x, (py - (sp.y - 0.1)) * 0.8); if (d < bd) { bd = d; best = k; } }
    if (best) openBuilding(best);
  });
  function openBuilding(k) { view = k; rerender(); }
  function back() { view = null; rerender(); }
  // Hinweise an den Schildern: was gerade zu tun ist
  function status(s, k, now) {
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
    if (view) {
      const [W, Hh, dpr] = sizeCanvas(banner); if (!W) return;
      const ctx = banner.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawVillageGround(ctx, W, Hh * 2.2, t);
      drawBuilding(ctx, view, VL.level(s, view), W / 2 - (view === 'truhe' ? 18 : 0), Hh * 0.9, Math.min(1.7, Hh / 110), t, looks(s, view, now));
      return;
    }
    const [W, Hh, dpr] = sizeCanvas(canvas); if (!W) return;
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawVillageGround(ctx, W, Hh, t);
    const sc = Math.min(W / 300, Hh / 420);
    for (const k of ORDER) {
      const sp = SPOTS[k];
      drawBuilding(ctx, k, VL.level(s, k), W * sp.x, Hh * sp.y, sc * sp.s, t + sp.x * 3, looks(s, k, now));
      const [txt, badge] = status(s, k, now), p = plates[k];
      setText(p.querySelector('small'), `Stufe ${VL.level(s, k)} · ${txt}`);
      const c = VL.upgradeCost(s, k), canUp = c != null && s.gold >= c;
      setText(p.querySelector('i'), badge || (canUp ? '⬆' : '')); p.classList.toggle('alert', !!badge); p.classList.toggle('canup', !badge && canUp);
    }
  }
  function tab() {
    if (!view) return [sceneEl];
    return [h('div', { class: 'vl-top' }, h('button', { class: 'btn btn-secondary vl-back', onClick: back }, '‹ Dorf'), h('b', {}, `${B(view).icon} ${B(view).name}`)),
      banner, CARDS[view]()];
  }

  return { tab, collect, draw, openBuilding, reset: () => { view = null; }, isScene: () => !view, sceneEl };
}
