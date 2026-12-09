// Unterer Bedienbereich: Tabs "Kampf", "Held", "Beute", "Dorf", "Mehr". Logik bleibt in game/.
import { BALANCE as B } from '../config/balance.js';
import { AREAS, SKILLS, HEROES, HERO_IDS, FORMATION, BUILDINGS, ENEMIES, TALENTS, SPEC_LEVELS, BOSS_RUMORS } from '../config/content.js';
import { VERSION } from '../config/version.js';
import { heroStats, heroPower, partyPower, xpToNext, skillValues, skillsOf, canLearnSkill, canSpendPoint, pendingSpecs,
  specOptions, specUnlocked, canLearnTalent } from '../game/hero.js';
import { BUILDING_IDS, level, maxLevel, upgradeStatus, holzPerSecond, storageCap } from '../game/village.js';
import { h, setText, coin, wood } from './dom.js';
import { createLootTab } from './loot-panel.js';
import { bestUpgrades, itemUpgradeStatus, allEquipped } from '../game/items.js';
import { fmt, fmtDuration, fmtPct } from './format.js';
import { meterSnapshot } from '../game/dmgmeter.js';
import { avatar, segmented, onSwipe, HERO_COLORS } from './widgets.js';
import { openSpecChooser, talentIcon, lockIcon } from './spec-ui.js';
import { openPartyChooser } from './party-ui.js';
import { roster } from '../core/roster.js';

const bossName = (area) => ENEMIES[AREAS[area].boss].name;
const AREA_DOTS = ['#7FB069', '#5FB8B4', '#B8A1D9', '#E58F65', '#8ECAE6'];

// Zähler für die roten Plaketten in der Tab-Leiste und in den Umschaltern
export function counts(s) {
  const skillPts = Object.fromEntries(roster(s).map((id) => [id, (canSpendPoint(s, id) ? s.heroes[id].skillPoints : 0) + pendingSpecs(s, id)]));
  const ups = bestUpgrades(s);
  const upsBy = {};
  for (const u of ups) upsBy[u.hero] = (upsBy[u.hero] || 0) + 1;
  const plus = allEquipped(s).filter((it) => itemUpgradeStatus(s, it).ok).length;
  const build = BUILDING_IDS.filter((id) => upgradeStatus(s, id).ok).length;
  const fullStore = s.village.stored.holz >= storageCap(s) * 0.5 ? 1 : 0;
  return {
    skillPts,
    held: Object.values(skillPts).filter((n) => n > 0).length,
    upsBy,
    beute: ups.length + (plus ? 1 : 0), // Verbessern in der Schmiede zählt nur einmal, sonst nervt die Zahl
    dorf: build + fullStore,
  };
}

