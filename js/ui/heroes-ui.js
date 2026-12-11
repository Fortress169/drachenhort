// Helden-Tab (Porträt-Raster → Heldenseite) und Tasche (Ausrüstung). Nur Darstellung, Logik in game/heroes.js und game/items.js.
import * as FG from '../game/forge.js';
import { TAC_HEROES, TAC_ACTIONS, TAC_ROSTER, TAC_ITEMS, TAC_GROWTH, TAC, TAC_TRAITS, TAC_MATERIALS, TAC_EVOLVE } from '../config/tactics.js';
import { HEROES } from '../config/content.js';
import * as H from '../game/heroes.js';
import * as VL from '../game/village.js';
import { statText, sellValue, fits, reqLevel, EL_NAME } from '../game/items.js';
import { heroPower, heroMods } from '../game/tactics.js';
import { drawHero, heroForms, heroArtId } from './sprites.js';
import { artBox } from './art.js';
import { effectText, rankDiff, rankGain } from './skill-text.js';
import { HERO_COLORS, avatar } from './widgets.js';
import { h } from './dom.js';
import { ico, icoOr, actIco, itemIco } from './ico.js';
import { openModal, toast } from './modal.js';
import { itemCard, slotIco, setBox } from './item-card.js';
import { openSockets, gemPouch } from './gem-ui.js';
import * as GM from '../game/gems.js';

const ROLE = { bruno: 'Krieger · hält vorne', wren: 'Bogenschützin · trifft weit', fizzwick: 'Magier · Elemente', sela: 'Klerikerin · heilt', nyx: 'Schurkin · Gift und Krits', theo: 'Paladin · schützt', linde: 'Druidin · Ranken und Bär', pip: 'Barde · Lieder' };
const pct = (v) => `${Math.round(v * 100)} %`;
const hoursLeft = (s, id) => Math.max(1, Math.ceil(((s.heroes[id].injuredUntil || 0) - Date.now()) / 60000));
const restText = (min) => (min >= 60 ? `${Math.floor(min / 60)} Std. ${min % 60} Min.` : `${min} Min.`);

// Ganze Figur als Bild (wird zwischengespeichert)
const figCache = {};
function figure(id, size, { down = false, form } = {}) {
  const f = form ?? heroForms[id] ?? 1, dpr = Math.min(devicePixelRatio || 1, 3), w = size, ht = Math.round(size * 1.15), aid = heroArtId(id, { form: f }), key = [id, size, dpr, down, f, aid].join();
  const c = h('canvas', { class: 'hero-fig', width: Math.round(w * dpr), height: Math.round(ht * dpr) });
  c.style.width = w + 'px'; c.style.height = ht + 'px';
  if (!figCache[key]) {
    const src = document.createElement('canvas'); src.width = c.width; src.height = c.height;
    const g = src.getContext('2d'), k = size / 70 * dpr;
    g.setTransform(k, 0, 0, k, 0, 0);
    if (aid) { // Bild-Figur: so skalieren, dass sie ganz in den Rahmen passt
      const b = artBox(aid, down ? 'boden' : 'ruhe'), s = Math.min(64 / (b.r - b.l), 74 / (b.b - b.t));
      g.translate(35 - (b.l + b.r) / 2 * s, 78); g.scale(s, s);
      drawHero(g, id, 0, 0, { t: 0.4, down, form: f, breathe: false });
    } else drawHero(g, id, 35, 78, { t: 0.4, down, form: f });
    figCache[key] = src;
  }
  c.getContext('2d').drawImage(figCache[key], 0, 0);
  return c;
}
export function itemChip(it, { onClick, small = false, up = false } = {}) {
  const R = TAC_ITEMS.rarities[it.rarity];
  return h('button', { class: 'item-chip' + (small ? ' small' : '') + (it.isNew ? ' is-new' : ''), style: `--rc:${R.color}`, onClick }, up ? h('i', { class: 'item-up' }, ico('besser')) : null, it.isNew ? h('i', { class: 'item-new' }, 'NEU') : null,
    h('span', { class: 'item-ico' }, itemIco(it, slotIco(it.slot))), h('span', { class: 'item-txt' }, h('b', {}, it.name), h('small', {}, `${R.name} · St. ${reqLevel(it)}`)));
}

