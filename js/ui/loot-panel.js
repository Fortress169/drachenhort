// Tab „Beute“: angelegte Ausrüstung, Rucksack, Detailfenster. Logik steckt in game/items.js.
import { roster } from '../core/roster.js';
import { BALANCE as B } from '../config/balance.js';
import { RARITIES, SLOTS, SLOT_IDS, LEGENDARIES, HEROES, HERO_IDS, WEAPON_NAMES, FORMATION } from '../config/content.js';
import { baseValue, affixValue, isUpgrade, salvageValue, itemUpgradeStatus, findItem, junk, maxPlus, bestUpgrades, canUse, bestHeroFor, ownerOf } from '../game/items.js';
import { level } from '../game/village.js';
import { heroStats, heroPower } from '../game/hero.js';
import { h, setText, coin } from './dom.js';
import { openModal } from './modal.js';
import { segmented, onSwipe, avatar } from './widgets.js';
import { fmt, fmtPct } from './format.js';

const ICONS = {
  weapon: '<path d="M5 19 17 7l2-4-4 2L3 17M7 13l4 4M4 16l4 4"/>',
  armor: '<path d="M8 3 4 6v5h3v10h10V11h3V6l-4-3-2 2h-4z"/>',
  helm: '<path d="M4 17v-4a8 8 0 0 1 16 0v4h-6v-4h-4v4z"/>',
  amulet: '<path d="M7 3l5 7 5-7"/><circle cx="12" cy="15" r="5"/>',
  bow: '<path d="M6 3c8 3 8 15 0 18M6 3v18M4 12h15m-3-3 3 3-3 3"/>',
  staff: '<path d="M6 21 15.5 8.5"/><circle cx="17.5" cy="6.5" r="3"/><path d="M20.5 2.5v2M22 4h-2M13 3.5l1 1"/>',
  daggers: '<path d="M4 20 12 12M12 12l6-8 1 1-8 6M20 20l-8-8M12 12 6 4 5 5l8 6"/>',
  mace: '<path d="M5 21 13 11"/><circle cx="16" cy="8" r="4"/><path d="M16 2v2M16 12v2M10 8h2M20 8h2M12 4l1.4 1.4M18.6 10.6 20 12M12 12l1.4-1.4M18.6 5.4 20 4"/>',
};
export function slotIcon(slot, forHero) {
  const el = h('span', { class: 'slot-icon' });
  const key = slot === 'weapon' && forHero === 'wren' ? 'bow' : slot === 'weapon' && forHero === 'fizzwick' ? 'staff' : slot === 'weapon' && forHero === 'sela' ? 'mace' : slot === 'weapon' && forHero === 'nyx' ? 'daggers' : slot;
  el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[key]}</svg>`;
  return el;
}
export function staubIcon() { return h('span', { class: 'staub', 'aria-hidden': 'true' }); }

// badgeFor: für wen das Teil eine Verbesserung ist (färbt den Pfeil)
function tile(item, { badge = '', onClick, badgeFor = '', delta = null } = {}) {
  const r = RARITIES[item.rarity];
  return h('button', { class: `tile r${item.rarity}` + (badgeFor ? ' for-' + badgeFor : ''), style: `--rc:${r.color}`, onClick, 'aria-label': item.name },
    slotIcon(item.slot, item.for),
    item.plus ? h('span', { class: 'tile-plus' }, '+' + item.plus) : null,
    delta != null ? h('span', { class: 'tile-lvl delta' }, signPct(delta).replace(',0 ', ' ').replace(' %', '%'))
      : h('span', { class: 'tile-lvl' }, 'St. ' + item.ilvl),
    badge ? h('span', { class: 'tile-badge ' + badge }, badge === 'up' ? '▲' : '') : null);
}

function slotName(item) {
  return item.slot === 'weapon' ? WEAPON_NAMES[item.for || 'bruno'] : SLOTS[item.slot].name;
}

// ---------- Werte-Vergleich ----------
const STAT_ROWS = [
  ['atk', 'Angriff', false], ['hp', 'Leben', false], ['armor', 'Rüstung', false], ['crit', 'Krit-Chance', true],
  ['atkPct', 'Angriff in %', true], ['hpPct', 'Leben in %', true], ['critDmg', 'Krit-Schaden', true],
  ['speed', 'Angriffstempo', true], ['goldPct', 'Gold', true], ['xpPct', 'Erfahrung', true],
];
function num(v) { return Math.abs(v) < 10 ? (Math.round(v * 10) / 10).toString().replace('.', ',') : fmt(Math.round(v)); }
function fmtStat(v, pctStat) { return pctStat ? (v * 100).toFixed(1).replace('.', ',').replace(',0', '') + ' %' : num(v); }
function signPct(d) { return (d >= 0 ? '+' : '−') + Math.abs(d * 100).toFixed(1).replace('.', ',') + ' %'; }

function itemStatMap(item) {
  const m = {};
  if (!item) return m;
  m[B.loot.base[item.slot].stat] = baseValue(item);
  for (const a of item.affixes) m[a.stat] = (m[a.stat] || 0) + affixValue(item, a);
  return m;
}

// Kampfkraft so, wie sie im Held-Tab steht (Wurzel), Veränderung in %
function displayDelta(s, item, hid) {
  const now = Math.sqrt(heroPower(heroStats(s, hid)));
  const eq = { ...s.inventory.equipped[hid], [item.slot]: item };
  return Math.sqrt(heroPower(heroStats(s, hid, eq))) / now - 1;
}

function deltaCell(d, pctStat) {
  if (Math.abs(d) < (pctStat ? 0.0005 : 0.05)) return h('td', { class: 'd' }, '–');
  return h('td', { class: 'd ' + (d > 0 ? 'up' : 'down') }, (d > 0 ? '▲ +' : '▼ −') + fmtStat(Math.abs(d), pctStat));
}

// Tabelle: Wert | (alt) | neu | Unterschied. other = null → nur die Werte des Teils.
function compareTable(item, other, { mode = 'compare', flash = new Set(), gain = 'Zuwachs' } = {}) {
  const a = itemStatMap(item), b = itemStatMap(other);
  const rows = STAT_ROWS.filter(([k]) => a[k] || b[k]);
  const up = mode === 'upgrade';
  const head = !other ? null : up
    ? h('tr', {}, h('th', {}, ''), h('th', {}, 'Wert'), h('th', {}, gain))
    : h('tr', {}, h('th', {}, ''), h('th', {}, 'angelegt'), h('th', {}, 'dieses'), h('th', {}, ''));
  return h('table', { class: 'cmp' + (other ? '' : ' single') },
    head ? h('thead', {}, head) : null,
    h('tbody', {}, rows.map(([k, label, p]) => {
      const nv = a[k] || 0, ov = b[k] || 0;
      if (!other) return h('tr', {}, h('td', {}, label), h('td', { class: 'v' }, '+' + fmtStat(nv, p)));
      // Verbessern: nur der Wert jetzt und was dazukommt
      if (up) return h('tr', { class: flash.has('all') && Math.abs(nv - ov) > 1e-9 ? 'flash' : '' },
        h('td', {}, label), h('td', { class: 'v' }, '+' + fmtStat(ov, p)), deltaCell(nv - ov, p));
      return h('tr', { class: flash.has('all') && Math.abs(nv - ov) > 1e-9 ? 'flash' : '' },
        h('td', {}, label),
        h('td', { class: 'v old' }, ov ? '+' + fmtStat(ov, p) : '–'),
        h('td', { class: 'v' }, nv ? '+' + fmtStat(nv, p) : '–'),
        deltaCell(nv - ov, p));
    })));
}

// Auswirkung auf den Helden: Kampfkraft groß, darunter die Werte, die sich ändern
function effectBox(s, hid, newEq, title) {
  const a = heroStats(s, hid), b = heroStats(s, hid, newEq);
  const pa = Math.sqrt(heroPower(a)), pb = Math.sqrt(heroPower(b));
  const d = pb / pa - 1;
  const cls = d > 0.002 ? 'up' : d < -0.002 ? 'down' : '';
  const rows = [
    ['Leben', a.maxHp, b.maxHp, false], ['Angriff', a.atk, b.atk, false], ['Rüstung', a.armor, b.armor, false],
    ['Angriffe/s', 1 / a.interval, 1 / b.interval, false], ['Krit-Chance', a.crit, b.crit, true], ['Krit-Schaden', a.critMult, b.critMult, true],
    ['Gold-Bonus', a.goldMult, b.goldMult, true], ['Erfahrung', a.xpMult, b.xpMult, true],
  ].filter(([, x, y, p]) => Math.abs(y - x) > (p ? 0.0005 : 0.05));
  // Kleine Änderungen bei großen Zahlen mit Nachkommastelle, sonst stünde da „37 → 37“
  const f = (v, p, fine) => p ? fmtPct(v, fine ? 2 : 1) : fine ? v.toFixed(1).replace('.', ',') : num(v);
  return h('div', { class: 'effect-box ' + cls },
    h('div', { class: 'small muted' }, title),
    h('div', { class: 'power-line' },
      avatar(hid, 30),
      h('span', {}, 'Kampfkraft'),
      h('b', {}, `${fmt(pa)} → ${fmt(pb)}`),
      h('span', { class: 'power-delta' }, cls === 'up' ? '▲ ' + signPct(d) : cls === 'down' ? '▼ ' + signPct(d) : '±0 %')),
    rows.length ? h('div', { class: 'effect-rows' }, rows.map(([label, x, y, p]) =>
      h('div', { class: 'effect-row ' + (y > x ? 'up' : 'down') }, h('span', {}, label), h('span', {}, `${f(x, p, Math.abs(y - x) < (p ? 0.001 : 1))} → `, h('b', {}, f(y, p, Math.abs(y - x) < (p ? 0.001 : 1))))))) : null);
}

// Kurzform für Verbessern: nur die Kampfkraft vorher → nachher
function powerMini(s, hid, newEq) {
  const pa = Math.sqrt(heroPower(heroStats(s, hid))), pb = Math.sqrt(heroPower(heroStats(s, hid, newEq)));
  const d = pb / pa - 1;
  return h('div', { class: 'power-mini' },
    h('span', {}, `Kampfkraft ${HEROES[hid].name}`),
    h('span', { class: 'pm-val' }, h('b', {}, `${fmt(pa)} → ${fmt(pb)}`), h('span', { class: 'pm-d' }, `▲ ${signPct(d)}`)));
}

function costChip(icon, need, have) {
  return h('span', { class: 'cost-chip' + (have < need ? ' short' : '') }, icon, h('b', {}, fmt(need)), h('small', {}, ` / ${fmt(have)}`));
}

export function createLootTab({ getState, actions }) {
  let sel = 'bruno';
  const pick = (hid) => { sel = hid; lastKey = ''; update(); };
  const seg = segmented(FORMATION.map((id) => ({ id, label: HEROES[id].name, avatar: true, sub: '' })), pick);
  const slotEls = {};
  const eqRow = h('div', { class: 'eq-row' }, SLOT_IDS.map((slot) => (slotEls[slot] = h('div', { class: 'eq-slot' }))));
  const bagGrid = h('div', { class: 'bag' });
  const bagCount = h('span', { class: 'pill' });
  const staubText = h('b');
  const bestBtn = h('button', { class: 'btn btn-primary', onClick: () => actions.equipBest() }, 'Bestes anlegen');
  const junkBtn = h('button', { class: 'btn btn-secondary', onClick: () => confirmJunk() });
  const autoRow = h('div', { class: 'auto-row' });
  const legHint = h('p', { class: 'small muted' }, 'Achtung: Besondere Effekte legendärer Teile (z. B. Kochtopf, Steinherz) zählen nicht zur Kampfkraft und gehen beim Zerlegen verloren.');
  const autoSum = h('small', { class: 'muted' });
  const autoBox = h('details', { class: 'auto-box' }, h('summary', {}, h('span', {}, 'Automatisch zerlegen'), autoSum),
    h('p', { class: 'small muted' }, 'Neue Beute dieser Seltenheiten wird sofort zu Sternenstaub (außer sie ist eine Verbesserung):'), autoRow, legHint);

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

  onSwipe(el, (dir) => { const pt = roster(getState()), i = pt.indexOf(sel); if (pt[i + dir]) pick(pt[i + dir]); });
  let lastKey = '';
  function update() {
    const s = getState(), inv = s.inventory;
    setText(staubText, `${fmt(s.resources.staub)} Staub`);
    setText(bagCount, `${inv.bag.length} / ${B.loot.bagSize}`);
    bagCount.classList.toggle('warn', inv.bag.length >= B.loot.bagSize - 3);
    const ups = bestUpgrades(s);
    bestBtn.disabled = ups.length === 0;
    setText(bestBtn, ups.length ? `Bestes für alle (${ups.length})` : inv.bag.length ? 'Alles angelegt ✓' : 'Nichts anzulegen');
    const on = [0, 1, 2, 3, 4].filter((r) => inv.autoSalvage[r]).map((r) => RARITIES[r].name);
    setText(autoSum, on.length ? on.join(', ') : 'aus');
    const j = junk(s, true);
    setText(junkBtn, j.length ? `${j.length} Schlechtere zerlegen` : 'Nichts zu zerlegen');
    junkBtn.disabled = j.length === 0;
    autoBox.hidden = level(s, 'schmiede') <= 0;
    if (!roster(s).includes(sel)) sel = roster(s)[0];
    const byHero = {};
    for (const u of ups) byHero[u.hero] = (byHero[u.hero] || 0) + 1;
    seg.update({ selected: sel, visible: roster(s), counts: byHero,
      subs: Object.fromEntries(roster(s).map((id) => [id, `${roster(s).length >= 3 ? 'Kraft' : 'Kampfkraft'} ${fmt(Math.sqrt(heroPower(heroStats(s, id))))}`])) });

    // Nur neu bauen, wenn sich etwas geändert hat (sonst flackern Tipps)
    const eqAll = roster(s).map((hid) => SLOT_IDS.map((x) => { const it = inv.equipped[hid][x]; return it && [it.id, it.plus, itemUpgradeStatus(s, it).ok]; }));
    const key = JSON.stringify([sel, roster(s), eqAll, inv.bag.map((x) => x.id), inv.autoSalvage]);
    if (key === lastKey) return;
    lastKey = key;
    const eq = inv.equipped[sel];
    for (const slot of SLOT_IDS) {
      const it = eq[slot];
      const st = it && itemUpgradeStatus(s, it);
      slotEls[slot].replaceChildren(
        it ? tile(it, { badge: st.ok ? 'plus' : '', onClick: () => showItem(it.id) })
           : h('div', { class: 'tile empty' }, slotIcon(slot, sel)),
        h('span', { class: 'eq-label' }, slot === 'weapon' ? WEAPON_NAMES[sel] : SLOTS[slot].name));
    }
    const sorted = [...inv.bag].sort((a, b) => (isUpgrade(s, b) - isUpgrade(s, a)) || (b.rarity - a.rarity) || (b.ilvl - a.ilvl));
    bagGrid.replaceChildren(...(sorted.length
      ? sorted.map((it) => {
        const up = isUpgrade(s, it);
        const best = up ? bestHeroFor(s, it) : '';
        const forHero = up && roster(s).length > 1 ? best : '';
        return tile(it, { badge: up ? 'up' : '', badgeFor: forHero, delta: up ? displayDelta(s, it, best) : null, onClick: () => showItem(it.id) });
      })
      : [h('p', { class: 'muted small' }, 'Noch leer. Gegner lassen ab und zu Ausrüstung fallen, Elite-Gegner und Bosse öfter.')]));
    autoRow.replaceChildren(...[0, 1, 2, 3, 4].map((r) => h('label', { class: 'chip', style: `--rc:${RARITIES[r].color}` },
      h('input', { type: 'checkbox', checked: inv.autoSalvage[r] || null, onChange: (e) => actions.setAutoSalvage(r, e.target.checked) }),
      RARITIES[r].name)));
    legHint.hidden = !inv.autoSalvage[4];
  }

  function confirmJunk() {
    const s = getState();
    const normal = junk(s, false);
    const legs = junk(s, true).filter((it) => it.rarity >= 4);
    let withLeg = normal.length === 0; // nur Legendäres übrig → gleich angehakt
    const text = h('p');
    const legBox = h('label', { class: 'switch-row leg-toggle' },
      h('span', {}, `Auch legendäre Teile zerlegen (${legs.length})`, h('br'), h('small', { class: 'muted' }, 'Ihr besonderer Effekt geht verloren.')),
      h('span', { class: 'switch' },
        h('input', { type: 'checkbox', checked: withLeg || null, onChange: (e) => { withLeg = e.target.checked; refresh(); } }),
        h('span', { class: 'slider' })));
    function refresh() {
      const list = withLeg ? [...normal, ...legs] : normal;
      const staub = list.reduce((a, it) => a + salvageValue(it), 0);
      text.replaceChildren(`${list.length} Teil${list.length === 1 ? '' : 'e'}, die ${roster(s).length > 1 ? 'niemanden in der Gruppe' : 'Bruno nicht'} stärker machen, werden zu `, staubIcon(), ` ${fmt(staub)} Sternenstaub.` + (legs.length && !withLeg ? ' Legendäres bleibt erhalten.' : ''));
    }
    refresh();
    openModal({
      title: 'Schlechtere zerlegen?',
      body: h('div', {}, text, legs.length ? legBox : null),
      buttons: [{ label: 'Zerlegen', primary: true, onClick: () => actions.salvageJunk(withLeg) }, { label: 'Abbrechen' }],
    });
  }

  // ---------- Detailfenster ----------
  // Bleibt beim Verbessern offen und baut seinen Inhalt neu, damit man die Veränderung sieht.
  function showItem(id, opts = {}) {
    const content = h('div', { class: 'item-detail' });
    let pickHero = opts.hero || null;
    let flashKeys = new Set();
    const modal = openModal({ title: '', body: content, buttons: [], dismissable: true });

    function render() {
      const s = getState();
      const item = findItem(s, id);
      if (!item) { modal.close(); return; }
      const owner = ownerOf(s, item.id);
      const two = roster(s).length > 1;
      const r = RARITIES[item.rarity];
      const onlyFor = item.slot === 'weapon' && two ? ` · nur für ${HEROES[item.for || 'bruno'].name}` : '';
      const heroes = roster(s).filter((hid) => canUse(item, hid));
      if (!pickHero || !heroes.includes(pickHero)) pickHero = owner || bestHeroFor(s, item);
      const hid = pickHero;
      const kids = [];

      kids.push(h('div', { class: 'detail-head' }, tile(item),
        h('div', {}, h('div', { class: 'detail-name', style: `color:${r.color}` }, item.name + (item.plus ? ` +${item.plus}` : '')),
          h('div', { class: 'small muted' }, `${r.name} · ${slotName(item)}${onlyFor}`),
          owner && two ? h('div', { class: 'eq-owner' }, `Trägt: ${HEROES[owner].name}`) : null)));
      if (item.legendary) kids.push(h('p', { class: 'legend-text' }, LEGENDARIES[item.legendary].text));

      // Für wen vergleichen? (nur wenn mehrere in Frage kommen und das Teil im Rucksack liegt)
      if (!owner && heroes.length > 1) {
        const many = heroes.length > 2;
        kids.push(h('div', { class: 'mini-seg' + (many ? ' stack' : '') }, heroes.map((x) =>
          h('button', { class: x === hid ? 'active' : '', onClick: () => { pickHero = x; render(); } },
            avatar(x, many ? 26 : 22), h('span', {}, many ? HEROES[x].name : `für ${HEROES[x].name}`)))));
      }

      const buttons = [];
      if (!owner) {
        // ---- Vergleich mit dem angelegten Teil ----
        const cur = s.inventory.equipped[hid][item.slot];
        kids.push(compareTable(item, cur));
        kids.push(effectBox(s, hid, { ...s.inventory.equipped[hid], [item.slot]: item },
          cur ? `Wenn ${HEROES[hid].name} es statt „${cur.name}${cur.plus ? ' +' + cur.plus : ''}“ trägt:` : `Wenn ${HEROES[hid].name} es trägt (Platz ist leer):`));
        for (const x of heroes) {
          const d = displayDelta(s, item, x);
          buttons.push(h('button', { class: 'btn ' + (x === hid && d > 0.002 ? 'btn-primary' : 'btn-secondary'), onClick: () => { actions.equip(item.id, x); modal.close(); } },
            two ? `${HEROES[x].name} anlegen` : 'Anlegen', h('small', { class: 'btn-delta ' + (d > 0.002 ? 'up' : d < -0.002 ? 'down' : '') }, ` ${signPct(d)}`)));
        }
        buttons.push(h('button', { class: 'btn ' + (item.rarity >= 3 ? 'btn-danger' : 'btn-secondary'), onClick: () => { actions.salvage(item.id); modal.close(); } },
          'Zerlegen ', staubIcon(), ` +${fmt(salvageValue(item))}`));
      } else {
        // ---- Angelegt: Werte und Vorschau fürs Verbessern ----
        const st = itemUpgradeStatus(s, item);
        if (st.cost) {
          const next = { ...item, plus: item.plus + 1 };
          kids.push(compareTable(next, item, { mode: 'upgrade', flash: flashKeys, gain: `bei +${item.plus + 1}` }));
          kids.push(h('div', { class: 'upgrade-box' },
            powerMini(s, owner, { ...s.inventory.equipped[owner], [item.slot]: next }),
            h('div', { class: 'cost-row' },
              costChip(coin(), st.cost.gold, s.gold),
              costChip(staubIcon(), st.cost.staub, s.resources.staub))));
          buttons.push(h('button', { class: 'btn btn-primary', disabled: !st.ok || null, onClick: () => {
            if (!actions.upgradeItem(item.id)) return;
            flashKeys = new Set(['all']);
            render();
            content.querySelector('.detail-head .tile')?.classList.add('bump');
          } }, st.ok ? `Verbessern auf +${item.plus + 1}` : 'Zu wenig Gold oder Staub'));
        } else {
          kids.push(compareTable(item, null));
          if (st.reason) kids.push(h('p', { class: 'small muted center' }, st.reason + '.'));
        }
      }
      buttons.push(h('button', { class: 'btn btn-secondary', onClick: () => modal.close() }, 'Schließen'));
      kids.push(h('div', { class: 'modal-buttons' }, buttons));
      content.replaceChildren(...kids);
      flashKeys = new Set();
    }
    render();
  }

  return { el, update, showItem };
}
