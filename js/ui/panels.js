// Unterer Bedienbereich: Tabs "Kampf", "Held", "Mehr". Logik bleibt in game/.
import { BALANCE as B } from '../config/balance.js';
import { AREAS, SKILLS, HEROES, HERO_IDS, BUILDINGS, ENEMIES } from '../config/content.js';
const ENEMY_NAMES = Object.fromEntries(Object.entries(ENEMIES).map(([k, v]) => [k, v.name]));
import { VERSION } from '../config/version.js';
import { heroStats, heroPower, partyPower, xpToNext, skillValues, skillsOf, canLearnSkill, heroHasActions } from '../game/hero.js';
import { BUILDING_IDS, level, maxLevel, upgradeStatus, holzPerSecond, storageCap, villageHasActions } from '../game/village.js';
import { h, setText, coin, wood } from './dom.js';
import { createLootTab } from './loot-panel.js';
import { lootHasActions, maxPlus } from '../game/items.js';
import { fmt, fmtDuration, fmtPct } from './format.js';

function bossName(area) { return ENEMY_NAMES[AREAS[area].boss]; }

export function createPanels({ root, tabbar, bus, getState, getCombat, actions, onTab = () => {} }) {
  const log = [];
  const pushLog = (text, cls = '') => { log.unshift({ text, cls }); log.length = Math.min(log.length, 6); logDirty = true; };
  let logDirty = true;
  const party = () => getState().party;
  const who = () => party().length > 1 ? 'Die Gruppe trainiert' : 'Bruno trainiert';
  bus.on('newStage', ({ stage }) => pushLog(`Stufe ${stage} freigeschaltet`, 'good'));
  bus.on('newArea', ({ area }) => pushLog(`Neues Gebiet: ${AREAS[area].name}`, 'gold'));
  bus.on('levelUp', ({ heroId, level }) => pushLog(`${HEROES[heroId].name} erreicht Heldenstufe ${level} (+1 Skillpunkt)`, 'gold'));
  bus.on('defeat', ({ stage }) => pushLog(`Niederlage auf Stufe ${stage}. ${who()} eine Stufe tiefer.`, 'bad'));
  bus.on('bossDefeated', ({ area }) => pushLog(`${AREAS[area] && AREAS[area].boss ? bossName(area) : 'Der Boss'} ist besiegt!`, 'gold'));
  bus.on('heroDown', ({ heroId }) => pushLog(`${HEROES[heroId].name} ist gefallen und steht gleich wieder auf.`, 'bad'));
  bus.on('loot', ({ item, kept }) => { if (kept && item.rarity >= 2) pushLog(`Beute: ${item.name} (${['', '', 'Selten', 'Episch', 'Legendär'][item.rarity]})`, 'gold'); });

  const tabs = { kampf: kampfTab(), held: heldTab(), beute: createLootTab({ getState, actions }), dorf: dorfTab(), mehr: mehrTab() };
  let current = 'kampf';

  function show(name) {
    current = name;
    root.replaceChildren(tabs[name].el);
    root.scrollTop = 0;
    for (const b of tabbar.querySelectorAll('button')) b.classList.toggle('active', b.dataset.tab === name);
    tabs[name].update();
    onTab(name);
  }

  // Aus der Dorfszene: zur Karte des Gebäudes springen und sie kurz hervorheben
  function focusBuilding(id) {
    if (current !== 'dorf') show('dorf');
    const card = tabs.dorf.cards[id];
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
  }
  for (const b of tabbar.querySelectorAll('button')) b.addEventListener('click', () => show(b.dataset.tab));

  // ---------------- Kampf ----------------
  function kampfTab() {
    // Je Held: Lebensleiste und Abklingzeiten der Fähigkeiten
    const rows = {};
    const partyBox = h('section', { class: 'card' }, HERO_IDS.map((hid) => {
      const hpFill = h('div', { class: 'bar-fill hp' });
      const hpText = h('span', { class: 'bar-text' });
      const cdEls = {};
      const skillRow = h('div', { class: 'cd-row' }, skillsOf(hid).map((id) => {
        const fill = h('div', { class: 'cd-fill' });
        const el = h('div', { class: 'cd' }, fill, h('span', {}, SKILLS[id].name));
        cdEls[id] = { el, fill };
        return el;
      }));
      const el = h('div', { class: 'party-row' },
        h('div', { class: 'party-name' }, h('span', {}, HEROES[hid].name), h('small', {}, HEROES[hid].className)),
        h('div', { class: 'bar big' }, hpFill, hpText),
        skillRow);
      rows[hid] = { el, hpFill, hpText, cdEls };
      return el;
    }));
    const areaSeg = h('div', { class: 'seg' }, AREAS.map((a, i) => h('button', { onClick: () => actions.selectArea(i) }, a.name)));
    const stageText = h('div', { class: 'stepper-value' });
    const stageSub = h('div', { class: 'stepper-sub' });
    const prev = h('button', { class: 'btn btn-round', 'aria-label': 'Stufe zurück', onClick: () => actions.selectStage(getState().progress.stage - 1) }, '◀');
    const next = h('button', { class: 'btn btn-round', 'aria-label': 'Stufe vor', onClick: () => actions.selectStage(getState().progress.stage + 1) }, '▶');
    const autoInput = h('input', { type: 'checkbox', onChange: (e) => actions.setAuto(e.target.checked) });
    const blockedBox = h('div', { class: 'notice' });
    const blockedText = h('p');
    const retryBtn = h('button', { class: 'btn btn-primary', onClick: () => actions.retry() }, 'Jetzt erneut versuchen');
    blockedBox.append(blockedText, retryBtn);
    const areaTitle = h('h3');
    const logList = h('ul', { class: 'log' });

    const el = h('div', { class: 'tab' },
      partyBox,
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, areaTitle),
        areaSeg,
        h('div', { class: 'stepper' }, prev, h('div', { class: 'stepper-mid' }, stageText, stageSub), next),
        h('label', { class: 'switch-row' }, h('span', {}, 'Automatisch vorrücken'), h('span', { class: 'switch' }, autoInput, h('span', { class: 'slider' }))),
        blockedBox),
      h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Ereignisse')), logList));

    function update() {
      const s = getState(), c = getCombat(), p = s.progress;
      if (!c) return;
      for (const hid of HERO_IDS) {
        const r = rows[hid], ch = c.heroes.find((x) => x.id === hid);
        r.el.hidden = !ch;
        if (!ch) continue;
        r.hpFill.style.width = (100 * ch.hp / ch.stats.maxHp).toFixed(1) + '%';
        r.hpFill.classList.toggle('down', ch.down);
        setText(r.hpText, ch.down ? `gefallen · steht in ${Math.ceil(Math.max(0, ch.revive))} s auf` : `${fmt(Math.ceil(ch.hp))} / ${fmt(ch.stats.maxHp)} LP`);
        for (const [id, { el, fill }] of Object.entries(r.cdEls)) {
          const rank = s.heroes[hid].skills[id] || 0;
          el.classList.toggle('locked', rank === 0);
          const cd = skillValues(id, rank).cooldown;
          const left = Math.max(0, ch.cds[id] ?? 0);
          fill.style.height = rank ? (100 * (1 - left / cd)).toFixed(0) + '%' : '0%';
          el.classList.toggle('ready', rank > 0 && left <= 0);
        }
      }
      setText(areaTitle, AREAS[p.area].name);
      areaSeg.hidden = p.highest.length < 2;
      [...areaSeg.children].forEach((b, i) => { b.hidden = i >= p.highest.length; b.classList.toggle('active', i === p.area); });
      const boss = p.stage === B.combat.stagesPerArea;
      setText(stageText, `Stufe ${p.stage} / ${B.combat.stagesPerArea}${boss ? ' · Boss' : ''}`);
      const wave = c.phase === 'walk' ? c.wave + 1 : c.wave;
      const hi = p.highest[p.area];
      setText(stageSub, `Welle ${Math.min(Math.max(wave, 1), c.waves)} von ${c.waves} · höchste Stufe ${hi}`);
      prev.disabled = p.stage <= 1;
      next.disabled = p.stage >= hi;
      autoInput.checked = p.autoAdvance;
      blockedBox.hidden = !p.blocked;
      if (p.blocked) {
        const ratio = partyPower(s) / (p.blocked.power * B.combat.retryPowerFactor);
        const where = p.blocked.area !== p.area ? ` in ${AREAS[p.blocked.area].name}` : '';
        const subj = s.party.length > 1 ? 'Die Gruppe trainiert und versucht es automatisch wieder, sobald sie' : 'Bruno trainiert und versucht es automatisch wieder, sobald er';
        setText(blockedText, `Stufe ${p.blocked.stage}${where} war zu schwer. ${subj} stark genug ist (${fmtPct(Math.min(1, ratio))}).`);
      }
      if (logDirty) {
        logDirty = false;
        logList.replaceChildren(...(log.length ? log.map((l) => h('li', { class: l.cls }, l.text)) : [h('li', { class: 'muted' }, 'Noch nichts passiert.')]));
      }
    }
    return { el, update };
  }

  // ---------------- Held ----------------
  function heldTab() {
    let sel = 'bruno';
    const segBtns = {};
    const seg = h('div', { class: 'seg' }, HERO_IDS.map((hid) => (segBtns[hid] = h('button', { onClick: () => { sel = hid; update(); } }, HEROES[hid].name))));
    const title = h('h3');
    const role = h('p', { class: 'muted small' });
    const lvl = h('span', { class: 'pill' });
    const xpFill = h('div', { class: 'bar-fill xp' });
    const xpText = h('span', { class: 'bar-text' });
    const statEls = {};
    const statDefs = [['maxHp', 'Leben'], ['atk', 'Angriff'], ['armor', 'Rüstung'], ['speed', 'Angriffe/s'], ['crit', 'Krit-Chance'], ['power', 'Kampfkraft']];
    const grid = h('div', { class: 'stats' }, statDefs.map(([k, label]) => {
      statEls[k] = h('b');
      return h('div', { class: 'stat' }, h('span', {}, label), statEls[k]);
    }));
    const pts = h('span', { class: 'pill gold' });
    const skillEls = {};
    const skillList = h('div', { class: 'list' }, Object.entries(SKILLS).map(([id, def]) => {
      const pips = h('div', { class: 'pips' }, Array.from({ length: def.maxRank }, () => h('i')));
      const desc = h('p', { class: 'desc' });
      const btn = h('button', { class: 'btn btn-primary btn-square', 'aria-label': `${def.name} verbessern`, onClick: () => actions.learn(id) }, '+');
      const el = h('div', { class: 'item' }, h('div', { class: 'item-main' }, h('div', { class: 'item-title' }, def.name, pips), desc), btn);
      skillEls[id] = { el, pips, desc, btn };
      return el;
    }));

    const el = h('div', { class: 'tab' },
      seg,
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, title, lvl),
        role,
        h('div', { class: 'bar' }, xpFill, xpText),
        grid),
      h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Fähigkeiten'), pts), skillList));

    function update() {
      const s = getState();
      if (!s.party.includes(sel)) sel = s.party[0];
      seg.hidden = s.party.length < 2;
      for (const [hid, b] of Object.entries(segBtns)) {
        b.hidden = !s.party.includes(hid);
        b.classList.toggle('active', hid === sel);
        b.classList.toggle('badge', heroHasActions(s, hid));
      }
      const hero = s.heroes[sel], def = HEROES[sel];
      const st = heroStats(s, sel);
      setText(title, `${def.name} · ${def.className}`);
      setText(role, def.role);
      setText(lvl, `Stufe ${hero.level}`);
      const need = xpToNext(hero.level);
      xpFill.style.width = (100 * hero.xp / need).toFixed(1) + '%';
      setText(xpText, `${fmt(hero.xp)} / ${fmt(need)} EP`);
      setText(statEls.maxHp, fmt(st.maxHp));
      setText(statEls.atk, fmt(st.atk));
      setText(statEls.armor, fmt(st.armor));
      setText(statEls.speed, (1 / st.interval).toFixed(2).replace('.', ','));
      setText(statEls.crit, fmtPct(st.crit));
      setText(statEls.power, fmt(Math.sqrt(heroPower(st))));
      setText(pts, `${hero.skillPoints} Punkt${hero.skillPoints === 1 ? '' : 'e'}`);
      pts.classList.toggle('hidden', hero.skillPoints === 0);
      for (const [id, e] of Object.entries(skillEls)) {
        const def = SKILLS[id];
        e.el.hidden = def.hero !== sel;
        if (def.hero !== sel) continue;
        const rank = hero.skills[id] || 0;
        [...e.pips.children].forEach((p, i) => p.classList.toggle('on', i < rank));
        const locked = hero.level < def.unlock;
        e.el.classList.toggle('locked', locked);
        const v = skillValues(id, Math.max(1, rank));
        setText(e.desc, locked ? `Ab Heldenstufe ${def.unlock}.` : def.desc(v) + ` Abklingzeit ${v.cooldown} s.` + (rank === 0 ? ' (noch nicht gelernt)' : ''));
        e.btn.disabled = !canLearnSkill(s, id);
        e.btn.classList.toggle('hidden', rank >= def.maxRank);
      }
    }
    return { el, update };
  }

  // ---------------- Mehr ----------------
  function mehrTab() {
    const statEls = {};
    const rows = [['kills', 'Besiegte Gegner'], ['goldEarned', 'Gold verdient'], ['bossKills', 'Bosse besiegt'], ['playTime', 'Kampfzeit']];
    const stats = h('div', { class: 'rows' }, rows.map(([k, label]) => { statEls[k] = h('b'); return h('div', { class: 'row' }, h('span', {}, label), statEls[k]); }));
    let taps = 0, tapTimer;
    const versionRow = h('div', { class: 'row tappable', onClick: () => {
      taps++; clearTimeout(tapTimer); tapTimer = setTimeout(() => (taps = 0), 1500);
      if (taps >= 5) { taps = 0; actions.openDebug(); }
      else if (taps >= 2) actions.toast(`Debug-Modus: noch ${5 - taps}× tippen`);
    } }, h('span', {}, 'Version'), h('b', {}, VERSION));
    const savedEl = h('b');
    const el = h('div', { class: 'tab' },
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, h('h3', {}, 'Spielstand')),
        h('p', { class: 'muted small' }, 'Der Spielstand wird automatisch auf diesem iPhone gespeichert. Für ein Backup kannst du ihn als Text-Code exportieren.'),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn btn-secondary', onClick: () => actions.exportSave() }, 'Exportieren'),
          h('button', { class: 'btn btn-secondary', onClick: () => actions.importSave() }, 'Importieren'))),
      h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Statistik')), stats),
      h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Über')),
        h('div', { class: 'rows' }, versionRow, h('div', { class: 'row' }, h('span', {}, 'Zuletzt gespeichert'), savedEl)),
        h('p', { class: 'muted small' }, 'Drachenhort · Prototyp: Flüsterwald und Goblin-Höhlen.')));
    function update() {
      const s = getState();
      setText(statEls.kills, fmt(s.stats.kills));
      setText(statEls.goldEarned, fmt(s.stats.goldEarned));
      setText(statEls.bossKills, fmt(s.stats.bossKills));
      setText(statEls.playTime, fmtDuration(s.stats.playTime));
      setText(savedEl, `vor ${fmtDuration((Date.now() - s.lastSeen) / 1000)}`);
    }
    return { el, update };
  }

  // ---------------- Dorf ----------------
  function dorfTab() {
    const storedText = h('span');
    const collectBtn = h('button', { class: 'btn btn-primary wide', onClick: () => actions.collect() }, wood(), storedText);
    const storeFill = h('div', { class: 'bar-fill wood' });
    const storeText = h('span', { class: 'bar-text' });
    const els = {};
    const list = h('div', { class: 'list' }, BUILDING_IDS.map((id) => {
      const lvl = h('span', { class: 'pill' });
      const effect = h('p', { class: 'desc' });
      const reason = h('p', { class: 'desc reason' });
      const gold = h('span'), holz = h('span');
      const btn = h('button', { class: 'btn btn-primary btn-build', onClick: () => actions.build(id) },
        h('span', { class: 'cost-line' }, coin(), gold), h('span', { class: 'cost-line' }, wood(), holz));
      const el = h('div', { class: 'item building' },
        h('div', { class: 'item-main' },
          h('div', { class: 'item-title' }, BUILDINGS[id].name, lvl),
          h('p', { class: 'desc flavor' }, BUILDINGS[id].text),
          effect, reason),
        btn);
      els[id] = { el, lvl, effect, reason, gold, holz, btn };
      return el;
    }));
    const el = h('div', { class: 'tab' },
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, h('h3', {}, 'Moosbrunn'), h('span', { class: 'pill' }, 'Lager')),
        h('div', { class: 'bar' }, storeFill, storeText),
        collectBtn),
      h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Gebäude')), list));
    const cards = Object.fromEntries(Object.entries(els).map(([id, e]) => [id, e.el]));

    function effectText(s, id, lv) {
      const V = B.village;
      switch (id) {
        case 'dorfplatz': {
          const now = `Gebäude bis Stufe ${lv * V.dorfplatz.capPerLevel}` + (lv > 1 ? ` · +${fmtPct((lv - 1) * V.dorfplatz.goldBonus)} Gold` : '');
          return lv < V.dorfplatz.maxLevel ? `${now}  →  bis Stufe ${(lv + 1) * V.dorfplatz.capPerLevel} · +${fmtPct(lv * V.dorfplatz.goldBonus)} Gold` : now;
        }
        case 'holzfaeller': return `${fmt(holzPerSecond(s, lv) * 3600)} Holz/Std  →  ${fmt(holzPerSecond(s, lv + 1) * 3600)} Holz/Std`;
        case 'farm': return `+${fmtPct(lv * V.farm.hpBonus)} Leben  →  +${fmtPct((lv + 1) * V.farm.hpBonus)}`;
        case 'schmiede': return `+${fmtPct(lv * V.schmiede.atkBonus)} Angriff, Ausrüstung bis +${Math.min(10, lv)}  →  +${fmtPct((lv + 1) * V.schmiede.atkBonus)}, bis +${Math.min(10, lv + 1)}`;
        case 'taverne': {
          const joins = V.taverne.recruit[lv + 1];
          if (joins) return `Stufe ${lv + 1}: ${HEROES[joins].name} (${HEROES[joins].className}) schließt sich an`;
          const xp = (l) => Math.max(0, l - 2) * V.taverne.xpBonus;
          return `${lv >= 2 ? `+${fmtPct(xp(lv))} Erfahrung` : 'Noch leer'}  →  +${fmtPct(xp(lv + 1))} Erfahrung`;
        }
      }
      return '';
    }

    function update() {
      const s = getState();
      const stored = Math.floor(s.village.stored.holz), cap = storageCap(s);
      storeFill.style.width = (cap ? 100 * s.village.stored.holz / cap : 0).toFixed(1) + '%';
      setText(storeText, `${fmt(stored)} / ${fmt(cap)} Holz`);
      setText(storedText, stored > 0 ? `${fmt(stored)} Holz einsammeln` : 'Lager ist leer');
      collectBtn.disabled = stored <= 0;
      for (const id of BUILDING_IDS) {
        const e = els[id], lv = level(s, id), st = upgradeStatus(s, id);
        e.el.classList.toggle('locked', !!st.locked);
        setText(e.lvl, st.locked ? 'gesperrt' : lv === 0 ? 'nicht gebaut' : `Stufe ${lv} / ${maxLevel(s, id)}`);
        setText(e.effect, st.locked ? '' : effectText(s, id, lv));
        setText(e.reason, st.reason || '');
        e.reason.classList.toggle('hidden', !st.reason);
        e.btn.classList.toggle('hidden', !!(st.locked || st.max));
        if (st.cost) {
          setText(e.gold, fmt(st.cost.gold));
          setText(e.holz, fmt(st.cost.holz));
          e.gold.parentElement.classList.toggle('short', s.gold < st.cost.gold);
          e.holz.parentElement.classList.toggle('short', s.resources.holz < st.cost.holz);
          e.holz.parentElement.classList.toggle('hidden', st.cost.holz === 0);
        }
        e.btn.disabled = !st.ok;
      }
    }
    return { el, update, cards };
  }

  function update() {
    tabs[current].update();
    const s = getState();
    tabbar.querySelector('[data-tab="held"]').classList.toggle('badge', heroHasActions(s));
    tabbar.querySelector('[data-tab="dorf"]').classList.toggle('badge', villageHasActions(s));
    tabbar.querySelector('[data-tab="beute"]').classList.toggle('badge', lootHasActions(s));
  }

  show('kampf');
  return { update, show, focusBuilding, current: () => current };
}
