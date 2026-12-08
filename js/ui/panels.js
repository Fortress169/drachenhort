// Unterer Bedienbereich: Tabs "Kampf", "Held", "Mehr". Logik bleibt in game/.
import { BALANCE as B } from '../config/balance.js';
import { AREAS, SKILLS, HERO, BUILDINGS } from '../config/content.js';
import { VERSION } from '../config/version.js';
import { heroStats, heroPower, xpToNext, skillValues, canLearnSkill, heroHasActions } from '../game/hero.js';
import { BUILDING_IDS, level, maxLevel, upgradeStatus, holzPerSecond, storageCap, villageHasActions } from '../game/village.js';
import { h, setText, coin, wood } from './dom.js';
import { createLootTab } from './loot-panel.js';
import { lootHasActions, maxPlus } from '../game/items.js';
import { fmt, fmtDuration, fmtPct } from './format.js';

export function createPanels({ root, tabbar, bus, getState, getCombat, actions, onTab = () => {} }) {
  const log = [];
  const pushLog = (text, cls = '') => { log.unshift({ text, cls }); log.length = Math.min(log.length, 6); logDirty = true; };
  let logDirty = true;
  bus.on('newStage', ({ stage }) => pushLog(`Stufe ${stage} freigeschaltet`, 'good'));
  bus.on('levelUp', ({ level }) => pushLog(`Bruno erreicht Heldenstufe ${level} (+1 Skillpunkt)`, 'gold'));
  bus.on('defeat', ({ stage }) => pushLog(`Niederlage auf Stufe ${stage}. Bruno trainiert eine Stufe tiefer.`, 'bad'));
  bus.on('bossDefeated', () => pushLog('Grunzbart ist besiegt!', 'gold'));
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
    const hpFill = h('div', { class: 'bar-fill hp' });
    const hpText = h('span', { class: 'bar-text' });
    const cdEls = {};
    const skillRow = h('div', { class: 'cd-row' }, Object.keys(SKILLS).map((id) => {
      const fill = h('div', { class: 'cd-fill' });
      const el = h('div', { class: 'cd' }, fill, h('span', {}, SKILLS[id].name));
      cdEls[id] = { el, fill };
      return el;
    }));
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
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, h('h3', {}, `${HERO.name} · ${HERO.className}`)),
        h('div', { class: 'bar big' }, hpFill, hpText),
        skillRow),
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, areaTitle),
        h('div', { class: 'stepper' }, prev, h('div', { class: 'stepper-mid' }, stageText, stageSub), next),
        h('label', { class: 'switch-row' }, h('span', {}, 'Automatisch vorrücken'), h('span', { class: 'switch' }, autoInput, h('span', { class: 'slider' }))),
        blockedBox),
      h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Ereignisse')), logList));

    function update() {
      const s = getState(), c = getCombat(), p = s.progress;
      if (!c) return;
      hpFill.style.width = (100 * c.hero.hp / c.hero.stats.maxHp).toFixed(1) + '%';
      setText(hpText, `${fmt(Math.ceil(c.hero.hp))} / ${fmt(c.hero.stats.maxHp)} LP`);
      for (const [id, { el, fill }] of Object.entries(cdEls)) {
        const rank = s.hero.skills[id] || 0;
        el.classList.toggle('locked', rank === 0);
        const cd = skillValues(id, rank).cooldown;
        const left = Math.max(0, c.hero.cds[id] ?? 0);
        fill.style.height = rank ? (100 * (1 - left / cd)).toFixed(0) + '%' : '0%';
        el.classList.toggle('ready', rank > 0 && left <= 0);
      }
      setText(areaTitle, AREAS[p.area].name);
      const boss = p.stage === B.combat.stagesPerArea;
      setText(stageText, `Stufe ${p.stage} / ${B.combat.stagesPerArea}${boss ? ' · Boss' : ''}`);
      const wave = c.phase === 'walk' ? c.wave + 1 : c.wave;
      setText(stageSub, `Welle ${Math.min(Math.max(wave, 1), c.waves)} von ${c.waves} · höchste Stufe ${p.highestStage}`);
      prev.disabled = p.stage <= 1;
      next.disabled = p.stage >= p.highestStage;
      autoInput.checked = p.autoAdvance;
      blockedBox.hidden = !p.blocked;
      if (p.blocked) {
        const ratio = heroPower(heroStats(s)) / (p.blocked.power * B.combat.retryPowerFactor);
        setText(blockedText, `Stufe ${p.blocked.stage} war zu schwer. Bruno trainiert und versucht es automatisch wieder, sobald er stark genug ist (${fmtPct(Math.min(1, ratio))}).`);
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
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, h('h3', {}, `${HERO.name} · ${HERO.className}`), lvl),
        h('div', { class: 'bar' }, xpFill, xpText),
        grid),
      h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Fähigkeiten'), pts), skillList));

    function update() {
      const s = getState();
      const st = heroStats(s);
      setText(lvl, `Stufe ${s.hero.level}`);
      const need = xpToNext(s.hero.level);
      xpFill.style.width = (100 * s.hero.xp / need).toFixed(1) + '%';
      setText(xpText, `${fmt(s.hero.xp)} / ${fmt(need)} EP`);
      setText(statEls.maxHp, fmt(st.maxHp));
      setText(statEls.atk, fmt(st.atk));
      setText(statEls.armor, fmt(st.armor));
      setText(statEls.speed, (1 / st.interval).toFixed(2).replace('.', ','));
      setText(statEls.crit, fmtPct(st.crit));
      setText(statEls.power, fmt(Math.sqrt(heroPower(st))));
      setText(pts, `${s.hero.skillPoints} Punkt${s.hero.skillPoints === 1 ? '' : 'e'}`);
      pts.classList.toggle('hidden', s.hero.skillPoints === 0);
      for (const [id, e] of Object.entries(skillEls)) {
        const def = SKILLS[id], rank = s.hero.skills[id] || 0;
        [...e.pips.children].forEach((p, i) => p.classList.toggle('on', i < rank));
        const locked = s.hero.level < def.unlock;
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
        h('p', { class: 'muted small' }, 'Drachenhort · Prototyp 1: Kampf im Flüsterwald.')));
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
