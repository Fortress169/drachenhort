// Helden-Tab (Porträt-Raster → Heldenseite) und Tasche (Ausrüstung). Nur Darstellung, Logik in game/heroes.js und game/items.js.
import { TAC_HEROES, TAC_ACTIONS, TAC_ROSTER, TAC_ITEMS, TAC_GROWTH, TAC, TAC_TRAITS, TAC_MATERIALS } from '../config/tactics.js';
import { HEROES } from '../config/content.js';
import * as H from '../game/heroes.js';
import * as VL from '../game/village.js';
import { statText, sellValue, fits } from '../game/items.js';
import { heroPower } from '../game/tactics.js';
import { drawHero } from './sprites.js';
import { effectText, rankDiff } from './skill-text.js';
import { HERO_COLORS, avatar } from './widgets.js';
import { h } from './dom.js';
import { openModal, toast } from './modal.js';

const ROLE = { bruno: 'Krieger · hält vorne', wren: 'Bogenschützin · trifft weit', fizzwick: 'Magier · Elemente', sela: 'Klerikerin · heilt', nyx: 'Schurkin · Gift und Krits', theo: 'Paladin · schützt', linde: 'Druidin · Ranken und Bär', pip: 'Barde · Lieder' };
const pct = (v) => `${Math.round(v * 100)} %`;
const hoursLeft = (s, id) => Math.max(1, Math.ceil(((s.heroes[id].injuredUntil || 0) - Date.now()) / 60000));
const restText = (min) => (min >= 60 ? `${Math.floor(min / 60)} Std. ${min % 60} Min.` : `${min} Min.`);

// Ganze Figur als Bild (wird zwischengespeichert)
const figCache = {};
function figure(id, size, { down = false } = {}) {
  const dpr = Math.min(devicePixelRatio || 1, 3), w = size, ht = Math.round(size * 1.15), key = [id, size, dpr, down].join();
  const c = h('canvas', { class: 'hero-fig', width: Math.round(w * dpr), height: Math.round(ht * dpr) });
  c.style.width = w + 'px'; c.style.height = ht + 'px';
  if (!figCache[key]) {
    const src = document.createElement('canvas'); src.width = c.width; src.height = c.height;
    const g = src.getContext('2d'), k = size / 70 * dpr;
    g.setTransform(k, 0, 0, k, 0, 0);
    drawHero(g, id, 35, 76, { t: 0.4, down });
    figCache[key] = src;
  }
  c.getContext('2d').drawImage(figCache[key], 0, 0);
  return c;
}
export function itemChip(it, { onClick, small = false } = {}) {
  const R = TAC_ITEMS.rarities[it.rarity];
  return h('button', { class: 'item-chip' + (small ? ' small' : ''), style: `--rc:${R.color}`, onClick },
    h('span', { class: 'item-ico' }, TAC_ITEMS.slots[it.slot].icon), h('span', { class: 'item-txt' }, h('b', {}, it.name), h('small', {}, R.name)));
}