export function createPanels({ root, tabbar, bus, getState, getCombat, actions, onTab = () => {} }) {
  const log = [];
  const pushLog = (text, cls = '') => { log.unshift({ text, cls, t: Date.now() }); log.length = Math.min(log.length, 8); logDirty = true; };
  let logDirty = true;
  const party = () => getState().party;
  const who = () => party().length > 1 ? 'Die Gruppe trainiert' : 'Bruno trainiert';
  bus.on('newStage', ({ stage }) => pushLog(`Stufe ${stage} freigeschaltet`, 'good'));
  bus.on('newArea', ({ area }) => pushLog(`Neues Gebiet: ${AREAS[area].name}`, 'gold'));
  bus.on('levelUp', ({ heroId, level }) => {
    pushLog(`${HEROES[heroId].name} erreicht Heldenstufe ${level} (+1 Skillpunkt)`, 'gold');
    if (SPEC_LEVELS.includes(level)) pushLog(`${HEROES[heroId].name} kann eine Spezialisierung wählen!`, 'gold');
  });
  bus.on('defeat', ({ stage }) => pushLog(`Niederlage auf Stufe ${stage}. ${who()} eine Stufe tiefer.`, 'bad'));
  bus.on('bossDefeated', ({ area }) => pushLog(`${bossName(area)} ist besiegt!`, 'gold'));
  bus.on('heroDown', ({ heroId }) => pushLog(`${HEROES[heroId].name} ist gefallen und steht gleich wieder auf.`, 'bad'));
  bus.on('loot', ({ item, kept }) => { if (kept && item.rarity >= 2) pushLog(`Beute: ${item.name} (${['', '', 'Selten', 'Episch', 'Legendär'][item.rarity]})`, 'gold'); });

  const tabs = { kampf: kampfTab(), held: heldTab(), beute: createLootTab({ getState, actions }), dorf: dorfTab(), mehr: mehrTab() };
  let current = 'kampf';
  const scrollPos = {};

  function show(name) {
    if (name === current && root.firstChild === tabs[name].el) { root.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    scrollPos[current] = root.scrollTop;
    current = name;
    root.replaceChildren(tabs[name].el);
    tabs[name].update();
    root.scrollTop = scrollPos[name] || 0; // Jeder Tab merkt sich, wo du warst
    for (const b of tabbar.querySelectorAll('button')) b.classList.toggle('active', b.dataset.tab === name);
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

  // Offene Entscheidungen für die „Zu tun“-Karte
  function todoItems(s) {
    const out = [];
    for (const hid of roster(s)) {
      const hero = s.heroes[hid];
      const open = SPEC_LEVELS.map((_, tier) => tier).filter((tier) => specUnlocked(s, hid, tier) && !hero.spec[tier]);
      if (!open.length) continue;
      const tier = open[0];
      // Nach der Wahl gleich die nächste offene Stufe zeigen
      const chain = (i) => () => { if (i < open.length) openSpecChooser({ getState, actions, heroId: hid, tier: open[i], onClose: chain(i + 1) }); };
      out.push({ key: `spec-${hid}-${open.join()}`, icon: () => avatar(hid, 34),
        title: open.length > 1 ? `${HEROES[hid].name}: ${open.length} Wege wählen` : `${HEROES[hid].name}: Weg wählen`,
        sub: specOptions(hid, tier).map((t) => TALENTS[t].name).join(' oder '), btn: 'Wählen', go: chain(0) });
    }
    const pts = roster(s).filter((hid) => canSpendPoint(s, hid) && s.heroes[hid].skillPoints > 0);
    if (pts.length) {
      out.push({ key: 'pts-' + pts.map((hid) => hid + s.heroes[hid].skillPoints).join(), icon: todoIcon('★', '#F2C14E'), title: 'Skillpunkte verteilen',
        sub: pts.map((hid) => `${HEROES[hid].name} ${s.heroes[hid].skillPoints}`).join(' · '), btn: 'Verteilen', go: () => { tabs.held.select(pts[0]); show('held'); } });
    }
    const ups = bestUpgrades(s);
    if (ups.length) {
      const who = [...new Set(ups.map((u) => HEROES[u.hero].name))].join(', ');
      out.push({ key: 'ups-' + ups.length, icon: todoIcon('▲', '#7FB069'), title: `${ups.length} bessere${ups.length === 1 ? 's Teil' : ' Teile'} im Rucksack`, sub: `für ${who}`,
        btn: 'Anlegen', go: () => actions.equipBest() });
    }
    const build = BUILDING_IDS.filter((id) => upgradeStatus(s, id).ok);
    if (build.length) {
      out.push({ key: 'build-' + build.join(), icon: todoIcon('⌂', '#E07A5F'), title: build.length === 1 ? `${BUILDINGS[build[0]].name} ausbauen` : `${build.length} Gebäude ausbaubar`,
        sub: build.map((id) => BUILDINGS[id].name).join(', '), btn: 'Zum Dorf', go: () => focusBuilding(build[0]) });
    }
    if (s.village.stored.holz >= storageCap(s) * 0.5) {
      out.push({ key: 'holz', icon: todoIcon('▤', '#B5835A'), title: 'Holzlager halb voll', sub: `${fmt(s.village.stored.holz)} Holz liegen bereit`,
        btn: 'Einsammeln', go: () => actions.collect() });
    }
    const plus = allEquipped(s).filter((it) => itemUpgradeStatus(s, it).ok).length;
    if (plus) {
      out.push({ key: 'plus-' + plus, icon: todoIcon('✦', '#B8A1D9'), title: 'Ausrüstung verbessern', sub: `${plus} Teil${plus === 1 ? '' : 'e'} möglich`,
        btn: 'Ansehen', go: () => show('beute') });
    }
    if (s.inventory.bag.length >= B.loot.bagSize - 3) {
      out.push({ key: 'bag', icon: todoIcon('!', '#E07A5F'), title: 'Rucksack fast voll', sub: `${s.inventory.bag.length} / ${B.loot.bagSize}`, btn: 'Aufräumen', go: () => show('beute') });
    }
    return out;
  }
  function todoIcon(sym, bg) { return () => h('span', { class: 'todo-icon', style: `background:${bg}` }, sym); }

  // ---------------- Kampf ----------------
  function kampfTab() {
    // Gebiet & Stufe zuerst: das ist, was man hier bedient
    const areaSeg = segmented(AREAS.map((a, i) => ({ id: i, label: a.name, short: a.short, dot: AREA_DOTS[i] })), (i) => actions.selectArea(i), { className: 'seg-areas' });
    const stageTitle = h('h3');
    const bossPill = h('span', { class: 'pill boss' }, 'Boss');
    const waveDots = h('div', { class: 'wave-dots', 'aria-hidden': 'true' });
    const prev = h('button', { class: 'btn btn-round', 'aria-label': 'Stufe zurück', onClick: () => actions.selectStage(getState().progress.stage - 1) }, '‹');
    const next = h('button', { class: 'btn btn-round', 'aria-label': 'Stufe vor', onClick: () => actions.selectStage(getState().progress.stage + 1) }, '›');
    // Stufen-Leiste: jede Stufe antippbar
    const cells = [];
    const track = h('div', { class: 'stage-track' }, Array.from({ length: B.combat.stagesPerArea }, (_, i) => {
      const st = i + 1;
      const c = h('button', { class: 'stage-cell' + (st === B.combat.stagesPerArea ? ' boss' : ''), 'aria-label': `Stufe ${st}`, onClick: () => actions.selectStage(st) },
        h('span', {}, st === B.combat.stagesPerArea ? '★' : String(st)));
      cells.push(c);
      return c;
    }));
    const autoInput = h('input', { type: 'checkbox', onChange: (e) => actions.setAuto(e.target.checked) });
    const autoHint = h('span', { class: 'switch-hint' });
    const blockedBox = h('div', { class: 'notice' });
    const blockedText = h('p');
    const rumorText = h('p', { class: 'rumor' });
    const blockedFill = h('div', { class: 'bar-fill power' });
    const retryBtn = h('button', { class: 'btn btn-primary', onClick: () => actions.retry() }, 'Jetzt erneut versuchen');
    blockedBox.append(blockedText, rumorText, h('div', { class: 'bar slim' }, blockedFill), retryBtn);

    // Gruppe: je Held eine kompakte Zeile
    const rows = {};
    const benchText = h('small', { class: 'muted bench-text' });
    const changeBtn = h('button', { class: 'btn btn-secondary btn-small', onClick: () => openPartyChooser({ getState, actions }) }, 'Ändern');
    const partyHead = h('div', { class: 'card-head party-head' }, h('h3', {}, 'Gruppe'), changeBtn);
    const partyList = h('div', { class: 'party-list' });
    const partyCard = h('section', { class: 'card' }, partyHead, partyList, benchText);
    let partyKey = '';
    HERO_IDS.forEach((hid) => {
      const hpFill = h('div', { class: 'bar-fill hp' });
      const hpText = h('span', { class: 'bar-text' });
      const lvl = h('small');
      const dmgPct = h('b');
      const dmgDps = h('small');
      const dmgEl = h('span', { class: 'dmg-val' }, h('i', { style: `background:${HERO_COLORS[hid]}` }), dmgPct, dmgDps);
      const cdEls = {};
      const skillRow = h('div', { class: 'cd-row' }, skillsOf(hid).map((id) => {
        const fill = h('div', { class: 'cd-fill' });
        const el = h('div', { class: 'cd' }, fill, h('span', {}, SKILLS[id].name));
        cdEls[id] = { el, fill };
        return el;
      }));
      const el = h('div', { class: 'party-row compact' },
        h('div', { class: 'party-top' },
          avatar(hid, 32),
          h('div', { class: 'party-info' },
            h('div', { class: 'party-name' }, h('span', {}, h('b', {}, HEROES[hid].name), ' ', lvl), dmgEl),
            h('div', { class: 'bar' }, hpFill, hpText))));
      rows[hid] = { el, hpFill, hpText, lvl, cdEls, dmgPct, dmgDps };
    });
    const logList = h('ul', { class: 'log' });
    const logCard = h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Letzte Ereignisse')), logList);

    // „Zu tun“: alle offenen Entscheidungen an einem Ort, jeweils mit direktem Knopf
    const todoList = h('div', { class: 'todo-list' });
    const todoCard = h('section', { class: 'card todo-card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Zu tun'), h('span', { class: 'muted small todo-count' })), todoList);
    let todoKey = null, todoAll = false;
    function renderTodo(s) {
      const items = todoItems(s);
      const key = items.map((x) => x.key).join('|');
      if (key === todoKey) return;
      todoKey = key;
      setText(todoCard.querySelector('.todo-count'), items.length ? String(items.length) : '');
      todoCard.classList.toggle('done', !items.length);
      const MAX = 3;
      const shown = todoAll ? items : items.slice(0, MAX);
      const more = items.length - shown.length;
      todoList.replaceChildren(...(items.length ? [...shown.map((x) => h('div', { class: 'todo-row', onClick: x.go },
        x.icon(), h('div', { class: 'todo-text' }, h('b', {}, x.title), x.sub ? h('small', {}, x.sub) : null),
        h('button', { class: 'btn btn-primary btn-todo', onClick: (e) => { e.stopPropagation(); x.go(); } }, x.btn))),
        more > 0 ? h('button', { class: 'btn btn-secondary todo-more', onClick: () => { todoAll = true; todoKey = null; renderTodo(getState()); } }, `${more} weitere anzeigen`) : null].filter(Boolean)
        : [h('p', { class: 'muted small todo-empty' }, '✓ Alles erledigt. Die Gruppe kämpft von allein weiter.')]));
    }

    // Prototyp P1: Einstieg in den rundenbasierten Dungeon-Lauf
    const tacBtn = h('button', { class: 'btn btn-primary btn-small', onClick: () => actions.openTactics() }, 'Spielen');
    const tacSub = h('small', {});
    const tacCard = h('section', { class: 'card tac-entry' },
      h('div', { class: 'tac-entry-row' }, h('span', { class: 'tac-entry-ico' }, '🗡️'),
        h('div', { class: 'todo-text' }, h('b', {}, 'Dungeon-Lauf (Prototyp)'), tacSub), tacBtn));
    const el = h('div', { class: 'tab' },
      tacCard,
      todoCard,
      h('section', { class: 'card' },
        areaSeg.el,
        h('div', { class: 'card-head' }, h('div', { class: 'stage-head' }, stageTitle, bossPill), waveDots),
        h('div', { class: 'stepper' }, prev, track, next),
        h('label', { class: 'switch-row' }, h('span', {}, 'Automatisch vorrücken', autoHint), h('span', { class: 'switch' }, autoInput, h('span', { class: 'slider' }))),
        blockedBox),
      partyCard,
      logCard);

    let lastWaves = -1;
    function update() {
      const s = getState(), c = getCombat(), p = s.progress;
      const tr = s.tactics, going = tr && tr.v === 2 && ['map', 'battle', 'chest', 'rest', 'event'].includes(tr.phase);
      setText(tacBtn, going ? 'Weiter' : 'Spielen');
      setText(tacSub, going ? `Läuft: Abschnitt ${tr.layer + 2} von ${tr.map.length}` : 'Rundenbasiert durch die Goblin-Höhlen');
      if (!c) return;
      areaSeg.update({ selected: p.area, visible: p.highest.map((_, i) => i) });
      const boss = p.stage === B.combat.stagesPerArea;
      setText(stageTitle, `${AREAS[p.area].name} · Stufe ${p.stage}`);
      bossPill.hidden = !boss;
      // Wellen als Punkte
      if (lastWaves !== c.waves) { lastWaves = c.waves; waveDots.replaceChildren(...Array.from({ length: c.waves }, () => h('i'))); }
      const done = c.phase === 'clear' ? c.waves : c.phase === 'walk' ? c.wave : c.wave - 1;
      [...waveDots.children].forEach((d, i) => { d.className = i < done ? 'on' : i === done && c.phase === 'fight' ? 'now' : ''; });
      const hi = p.highest[p.area];
      cells.forEach((cell, i) => {
        const st = i + 1;
        cell.disabled = st > hi;
        cell.classList.toggle('now', st === p.stage);
        cell.classList.toggle('done', st < hi || (st === hi && boss && p.bossDefeated[p.area]) || (st === B.combat.stagesPerArea && p.bossDefeated[p.area]));
        cell.classList.toggle('blocked', !!(p.blocked && p.blocked.area === p.area && p.blocked.stage === st));
      });
      prev.disabled = p.stage <= 1;
      next.disabled = p.stage >= hi;
      autoInput.checked = p.autoAdvance;
      setText(autoHint, p.autoAdvance ? '' : ' (aus: Gruppe bleibt hier)');
      blockedBox.hidden = !p.blocked;
      if (p.blocked) {
        const ratio = Math.min(1, partyPower(s) / (p.blocked.power * B.combat.retryPowerFactor));
        const where = p.blocked.area !== p.area ? ` in ${AREAS[p.blocked.area].name}` : '';
        const subj = s.party.length > 1 ? 'Die Gruppe trainiert und versucht es von allein wieder, wenn sie' : 'Bruno trainiert und versucht es von allein wieder, wenn er';
        setText(blockedText, `Stufe ${p.blocked.stage}${where} war zu schwer. ${subj} stark genug ist:`);
        blockedFill.style.width = (ratio * 100).toFixed(0) + '%';
        // Boss-Prüfung: das letzte Gerücht aus der Taverne als Erinnerung
        const bk = p.blocked.stage === B.combat.stagesPerArea && AREAS[p.blocked.area].boss;
        const n = bk ? ((s.settings.bossFails || {})[bk] || 0) : 0;
        const rumor = n > 0 && BOSS_RUMORS[bk] ? BOSS_RUMORS[bk][Math.min(n, BOSS_RUMORS[bk].length) - 1] : '';
        rumorText.hidden = !rumor;
        setText(rumorText, rumor ? `🍺 Gerücht: „${rumor}“` : '');
      }
      // Gruppe in Kampf-Reihenfolge, Reserve darunter
      const all = roster(s);
      const pk = s.party.join() + '|' + (s.bench || []).join();
      if (pk !== partyKey) {
        partyKey = pk;
        partyList.replaceChildren(...s.party.map((id) => rows[id].el));
        partyHead.hidden = all.length <= 1;
        changeBtn.hidden = all.length <= B.hero.partySize && !(s.bench || []).length;
      }
      benchText.hidden = !(s.bench || []).length;
      if (!benchText.hidden) setText(benchText, 'Reserve: ' + s.bench.map((id) => `${HEROES[id].name} (Stufe ${s.heroes[id].level})`).join(', '));
      const m = meterSnapshot(c.meter);
      const ready = m.time >= 3 && m.total > 0;
      for (const hid of s.party) {
        const r = rows[hid], ch = c.heroes.find((x) => x.id === hid);
        r.el.hidden = !ch;
        if (!ch) continue;
        setText(r.lvl, `Stufe ${s.heroes[hid].level}`);
        const hm = m.heroes[hid];
        setText(r.dmgPct, ready ? fmtPct(hm?.share || 0) : '–');
        setText(r.dmgDps, ready ? `${fmt(Math.round(hm?.dps || 0))}/s` : '');
        r.hpFill.style.width = (100 * ch.hp / ch.stats.maxHp).toFixed(1) + '%';
        r.hpFill.classList.toggle('down', ch.down);
        r.hpFill.classList.toggle('low', !ch.down && ch.hp < ch.stats.maxHp * 0.3);
        setText(r.hpText, ch.down ? `steht in ${Math.ceil(Math.max(0, ch.revive))} s wieder auf` : `${fmt(Math.ceil(ch.hp))} / ${fmt(ch.stats.maxHp)} LP`);
        for (const [id, { el, fill }] of Object.entries(r.cdEls)) {
          const rank = s.heroes[hid].skills[id] || 0;
          el.classList.toggle('locked', rank === 0);
          const cd = skillValues(id, rank).cooldown;
          const left = Math.max(0, ch.cds[id] ?? 0);
          fill.style.width = rank ? (100 * (1 - left / cd)).toFixed(0) + '%' : '0%';
          el.classList.toggle('ready', rank > 0 && left <= 0);
        }
      }
      renderTodo(s);
      if (logDirty) {
        logDirty = false;
        logCard.hidden = !log.length;
        logList.replaceChildren(...log.slice(0, 5).map((l) => h('li', { class: l.cls }, l.text)));
      }
    }
    return { el, update };
  }

  // ---------------- Held ----------------
  function heldTab() {
    let sel = 'bruno';
    const pick = (id) => { sel = id; update(); };
    const seg = segmented(FORMATION.map((id) => ({ id, label: HEROES[id].name, avatar: true, sub: '' })), pick);
    const title = h('h3');
    const role = h('p', { class: 'muted small role' });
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
      const rankText = h('small', { class: 'rank' });
      const desc = h('p', { class: 'desc' });
      const btn = h('button', { class: 'btn btn-primary btn-learn', 'aria-label': `${def.name} verbessern`, onClick: () => { actions.learn(id); el.classList.remove('learned'); void el.offsetWidth; el.classList.add('learned'); } }, '+1');
      const el = h('div', { class: 'item skill' }, h('div', { class: 'item-main', onClick: () => el.classList.toggle('open') }, h('div', { class: 'item-title' }, def.name, pips, rankText), desc), btn);
      skillEls[id] = { el, pips, rankText, desc, btn };
      return el;
    }));

    // Spezialisierungen ("Weg"): je Stufe 10/20/30 eine kompakte Zeile. Tippen öffnet das große Auswahlfenster.
    const specBox = h('div', { class: 'spec-list' });
    let specKey = '';
    const openChooser = (tier) => openSpecChooser({ getState, actions, heroId: sel, tier });
    function renderSpecs(s) {
      const hero = s.heroes[sel];
      const key = [sel, hero.level >= 30 ? 3 : hero.level >= 20 ? 2 : hero.level >= 10 ? 1 : 0, hero.spec.join(), hero.talent.join(), hero.skillPoints, s.party.join(), (s.bench || []).join()].join('|');
      if (key === specKey) return;
      specKey = key;
      specBox.replaceChildren(...SPEC_LEVELS.map((lv, tier) => {
        const open = specUnlocked(s, sel, tier);
        const cur = hero.spec[tier];
        const rank = cur ? hero.talent[tier] || 0 : 0;
        if (!open) {
          return h('div', { class: 'spec-row locked' }, lockIcon(44),
            h('div', { class: 'spec-row-main' }, h('b', {}, `Ab Stufe ${lv}`),
              h('small', {}, specOptions(sel, tier).map((t) => TALENTS[t].name).join(' oder '))));
        }
        if (!cur) {
          return h('div', { class: 'spec-row pending', onClick: () => openChooser(tier) },
            h('span', { class: 'talent-icon ask' }, '?'),
            h('div', { class: 'spec-row-main' }, h('b', {}, `Stufe ${lv}: Weg wählen`),
              h('small', {}, specOptions(sel, tier).map((t) => TALENTS[t].name).join(' oder '))),
            h('button', { class: 'btn btn-primary btn-choose', onClick: (e) => { e.stopPropagation(); openChooser(tier); } }, 'Wählen'));
        }
        const row = h('div', { class: 'spec-row' + (rank >= B.talents.maxRank ? ' maxed' : ''), onClick: () => openChooser(tier) },
          talentIcon(cur, 44),
          h('div', { class: 'spec-row-main' },
            h('div', { class: 'item-title' }, TALENTS[cur].name,
              h('div', { class: 'pips' }, Array.from({ length: B.talents.maxRank }, (_, i) => h('i', { class: i < rank ? 'on' : '' })))),
            h('small', {}, TALENTS[cur].short + ' · tippen zum Wechseln')));
        if (rank < B.talents.maxRank && canLearnTalent(s, sel, tier)) {
          row.append(h('button', { class: 'btn btn-primary btn-learn', 'aria-label': `${TALENTS[cur].name} verbessern`,
            onClick: (e) => { e.stopPropagation(); actions.learnTalent(sel, tier); requestAnimationFrame(() => specBox.children[tier]?.classList.add('learned')); } }, '+1'));
        }
        return row;
      }));
    }

    const el = h('div', { class: 'tab' },
      seg.el,
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, title, lvl),
        role,
        h('div', { class: 'bar' }, xpFill, xpText),
        grid),
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, h('h3', {}, 'Weg'), h('span', { class: 'muted small' }, 'Wechseln kostenlos')),
        specBox),
      h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Fähigkeiten'), pts), skillList, h('p', { class: 'muted small hint-tap' }, 'Tippe eine Fähigkeit für Details.')));
    onSwipe(el, (dir) => {
      const pt = roster(getState()), i = pt.indexOf(sel);
      if (pt[i + dir]) pick(pt[i + dir]);
    });

    function update() {
      const s = getState();
      const all = roster(s);
      if (!all.includes(sel)) sel = all[0];
      const cnt = counts(s);
      seg.update({ selected: sel, visible: all, counts: cnt.skillPts,
        subs: Object.fromEntries(all.map((id) => [id, s.party.includes(id) ? `Stufe ${s.heroes[id].level}` : 'Reserve'])) });
      const hero = s.heroes[sel], hdef = HEROES[sel];
      const st = heroStats(s, sel);
      setText(title, `${hdef.name} · ${hero.spec[0] ? TALENTS[hero.spec[0]].name : hdef.className}`);
      setText(role, hdef.role);
      setText(lvl, `Stufe ${hero.level}`);
      const need = xpToNext(hero.level);
      xpFill.style.width = (100 * hero.xp / need).toFixed(1) + '%';
      setText(xpText, `${fmt(hero.xp)} / ${fmt(need)} EP bis Stufe ${hero.level + 1}`);
      setText(statEls.maxHp, fmt(st.maxHp));
      setText(statEls.atk, fmt(st.atk));
      setText(statEls.armor, fmt(st.armor));
      setText(statEls.speed, (1 / st.interval).toFixed(2).replace('.', ','));
      setText(statEls.crit, fmtPct(st.crit));
      setText(statEls.power, fmt(Math.sqrt(heroPower(st))));
      setText(pts, `${hero.skillPoints} Punkt${hero.skillPoints === 1 ? '' : 'e'} frei`);
      pts.classList.toggle('hidden', hero.skillPoints === 0);
      renderSpecs(s);
      for (const [id, e] of Object.entries(skillEls)) {
        const def = SKILLS[id];
        e.el.hidden = def.hero !== sel;
        if (def.hero !== sel) continue;
        const rank = hero.skills[id] || 0;
        [...e.pips.children].forEach((p, i) => p.classList.toggle('on', i < rank));
        setText(e.rankText, `${rank}/${def.maxRank}`);
        const locked = hero.level < def.unlock;
        e.el.classList.toggle('locked', locked);
        e.el.classList.toggle('maxed', rank >= def.maxRank);
        const v = skillValues(id, Math.max(1, rank));
        setText(e.desc, locked ? `Wird ab Heldenstufe ${def.unlock} freigeschaltet.` : def.desc(v) + ` Abklingzeit ${String(v.cooldown).replace('.', ',')} s.` + (rank === 0 ? ' Noch nicht gelernt.' : ''));
        // +1 nur zeigen, wenn wirklich ein Punkt da ist (sonst wirkt alles ausgegraut)
        e.btn.classList.toggle('hidden', !canLearnSkill(s, id));
      }
    }
    return { el, update, select: (id) => { sel = id; } };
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
    const ratePill = h('span', { class: 'pill' });
    const storeHint = h('p', { class: 'muted small store-hint' });
    const els = {};
    const list = h('div', { class: 'list' }, BUILDING_IDS.map((id) => {
      const lvl = h('span', { class: 'pill' });
      const effect = h('p', { class: 'desc effect' });
      const reason = h('p', { class: 'desc reason' });
      const flavor = h('p', { class: 'desc flavor' }, BUILDINGS[id].text);
      const gold = h('span'), holz = h('span');
      const btn = h('button', { class: 'btn btn-primary btn-build', onClick: () => actions.build(id) },
        h('span', { class: 'cost-line' }, coin(), gold), h('span', { class: 'cost-line' }, wood(), holz));
      const main = h('div', { class: 'item-main', onClick: () => el.classList.toggle('open') },
        h('div', { class: 'item-title' }, BUILDINGS[id].name, lvl, h('span', { class: 'more', 'aria-hidden': 'true' }, 'ⓘ')),
        effect, reason, flavor);
      const el = h('div', { class: 'item building' }, main, btn);
      els[id] = { el, lvl, effect, reason, gold, holz, btn };
      return el;
    }));
    const el = h('div', { class: 'tab' },
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, h('h3', {}, 'Holzlager'), ratePill),
        h('div', { class: 'bar' }, storeFill, storeText),
        collectBtn, storeHint),
      h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Gebäude'), h('span', { class: 'muted small' }, 'Tippe für Infos')), list));
    const cards = Object.fromEntries(Object.entries(els).map(([id, e]) => [id, e.el]));

    function effectText(s, id, lv) {
      const V = B.village;
      switch (id) {
        case 'dorfplatz': {
          const now = `Gebäude bis Stufe ${lv * V.dorfplatz.capPerLevel}` + (lv > 1 ? ` · +${fmtPct((lv - 1) * V.dorfplatz.goldBonus)} Gold` : '');
          return lv < V.dorfplatz.maxLevel ? `${now}  →  bis ${(lv + 1) * V.dorfplatz.capPerLevel} · +${fmtPct(lv * V.dorfplatz.goldBonus)} Gold` : now;
        }
        case 'holzfaeller': return `${fmt(holzPerSecond(s, lv) * 3600)} Holz/Std  →  ${fmt(holzPerSecond(s, lv + 1) * 3600)}`;
        case 'farm': return `+${fmtPct(lv * V.farm.hpBonus)} Leben  →  +${fmtPct((lv + 1) * V.farm.hpBonus)}`;
        case 'schmiede': return `+${fmtPct(lv * V.schmiede.atkBonus)} Angriff, Teile bis +${Math.min(10, lv)}  →  +${fmtPct((lv + 1) * V.schmiede.atkBonus)}, bis +${Math.min(10, lv + 1)}`;
        case 'taverne': {
          const joins = V.taverne.recruit[lv + 1];
          if (joins) return `Nächste Stufe: ${HEROES[joins].name} (${HEROES[joins].className}) schließt sich an`;
          const xp = (l) => Math.max(0, l - 2) * V.taverne.xpBonus;
          return `+${fmtPct(xp(lv))} Erfahrung  →  +${fmtPct(xp(lv + 1))}`;
        }
      }
      return '';
    }

    function update() {
      const s = getState();
      const stored = Math.floor(s.village.stored.holz), cap = storageCap(s);
      const rate = holzPerSecond(s);
      storeFill.style.width = (cap ? 100 * s.village.stored.holz / cap : 0).toFixed(1) + '%';
      setText(storeText, `${fmt(stored)} / ${fmt(cap)} Holz`);
      setText(ratePill, `+${fmt(rate * 3600)}/Std`);
      setText(storedText, stored > 0 ? `${fmt(stored)} Holz einsammeln` : 'Lager ist leer');
      const left = rate > 0 ? (cap - s.village.stored.holz) / rate : 0;
      setText(storeHint, stored >= cap ? 'Das Lager ist voll! Einsammeln, sonst geht Holz verloren.' : `Voll in ${fmtDuration(left)}.`);
      storeHint.classList.toggle('warn', stored >= cap);
      collectBtn.disabled = stored <= 0;
      for (const id of BUILDING_IDS) {
        const e = els[id], lv = level(s, id), st = upgradeStatus(s, id);
        e.el.classList.toggle('locked', !!st.locked);
        e.el.classList.toggle('ready', !!st.ok);
        setText(e.lvl, st.locked ? 'gesperrt' : lv === 0 ? 'nicht gebaut' : `${lv} / ${maxLevel(s, id)}`);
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
    const c = counts(getState());
    for (const [tab, n] of [['held', c.held], ['beute', c.beute], ['dorf', c.dorf]]) {
      const b = tabbar.querySelector(`[data-tab="${tab}"]`);
      const v = n > 9 ? '9+' : n ? String(n) : '';
      if (b.dataset.count !== v) { if (v) b.dataset.count = v; else delete b.dataset.count; }
    }
  }

  show('kampf');
  return { update, show, focusBuilding, current: () => current };
}
