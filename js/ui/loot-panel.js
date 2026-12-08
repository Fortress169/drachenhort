// Tab „Beute“: angelegte Ausrüstung, Rucksack, Detailfenster. Logik steckt in game/items.js.
import { BALANCE as B } from '../config/balance.js';
import { RARITIES, SLOTS, SLOT_IDS, AFFIXES, BASE_LABELS, LEGENDARIES } from '../config/content.js';
import { baseValue, powerDelta, isUpgrade, salvageValue, itemUpgradeStatus, findItem, junk, maxPlus, bestUpgrades } from '../game/items.js';
import { level } from '../game/village.js';
import { h, setText, coin } from './dom.js';
import { openModal } from './modal.js';
import { fmt, fmtPct } from './format.js';

const ICONS = {
  weapon: '<path d="M5 19 17 7l2-4-4 2L3 17M7 13l4 4M4 16l4 4"/>',
  armor: '<path d="M8 3 4 6v5h3v10h10V11h3V6l-4-3-2 2h-4z"/>',
  helm: '<path d="M4 17v-4a8 8 0 0 1 16 0v4h-6v-4h-4v4z"/>',
  amulet: '<path d="M7 3l5 7 5-7"/><circle cx="12" cy="15" r="5"/>',
};
export function slotIcon(slot) {
  const el = h('span', { class: 'slot-icon' });
  el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[slot]}</svg>`;
  return el;
}
export function staubIcon() { return h('span', { class: 'staub', 'aria-hidden': 'true' }); }

function itemLines(item) {
  const lines = [BASE_LABELS[B.loot.base[item.slot].stat](baseValue(item))];
  for (const a of item.affixes) lines.push(AFFIXES[a.stat].label(a.value));
  return lines;
}

function tile(item, { badge = '', onClick } = {}) {
  const r = RARITIES[item.rarity];
  return h('button', { class: `tile r${item.rarity}`, style: `--rc:${r.color}`, onClick, 'aria-label': item.name },
    slotIcon(item.slot),
    item.plus ? h('span', { class: 'tile-plus' }, '+' + item.plus) : null,
    h('span', { class: 'tile-lvl' }, 'St. ' + item.ilvl),
    badge ? h('span', { class: 'tile-badge ' + badge }, badge === 'up' ? '▲' : '') : null);
}

export function createLootTab({ getState, actions }) {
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
      eqRow),
    h('section', { class: 'card' },
      h('div', { class: 'card-head' }, h('h3', {}, 'Rucksack'), bagCount),
      h('div', { class: 'btn-row' }, bestBtn, junkBtn),
      bagGrid,
      autoBox));

  let lastKey = '';
  function update() {
    const s = getState(), inv = s.inventory;
    setText(staubText, `${fmt(s.resources.staub)} Staub`);
    setText(bagCount, `${inv.bag.length} / ${B.loot.bagSize}`);
    const ups = bestUpgrades(s);
    bestBtn.disabled = ups.length === 0;
    const j = junk(s);
    setText(junkBtn, j.length ? `${j.length} Schlechtere zerlegen` : 'Nichts zu zerlegen');
    junkBtn.disabled = j.length === 0;
    autoBox.hidden = level(s, 'schmiede') <= 0;

    // Nur neu bauen, wenn sich etwas geändert hat (sonst flackern Tipps)
    const key = JSON.stringify([SLOT_IDS.map((x) => inv.equipped[x] && [inv.equipped[x].id, inv.equipped[x].plus]), inv.bag.map((x) => x.id), inv.autoSalvage, s.gold >= 0 && SLOT_IDS.map((x) => inv.equipped[x] && itemUpgradeStatus(s, inv.equipped[x]).ok)]);
    if (key === lastKey) return;
    lastKey = key;
    for (const slot of SLOT_IDS) {
      const it = inv.equipped[slot];
      const st = it && itemUpgradeStatus(s, it);
      slotEls[slot].replaceChildren(
        it ? tile(it, { badge: st.ok ? 'plus' : '', onClick: () => showItem(it.id) })
           : h('div', { class: 'tile empty' }, slotIcon(slot)),
        h('span', { class: 'eq-label' }, SLOTS[slot].name));
    }
    const sorted = [...inv.bag].sort((a, b) => (isUpgrade(s, b) - isUpgrade(s, a)) || (b.rarity - a.rarity) || (b.ilvl - a.ilvl));
    bagGrid.replaceChildren(...(sorted.length
      ? sorted.map((it) => tile(it, { badge: isUpgrade(s, it) ? 'up' : '', onClick: () => showItem(it.id) }))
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
      body: h('p', {}, `${j.length} Teile, die Bruno nicht stärker machen, werden zu `, staubIcon(), ` ${fmt(staub)} Sternenstaub. Legendäres bleibt immer erhalten.`),
      buttons: [{ label: 'Zerlegen', primary: true, onClick: () => actions.salvageJunk() }, { label: 'Abbrechen' }],
    });
  }

  function showItem(id) {
    const s = getState();
    const item = findItem(s, id);
    if (!item) return;
    const equipped = s.inventory.equipped[item.slot];
    const isEquipped = equipped && equipped.id === item.id;
    const r = RARITIES[item.rarity];
    const lines = itemLines(item);
    const body = h('div', { class: 'item-detail' },
      h('div', { class: 'detail-head' }, tile(item),
        h('div', {}, h('div', { class: 'detail-name', style: `color:${r.color}` }, item.name + (item.plus ? ` +${item.plus}` : '')),
          h('div', { class: 'small muted' }, `${r.name} · ${SLOTS[item.slot].name} · Gegenstandsstufe ${item.ilvl}`))),
      h('ul', { class: 'stat-list' }, lines.map((l) => h('li', {}, l))),
      item.legendary ? h('p', { class: 'legend-text' }, LEGENDARIES[item.legendary].text) : null);
    if (!isEquipped) {
      const d = powerDelta(s, item);
      body.append(h('p', { class: 'compare ' + (d > 0.004 ? 'up' : d < -0.004 ? 'down' : '') },
        equipped ? `Kampfkraft ${d >= 0 ? '+' : ''}${fmtPct(d, 1)} gegenüber „${equipped.name}${equipped.plus ? ' +' + equipped.plus : ''}“`
          : `Kampfkraft +${fmtPct(d, 1)} (Platz ist noch leer)`));
      if (equipped) body.append(h('p', { class: 'small muted' }, 'Angelegt: ' + itemLines(equipped).join(' · ')));
    }
    const buttons = [];
    if (!isEquipped) {
      buttons.push({ label: 'Anlegen', primary: true, onClick: () => actions.equip(item.id) });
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