export function createHeroUI({ getState, persist, rerender }) {
  let open = null; // Held, dessen Seite offen ist
  const done = () => { persist(); rerender(); };

  // ---------- Raster ----------
  function grid() {
    const s = getState();
    return [h('div', { class: 'hero-grid' }, H.roster(s).map((id) => {
      const x = s.heroes[id], slot = s.party.indexOf(id), up = H.canLevel(s, id) || H.freePoints(s, id) > 0, inj = H.injured(s, id);
      return h('button', { class: 'hero-tile', style: `--hc:${HERO_COLORS[id]}`, onClick: () => { open = id; rerender(); } },
        h('span', { class: 'hero-lvl' }, String(x.level)),
        up ? h('span', { class: 'hero-up' }, '⬆') : null,
        figure(id, 84),
        h('b', {}, HEROES[id].name),
        h('div', { class: 'xp-bar' }, h('i', { style: `width:${Math.min(100, Math.round(100 * x.xp / H.xpNeed(x.level)))}%` })),
        h('small', {}, VL.busy(s, id) ? '🗺️ auf Mission' : inj ? '🤕 angeschlagen' : slot >= 0 ? `Gruppe · Platz ${slot + 1}` : 'Reserve'));
    }), ...TAC_ROSTER.filter((id) => !H.owned(s, id)).map((id) => h('button', { class: 'hero-tile locked',
      onClick: () => toast(H.recruitInfo(s, id).seen ? `${HEROES[id].name} wartet in der Taverne.` : 'Ein neuer Held zeigt sich nach dem nächsten Boss in der Taverne.') },
      h('span', { class: 'recruit-q big' }, '?'), h('b', {}, H.recruitInfo(s, id).seen ? HEROES[id].name : '???'), h('small', {}, '🍺 Taverne')))),
      h('p', { class: 'muted small center' }, 'Tippe einen Helden an: Werte, Ausrüstung, Fähigkeiten und Aufsteigen.')];
  }

  // ---------- Heldenseite ----------
  function page(id) {
    const s = getState(), x = s.heroes[id], st = H.stats(s, id), need = H.xpNeed(x.level), cost = H.levelCost(x.level);
    const R = H.roster(s), i = R.indexOf(id), go = (d) => { open = R[(i + d + R.length) % R.length]; rerender(); };
    const max = H.isMax(s, id), ready = H.canLevel(s, id);
    const upBtn = h('button', { class: 'btn ' + (ready && s.gold >= cost ? 'btn-primary' : 'btn-secondary'), disabled: max || !ready || s.gold < cost, onClick: () => levelUp(id) },
      max ? 'Höchststufe erreicht' : ready ? `⬆ Aufsteigen · ${cost} Gold` : `Aufsteigen ab ${need} EP`);
    const inj = H.injured(s, id);
    const kids = [
      h('div', { class: 'hp-top' },
        h('button', { class: 'btn btn-secondary hp-back', onClick: () => { open = null; rerender(); } }, '‹ Helden'),
        h('div', { class: 'hp-nav' }, h('button', { class: 'hp-arrow', onClick: () => go(-1) }, '‹'), h('button', { class: 'hp-arrow', onClick: () => go(1) }, '›'))),
      h('div', { class: 'hp-stage', style: `--hc:${HERO_COLORS[id]}` }, figure(id, 150),
        h('div', { class: 'hp-name' }, h('b', {}, HEROES[id].name), h('small', {}, ROLE[id]), h('span', { class: 'hp-level' }, `Stufe ${x.level}`))),
      h('div', { class: 'card' },
        h('div', { class: 'xp-line' }, h('span', {}, max ? 'Erfahrung' : `Erfahrung ${x.xp} / ${need}`),
          h('div', { class: 'xp-bar big' }, h('i', { style: `width:${max ? 100 : Math.min(100, Math.round(100 * x.xp / need))}%` }))),
        upBtn,
        !max && !ready ? h('p', { class: 'muted small' }, `Erfahrung gibt es für jeden geschafften Kampf im Lauf, am meisten für den Boss. Aufsteigen kostet dann ${cost} Gold.`) : null,
        inj ? h('div', { class: 'injury' }, h('span', {}, `🤕 Angeschlagen: startet Läufe mit ${pct(TAC_GROWTH.injuryHp)} LP. Noch ${restText(hoursLeft(s, id))}.`),
          h('button', { class: 'btn btn-secondary', disabled: !VL.freeHealReady(s) && s.gold < VL.templeHealCost(s, id), onClick: () => { if (VL.templeHeal(s, id)) { toast(`${HEROES[id].name} ist wieder fit.`); done(); } } },
            VL.freeHealReady(s) ? 'Im Tempel heilen · heute kostenlos' : `Im Tempel heilen · ${VL.templeHealCost(s, id)} Gold`)) : null),
      h('div', { class: 'card stat-grid' },
        stat('❤️', 'Lebenspunkte', String(st.maxHp)), stat('⚔️', 'Schaden', pct(st.dmg)), stat('🎯', 'Krit-Chance', pct(TAC.crit + st.crit)),
        stat('🛡️', 'Schutz', pct(st.armor)), stat('💨', 'Tempo', String(st.speed)), stat('💪', 'Stärke', String(powerOf(id, st)))),
      h('div', { class: 'card' }, h('h3', {}, 'Ausrüstung'), h('div', { class: 'eq-grid' }, TAC_ITEMS.slotOrder.map((slot, k) => {
        const it = H.equipped(s, id)[k];
        return it ? h('div', { class: 'eq-cell' }, h('small', {}, TAC_ITEMS.slots[slot].name), itemChip(it, { onClick: () => pickItem(id, slot) }))
          : h('div', { class: 'eq-cell' }, h('small', {}, TAC_ITEMS.slots[slot].name),
            h('button', { class: 'item-chip empty', onClick: () => pickItem(id, slot) }, h('span', { class: 'item-ico' }, TAC_ITEMS.slots[slot].icon), h('span', { class: 'item-txt' }, h('b', {}, 'leer'), h('small', {}, freeCount(id, slot)))));
      }))),
      h('div', { class: 'card trait-card' }, h('h3', {}, `${TAC_TRAITS[id].icon} Eigenheit: ${TAC_TRAITS[id].name}`), h('p', { class: 'small' }, TAC_TRAITS[id].text)),
      h('div', { class: 'card' }, h('h3', {}, 'Fähigkeiten', H.freePoints(s, id) > 0 ? h('span', { class: 'pill pts' }, `${H.freePoints(s, id)} Punkt${H.freePoints(s, id) > 1 ? 'e' : ''} frei`) : null),
        TAC_HEROES[id].actions.map((a) => skillRow(id, a))),
    ];
    return kids;
  }
  const stat = (ico, label, v) => h('div', { class: 'stat' }, h('span', {}, ico), h('small', {}, label), h('b', {}, v));
  const powerOf = (id, st) => heroPower(id, st.maxHp, st);
  function freeCount(id, slot) {
    const s = getState(), n = s.items.filter((it) => it.slot === slot && fits(it, id) && !H.wearer(s, it.id)).length;
    return n ? `${n} in der Tasche` : 'nichts passendes';
  }
  function skillRow(id, a) {
    const s = getState(), d = TAC_ACTIONS[a], r = H.rank(s, id, a), canUp = H.freePoints(s, id) > 0 && r < TAC_GROWTH.maxRank;
    return h('div', { class: 'skill-row' }, h('span', { class: 'skill-ico' }, d.icon),
      h('div', {}, h('b', {}, d.name, ' ', h('span', { class: 'pips' }, '●'.repeat(r) + '○'.repeat(TAC_GROWTH.maxRank - r))),
        h('small', {}, d.desc), h('small', { class: 'skill-now' }, effectText(a, r, H.stats(s, id).dmg)),
        r < TAC_GROWTH.maxRank ? h('small', { class: 'rank-bonus' }, `Rang ${r + 1}: ` + diffText(id, a, r)) : h('small', { class: 'rank-bonus' }, 'Höchster Rang erreicht')),
      canUp ? h('button', { class: 'skill-plus', onClick: () => { if (H.rankUp(s, id, a)) { toast(`${d.name} jetzt Rang ${r + 1}`); done(); } } }, '+') : null);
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
        h('p', { class: 'center' }, `❤️ ${before.maxHp} → ${after.maxHp} · ⚔️ ${pct(before.dmg)} → ${pct(after.dmg)}`),
        H.freePoints(s, id) > 0 ? h('p', { class: 'center' }, h('b', {}, 'Wähle eine Fähigkeit zum Verbessern:')) : h('p', { class: 'center muted' }, 'Alle Fähigkeiten sind schon auf vollem Rang.'),
        H.freePoints(s, id) <= 0 ? null : h('div', { class: 'rank-pick' }, TAC_HEROES[id].actions.map((a) => {
          const r = H.rank(s, id, a), full = r >= TAC_GROWTH.maxRank;
          return h('button', { class: 'btn btn-secondary rank-btn', disabled: full, onClick: () => { H.rankUp(s, id, a); m.close(); done(); } },
            h('b', {}, `${TAC_ACTIONS[a].icon} ${TAC_ACTIONS[a].name} · Rang ${r}${full ? ' (voll)' : ` → ${r + 1}`}`),
            full ? null : h('small', {}, diffText(id, a, r)));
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
  const gainTag = (g) => h('span', { class: 'gain ' + (g > 0 ? 'up' : g < 0 ? 'down' : '') }, g > 0 ? `💪 +${g}` : g < 0 ? `💪 ${g}` : '±0');

  // Teil für einen Platz wählen
  function pickItem(id, slot) {
    const s = getState(), cur = H.equipped(s, id)[TAC_ITEMS.slotOrder.indexOf(slot)];
    const list = s.items.filter((it) => it.slot === slot && fits(it, id) && it !== cur).sort((a, b) => gain(s, id, b) - gain(s, id, a));
    const m = openModal({
      title: `${TAC_ITEMS.slots[slot].icon} ${TAC_ITEMS.slots[slot].name} für ${HEROES[id].name}`,
      body: h('div', { class: 'pick-list' },
        cur ? h('div', { class: 'pick-cur' }, h('small', {}, 'Angelegt:'), itemChip(cur), h('p', { class: 'small' }, statText(cur.stats))) : null,
        list.length ? list.map((it) => {
          const w = H.wearer(s, it.id), diff = gain(s, id, it);
          return h('div', { class: 'pick-row' }, itemChip(it, { onClick: () => { H.equip(s, id, it.id); m.close(); done(); } }),
            h('small', {}, statText(it.stats) + (w ? ` · trägt ${HEROES[w].name}` : '')),
            gainTag(diff));
        }) : h('p', { class: 'muted small' }, slot === 'waffe' ? `Noch keine Waffe für ${HEROES[id].name}. Waffen findest du in Läufen – Elite-Gegner geben immer ein Teil.` : 'Noch nichts Passendes. Teile findest du in Läufen – Elite-Gegner geben immer eins.')),
      buttons: [...(cur ? [{ label: 'Ablegen', onClick: () => { H.unequip(s, id, slot); done(); } }] : []), { label: 'Schließen' }],
    });
  }

  // ---------- Tasche ----------
  function bag() {
    const s = getState();
    const worn = s.items.filter((it) => H.wearer(s, it.id)).length;
    const items = s.items.filter((it) => !H.wearer(s, it.id)).sort((a, b) => b.rarity - a.rarity || TAC_ITEMS.slotOrder.indexOf(a.slot) - TAC_ITEMS.slotOrder.indexOf(b.slot));
    return [
      h('div', { class: 'card' }, h('h3', {}, '🎒 Tasche'), h('p', { class: 'big-gold' }, h('span', { class: 'coin' }), ' ', h('b', {}, String(s.gold)), ' Gold'),
        h('p', { class: 'muted small' }, 'Gold und Teile aus einem Lauf kommen heim, wenn du gewinnst oder umkehrst. Bei einer Niederlage bleibt die Beute in den Höhlen.')),
      Object.keys(TAC_MATERIALS).some((k) => s.materials?.[k]) ? h('div', { class: 'card' }, h('h3', {}, '🌟 Besondere Materialien'),
        Object.entries(TAC_MATERIALS).filter(([k]) => s.materials?.[k]).map(([k, m]) => h('div', { class: 'mat-row' },
          h('span', { class: 'mat-ico' }, m.icon), h('div', {}, h('b', {}, `${m.name} × ${s.materials[k]}`), h('small', { class: 'muted' }, m.text))))) : null,
      h('div', { class: 'card' }, h('h3', {}, `Ausrüstung (${items.length})`),
        items.length ? h('div', { class: 'bag-grid' }, items.map((it) => h('div', { class: 'bag-cell' }, itemChip(it, { onClick: () => itemInfo(it) }))))
          : h('p', { class: 'muted small' }, worn ? 'Alles ist angelegt.' : 'Noch leer. Elite-Gegner geben immer ein Teil (mindestens selten), normale Kämpfe und Truhen manchmal.'),
        worn ? h('p', { class: 'muted small' }, `${worn} ${worn > 1 ? 'Teile tragen' : 'Teil trägt'} deine Helden – zu sehen auf der Heldenseite. Ablegen bringt sie hierher zurück.`) : null),
    ];
  }
  function itemInfo(it) {
    const s = getState(), w = H.wearer(s, it.id), R = TAC_ITEMS.rarities[it.rarity];
    const defensive = !!(it.stats.hp || it.stats.armor);
    const rows = H.roster(getState()).filter((id) => fits(it, id))
      .map((id) => ({ id, g: gain(s, id, it), cur: H.equipped(s, id)[TAC_ITEMS.slotOrder.indexOf(it.slot)] }))
      .map((r) => ({ ...r, front: defensive && s.party.indexOf(r.id) >= 0 && s.party.indexOf(r.id) < 2 }))
      .sort((a, b) => (b.id === w) - (a.id === w) || b.g - a.g || b.front - a.front);
    const m = openModal({
      title: it.name,
      body: h('div', {},
        h('p', {}, h('b', { style: `color:${R.color}` }, R.name), ` · ${TAC_ITEMS.slots[it.slot].name}${it.hero ? ` · nur für ${HEROES[it.hero].name}` : ''}`),
        h('p', {}, statText(it.stats)),
        w ? h('p', { class: 'muted small' }, `Trägt gerade ${HEROES[w].name}.`) : null,
        h('p', { class: 'small' }, h('b', {}, 'Wem bringt es am meisten?'), ' 💪 = Stärke-Gewinn gegenüber dem jetzigen Teil'),
        h('div', { class: 'gain-list' }, rows.map(({ id, g, cur, front }, i) => {
          const wears = w === id, best = i === 0 && g > 0 && !wears, inParty = s.party.includes(id);
          return h('button', { class: 'gain-row' + (best ? ' best' : '') + (wears ? ' wears' : '') + (g < 0 ? ' worse' : ''), disabled: wears,
            onClick: () => { H.equip(s, id, it.id); m.close(); toast(`${HEROES[id].name} trägt jetzt ${it.name}`); done(); } },
            avatar(id, 40),
            h('span', { class: 'gain-who' }, h('b', {}, HEROES[id].name + (inParty ? '' : ' ·  Reserve')),
              front && !wears ? h('small', { class: 'gain-hint' }, `🛡️ vorne auf Platz ${s.party.indexOf(id) + 1}`) : null,
              h('small', {}, wears ? 'trägt es gerade' : cur ? `statt ${cur.name} (${TAC_ITEMS.rarities[cur.rarity].name.toLowerCase()})` : 'Platz ist leer')),
            wears ? h('span', { class: 'gain' }, '✔') : gainTag(g),
            best ? h('i', { class: 'gain-best' }, '⭐ am meisten') : null);
        })),
        w ? h('p', { class: 'muted small' }, `Wenn du es jemand anderem gibst, legt ${HEROES[w].name} es ab.`) : null),
      buttons: [...(w ? [] : [{ label: `Verkaufen · +${sellValue(it)} Gold`, onClick: () => { const g = H.sell(s, it.id); toast(`+${g} Gold`); done(); } }]), { label: 'Schließen' }],
    });
  }

  return {
    heroesTab: () => (open ? page(open) : grid()),
    bagTab: bag,
    reset: () => { open = null; },
  };
}