export function createHeroUI({ getState, persist, rerender }) {
  let open = null; // Held, dessen Seite offen ist
  const openSkills = new Set(); // aufgeklappte Fähigkeiten
  const done = () => { persist(); rerender(); };

  // ---------- Raster ----------
  function grid() {
    const s = getState();
    const order = [...s.party, ...H.roster(s).filter((id) => !s.party.includes(id))];
    const nBest = order.reduce((n, id) => n + H.bestChanges(s, id).length, 0);
    return [nBest ? h('button', { class: 'btn btn-primary grid-best', onClick: () => { const n = H.equipBest(s, order); toast(`${n} ${n === 1 ? 'Teil' : 'Teile'} angelegt`); done(); } }, ico('beste', 'in-btn'), 'Bestes für alle anlegen') : null,
      h('div', { class: 'hero-grid' }, H.roster(s).map((id) => {
      const x = s.heroes[id], slot = s.party.indexOf(id), up = H.canLevel(s, id) || H.freePoints(s, id) > 0, inj = H.injured(s, id);
      return h('button', { class: 'hero-tile', style: `--hc:${HERO_COLORS[id]}`, onClick: () => { open = id; rerender(); } },
        h('span', { class: 'hero-lvl' }, String(x.level)),
        up ? h('span', { class: 'hero-up' }, ico('aufsteigen')) : null,
        figure(id, 84),
        h('b', {}, HEROES[id].name),
        h('div', { class: 'xp-bar' }, h('i', { style: `width:${Math.min(100, Math.round(100 * x.xp / H.xpNeed(x.level)))}%` })),
        h('small', {}, VL.busy(s, id) ? [ico('unterwegs', 'in-text'), ' auf Mission'] : inj ? [ico('angeschlagen', 'in-text'), ' angeschlagen'] : slot >= 0 ? `Gruppe · Platz ${slot + 1}` : 'Reserve'));
    }), ...TAC_ROSTER.filter((id) => !H.owned(s, id)).map((id) => h('button', { class: 'hero-tile locked',
      onClick: () => toast(H.recruitInfo(s, id).seen ? `${HEROES[id].name} wartet in der Taverne.` : 'Ein neuer Held zeigt sich nach dem nächsten Boss in der Taverne.') },
      h('span', { class: 'recruit-q big' }, '?'), h('b', {}, H.recruitInfo(s, id).seen ? HEROES[id].name : '???'), h('small', {}, ico('bierkrug', 'in-text'), ' Taverne'))))];
  }

  // ---------- Heldenseite ----------
  function page(id) {
    const s = getState(), x = s.heroes[id], st = H.stats(s, id), need = H.xpNeed(x.level), cost = H.levelCost(x.level);
    const R = H.roster(s), i = R.indexOf(id), go = (d) => { open = R[(i + d + R.length) % R.length]; rerender(); };
    const max = H.isMax(s, id), ready = H.canLevel(s, id);
    const upBtn = ready ? h('button', { class: 'btn ' + (s.gold >= cost ? 'btn-primary' : 'btn-secondary'), disabled: s.gold < cost, onClick: () => levelUp(id) }, ico('aufsteigen', 'in-btn'), `Aufsteigen · ${cost} Gold`) : null;
    const inj = H.injured(s, id);
    const kids = [
      h('div', { class: 'hp-top' },
        h('button', { class: 'btn btn-secondary hp-back', onClick: () => { open = null; rerender(); } }, '‹ Helden'),
        h('div', { class: 'hp-nav' }, h('button', { class: 'hp-arrow', onClick: () => go(-1) }, '‹'), h('button', { class: 'hp-arrow', onClick: () => go(1) }, '›'))),
      doll(id),
      bagStrip(id),
      h('div', { class: 'card' },
        h('div', { class: 'xp-line' }, h('span', {}, max ? 'Höchststufe' : `Erfahrung ${x.xp} / ${need}`),
          h('div', { class: 'xp-bar big' }, h('i', { style: `width:${max ? 100 : Math.min(100, Math.round(100 * x.xp / need))}%` }))),
        upBtn,
        inj ? h('div', { class: 'injury' }, h('span', {}, ico('angeschlagen', 'in-text'), ` Angeschlagen: startet Läufe mit ${pct(TAC_GROWTH.injuryHp)} LP. Noch ${restText(hoursLeft(s, id))}.`),
          h('button', { class: 'btn btn-secondary', disabled: !VL.freeHealReady(s) && s.gold < VL.templeHealCost(s, id), onClick: () => { if (VL.templeHeal(s, id)) { toast(`${HEROES[id].name} ist wieder fit.`); done(); } } },
            VL.freeHealReady(s) ? 'Im Tempel heilen · heute kostenlos' : `Im Tempel heilen · ${VL.templeHealCost(s, id)} Gold`)) : null),
      evolveCard(id),
      h('div', { class: 'card stat-grid' },
        stat('lp', 'Lebenspunkte', String(st.maxHp)), stat('schaden', 'Schaden', pct(st.dmg)), stat('krit', 'Krit-Chance', pct(TAC.crit + st.crit)),
        stat('schutz', 'Schutz', pct(st.armor)), stat('tempo', 'Tempo', String(st.speed)),
        st.leech ? stat('lebensraub', 'Lebensraub', pct(st.leech)) : null, st.heal ? stat('heilkraft', 'Heilkraft', '+' + pct(st.heal)) : null,
        ...Object.entries(st.el || {}).filter(([, v]) => v).map(([k, v]) => stat('e-' + k, EL_NAME[k], '+' + pct(v)))),
      st.sets?.length ? h('div', { class: 'card set-card icard' }, st.sets.map((x) => setBox(s, x.area, id))) : null,
      h('div', { class: 'card trait-card' }, h('h3', {}, icoOr(id === 'linde' ? 'a-baer' : 't-' + id, TAC_TRAITS[id].icon, 'in-text'), ` Eigenheit: ${TAC_TRAITS[id].name}`), h('p', { class: 'small' }, TAC_TRAITS[id].text)),
      h('div', { class: 'card' }, h('h3', {}, 'Fähigkeiten', H.freePoints(s, id) > 0 ? h('span', { class: 'pill pts' }, `${H.freePoints(s, id)} Punkt${H.freePoints(s, id) > 1 ? 'e' : ''} frei`) : null),
        H.actions(s, id).map((a) => skillRow(id, a))),
    ];
    return kids;
  }
  // ---------- Charakter-Ansicht: Held in der Mitte, Ausrüstung drumherum ----------
  const DOLL = { left: ['helm', 'waffe'], right: ['ruestung', 'amulett'] };
  function doll(id) {
    const s = getState(), x = s.heroes[id], eq = H.equipped(s, id), better = new Set(H.bestChanges(s, id).map((it) => it.slot));
    const slotEl = (slot) => {
      const it = eq[TAC_ITEMS.slotOrder.indexOf(slot)], R = it && TAC_ITEMS.rarities[it.rarity];
      return h('button', { class: 'doll-slot' + (it ? ' r' + it.rarity : ' empty') + (better.has(slot) ? ' better' : ''), 'data-slot': slot, style: R ? `--rc:${R.color}` : '', onClick: () => (it ? openItem(id, it) : pickItem(id, slot)) },
        h('span', { class: 'doll-ico' }, it ? itemIco(it, slotIco(slot)) : slotIco(slot)),
        h('small', {}, it ? it.name : TAC_ITEMS.slots[slot].name),
        it ? h('i', { class: 'doll-lvl' }, String(reqLevel(it))) : null,
        better.has(slot) ? h('i', { class: 'doll-up' }, ico('besser')) : null);
    };
    const best = better.size ? h('button', { class: 'btn btn-primary btn-small doll-best', onClick: () => { const n = H.equipBest(s, [id]); toast(`${n} ${n > 1 ? 'Teile' : 'Teil'} angelegt`); done(); } }, ico('beste', 'in-btn'), 'Bestes anlegen') : null;
    return h('div', { class: 'doll', style: `--hc:${HERO_COLORS[id]}` },
      h('div', { class: 'doll-name' }, h('b', {}, HEROES[id].name), H.title(s, id) ? h('em', { class: 'hp-title' }, H.title(s, id)) : null,
        h('small', {}, ROLE[id], ' · ', h('span', { class: 'hp-level' }, `Stufe ${x.level}`), H.form(s, id) > 1 ? h('span', { class: 'hp-form' }, ` ✦ Form ${H.form(s, id)}`) : null)),
      h('div', { class: 'doll-row' },
        h('div', { class: 'doll-col' }, DOLL.left.map(slotEl)),
        h('div', { class: 'doll-fig aura' + H.gearAura(s, id) }, figure(id, 132), h('span', { class: 'doll-pow' }, ico('staerke', 'in-text'), ' ', String(H.power(s, id)))),
        h('div', { class: 'doll-col' }, DOLL.right.map(slotEl))),
      best);
  }
  // Passende Teile aus der Tasche: antippen = anlegen, oder auf den Platz ziehen
  function bagStrip(id) {
    const s = getState();
    const all = s.items.filter((it) => fits(it, id) && !H.wearer(s, it.id));
    if (!all.length) return h('div', { class: 'card doll-bag' }, h('h3', {}, ico('tasche', 'h3-ico'), ' Tasche'), h('p', { class: 'muted small' }, `Nichts Passendes für ${HEROES[id].name} in der Tasche.`));
    const ok = all.filter((it) => H.canWear(s, id, it)).map((it) => ({ it, g: gain(s, id, it) })).sort((a, b) => b.g - a.g || b.it.rarity - a.it.rarity);
    const later = all.filter((it) => !H.canWear(s, id, it));
    const cell = ({ it, g }) => {
      const el = h('div', { class: 'bag-cell drag' + (g > 0 ? ' good' : '') }, itemChip(it, { small: true, onClick: () => openItem(id, it) }), gainTag(g));
      draggable(el, it, id);
      return el;
    };
    return h('div', { class: 'card doll-bag' },
      h('h3', {}, ico('tasche', 'h3-ico'), ` Passt zu ${HEROES[id].name}`, h('small', { class: 'muted doll-hint' }, 'antippen oder auf einen Platz ziehen')),
      h('div', { class: 'bag-grid' }, ok.map(cell)),
      later.length ? h('p', { class: 'small muted' }, ico('gesperrt', 'in-text'), ` ${later.length} ${later.length > 1 ? 'Teile' : 'Teil'} noch zu hoch (ab Stufe ${Math.min(...later.map(reqLevel))})`) : null);
  }
  function wearIt(id, it) {
    const s = getState(), g = gain(s, id, it);
    if (!H.wear(s, id, it.id)) return;
    toast(`${HEROES[id].name}: ${it.name} angelegt${g ? ` · Stärke ${g > 0 ? '+' : ''}${g}` : ''}`);
    done();
  }
  // Ziehen mit dem Finger: Geister-Kopie folgt, passender Platz leuchtet, Loslassen über dem Platz legt an
  function draggable(el, it, id) {
    let sx = null, sy = 0, ghost = null, over = null;
    const slots = () => [...document.querySelectorAll('.doll-slot')];
    const end = () => { ghost?.remove(); ghost = null; sx = null; for (const d of slots()) d.classList.remove('target', 'hover'); document.body.classList.remove('dragging'); };
    el.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
    el.addEventListener('pointermove', (e) => {
      if (sx == null) return;
      if (!ghost) {
        if (Math.hypot(e.clientX - sx, e.clientY - sy) < 10) return;
        el.setPointerCapture?.(e.pointerId);
        ghost = el.querySelector('.item-ico').cloneNode(true); ghost.className = 'drag-ghost'; ghost.style.setProperty('--rc', TAC_ITEMS.rarities[it.rarity].color);
        document.body.append(ghost); document.body.classList.add('dragging');
        for (const d of slots()) if (d.dataset.slot === it.slot) d.classList.add('target');
      }
      ghost.style.transform = `translate(${e.clientX - 28}px, ${e.clientY - 28}px)`;
      over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.doll-slot');
      for (const d of slots()) d.classList.toggle('hover', d === over && d.dataset.slot === it.slot);
    });
    el.addEventListener('pointerup', (e) => {
      if (!ghost) { sx = null; return; }
      const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('.doll-slot');
      end();
      // der folgende Klick soll nicht noch einmal anlegen
      el.addEventListener('click', (c) => { c.stopPropagation(); c.preventDefault(); }, { capture: true, once: true });
      if (t && t.dataset.slot === it.slot) wearIt(id, it); else if (t) toast('Passt nicht auf diesen Platz');
    });
    el.addEventListener('pointercancel', end);
  }
  const stat = (name, label, v) => h('div', { class: 'stat' }, ico(name), h('small', {}, label), h('b', {}, v));
  const powerOf = (id, st) => heroPower(id, st.maxHp, heroMods(st));
  function freeCount(id, slot) {
    const s = getState(), all = s.items.filter((it) => it.slot === slot && fits(it, id) && !H.wearer(s, it.id)), n = all.filter((it) => H.canWear(s, id, it)).length;
    return n ? `${n} in der Tasche` : all.length ? `${all.length} noch zu hoch` : 'nichts passendes';
  }
  function skillRow(id, a) {
    const s = getState(), d = TAC_ACTIONS[a], r = H.rank(s, id, a), mr = H.maxRankOf(a), canUp = H.freePoints(s, id) > 0 && r < mr;
    // Kompakt: Name, Ränge, Wirkung. Antippen zeigt Beschreibung und nächsten Rang (beim Verteilen immer sichtbar).
    const more = openSkills.has(a);
    return h('div', { class: 'skill-row' + (d.master ? ' master' : '') + (more ? ' open' : ''), onClick: (e) => { if (e.target.closest('.skill-plus')) return; openSkills[more ? 'delete' : 'add'](a); rerender(); } }, h('span', { class: 'skill-ico' }, actIco(a, d.icon)),
      h('div', {}, h('b', {}, d.name, ' ', h('span', { class: 'pips' }, '●'.repeat(r) + '○'.repeat(mr - r)), d.master ? h('span', { class: 'pill master-pill' }, '✦ Meister') : null),
        more ? h('small', {}, d.desc) : null, h('small', { class: 'skill-now' }, effectText(a, r, H.stats(s, id).dmg)),
        more || canUp ? (r < mr ? h('small', { class: 'rank-bonus' }, `Rang ${r + 1}: ` + diffText(id, a, r)) : h('small', { class: 'rank-bonus' }, 'Höchster Rang erreicht')) : null),
      canUp ? h('button', { class: 'skill-plus', onClick: () => { if (H.rankUp(s, id, a)) { toast(`${d.name} jetzt Rang ${r + 1}`); done(); } } }, '+') : null);
  }

  // ---------- Entwicklung ----------
  const EVOLVE_SHOW = 15, evolveOpen = new Set();
  function evolveCard(id) {
    const s = getState(), e = H.evolveInfo(s, id);
    if (!e) return null;
    const x = s.heroes[id], c = e.cost, m = TAC_ACTIONS[e.master], fm = TAC_EVOLVE.forms[e.form];
    // Bis kurz vor dem Ziel nur eine kleine Zeile (antippen klappt auf)
    if (x.level < EVOLVE_SHOW && !evolveOpen.has(id)) return h('button', { class: 'card evolve-mini', onClick: () => { evolveOpen.add(id); rerender(); } },
      h('span', {}, '✦'), h('span', {}, h('b', {}, `Entwicklung: ${HEROES[id].name} ${e.title}`), h('small', {}, `ab Stufe ${c.level} · `, icoOr(c.material, m.icon, 'in-text'), ` ${m.name}`)), h('i', {}, '›'));
    const need = (ok, txt) => h('li', { class: ok ? 'ok' : '' }, (ok ? '✓ ' : '○ ') + txt);
    return h('div', { class: 'card evolve-card' + (e.ok ? ' ready' : '') },
      // aufgeklappt (vor Stufe EVOLVE_SHOW): Kopf antippen klappt wieder zu
      x.level < EVOLVE_SHOW ? h('button', { class: 'evolve-head', onClick: () => { evolveOpen.delete(id); rerender(); } },
        h('h3', {}, '✦ Entwicklung', h('span', { class: 'pill' }, `Form ${e.form}`)), h('i', {}, '▾'))
        : h('h3', {}, '✦ Entwicklung', h('span', { class: 'pill' }, `Form ${e.form}`)),
      h('p', { class: 'small' }, h('b', {}, `${HEROES[id].name} ${e.title}`), ` · neue Meisterfähigkeit ${m.icon} ${m.name}. Startet wieder bei Stufe 1, aber mit +${Math.round((fm.hp - 1) * 100)} % LP und +${Math.round((fm.dmg - 1) * 100)} % Schaden. Fähigkeits-Ränge werden zurückgesetzt, Ausrüstung bleibt.`),
      h('ul', { class: 'evolve-need' },
        need(e.levelOk, `Stufe ${c.level} (jetzt ${x.level})`),
        need(e.have >= c.count, `${c.count}× ${e.mat.icon} ${e.mat.name} (${e.have} da)`),
        need(s.gold >= c.gold, `${c.gold} Gold`)),
      e.have < c.count ? h('p', { class: 'muted small' }, `${e.mat.icon} ${e.mat.name}en gibt es selten beim Boss im Glutschlund.`) : null,
      h('button', { class: 'btn ' + (e.ok ? 'btn-primary' : 'btn-secondary'), disabled: !e.ok, onClick: () => askEvolve(id) }, e.ok ? '✦ Entwickeln' : e.reason));
  }
  function askEvolve(id) {
    const s = getState(), e = H.evolveInfo(s, id);
    openModal({
      title: `${HEROES[id].name} entwickeln?`,
      body: h('div', {}, h('p', {}, `${HEROES[id].name} wird zu ${HEROES[id].name} ${e.title} und lernt eine Meisterfähigkeit.`),
        h('p', { class: 'small' }, `Kostet ${e.cost.count}× ${e.mat.name} und ${e.cost.gold} Gold. Danach Stufe 1 mit 0 Erfahrung, die Fähigkeits-Ränge gehen zurück auf 1. Stärker als vorher auf Stufe 1, aber erst einmal schwächer als jetzt auf Stufe ${s.heroes[id].level}.`)),
      buttons: [{ label: 'Abbrechen' }, { label: '✦ Entwickeln', primary: true, onClick: () => doEvolve(id) }],
    });
  }
  function doEvolve(id) {
    const s = getState(), before = H.stats(s, id), oldForm = H.form(s, id);
    if (!H.evolve(s, id)) return;
    const after = H.stats(s, id);
    persist();
    evolveScene(id, oldForm, H.form(s, id), before, after);
    rerender();
  }
  // Verwandlung: alte Form leuchtet auf, Blitz, neue Form mit Funkenregen
  function evolveScene(id, from, to, before, after) {
    const e = TAC_EVOLVE.heroes[id][to], m = TAC_ACTIONS[e.master];
    const W = 260, Ht = 230, dpr = Math.min(devicePixelRatio || 1, 3);
    const cv = h('canvas', { class: 'evolve-cv', width: W * dpr, height: Ht * dpr });
    cv.style.width = W + 'px'; cv.style.height = Ht + 'px';
    const info = h('div', { class: 'evolve-info' },
      h('p', { class: 'center' }, h('b', {}, `${HEROES[id].name} ${e.title}`)),
      h('p', { class: 'center small' }, 'Wieder Stufe 1 · ', ico('lp', 'in-text'), ` ${after.maxHp} · `, ico('schaden', 'in-text'), ` ${pct(after.dmg)}`),
      h('p', { class: 'center small' }, `Neu: ${m.icon} ${m.name} – ${m.desc.replace('Meisterfähigkeit: ', '')}`));
    info.style.opacity = 0;
    const md = openModal({ title: '✦ Entwicklung!', className: 'evolve-modal', body: h('div', {}, cv, info), buttons: [{ label: 'Großartig!', primary: true }] });
    const g = cv.getContext('2d'), t0 = performance.now(), parts = [];
    const frame = (now) => {
      if (!cv.isConnected) return;
      const t = (now - t0) / 1000;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, Ht);
      const bg = g.createRadialGradient(W / 2, Ht / 2, 10, W / 2, Ht / 2, 160);
      bg.addColorStop(0, '#3D2A55'); bg.addColorStop(1, '#17122A'); g.fillStyle = bg; g.fillRect(0, 0, W, Ht);
      const cx = W / 2, fy = Ht - 34, phase = t < 2 ? 0 : 1;
      // Lichtstrahlen
      const glow = Math.min(1, t / 2);
      g.save(); g.translate(cx, fy - 50); g.globalAlpha = phase ? 0.5 : glow * 0.8;
      for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6 + (phase ? 0.004 : 0.01 * glow)); g.fillStyle = i % 2 ? 'rgba(255,220,120,.35)' : 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-10, -150); g.lineTo(10, -150); g.fill(); }
      g.restore();
      g.save(); g.translate(cx, fy); g.scale(1.6, 1.6);
      if (!phase) {
        const sh = glow * 2.5; g.translate((Math.random() - 0.5) * sh, 0);
        drawHero(g, id, 0, 0, { t, form: from });
      } else drawHero(g, id, 0, 0, { t, form: to, cheer: Math.max(0, 1 - Math.abs(t - 2.6) * 2) });
      g.restore();
      if (!phase && t > 0.8) { g.fillStyle = `rgba(255,248,220,${Math.min(0.85, (t - 0.8) / 1.2 * 0.85)})`; g.beginPath(); g.ellipse(cx, fy - 50, 46 * glow, 70 * glow, 0, 0, Math.PI * 2); g.fill(); }
      // Blitz beim Wechsel
      if (t >= 2 && t < 2.6) { g.fillStyle = `rgba(255,255,255,${1 - (t - 2) / 0.6})`; g.fillRect(0, 0, W, Ht); }
      if (phase && !parts.length) for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 110; parts.push({ x: cx, y: fy - 50, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, b: t }); }
      for (const p of parts) {
        const k = t - p.b; if (k > 1.6) continue;
        g.globalAlpha = 1 - k / 1.6; g.fillStyle = '#FFE38A';
        g.beginPath(); g.arc(p.x + p.vx * k, p.y + p.vy * k + 60 * k * k, 2.6 * (1 - k / 2), 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
      if (phase && info.style.opacity === '0') info.style.opacity = 1;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return md;
  }

  const diffText = (id, a, r) => rankDiff(a, r, H.stats(getState(), id).dmg).map((x) => (x.from ? `${x.from} → ${x.to}` : x.to)).join(' · ');
  function levelUp(id) {
    const s = getState(), before = H.stats(s, id);
    if (!H.levelUp(s, id)) return;
    const after = H.stats(s, id);
    persist();
    const m = openModal({
      title: `${HEROES[id].name} erreicht Stufe ${s.heroes[id].level}!`,
      className: 'levelup',
      body: h('div', {}, figure(id, 110),
        h('p', { class: 'center' }, ico('lp', 'in-text'), ` ${before.maxHp} → ${after.maxHp} · `, ico('schaden', 'in-text'), ` ${pct(before.dmg)} → ${pct(after.dmg)}`),
        H.freePoints(s, id) > 0 ? h('p', { class: 'center' }, h('b', {}, 'Was verbessern?')) : h('p', { class: 'center muted' }, 'Alles schon auf vollem Rang.'),
        H.freePoints(s, id) <= 0 ? null : h('div', { class: 'rank-pick grid' }, H.actions(s, id).map((a) => {
          const r = H.rank(s, id, a), full = r >= H.maxRankOf(a);
          return h('button', { class: 'rank-tile' + (full ? ' full' : ''), disabled: full, onClick: () => { H.rankUp(s, id, a); m.close(); done(); } },
            actIco(a, TAC_ACTIONS[a].icon, 'rank-ico'),
            h('b', {}, TAC_ACTIONS[a].name),
            h('em', {}, full ? 'voll' : `Rang ${r} → ${r + 1}`),
            full ? null : h('small', {}, rankGain(a, r, H.stats(s, id).dmg)));
        }))),
      buttons: [{ label: H.freePoints(s, id) > 0 ? 'Später entscheiden' : 'Weiter', onClick: () => { done(); } }],
    });
    rerender();
  }

  // Wie viel Stärke ein Teil einem Helden bringt (probeweise anlegen, danach alles wie vorher)
  function gain(s, id, it) {
    const before = powerOf(id, H.stats(s, id)), saved = JSON.stringify(s.equip);
    H.equip(s, id, it.id);
    const after = powerOf(id, H.stats(s, id));
    s.equip = JSON.parse(saved);
    return after - before;
  }
  const gainTag = (g) => h('span', { class: 'gain ' + (g > 0 ? 'up' : g < 0 ? 'down' : '') }, ico('staerke', 'gain-ico'), g > 0 ? `+${g}` : g < 0 ? String(g).replace('-', '−') : '±0');
  const lockTag = (it) => h('span', { class: 'gain lock' }, ico('gesperrt', 'gain-ico'), `St. ${reqLevel(it)}`);

  // Detail-Karte eines Teils für einen Helden: vergleicht mit dem angelegten Teil, Anlegen/Wechseln/Ablegen
  function openItem(id, it) {
    const s = getState(), worn = H.wearer(s, it.id) === id, can = H.canWear(s, id, it) && fits(it, id);
    if (it.isNew) { delete it.isNew; persist(); }
    const sock = sockBtn(s, it);
    const btns = worn ? [{ label: 'Wechseln', onClick: () => { setTimeout(() => pickItem(id, it.slot), 200); } }, ...sock, { label: 'Ablegen', onClick: () => { H.unequip(s, id, it.slot); done(); } }, { label: 'Schließen' }]
      : can ? [...sock, { label: 'Schließen' }, { label: 'Anlegen', primary: true, onClick: () => wearIt(id, it) }] : [...sock, { label: 'Schließen' }];
    openModal({ className: 'item-modal', body: itemCard(s, it, { hero: id, gain: worn || !can ? null : gain(s, id, it) }), buttons: btns });
  }
  // Knopf „Sockel“, wenn das Teil Sockel hat oder einer gebohrt werden kann
  const sockBtn = (s, it) => (it.sockets || GM.canDrill(s, it) ? [{ label: it.sockets ? `Sockel (${(it.gems || []).filter(Boolean).length}/${it.sockets})` : 'Sockel bohren', onClick: () => { setTimeout(() => openSockets(s, it, done), 200); } }] : []);
  // Teil für einen Platz wählen
  function pickItem(id, slot) {
    const s = getState(), cur = H.equipped(s, id)[TAC_ITEMS.slotOrder.indexOf(slot)];
    const all = s.items.filter((it) => it.slot === slot && fits(it, id) && it !== cur);
    const list = all.filter((it) => H.canWear(s, id, it)).sort((a, b) => gain(s, id, b) - gain(s, id, a));
    const later = all.filter((it) => !H.canWear(s, id, it)).sort((a, b) => reqLevel(a) - reqLevel(b));
    const show = (it) => { m.close(); setTimeout(() => openItem(id, it), 200); };
    const m = openModal({
      title: [slotIco(slot, 'h3-ico'), ` ${TAC_ITEMS.slots[slot].name} für ${HEROES[id].name}`],
      body: h('div', { class: 'pick-list' },
        cur ? h('div', { class: 'pick-cur' }, h('small', {}, 'Angelegt:'), itemChip(cur, { onClick: () => show(cur) }), h('p', { class: 'small' }, statText(cur.stats))) : null,
        list.length ? list.map((it) => {
          const w = H.wearer(s, it.id), diff = gain(s, id, it);
          return h('div', { class: 'pick-row' }, itemChip(it, { onClick: () => show(it) }),
            h('small', {}, statText(it.stats) + (w ? ` · trägt ${HEROES[w].name}` : '')),
            gainTag(diff));
        }) : later.length ? null : h('p', { class: 'muted small' }, cur ? 'Kein anderes passendes Teil in der Tasche.' : slot === 'waffe' ? `Noch keine Waffe für ${HEROES[id].name}. Waffen findest du in Läufen – Elite-Gegner geben immer ein Teil.` : 'Noch nichts Passendes. Teile findest du in Läufen – Elite-Gegner geben immer eins.'),
        later.length ? h('p', { class: 'small muted' }, `Noch zu hoch für ${HEROES[id].name} (Stufe ${H.gearLevel(s, id)}):`) : null,
        later.map((it) => h('div', { class: 'pick-row later' }, itemChip(it, { onClick: () => show(it) }),
          h('small', {}, statText(it.stats)), lockTag(it)))),
      buttons: [...(cur ? [{ label: 'Ablegen', onClick: () => { H.unequip(s, id, slot); done(); } }] : []), { label: 'Schließen' }],
    });
  }

  // ---------- Tasche ----------
  function bag() {
    const s = getState();
    const worn = s.items.filter((it) => H.wearer(s, it.id)).length;
    const up = new Set(s.items.filter((it) => !H.wearer(s, it.id) && H.upgradeFor(s, it).length).map((it) => it.id));
    const items = s.items.filter((it) => !H.wearer(s, it.id)).sort((a, b) => up.has(b.id) - up.has(a.id) || b.rarity - a.rarity || reqLevel(b) - reqLevel(a) || TAC_ITEMS.slotOrder.indexOf(a.slot) - TAC_ITEMS.slotOrder.indexOf(b.slot));
    const junk = H.sellable(s);
    return [
      gemPouch(s, done),
      Object.keys(TAC_MATERIALS).some((k) => s.materials?.[k]) ? h('div', { class: 'card' }, h('h3', {}, 'Besondere Materialien'),
        Object.entries(TAC_MATERIALS).filter(([k]) => s.materials?.[k]).map(([k, m]) => h('div', { class: 'mat-row' },
          h('span', { class: 'mat-ico' }, icoOr(k, m.icon)), h('div', {}, h('b', {}, `${m.name} × ${s.materials[k]}`), h('small', { class: 'muted' }, 'für die Entwicklung'))))) : null,
      h('div', { class: 'card' + (items.length ? '' : ' bag-empty') }, h('h3', {}, ico('tasche', 'h3-ico'), ` Ausrüstung (${items.length})`),
        up.size || junk.length ? h('div', { class: 'bag-actions' },
          up.size ? h('button', { class: 'btn btn-primary btn-small', onClick: () => { const n = H.equipBest(s, [...s.party, ...H.roster(s).filter((id) => !s.party.includes(id))]); toast(`${n} ${n === 1 ? 'Teil' : 'Teile'} angelegt`); done(); } }, ico('beste', 'in-btn'), `Bestes anlegen (${up.size})`) : null,
          junk.length ? h('button', { class: 'btn btn-secondary btn-small', onClick: () => sellJunk(junk) }, ico('aufraeumen', 'in-btn'), `Schlechtere verkaufen (${junk.length})`) : null) : null,
        items.length ? h('div', { class: 'bag-grid' }, items.map((it) => h('div', { class: 'bag-cell' }, itemChip(it, { up: up.has(it.id), onClick: () => itemInfo(it) }))))
          : h('div', { class: 'bag-empty-art' }, ico('tasche', 'bag-empty-ico'), h('p', { class: 'muted small' }, worn ? 'Alles ist angelegt.' : 'Noch leer – Teile findest du in Läufen.')),
      ),
    ];
  }
  const smithy = (s) => (s.village?.built || []).includes('schmiede');
  function sellJunk(list) {
    const s = getState(), g = list.reduce((a, it) => a + sellValue(it), 0), ep = list.filter((it) => it.rarity >= 3).length;
    openModal({
      title: 'Schlechtere verkaufen?',
      body: h('div', {}, h('p', {}, `${list.length} ${list.length === 1 ? 'Teil bringt' : 'Teile bringen'} keinem deiner Helden etwas – alle tragen schon Besseres.`),
        ep ? h('p', { class: 'small' }, `Darunter ${ep} epische${ep === 1 ? 's Teil' : ' Teile'}.`) : null,
        h('p', {}, h('b', {}, `+${g} Gold`))),
      buttons: [{ label: 'Abbrechen' },
        ...(smithy(s) ? [{ label: `Zerlegen · +${list.reduce((n, it) => n + FG.oreOf(it), 0)} Erz`, onClick: () => { const n = FG.salvageMany(s, list); toast(`+${n} Erz`); done(); } }] : []),
        { label: `Verkaufen · +${g} Gold`, primary: true, onClick: () => { H.sellMany(s, list); toast(`+${g} Gold`); done(); } }],
    });
  }
  function itemInfo(it) {
    const s = getState(), w = H.wearer(s, it.id);
    if (it.isNew) { delete it.isNew; persist(); }
    const defensive = !!(it.stats.hp || it.stats.armor);
    const rows = H.roster(getState()).filter((id) => fits(it, id))
      .map((id) => ({ id, g: H.canWear(s, id, it) ? gain(s, id, it) : -9999, lock: !H.canWear(s, id, it), cur: H.equipped(s, id)[TAC_ITEMS.slotOrder.indexOf(it.slot)] }))
      .map((r) => ({ ...r, front: defensive && s.party.indexOf(r.id) >= 0 && s.party.indexOf(r.id) < 2 }))
      .sort((a, b) => (b.id === w) - (a.id === w) || b.g - a.g || b.front - a.front);
    const m = openModal({
      className: 'item-modal',
      body: h('div', {},
        itemCard(s, it),
        h('h3', { class: 'gain-head' }, 'Wem bringt es am meisten?'),
        h('div', { class: 'gain-list' }, rows.map(({ id, g, cur, front, lock }, i) => {
          const wears = w === id, best = i === 0 && g > 0 && !wears, inParty = s.party.includes(id);
          if (lock) return h('button', { class: 'gain-row worse', disabled: true }, avatar(id, 40),
            h('span', { class: 'gain-who' }, h('b', {}, HEROES[id].name), h('small', {}, `Stufe ${H.gearLevel(s, id)} – zu niedrig`)), lockTag(it));
          return h('button', { class: 'gain-row' + (best ? ' best' : '') + (wears ? ' wears' : '') + (g < 0 ? ' worse' : ''), disabled: wears,
            onClick: () => { H.wear(s, id, it.id); m.close(); toast(`${HEROES[id].name} trägt jetzt ${it.name}`); done(); } },
            avatar(id, 40),
            h('span', { class: 'gain-who' }, h('b', {}, HEROES[id].name + (inParty ? '' : ' · Reserve')),
              front && !wears ? h('small', { class: 'gain-hint' }, ico('schutz', 'in-text'), ` vorne auf Platz ${s.party.indexOf(id) + 1}`) : null,
              h('small', {}, wears ? 'trägt es gerade' : cur ? `statt ${cur.name} (${TAC_ITEMS.rarities[cur.rarity].name.toLowerCase()})` : 'Platz ist leer')),
            wears ? h('span', { class: 'gain' }, ico('erledigt', 'gain-ico')) : gainTag(g),
            best ? h('i', { class: 'gain-best' }, ico('beste', 'in-text'), ' am meisten') : null);
        })),
        w ? h('p', { class: 'muted small' }, `Wenn du es jemand anderem gibst, legt ${HEROES[w].name} es ab.`) : null),
      buttons: [...sockBtn(s, it), ...(w || !smithy(s) || it.legend ? [] : [{ label: `Zerlegen · +${FG.oreOf(it)} Erz`, onClick: () => { const n = FG.salvage(s, it.id); toast(`+${n} Erz`); done(); } }]),
        ...(w ? [] : [{ label: `Verkaufen · +${sellValue(it)} Gold`, onClick: () => { const g = H.sell(s, it.id); toast(`+${g} Gold`); done(); } }]), { label: 'Schließen' }],
    });
  }

  return {
    heroesTab: () => (open ? page(open) : grid()),
    bagTab: bag,
    reset: () => { open = null; },
  };
}
