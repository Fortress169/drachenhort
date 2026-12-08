// Tab „Beute“: angelegte Ausrüstung, Rucksack, Detailfenster. Logik steckt in game/items.js.
import { BALANCE as B } from '../config/balance.js';
import { RARITIES, SLOTS, SLOT_IDS, AFFIXES, BASE_LABELS, LEGENDARIES, HEROES, HERO_IDS } from '../config/content.js';
import { baseValue, powerDelta, isUpgrade, salvageValue, itemUpgradeStatus, findItem, junk, maxPlus, bestUpgrades, canUse, bestHeroFor, ownerOf } from '../game/items.js';
import { level } from '../game/village.js';
import { heroStats, heroPower } from '../game/hero.js';
import { h, setText, coin } from './dom.js';
import { openModal } from './modal.js';
import { segmented, onSwipe } from './widgets.js';
import { fmt, fmtPct } from './format.js';

const ICONS = {
  weapon: '<path d="M5 19 17 7l2-4-4 2L3 17M7 13l4 4M4 16l4 4"/>',
  armor: '<path d="M8 3 4 6v5h3v10h10V11h3V6l-4-3-2 2h-4z"/>',
  helm: '<path d="M4 17v-4a8 8 0 0 1 16 0v4h-6v-4h-4v4z"/>',
  amulet: '<path d="M7 3l5 7 5-7"/><circle cx="12" cy="15" r="5"/>',
  bow: '<path d="M6 3c8 3 8 15 0 18M6 3v18M4 12h15m-3-3 3 3-3 3"/>',
};
export function slotIcon(slot, forHero) {
  const el = h('span', { class: 'slot-icon' });
  const key = slot === 'weapon' && forHero === 'wren' ? 'bow' : slot;
  el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[key]}</svg>`;
  return el;
}
export function staubIcon() { return h('span', { class: 'staub', 'aria-hidden': 'true' }); }

function itemLines(item) {
  const lines = [BASE_LABELS[B.loot.base[item.slot].stat](baseValue(item))];
  for (const a of item.affixes) lines.push(AFFIXES[a.stat].label(a.value));
  return lines;
}

// badgeFor: für wen das Teil eine Verbesserung ist (färbt den Pfeil)
function tile(item, { badge = '', onClick, badgeFor = '' } = {}) {
  const r = RARITIES[item.rarity];
  return h('button', { class: `tile r${item.rarity}` + (badgeFor ? ' for-' + badgeFor : ''), style: `--rc:${r.color}`, onClick, 'aria-label': item.name },
    slotIcon(item.slot, item.for),
    item.plus ? h('span', { class: 'tile-plus' }, '+' + item.plus) : null,
    h('span', { class: 'tile-lvl' }, 'St. ' + item.ilvl),
    badge ? h('span', { class: 'tile-badge ' + badge }, badge === 'up' ? '▲' : '') : null);
}

function slotName(item) {
  return item.slot === 'weapon' ? (item.for === 'wren' ? 'Bogen' : 'Schwert') : SLOTS[item.slot].name;
}

export function createLootTab({ getState, actions }) {
  let sel = 'bruno';
  const pick = (hid) => { sel = hid; lastKey = ''; update(); };
  const seg = segmented(HERO_IDS.map((id) => ({ id, label: HEROES[id].name, avatar: true, sub: '' })), pick);
  const slotEls = {};
  const eqRow = h('div', { class: 'eq-row' }, SLOT_IDS.map((slot) => (slotEls[slot] = h('div', { class: 'eq-slot' }))));
  const bagGrid = h('div', { class: 'bag' });
  const bagCount = h('span', { class: 'pill' });
  const staubText = h('b');
  const bestBtn = h('button', { class: 'btn btn-primary', onClick: () => actions.equipBest() }, 'Bestes anlegen');
  const junkBtn = h('button', { class: 'btn btn-secondary', onClick: () => confirmJunk() });
  const autoRow = h('div', { class: 'auto-row' });
  const autoBox = h('div', {}, h('p', { class: 'small muted' }, 'Automatisch zerlegen (außer Verbesserungen):'), autoRow);

  const el = h('div', { class: 'tab' },
    h('section', { class: 'card' },
      h('div', { class: 'card-head' }, h('h3', {}, 'Angelegt'), h('span', { class: 'pill' }, staubIcon(), ' ', staubText)),
      seg.el,
      eqRow),
    h('section', { class: 'card' },
      h('div', { class: 'card-head' }, h('h3', {}, 'Rucksack'), bagCount),
      h('div', { class: 'btn-row' }, bestBtn, junkBtn),
      bagGrid,
      autoBox));

  onSwipe(el, (dir) => { const pt = getState().party, i = pt.indexOf(sel); if (pt[i + dir]) pick(pt[i + dir]); });
  let lastKey = '';
  function update() {
    const s = getState(), inv = s.inventory;
    setText(staubText, `${fmt(s.resources.staub)} Staub`);
    setText(bagCount, `${inv.bag.length} / ${B.loot.bagSize}`);
    bagCount.classList.toggle('warn', inv.bag.length >= B.loot.bagSize - 3);
    const ups = bestUpgrades(s);
    bestBtn.disabled = ups.length === 0;
    setText(bestBtn, ups.length ? `Bestes anlegen (${ups.length})` : inv.bag.length ? 'Alles angelegt ✓' : 'Nichts anzulegen');
    const j = junk(s);
    setText(junkBtn, j.length ? `${j.length} Schlechtere zerlegen` : 'Nichts zu zerlegen');
    junkBtn.disabled = j.length === 0;
    autoBox.hidden = level(s, 'schmiede') <= 0;
    if (!s.party.includes(sel)) sel = s.party[0];
    const byHero = {};
    for (const u of ups) byHero[u.hero] = (byHero[u.hero] || 0) + 1;
    seg.update({ selected: sel, visible: s.party, counts: byHero,
      subs: Object.fromEntries(s.party.map((id) => [id, `Kampfkraft ${fmt(Math.sqrt(heroPower(heroStats(s, id))))}`])) });

    // Nur neu bauen, wenn sich etwas geändert hat (sonst flackern Tipps)
    const eqAll = s.party.map((hid) => SLOT_IDS.map((x) => { const it = inv.equipped[hid][x]; return it && [it.id, it.plus, itemUpgradeStatus(s, it).ok]; }));
    const key = JSON.stringify([sel, s.party, eqAll, inv.bag.map((x) => x.id), inv.autoSalvage]);
    if (key === lastKey) return;
    lastKey = key;
    const eq = inv.equipped[sel];
    for (const slot of SLOT_IDS) {
      const it = eq[slot];
      const st = it && itemUpgradeStatus(s, it);
      slotEls[slot].replaceChildren(
        it ? tile(it, { badge: st.ok ? 'plus' : '', onClick: () => showItem(it.id) })
           : h('div', { class: 'tile empty' }, slotIcon(slot, sel)),
        h('span', { class: 'eq-label' }, slot === 'weapon' ? (sel === 'wren' ? 'Bogen' : 'Schwert') : SLOTS[slot].name));
    }
    const sorted = [...inv.bag].sort((a, b) => (isUpgrade(s, b) - isUpgrade(s, a)) || (b.rarity - a.rarity) || (b.ilvl - a.ilvl));
    bagGrid.replaceChildren(...(sorted.length
      ? sorted.map((it) => {
        const up = isUpgrade(s, it);
        const forHero = up && s.party.length > 1 ? bestHeroFor(s, it) : '';
        return tile(it, { badge: up ? 'up' : '', badgeFor: forHero, onClick: () => showItem(it.id) });
      })
      : [h('p', { class: 'muted small' }, 'Noch leer. Gegner lassen ab und zu Ausrüstung fallen, Elite-Gegner und Bosse öfter.')]));
    autoRow.replaceChildren(...[0, 1, 2].map((r) => h('label', { class: 'chip', style: `--rc:${RARITIES[r].color}` },
      h('input', { type: 'checkbox', checked: inv.autoSalvage[r] || null, onChange: (e) => actions.setAutoSalvage(r, e.target.checked) }),
      RARITIES[r].name)));
  }

  function confirmJunk() {
    const s = getState();
    const j = junk(s);
    const staub = j.reduce((a, it) => a + salvageValue(it), 0);
    openModal({
      title: 'Schlechtere zerlegen?',
      body: h('p', {}, `${j.length} Teile, die ${s.party.length > 1 ? 'niemanden in der Gruppe' : 'Bruno nicht'} stärker machen, werden zu `, staubIcon(), ` ${fmt(staub)} Sternenstaub. Legendäres bleibt immer erhalten.`),
      buttons: [{ label: 'Zerlegen', primary: true, onClick: () => actions.salvageJunk() }, { label: 'Abbrechen' }],
    });
  }

  function showItem(id) {
    const s = getState();
    const item = findItem(s, id);
    if (!item) return;
    const owner = ownerOf(s, item.id);
    const isEquipped = !!owner;
    const two = s.party.length > 1;
    const r = RARITIES[item.rarity];
    const lines = itemLines(item);
    const onlyFor = item.slot === 'weapon' && two ? ` · nur für ${HEROES[item.for || 'bruno'].name}` : '';
    const body = h('div', { class: 'item-detail' },
      h('div', { class: 'detail-head' }, tile(item),
        h('div', {}, h('div', { class: 'detail-name', style: `color:${r.color}` }, item.name + (item.plus ? ` +${item.plus}` : '')),
          h('div', { class: 'small muted' }, `${r.name} · ${slotName(item)} · Gegenstandsstufe ${item.ilvl}${onlyFor}`),
          owner && two ? h('div', { class: 'eq-owner' }, `Trägt: ${HEROES[owner].name}`) : null)),
      h('ul', { class: 'stat-list' }, lines.map((l) => h('li', {}, l))),
      item.legendary ? h('p', { class: 'legend-text' }, LEGENDARIES[item.legendary].text) : null);
    const buttons = [];
    if (!isEquipped) {
      // Vergleich für jede Heldin / jeden Helden, der das Teil tragen kann (bester zuerst)
      const best = bestHeroFor(s, item);
      const heroes = s.party.filter((hid) => canUse(item, hid)).sort((a, b) => (b === best) - (a === best));
      for (const hid of heroes) {
        const equipped = s.inventory.equipped[hid][item.slot];
        const d = powerDelta(s, item, hid);
        const who = two ? `${HEROES[hid].name}: ` : '';
        body.append(h('p', { class: 'compare ' + (d > 0.004 ? 'up' : d < -0.004 ? 'down' : '') },
          who + (equipped ? `Kampfkraft ${d >= 0 ? '+' : ''}${fmtPct(d, 1)} gegenüber „${equipped.name}${equipped.plus ? ' +' + equipped.plus : ''}“`
            : `Kampfkraft +${fmtPct(d, 1)} (Platz ist noch leer)`)));
        if (equipped && !two) body.append(h('p', { class: 'small muted' }, 'Angelegt: ' + itemLines(equipped).join(' · ')));
        buttons.push({ label: two ? `${HEROES[hid].name} anlegen` : 'Anlegen', primary: hid === best, onClick: () => actions.equip(item.id, hid) });
      }
      buttons.push({ label: `Zerlegen (+${fmt(salvageValue(item))} Staub)`, danger: item.rarity >= 3, onClick: () => actions.salvage(item.id) });
    } else {
      const st = itemUpgradeStatus(s, item);
      if (st.cost) {
        buttons.push({
          label: `Verbessern auf +${item.plus + 1} · ${fmt(st.cost.gold)} Gold · ${fmt(st.cost.staub)} Staub`,
          primary: st.ok,
          onClick: () => { if (!st.ok) return false; actions.upgradeItem(item.id); setTimeout(() => showItem(item.id), 200); },
        });
        if (!st.ok) body.append(h('p', { class: 'small muted' }, `Max. +${maxPlus(s)} (Schmiede-Stufe). Dir fehlen noch Gold oder Sternenstaub.`));
      } else if (st.reason) body.append(h('p', { class: 'small muted' }, st.reason + '.'));
    }
    buttons.push({ label: 'Schließen' });
    openModal({ title: '', body, buttons });
  }

  return { el, update, showItem };
}
