// Unterer Bedienbereich: Tabs "Kampf", "Held", "Mehr". Logik bleibt in game/.
import { BALANCE as B } from '../config/balance.js';
import { AREAS, SKILLS, HERO } from '../config/content.js';
import { VERSION } from '../config/version.js';
import { heroStats, heroPower, xpToNext, skillValues, canLearnSkill, trainingCost, canBuyTraining, heroHasActions } from '../game/hero.js';
import { h, setText, coin } from './dom.js';
import { fmt, fmtDuration, fmtPct } from './format.js';

export function createPanels({ root, tabbar, bus, getState, getCombat, actions }) {
  const log = [];
  const pushLog = (text, cls = '') => { log.unshift({ text, cls }); log.length = Math.min(log.length, 6); logDirty = true; };
  let logDirty = true;
  bus.on('newStage', ({ stage }) => pushLog(`Stufe ${stage} freigeschaltet`, 'good'));
  bus.on('levelUp', ({ level }) => pushLog(`Bruno erreicht Heldenstufe ${level} (+1 Skillpunkt)`, 'gold'));
  bus.on('defeat', ({ stage }) => pushLog(`Niederlage auf Stufe ${stage}. Bruno trainiert eine Stufe tiefer.`, 'bad'));
  bus.on('bossDefeated', () => pushLog('Grunzbart ist besiegt!', 'gold'));

  const tabs = { kampf: kampfTab(), held: heldTab(), mehr: mehrTab() };
  let current = 'kampf';

  function show(name) {
    current = name;
    root.replaceChildren(tabs[name].el);
    root.scrollTop = 0;
    for (const b of tabbar.querySelectorAll('button')) b.classList.toggle('active', b.dataset.tab === name);
    tabs[name].update();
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
    const trainEls = {};
    const trainList = h('div', { class: 'list' }, Object.entries(B.training).map(([id, def]) => {
      const level = h('span', { class: 'pill' });
      const desc = h('p', { class: 'desc' });
      const cost = h('span');
      const btn = h('button', { class: 'btn btn-primary btn-cost', onClick: () => actions.buy(id) }, coin(), cost);
      const el = h('div', { class: 'item' }, h('div', { class: 'item-main' }, h('div', { class: 'item-title' }, def.name, level), desc), btn);
      trainEls[id] = { level, desc, cost, btn };
      return el;
    }));

    const el = h('div', { class: 'tab' },
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, h('h3', {}, `${HERO.name} · ${HERO.className}`), lvl),
        h('div', { class: 'bar' }, xpFill, xpText),
        grid),
      h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Fähigkeiten'), pts), skillList),
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, h('h3', {}, 'Ausbildung')),
        h('p', { class: 'muted small' }, 'Übergangslösung, bis die Schmiede gebaut ist.'),
        trainList));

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
      for (const [id, e] of Object.entries(trainEls)) {
        const def = B.training[id], lv = s.training[id];
        setText(e.level, `Stufe ${lv}`);
        setText(e.desc, `+${fmtPct(def.bonus)} ${def.stat} pro Stufe (gesamt +${fmtPct(def.bonus * lv)})`);
        setText(e.cost, fmt(trainingCost(id, lv)));
        e.btn.disabled = !canBuyTraining(s, id);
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

  function update() {
    tabs[current].update();
    const s = getState();
    tabbar.querySelector('[data-tab="held"]').classList.toggle('badge', heroHasActions(s));
  }

  show('kampf');
  return { update, show };
}
