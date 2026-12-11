// Prototyp P2a: Vollbild-Ansicht für den rundenbasierten Dungeon-Lauf.
// Bedienung mit einer Hand: unten Aktionen, oben die Szene. Ziel antippen = ausführen.
import { TAC_GROWTH, TAC, TAC_HEROES, TAC_ACTIONS, TAC_SUPPLIES, TAC_ENEMIES, TAC_RUN, TAC_ROOMS, TAC_ROSTER, TAC_BOSS_LORE, TAC_LINES, TAC_EVENTS, TAC_COMBOS, TAC_DUOS, TAC_TRAITS, TAC_HARD, TAC_ITEMS , TAC_VILLAGE } from '../config/tactics.js';
import { ENEMIES, HEROES, ELEMENTS, elementMult } from '../config/content.js';
import * as T from '../game/tactics.js';
import * as HS from '../game/heroes.js';
import * as VL from '../game/village.js';
import * as WD from '../game/world.js';
import * as Q from '../game/quests.js';
import * as AU from '../game/auto.js';
import { drawAreaBackdrop, areaGround } from './area-bg.js';
import { hasArt, artBox, drawArt, propArt, artThumb } from './art.js';
import { statText } from '../game/items.js';
import { hint } from './hints.js';
import { itemChip } from './heroes-ui.js';
import { effectText } from './skill-text.js';
import { drawHero, drawEnemy, heroArtId, INK, groundShadow } from './sprites.js';
import { drawProp } from './event-props.js';
import { createSpellFx, FX_STYLE, FX_TIME } from './spell-fx.js';
import { drawStatusBadge, STATUS_BADGE, drawGlyph, moveGlyph, drawSupply, supplyIcon, badgeIcon, glyphIcon } from './icons.js';
import { avatar, HERO_COLORS } from './widgets.js';
import { ruleChip } from './rule-ui.js';
import { rewardText as roomReward } from './home.js';
import { h, setText } from './dom.js';
import { ico, drawIco, hasIco, ROOM_ICO, actIco, icoOr, supIco, itemIcoName, itemIco } from './ico.js';
import { openModal, toast } from './modal.js';
import * as GM from '../game/gems.js';
import * as TV from '../game/tavern.js';
import * as FG from '../game/forge.js';
import * as RS from '../game/research.js';

const ROOM_ICON = Object.fromEntries(Object.entries(TAC_ROOMS).map(([k, v]) => [k, v.icon]));
// Emojis am Anfang von Szenen-Texten weglassen (die Szene nutzt gezeichnete Symbole)
const noEmoji = (s) => String(s).replace(/^[^\p{L}\p{N}+\-−]+/u, '');
const glyphColor = (gk) => ({ plus: '#4E9A3C', flame: '#E8722E', snow: '#4F9BD9', bolt: '#E0A82E', drop: '#5E9E3E', wisp: '#7FA6D6', hourglass: '#8A5A2E', summon: '#8A5A2E', up: '#8A5A2E' })[gk] || '#5A4E60';
const elColor = (el) => (el === 'poison' ? '#A7E07A' : el === 'kaelte' ? '#9FD3F0' : (ELEMENTS[el] || ELEMENTS.phys).color);
const KIND_DE = { humanoid: 'Humanoid', natur: 'Natur', riese: 'Riese', untot: 'Untot', frost: 'Frost', drache: 'Drache', feuerwesen: 'Feuerwesen' };
const slots = (a) => (a.length > 1 && a[a.length - 1] - a[0] === a.length - 1 ? `${a[0]}–${a[a.length - 1]}` : a.join(', '));
const STATUS_ICON = { stun: '💫', mark: '🎯', guard: '🛡️', taunt: '😤', buff: '⬆️', slow: '🐌', poison: '🟢', blind: '💨', broken: '🔨', melted: '💧', rage: '😡', bear: '🐻', ward: '🔆', wut: '😠', shadow: '🌑', melody: '🎵', heat: '🌡️' };
const STACKS = ['wut', 'shadow', 'melody', 'ward', 'heat'];
const STATUS_NAME = { stun: 'betäubt', mark: 'markiert (+50 % Schaden)', guard: 'geschützt', taunt: 'zieht Angriffe auf sich', buff: 'gesegnet (+30 % Schaden)', slow: 'verlangsamt',
  poison: 'vergiftet', blind: 'geblendet (−30 % Schaden)', broken: 'Panzer gebrochen', rage: 'wütend (+30 % Schaden)',
  bear: 'Bärengestalt (−30 % Schaden)', ward: 'Lichtschild', wut: 'Wut', shadow: 'Schattenpunkte', melody: 'Melodie', heat: 'Hitze' };

export function createTactics({ getState, persist, onClose = () => {} }) {
  // ---------- DOM ----------
  const backBtn = h('button', { class: 'tac-back', onClick: () => close() }, '‹ Zurück');
  const speedBtn = h('button', { class: 'tac-speed', onClick: () => { const s = getState().settings; s.tacSpeed = (s.tacSpeed || 1) >= 3 ? 1 : (s.tacSpeed || 1) + 1; setText(speedBtn, s.tacSpeed + '×'); persist(); } }, '1×');
  // Auto-Kampf (nur in befreiten Gebieten): die Helden spielen selbst, bis der Lauf endet
  const autoBtn = h('button', { class: 'tac-speed tac-auto', hidden: true, onClick: () => { const s = getState().settings; s.auto = !s.auto; persist(); ctrlKey = ''; toast(s.auto ? 'Auto-Kampf an – nur Gold und Beute, keine Erfahrung' : 'Auto-Kampf aus – du spielst'); } }, ico('auto', 'tac-auto-ico'));
  const roomsEl = h('div', { class: 'tac-rooms' });
  const titleEl = h('b', {}, '');
  const orderEl = h('div', { class: 'tac-order' });
  const canvas = h('canvas', { class: 'tac-canvas' });
  const sceneWrap = h('div', { class: 'tac-scene' }, canvas);
  const infoEl = h('div', { class: 'tac-info' });
  const ctrlEl = h('div', { class: 'tac-ctrl' });
  let tip = null;          // { title, text, lore } Erklärung im Popup
  // Popup über der Szene: Erklärungen (Antippen schließt) und Ergebnisse (Sieg, Niederlage, Ereignis)
  const popEl = h('div', { class: 'tac-pop', hidden: true, onClick: (e) => { if (popEl.classList.contains('tip') && !e.target.closest('.tac-lore-btn')) { tip = null; ctrlKey = ''; } } });
  const root = h('div', { class: 'tac', hidden: true },
    h('header', { class: 'tac-head' }, backBtn, h('div', { class: 'tac-title' }, titleEl, roomsEl), autoBtn, speedBtn),
    orderEl, sceneWrap, infoEl, ctrlEl, popEl);
  document.body.append(root);
  const ctx = canvas.getContext('2d');

  // ---------- Zustand der Ansicht ----------
  let open = false, raf = 0, last = 0, t = 0;
  let W = 0, H = 0, dpr = 1;
  let selected = null;     // gewählte Aktion (id) des Helden am Zug
  let itemsOpen = false;   // Vorrats-Leiste offen
  let busy = 0;            // Sekunden, in denen Animationen laufen (keine Eingabe, kein Gegnerzug)
  let enemyWait = 0;
  let info = tip = null;         // { title, text } für die Info-Zeile (kurz)
  let ctrlKey = '';
  const pos = new Map();   // Einheit → x (weich gleitend)
  const fx = new Map();    // Einheit → { lunge, shake }
  let texts = [], bolts = [], dying = [], rings = [], banner = null, flyers = [], debris = [], evReact = 0;
  // Vorbereitung: Aufstellung (Platz 1–4), gewählter Platz zum Tauschen, Rucksack
  let prepIds = [...(getState().party || T.suggestedParty())], prepPick = -1, prepSup = T.suggestedSupplies();
  let readyPick = -1;      // Vor dem Kampf: gewählter Platz zum Tauschen
  let bagOpen = false;     // Vorbereitung: Rucksack aufgeklappt

  const run = () => getState().tactics;
  const bestiary = () => (getState().bestiary ||= {});
  // Helden, die gerade in der Szene stehen (in der Vorbereitung die geplante Aufstellung)
  const heroList = (r) => (r.phase === 'prep'
    ? prepIds.map((id) => { const x = HS.stats(getState(), id); return { id, hp: x.hp, maxHp: x.maxHp, down: false, st: {} }; })
    : r.heroes);
  const heroIdx = (r, id) => heroList(r).findIndex((x) => x.id === id) + 1;
  const speed = () => Math.min(3, Math.max(1, getState().settings.tacSpeed || 1));
  const autoOn = () => !!getState().settings.auto && AU.autoAllowed(getState(), run());
  let autoWait = 0, autoLog = [];
  const key = (ref) => (ref.s === 'h' ? 'h:' + ref.id : 'e:' + ref.uid);
  const fxOf = (ref) => { const k = key(ref); if (!fx.has(k)) fx.set(k, { lunge: 0, shake: 0, act: 9, hurt: 9, dash: 0 }); return fx.get(k); };
  // Bild-Animation: Ausholen → Sprung nach vorn (Angriffs-Pose halten) → zurück; Treffer kommen beim Aufprall an (lag)
  const HIT_AT = 0.2;
  const RISE_UP = 0.9, RISE_END = 1.9; // Klapperskelett: so lange am Boden, Ende der Anzeige
  let lag = 0, sparks = [], quake = 0;
  const spell = createSpellFx();
  let actStyle = null, hitN = 0, prevHit = null;
  const artOf = (ref, r) => ref.s === 'h' ? heroArtId(ref.id, { bear: !!T.unitOf(r, ref)?.st?.bear }) : (hasArt(T.unitOf(r, ref)?.key) ? T.unitOf(r, ref).key : null);
  const ease = (p) => 1 - (1 - p) * (1 - p);
  function anim(f, dir) {
    let dx = 0, pose = null, white = 0;
    const a = f.act, h = f.hurt;
    if (a < 0.1) dx = -4 * (a / 0.1);
    else if (a < 0.2) { dx = f.dash * ease((a - 0.1) / 0.1); pose = 'angriff'; }
    else if (a < 0.5) { dx = f.dash; pose = 'angriff'; }
    else if (a < 0.78) { const p = (a - 0.5) / 0.28; dx = f.dash * (1 - ease(p)); pose = p < 0.45 ? 'angriff' : null; }
    if (h >= 0 && h < 0.45) {
      if (!pose) pose = 'getroffen';
      dx -= 8 * (1 - h / 0.45) * (f.dash ? 0 : 1);
      if (h < 0.12) white = 0.6 * (1 - h / 0.12);
    }
    return { dx: dx * dir, pose: pose || 'ruhe', white };
  }

  // ---------- Öffnen / Schließen ----------
  function openView() {
    if (!T.isCurrentRun(getState().tactics)) { getState().tactics = T.newRun(); persist(); } // Läufe aus P1 werden neu begonnen
    setText(speedBtn, speed() + '×');
    prepIds = [...(getState().party || T.suggestedParty())].filter((id) => TAC_HEROES[id]); prepPick = -1; readyPick = -1;
    { const st = getState().stock || {}; prepSup = Object.fromEntries(Object.entries(T.suggestedSupplies()).map(([k, n]) => [k, Math.min(n, st[k] || 0)])); }
    root.hidden = false; open = true; selected = null; itemsOpen = false; info = tip = null; ctrlKey = '';
    pos.clear(); texts = []; bolts = []; dying = []; rings = []; banner = null; busy = 0.3; sparks = []; lag = 0; spell.clear();
    resize();
    last = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function close() { open = false; root.hidden = true; cancelAnimationFrame(raf); persist(); onClose(); }
  addEventListener('resize', () => open && resize());
  // In der Vorbereitung ist die Szene etwas niedriger, damit Gruppe, Rucksack und Los ohne Scrollen passen
  const sceneH = () => run()?.phase === 'prep' ? Math.round(Math.max(200, Math.min(420, root.clientHeight * 0.46))) : Math.round(Math.max(230, Math.min(420, root.clientHeight * 0.42)));
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 3);
    // Szene hat eine feste Höhe (unabhängig von Info-Text und Knöpfen), damit das Bild nicht springt
    sceneWrap.style.height = sceneH() + 'px';
    W = sceneWrap.clientWidth; H = sceneWrap.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  }

  // ---------- Geometrie ----------
  // Bodenlinie: folgt dem Boden im Hintergrundbild (Platz für Lebensbalken darunter bleibt)
  let groundY = null;
  const gy = () => groundY ?? H * 0.74;
  const gap = () => Math.min(48, W * 0.115);
  // Heldenreihe nutzt die linke Hälfte ganz aus (entwickelte Helden sind breiter)
  // In der Vorbereitung gibt es keine Gegner: Helden verteilen sich über die ganze Breite
  const isPrep = () => run()?.phase === 'prep';
  const wOf = (k) => (TAC_ENEMIES[k]?.boss ? (hasArt(k) ? 2.1 : 1.5) : 1) * gap();
  const baseHeroScale = () => Math.min(0.85, gap() / 52);
  const baseEnemyScale = (e) => (TAC_ENEMIES[e.key].boss ? 1.05 : 0.78) * Math.min(1, gap() / 46) * (e.elite ? 1.12 : 1);
  const formScale = (hero) => (hero?.mods?.form >= 2 ? 0.88 : 1);
  // Kampf-Aufstellung nach echter Bildbreite: alle Figuren stehen nebeneinander, ohne sich zu überdecken.
  // Ist es zu eng, wird alles gemeinsam etwas kleiner (fit); bleibt Platz, bekommen alle etwas Luft.
  let lay = null;
  function layout() {
    const r = run(), b = r?.battle;
    if (!b || isPrep()) return null;
    const k = [W, gap(), r.heroes.map((x) => x.id + (x.mods?.form || 1) + (x.st?.bear ? 'b' : '')), b.enemies.map((e) => e.uid)].join('|');
    if (lay && lay.k === k) return lay;
    const wid = (id, sc, fb) => { const bx = id && hasArt(id) ? artBox(id) : null; return bx ? (bx.r - bx.l) * sc : fb; };
    const hw = r.heroes.map((x) => wid(heroArtId(x.id, { form: x.mods?.form, bear: !!x.st?.bear }), baseHeroScale() * formScale(x), gap()));
    const ew = b.enemies.map((e) => wid(e.key, baseEnemyScale(e), wOf(e.key)));
    const sum = [...hw, ...ew].reduce((a, w) => a + w, 0), n = hw.length + ew.length;
    const mid = 20, avail = W - 12 - mid, fit = Math.min(1, avail / sum);
    const air = Math.min(16, Math.max(0, (avail - sum * fit) / (n + 1)));
    const used = sum * fit + air * (n - 1);
    const split = 6 + (avail - used) / 2 + hw.reduce((a, w) => a + w * fit + air, 0) - air + mid / 2;
    const hx = []; let cur = split - mid / 2;
    for (const w of hw) { hx.push(cur - w * fit / 2); cur -= w * fit + air; }
    const ex = []; cur = split + mid / 2;
    for (const w of ew) { ex.push(cur + w * fit / 2); cur += w * fit + air; }
    return (lay = { k, fit, hx, ex, split });
  }
  const fit = () => layout()?.fit ?? 1;
  const split = () => layout()?.split ?? W / 2;
  const hgap = () => isPrep() ? Math.min(92, (W - 70) / 4) : Math.min(54, (W / 2 - 32) / 3.45);
  const heroX = (slot) => {
    if (isPrep()) return W / 2 + hgap() * 1.5 - (slot - 1) * hgap();
    const L = layout();
    return L?.hx[slot - 1] ?? W / 2 - hgap() * 0.45 - (slot - 1) * hgap();
  };
  const enemyX = (slot) => W / 2 + gap() * 0.62 + (slot - 1) * gap();
  const heroScale = () => baseHeroScale() * fit();
  const enemyScale = (e) => baseEnemyScale(e) * fit();
  function targetX(r, ref) {
    if (ref.s === 'h') return heroX(heroIdx(r, ref.id));
    const slot = T.enemySlot(r, ref.uid);
    const e = T.unitOf(r, ref);
    if (!e) return enemyX(1);
    const L = layout();
    if (L && L.ex[slot - 1] != null) return L.ex[slot - 1];
    const keys = r.battle ? r.battle.enemies.map((x) => x.key) : [e.key];
    return lineX(keys, Math.max(0, Math.min(keys.length - 1, slot - 1)));
  }
  // Gegner-Reihe: Bosse brauchen mehr Platz; passt die Reihe nicht auf den Schirm, rückt alles zusammen
  function lineX(keys, i) {
    const start = split() + gap() * 0.12, room = W - 10 - start;
    const ws = keys.map(wOf), total = ws.reduce((a, b) => a + b, 0), k = Math.min(1, room / total);
    let x = start;
    for (let j = 0; j < i; j++) x += ws[j] * k;
    return x + ws[i] * k / 2;
  }
  const xOf = (r, ref) => pos.get(key(ref)) ?? targetX(r, ref);
  const headY = (ref, r) => {
    if (ref.s === 'h') return gy() - 74 * heroScale();
    const e = T.unitOf(r, ref);
    if (!e) return gy() - 60;
    if (hasArt(e.key)) return gy() + artBox(e.key).t * 0.97 * enemyScale(e);
    return gy() - (TAC_ENEMIES[e.key].boss ? 92 : 62) * enemyScale(e);
  };
  function unitAt(r, px, py) {
    if (py < gy() - 130 || py > gy() + 40) return null;
    const refs = [...heroList(r).map(T.href), ...(r.battle ? r.battle.enemies.map(T.eref) : [])];
    let best = null, bd = gap() * 0.6;
    for (const ref of refs) { const d = Math.abs(xOf(r, ref) - px); if (d < bd) { bd = d; best = ref; } }
    return best;
  }

  // ---------- Ereignisse abspielen ----------
  function play(events) {
    const r = run();
    let dur = 0, hold = 0;
    for (const ev of events) {
      const u = ev.ref ? T.unitOf(r, ev.ref) : null;
      const x = ev.ref ? xOf(r, ev.ref) : W / 2;
      switch (ev.t) {
        case 'act': {
          if (ev.id?.startsWith('item:')) Q.track(getState(), 'supply');
          const f = fxOf(ev.ref); f.lunge = 1;
          actStyle = FX_STYLE[ev.id] || null; hitN = 0; prevHit = null;
          if (actStyle) lag = FX_TIME[actStyle];
          if (artOf(ev.ref, r)) {
            f.act = 0; if (!actStyle) lag = HIT_AT;
            const tgt = events.find((e2) => (e2.t === 'hit' || e2.t === 'miss') && e2.ref && e2.ref.s !== ev.ref.s);
            const dist = tgt ? Math.abs(xOf(r, tgt.ref) - x) : 0;
            f.dash = tgt && isMelee(ev.id) ? Math.max(10, Math.min(dist * 0.55, dist - gap() * 0.7)) : 10;
            for (let i = 0; i < 5; i++) sparks.push({ x: x + (Math.random() - 0.5) * 14, y: gy() - 2, vx: (Math.random() - 0.5) * 40 - (ev.ref.s === 'h' ? 30 : -30), vy: -20 - Math.random() * 30, life: 0.45, max: 0.45, color: 'rgba(214,196,160,.8)', size: 4, wait: 0.1, g: 40 });
          }
          floatText(x, headY(ev.ref, r) - 22, ev.name, '#FBF3E0', 14, 1.1, true);
          actor = ev.ref; actId = ev.id; dur = Math.max(dur, lag ? 0.85 : 0.55);
          break;
        }
        case 'hit': {
          const f = fxOf(ev.ref);
          if (artOf(ev.ref, r)) { f.hurt = -lag; } else f.shake = 1;
          if (ev.element !== 'poison' && ev.element !== 'kaelte') {
            const col = ev.element && ev.element !== 'phys' ? elColor(ev.element) : ev.crit ? '#F2C14E' : '#FFF4D6';
            for (let i = 0; i < (ev.crit ? 16 : 10); i++) { const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 120;
              sparks.push({ x, y: gy() - 34, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.4, max: 0.4, color: col, size: 3 + Math.random() * 3, wait: lag, g: 260 }); }
            rings.push({ x, y: gy() - 34, r: 4, max: ev.crit ? 34 : 22, life: 0.25, maxLife: 0.25, color: col, wait: lag });
            if (ev.crit || (actor && T.unitOf(r, actor)?.key && TAC_ENEMIES[T.unitOf(r, actor).key]?.boss)) quake = Math.max(quake, -lag);
          }
          const poison = ev.element === 'poison';
          const color = poison ? '#A7E07A' : ev.eff > 1 ? elColor(ev.element) : ev.eff < 1 ? '#A9A3B8' : ev.crit ? '#F2C14E' : ev.ref.s === 'h' ? '#F08A70' : '#FBF3E0';
          floatText(x, headY(ev.ref, r) - 6, (ev.ref.s === 'h' ? '-' : '') + ev.amount + (ev.crit ? '!' : ''), color, ev.crit ? 24 : poison ? 15 : 19, 0.9);
          if (ev.eff > 1) floatText(x, headY(ev.ref, r) - 30, 'Schwachstelle!', elColor(ev.element), 11, 0.9);
          if (ev.shield) floatText(x + 14, headY(ev.ref, r) - 30, 'geschützt', '#8BD17A', 11, 0.9);
          if (ev.armor) {
            const ice = ev.ref.s === 'e' && TAC_ENEMIES[r.battle?.enemies.find((e) => key(T.eref(e)) === key(ev.ref))?.key]?.iceArmor;
            floatText(x - 14, headY(ev.ref, r) - 30, ice ? '🧊 Eis halbiert – Feuer nutzen!' : '🛡️ Panzer', ice ? '#BFE6F5' : '#C9D1D9', ice ? 12 : 11, ice ? 1.3 : 0.9);
          }
          if (poison) dur = Math.max(dur, 0.4);
          if (actStyle && actor && actor.s !== ev.ref.s && (!poison || actStyle === 'spores')) {
            const dir = actor.s === 'h' ? 1 : -1;
            spell.spawn(actStyle, { x0: xOf(r, actor) + dir * 14, y0: gy() - 40, x1: x, y1: gy() - 34, gy: gy(), impact: lag, first: hitN === 0, prev: prevHit, dir,
              color: ev.element && ev.element !== 'phys' ? elColor(ev.element) : actStyle === 'breath' ? '#DFF4FF' : null, crit: ev.crit });
            hitN++; prevHit = [x, gy() - 34];
          } else if (!poison && actor && actor.s !== ev.ref.s) bolts.push({ x0: xOf(r, actor), y0: gy() - 34, x1: x, y1: gy() - 30, life: 0.22, max: 0.22, color: elColor(ev.element || 'phys'), melee: isMelee(actId), wait: lag && isMelee(actId) ? lag - 0.04 : 0, big: !!lag, dir: actor.s === 'h' ? 1 : -1 });
          break;
        }
        case 'rise': {
          // Klapperskelett: erst sichtbar umfallen (Leiste auf 0), dann klappert es wieder hoch
          const f = fxOf(ev.ref); f.rise = { at: -lag, hp: ev.hp };
          dur = Math.max(dur, lag + 1.35); break;
        }
        case 'miss': floatText(x, headY(ev.ref, r) - 6, 'verfehlt', '#C9D1D9', 15, 0.9); break;
        case 'heal': if (ev.amount > 0) floatText(x, headY(ev.ref, r) - 6, '+' + ev.amount, '#8BD17A', 19, 0.9);
          spell.heal(x, gy(), lag); break;
        case 'revive': floatText(x, headY(ev.ref, r) - 30, 'Wieder auf den Beinen!', '#8BD17A', 12, 1.2); break;
        case 'kill': dying.push({ key: ev.key, x, life: 0.7, max: 0.7, scale: 0.8, wait: lag ? lag + 0.3 : 0 }); pos.delete(key(ev.ref)); dur = Math.max(dur, 0.7);
          T.noteKill(bestiary(), ev.key); if (ev.key) Q.track(getState(), 'kill'); break;
        case 'seen': T.noteSeen(bestiary(), ev.keys); break;
        case 'enrage': floatText(x, headY(ev.ref, r) - 34, '😡 Wütend!', '#F08A70', 16, 1.4); dur = Math.max(dur, 0.6); break;
        case 'secret': if (learnSecret(r, ev)) { floatText(W / 2, H * 0.3, '📖 Neu im Steckbrief!', '#F2C14E', 16, 1.8); dur = Math.max(dur, 0.5); } break;
        case 'down': floatText(x, headY(ev.ref, r) - 30, HEROES[ev.ref.id].name + ' fällt!', '#F08A70', 13, 1.3); dur = Math.max(dur, 0.8); break;
        case 'combo': Q.track(getState(), 'combo');
          banner = { text: `⚡ Kombo: ${ev.name}!`, life: 1.3, max: 1.3, color: '#F2C14E' };
          rings.push({ x, y: gy() - 40, r: 8, max: 60, life: 0.6, maxLife: 0.6, color: '#F2C14E' }); dur = Math.max(dur, 0.6); break;
        case 'status': floatText(x, headY(ev.ref, r) - 28, noEmoji(ev.text), '#D8CCF0', 12, 1.0);
          if (actStyle && actor && ev.ref && actor.s !== ev.ref.s && !hitN) {
            spell.spawn(actStyle, { x0: xOf(r, actor), y0: gy() - 40, x1: x, y1: gy() - 34, gy: gy(), impact: lag, first: true, dir: actor.s === 'h' ? 1 : -1 });
            prevHit = [x, gy() - 34];
          }
          if (ev.ref?.s === 'h') spell.glimmer(x, gy(), /Schild|Wall|geschützt|🔆/.test(ev.text) ? '#BFE6F5' : '#F2C14E');
          if (/Eispanzer schmilzt/.test(ev.text)) { banner = { text: '🔥 Eispanzer geschmolzen!', life: 1.6, max: 1.6, color: '#F39237' }; dur = Math.max(dur, 0.9); }
          break;
        case 'stunned': floatText(x, headY(ev.ref, r) - 20, '💫 setzt aus', '#F2C14E', 14, 1.1); dur = Math.max(dur, 0.7); break;
        case 'interrupt': floatText(x, headY(ev.ref, r) - 40, 'Unterbrochen!', '#8BD17A', 15, 1.3); break;
        case 'charge': { rings.push({ x, y: gy() - 50, r: 10, max: 90, life: 0.8, maxLife: 0.8, color: '#F08A70' });
          const ce = r.battle?.enemies.find((e) => key(T.eref(e)) === key(ev.ref)), sp = ce && chargeOf(ce);
          if (sp) { banner = { text: `${sp.icon} ${ENEMIES[ce.key].name} holt aus!`, life: 1.6, max: 1.6, color: '#F08A70' }; dur = Math.max(dur, 1.1); }
          break; }
        case 'summon': floatText(x, headY(ev.ref, r) - 20, `${ENEMIES[ev.key]?.name || 'Verstärkung'} eilt herbei!`, '#8BD17A', 12, 1.3); dur = Math.max(dur, 0.6);
          T.noteSeen(bestiary(), [ev.key]); break;
        case 'swap': dur = Math.max(dur, 0.4); break;
        case 'round': if (ev.n > 1) banner = { text: 'Runde ' + ev.n, life: 0.8, max: 0.8, color: '#FBF3E0' }; break;
        case 'rule': // Gebiets-Regel greift: kurz als Band zeigen (an „Runde n“ anhängen)
          if (banner && /^Runde \d+$/.test(banner.text)) { banner.text += ' · ' + ev.text; banner.life = banner.max = 1.5; }
          else banner = { text: ev.text, life: 1.5, max: 1.5, color: '#B8E0F2' };
          dur = Math.max(dur, 0.5); break;
        case 'room': pos.clear(); break;
        case 'win': { const info = { heroes: r.heroes.map((x) => x.id), area: r.area || 1 }; Q.track(getState(), 'fight', info); if (ev.type === 'elite') Q.track(getState(), 'elite', info); }
          if (ev.xp) { r.result.xpBy = HS.grantXp(getState(), r.heroes.map((x) => x.id), ev.xp, r.area || 1); floatText(W / 2, H * 0.3, `+${ev.xp} EP`, '#B8E0F2', 16, 1.6); }
          banner = { text: ev.boss ? `${ENEMIES[T.bossKey(r)].name} besiegt!` : 'Raum geschafft!', life: 1.6, max: 1.6, color: '#F2C14E' }; dur = Math.max(dur, 1); break;
        case 'lose': banner = { text: 'Die Gruppe ist erschöpft …', life: 2, max: 2, color: '#F08A70' }; dur = Math.max(dur, 1.2); break;
        case 'outcome': evReact = 1; dur = Math.max(dur, 0.6);
          if (!ev.good) for (const x0 of r.heroes.map((x) => xOf(r, T.href(x)))) for (let i = 0; i < 3; i++) debris.push({ x: x0 + (Math.random() - 0.5) * 30, y: -20 - Math.random() * 80, vy: 160 + Math.random() * 80, life: 1.1, rot: Math.random() * 6 });
          else if (!ev.nothing) rings.push({ x: propX(), y: gy() - 40, r: 8, max: 70, life: 0.7, maxLife: 0.7, color: '#F2C14E' });
          break;
        case 'gold': floatText(propX(), gy() - 120, `${ev.amount > 0 ? '+' : ''}${ev.amount} Gold`, '#F2C14E', 18, 1.6); break;
        case 'buff': floatText(W / 2, gy() - 150, `💪 Nächster Kampf: ${ev.n} Runden stärker`, '#F39237', 15, 2);
          for (const x of r.heroes) if (!x.down) rings.push({ x: xOf(r, T.href(x)), y: gy() - 30, r: 6, max: 34, life: 0.7, maxLife: 0.7, color: '#F39237' });
          dur = Math.max(dur, 0.5); break;
        case 'maxhp': for (const x of r.heroes) floatText(xOf(r, T.href(x)), headY(T.href(x), r) - 30, `+${ev.n} max. LP`, '#F49AC1', 12, 1.5); break;
        case 'chest': {
          const isChest = r.phase === 'map' && r.result?.kind === 'chest';
          if (isChest) {
            // Truhe: erst aufgehen, dann fliegt alles zu den Helden, danach kommt das Fenster
            const res = r.result, alive = r.heroes.filter((x) => !x.down), list = [];
            for (let i = 0; i < 3; i++) list.push({ kind: 'gold' });
            for (const [k, n] of Object.entries(res.supplies || {})) for (let j = 0; j < n; j++) list.push({ kind: k });
            if (res.item) list.push({ ico: itemIcoName(res.item) });
            list.forEach((it, i) => {
              const tgt = (alive.length ? alive : r.heroes)[i % (alive.length || r.heroes.length)];
              flyers.push({ ...it, x0: propX(), y0: gy() - 40, x1: xOf(r, T.href(tgt)), y1: gy() - 50, delay: 0.55 + i * 0.16, life: 0.75, max: 0.75, size: it.ico ? 34 : 26 });
            });
            for (let i = 0; i < 14; i++) { const a = -Math.PI * (0.15 + Math.random() * 0.7), v = 60 + Math.random() * 90;
              sparks.push({ x: propX(), y: gy() - 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6, max: 0.6, color: '#F2C14E', size: 3 + Math.random() * 2, wait: 0.25, g: 120 }); }
            // Flieger laufen in Echtzeit (nicht mit 3×): Fenster erst, wenn das letzte Teil gelandet ist + kurze Pause
            hold = Math.max(hold, 0.55 + (list.length - 1) * 0.16 + 0.75 + 0.6);
          } else if (r.phase === 'event' || T.roomDef(r)?.type === 'chest') {
            Object.entries(ev.supplies).forEach(([k, n], i) => { for (let j = 0; j < n; j++) {
              const tgt = r.heroes[(i + j) % r.heroes.length];
              flyers.push({ kind: k, x0: propX(), y0: gy() - 60, x1: xOf(r, T.href(tgt)), y1: gy() - 60, delay: 0.3 + (i + j) * 0.15, life: 0.8, max: 0.8 });
            } });
            floatText(W / 2, gy() - 90, '+' + Object.entries(ev.supplies).map(([k, n]) => `${n} ${TAC_SUPPLIES[k].name}`).join(', '), '#F2C14E', 15, 1.6);
          }
          break; }
      }
    }
    busy = Math.max(busy, (dur + lag) / speed(), hold); lag = 0;
    selected = null; itemsOpen = false; info = tip = null; ctrlKey = '';
    persist();
  }
  // Geheimnis eines Bosses ins Bestiarium eintragen; id = null: ein zufälliges noch unbekanntes (Ereignis)
  function learnSecret(r, ev) {
    const lore = TAC_BOSS_LORE[ev.key]; if (!lore) return false;
    const b = (bestiary()[ev.key] ||= { kills: 0 }), known = (b.known ||= []);
    let id = ev.id;
    if (!id) {
      const free = b.kills ? [] : lore.secrets.filter((x) => !known.includes(x.id));
      id = free.length ? free[Math.floor(Math.random() * free.length)].id : null;
      if (r.eventResult) r.eventResult.secretText = id ? lore.secrets.find((x) => x.id === id).text : `Über ${ENEMIES[ev.key].name} wisst ihr schon alles.`;
    }
    if (!id || b.kills || known.includes(id)) return false;
    known.push(id);
    return true;
  }
  let actor = null, actId = null;
  const isMelee = (id) => !!id && !FX_STYLE[id];
  function floatText(x, y, text, color, size, life, still = false) {
    texts.push({ x, y, text: noEmoji(text), color, size, life, max: life, vy: still ? -12 : -48, wait: still ? 0 : lag });
  }

  // ---------- Eingabe ----------
  canvas.addEventListener('click', (ev) => {
    const r = run(); if (!r) return;
    const rect = canvas.getBoundingClientRect();
    const px = ev.clientX - rect.left, py = ev.clientY - rect.top;
    if (r.phase === 'map') { const i = mapHit(r, px, py); if (i >= 0) play(T.choosePath(r, i)); return; }
    const ref = unitAt(r, px, py);
    if (r.phase === 'prep') { if (ref && ref.s === 'h') prepTap(heroIdx(r, ref.id) - 1); return; }
    if (r.phase === 'ready') {
      if (ref && ref.s === 'h') readyTap(heroIdx(r, ref.id) - 1);
      else if (px > W / 2) { const foes = T.roomDef(r).enemies, i = Math.round((px - enemyX(1)) / gap()); if (foes[i]) openLore(foes[i]); }
      return;
    }
    if (!ref) { if (selected) { selected = null; info = tip = null; ctrlKey = ''; } return; }
    const cur = r.phase === 'battle' ? T.current(r) : null;
    if (selected && cur && !cur.key && busy <= 0 && T.targetsFor(r, cur, selected).some((x) => key(x) === key(ref))) {
      play(T.heroAct(r, selected, ref));
      return;
    }
    tip = describe(r, ref);
    ctrlKey = '';
  });

  function describe(r, ref) {
    const u = T.unitOf(r, ref); if (!u) return null;
    const st = '';
    const rows = Object.keys(u.st).filter((k) => STATUS_BADGE[k] && u.st[k]).map((k) => ({ icon: badgeIcon(k, STACKS.includes(k) ? u.st[k] : 0, 24), text: STATUS_NAME[k] + (STACKS.includes(k) ? ' ' + u.st[k] : '') + (typeof u.st[k] === 'number' && !STACKS.includes(k) && u.st[k] < 9 ? ` · noch ${u.st[k]} ${u.st[k] > 1 ? 'Runden' : 'Runde'}` : '') }));
    if (ref.s === 'h') {
      const d = HEROES[u.id];
      const tr = TAC_TRAITS[u.id];
      return { rows, title: `${d.name} · Platz ${heroIdx(r, u.id)}`, text: `${u.down ? 'Am Boden – Heillicht oder Heiltrank weckt auf.' : `LP ${u.hp}/${u.maxHp} · Tempo ${TAC_HEROES[u.id].speed}`}${st ? ' · ' + st : ''}${tr ? `\n${tr.icon} ${tr.name}: ${tr.text}` : ''}` };
    }
    const d = TAC_ENEMIES[u.key], name = ENEMIES[u.key].name + (u.elite ? ' (Elite)' : '');
    const m = T.moveOf(u);
    let intent = '';
    if (m && !u.acted) {
      const tg = T.intentTargets(r, u).map((id) => HEROES[id].name).join(' + ');
      intent = ''; const gk = moveGlyph(m); rows.unshift({ icon: glyphIcon(gk, u.intent?.special ? '#E2553F' : glyphColor(gk), 26), text: `Vorhaben: ${m.name}${tg ? ' → ' + tg : ''}${m.heal ? ' (heilt einen Verbündeten)' : ''}` });
      if (m.charge || u.charging) intent += ' · ' + (u.charging ? chargeWarn({ battle: { enemies: [u] } }) : 'Lädt einen schweren Angriff auf!');
    } else if (u.acted) intent = 'Hat in dieser Runde schon gehandelt.';
    const kind = KIND_DE[ENEMIES[u.key].kind] || ENEMIES[u.key].kind;
    const shield = (d.shieldBy && r.battle.enemies.some((e) => e.key === d.shieldBy) ? ' · 🟢 durch den Schamanen geschützt (−70 % Schaden)' : '')
      + (d.armor && !u.st.broken ? ` · 🛡️ Panzer (−${Math.round(d.armor * 100)} %, außer Blitz/Gift)` : '')
      + (d.iceArmor ? (u.st.melted ? ' · 💧 Eispanzer geschmolzen!' : ` · 🧊 Eispanzer (−${Math.round(d.iceArmor * 100)} %, außer Feuer)`) : '');
    return { rows, title: `${name} · Platz ${T.enemySlot(r, u.uid)}`, lore: u.key, text: `LP ${u.hp}/${u.maxHp} · Tempo ${d.speed} · ${kind}${shield}${intent ? '\n' + intent.replace(/^ · /, '') : ''}` };
  }

  // Lange drücken zeigt Erklärung (ohne auszulösen)
  function pressable(el, onTap, onLong) {
    let timer = 0, long = false;
    el.addEventListener('pointerdown', () => { long = false; timer = setTimeout(() => { long = true; onLong(); }, 450); });
    const cancel = () => clearTimeout(timer);
    el.addEventListener('pointerup', cancel); el.addEventListener('pointerleave', cancel); el.addEventListener('pointercancel', cancel);
    el.addEventListener('click', (e) => { if (long) { e.preventDefault(); return; } onTap(); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // Kombos rund um eine Aktion: was sie auslöst bzw. vorbereitet
  const PREP = { stun: 'stun', mark: 'mark', slow: 'slow', poison: 'poison', blind: 'blind' };
  function comboHelp(id, cur) {
    const a = TAC_ACTIONS[id]; if (!a || !cur || cur.key) return '';
    const out = [];
    for (const c of Object.values(TAC_COMBOS)) {
      if (c.by === cur.id && a.dmg && (!c.actions || c.actions.includes(id))) out.push(`⚡ Kombo ${c.icon} ${c.name}: ${c.text}`);
      if ([].concat(c.from).includes(cur.id) && a[PREP[c.needs]]) out.push(`⚡ Bereitet ${c.icon} ${c.name} für ${HEROES[c.by].name} vor.`);
    }
    return out.length ? '\n' + out.join('\n') : '';
  }
  // Zusammenspiel einer Aufstellung: aktive Duos, mögliche Duos, Kombos der Gruppe
  function teamBox(ids) {
    const act = T.activeDuos(ids.map((id) => ({ id })));
    const could = TAC_DUOS.filter((d) => ids.includes(d.a) && ids.includes(d.b) && !act.some((x) => x.id === d.id));
    const combos = Object.values(TAC_COMBOS).filter((c) => ids.includes(c.by) && [].concat(c.from).some((f) => ids.includes(f)));
    if (!act.length && !could.length && !combos.length) return null;
    const info = (title, text) => openModal({ title, body: h('p', {}, text), buttons: [{ label: 'OK', primary: true }] });
    const duoChip = (d, on) => h('button', { class: 'tac-syn' + (on ? ' on' : ''), onClick: () => info(`${d.icon} ${d.name}`,
      `${HEROES[d.a].name} + ${HEROES[d.b].name}: ${d.text}${on ? '' : '\n\nWirkt nur, wenn beide nebeneinander stehen.'}`) },
      avatar(d.a, 18), avatar(d.b, 18), h('span', {}, d.name));
    const comboChip = (c) => h('button', { class: 'tac-syn combo', onClick: () => info(`⚡ ${c.name}`, c.text) },
      h('span', {}, `${c.icon} ${c.name}`));
    // Kompakt: eine Zeile, Antippen zeigt alle Duos und Kombos
    const list = () => openModal({ title: '🔗 Duos · ⚡ Kombos',
      body: h('div', {}, h('p', { class: 'small muted' }, 'Duos wirken, wenn beide nebeneinander stehen. Antippen erklärt.'),
        h('div', { class: 'tac-syns' }, ...act.map((d) => duoChip(d, true)), ...could.map((d) => duoChip(d, false)), ...combos.map(comboChip))),
      buttons: [{ label: 'Schließen' }] });
    return h('button', { class: 'tac-mini', onClick: list }, h('b', {}, icoOr('duo', '🔗', 'in-text'), ` ${act.length} · `, icoOr('kombo', '⚡', 'in-text'), ` ${combos.length}`), h('small', {}, 'Duos · Kombos'));
  }
  function actionInfo(a, reason) {
    const where = a.from && a.from.length < 4 ? `Von Platz ${slots(a.from)}` : 'Von jedem Platz';
    const reach = a.reach && a.reach.length < 4 ? ` · trifft Platz ${slots(a.reach)}` : '';
    const el = a.element && a.element !== 'phys' ? ` · ${ELEMENTS[a.element].name}` : '';
    const cd = a.cd ? ` · danach ${a.cd} Züge Pause` : '';
    const cur = run() && run().battle ? T.current(run()) : null, rk = cur?.mods?.ranks?.[a.id] || 1;
    const fx = TAC_ACTIONS[a.id] && cur && !cur.key ? `\n${rk > 1 ? `Rang ${rk}: ` : ''}${effectText(a.id, rk, cur.mods?.dmg || 1)}` : '';
    return { title: `${a.icon} ${a.name}${reason ? ' – ' + reason : ''}`, text: `${a.desc}${fx}\n${where}${reach}${el}${cd}${comboHelp(a.id, cur)}` };
  }

  function choose(id, a) {
    const r = run(), cur = T.current(r);
    if (busy > 0 || !cur || cur.key) return;
    if (a.reason) { tip = actionInfo(a, a.reason); ctrlKey = ''; return; }
    if (selected === id) {
      // erneutes Antippen: Aktionen ohne Zielwahl bestätigen, sonst abwählen
      if (['self', 'allies'].includes(a.target)) { play(T.heroAct(r, id, T.href(cur))); return; }
      selected = null; info = tip = null; ctrlKey = ''; return;
    }
    selected = id;
    const tg = { enemy: 'Tippe einen leuchtenden Gegner an.', enemies: 'Trifft alle leuchtenden Gegner – tippe einen davon an.', ally: 'Tippe einen Verbündeten an.',
      allies: 'Nochmal antippen zum Bestätigen.', self: 'Nochmal antippen zum Bestätigen.', swap: 'Tippe den Nachbarn an, mit dem getauscht wird.' }[a.target];
    info = { title: `${a.icon} ${a.name}`, text: `👉 ${tg}` };
    ctrlKey = '';
  }

  // ---------- Steuerleiste (unten) ----------
  function renderCtrl() {
    const r = run();
    const cur = r && r.phase === 'battle' ? T.current(r) : null;
    const heroTurn = cur && !cur.key;
    if (r && autoOn() && !['prep', 'won', 'lost', 'retreat'].includes(r.phase)) {
      const ak = JSON.stringify(['auto', autoLog, stage(r), r.phase === 'battle']);
      if (ak === ctrlKey) return;
      ctrlKey = ak; infoEl.hidden = true; popEl.hidden = true; ctrlEl.replaceChildren(autoPanel(r)); return;
    }
    const k = JSON.stringify([r?.phase, r?.layer, r?.eventResult, r?.phase === 'map' && r.heroes.map((x) => x.hp), r?.phase === 'prep' && [prepIds, prepPick, prepSup], r?.result, readyPick, r?.phase === 'ready' && r.heroes.map((x) => x.id), r?.battle?.round, r?.battle?.turn, selected, itemsOpen, busy > 0, heroTurn && T.heroSlot(r, cur.id), r?.supplies, info?.title, info?.text, tip?.title, tip?.text]);
    if (k === ctrlKey) return;
    ctrlKey = k;
    // Info-Zeile
    let title = '', text = '', warn = false;
    if (info) ({ title, text } = info);
    else if (r.phase === 'battle' && cur) {
      if (cur.key) { title = `${ENEMIES[cur.key].name} ist am Zug …`; const m = T.moveOf(cur); text = m ? `${m.icon} ${m.name}` : ''; }
      else { title = `${HEROES[cur.id].name} ist am Zug (Platz ${T.heroSlot(r, cur.id)})`; text = autoOn() ? '🤖 Auto-Kampf (keine Erfahrung) – oben 🤖 antippen, um selbst zu spielen.' : chargeWarn(r) || iceTip(r) || hint(getState(), 'Wähle eine Aktion. Lange drücken erklärt sie. Figuren antippen erklärt ihre Symbole.'); warn = !!(chargeWarn(r) || iceTip(r)); }
    }
    infoEl.replaceChildren(h('b', {}, title), h('span', { class: warn ? 'tac-warn' : '' }, text));
    infoEl.hidden = r.phase !== 'battle' && !title;
    // Popup: Ergebnis-Fenster (Sieg/Niederlage/Umkehr/Ereignis-Ausgang) oder Erklärung
    const sheet = ['won', 'lost', 'retreat'].includes(r.phase);
    const card = !sheet && (['ready', 'chest', 'rest', 'event'].includes(r.phase) || (r.phase === 'map' && !!r.result));
    if (sheet || card) {
      // Fenster über der Szene (unten angedockt, Hintergrund abgedunkelt)
      const sheetPanel = phasePanel(r);
      popEl.className = 'tac-pop sheet' + (card ? ' room' : '') + (r.phase === 'ready' ? ' tall' : '');
      const pc = h('div', { class: 'tac-pop-card' }, sheetPanel);
      // Raum-Karte füllt den Platz unter dem Bild (keine leere Fläche dazwischen)
      if (card && r.phase !== 'ready') pc.style.minHeight = Math.max(0, root.clientHeight - (sceneWrap.offsetTop + sceneWrap.offsetHeight) + 6) + 'px';
      popEl.replaceChildren(pc);
      popEl.hidden = !sheetPanel.childNodes.length;
      ctrlEl.replaceChildren();
      return;
    }
    if (tip) {
      const loreBtn = tip.lore ? h('button', { class: 'btn btn-secondary tac-lore-btn', onClick: () => openLore(tip.lore) }, ico('steckbrief', 'in-btn'), 'Steckbrief') : null;
      popEl.className = 'tac-pop tip';
      popEl.replaceChildren(h('div', { class: 'tac-pop-card' }, h('b', {}, tip.title), h('p', {}, tip.text),
        tip.rows?.length ? h('div', { class: 'tac-tip-rows' }, tip.rows.map((x) => h('div', { class: 'tac-tip-row' }, x.icon, h('span', {}, x.text)))) : null,
        loreBtn, h('small', { class: 'tac-pop-close' }, 'Antippen zum Schließen')));
      popEl.hidden = false;
    } else popEl.hidden = true;
    // Knöpfe
    const kids = [];
    if (r.phase === 'battle') {
      if (heroTurn && !itemsOpen) {
        const acts = T.heroActions(r, cur);
        kids.push(h('div', { class: 'tac-acts' }, acts.map((a) => actBtn(a))));
        const sup = Object.values(r.supplies).reduce((s, n) => s + n, 0);
        const swapA = { id: 'tauschen', ...TAC_ACTIONS.tauschen, reason: '' }, passA = { id: 'passen', ...TAC_ACTIONS.passen, reason: '' };
        kids.push(h('div', { class: 'tac-row' },
          smallBtn([ico('tasche', 'in-btn'), `Vorräte (${sup})`], sup ? () => { itemsOpen = true; selected = null; info = tip = null; ctrlKey = ''; } : null),
          smallBtn([icoOr('a-tauschen', '⇄', 'in-text'), ' Tauschen'], () => choose('tauschen', swapA), () => { tip = actionInfo(swapA); ctrlKey = ''; }, selected === 'tauschen'),
          smallBtn([icoOr('a-passen', '⏭', 'in-text'), ' Abwarten'], () => play(T.heroAct(r, 'passen', T.href(cur))), () => { tip = actionInfo(passA); ctrlKey = ''; })));
      } else if (heroTurn && itemsOpen) {
        kids.push(h('div', { class: 'tac-acts' }, Object.entries(TAC_SUPPLIES).map(([k2, s]) => {
          const n = r.supplies[k2] || 0;
          return actBtn({ id: 'item:' + k2, ...s, from: [1, 2, 3, 4], reason: n ? '' : 'keine mehr', ok: n > 0, count: n });
        })));
        kids.push(h('div', { class: 'tac-row' }, smallBtn('‹ Zurück zu den Aktionen', () => { itemsOpen = false; selected = null; info = tip = null; ctrlKey = ''; })));
      } else {
        kids.push(h('div', { class: 'tac-wait' }, busy > 0 ? '' : '⏳'));
      }
    } else {
      kids.push(phasePanel(r));
    }
    ctrlEl.replaceChildren(...kids);
  }
  function actBtn(a) {
    const sub = a.reason || (a.count !== undefined ? `noch ${a.count}` : a.element && a.element !== 'phys' ? ELEMENTS[a.element].name : a.from.length < 4 ? `Platz ${slots(a.from)}` : '');
    const b = h('button', { class: 'tac-act' + (selected === a.id ? ' sel' : '') + (a.reason ? ' off' : '') + (a.combo ? ' combo' : a.all ? ' combo all' : '') + (a.master ? ' master' : '') },
      h('span', { class: 'tac-ico' }, a.id.startsWith('item:') ? icoOr(supIco(a.id.slice(5)), a.icon) : actIco(a.id, a.icon)), h('span', { class: 'tac-name' }, a.name), h('small', {}, sub),
      a.combo ? h('i', { class: 'tac-combo-badge' }, '⚡ Kombo') : a.all ? h('i', { class: 'tac-combo-badge' }, '🎵 auf alle') : null);
    pressable(b, () => choose(a.id, a), () => { tip = actionInfo(a, a.reason); ctrlKey = ''; });
    return b;
  }
  function smallBtn(label, onTap, onLong, sel) {
    const b = h('button', { class: 'btn btn-secondary tac-small' + (sel ? ' sel' : ''), disabled: !onTap }, label);
    if (onTap) pressable(b, onTap, onLong || (() => {}));
    return b;
  }
  // ---------- Bildkarten mit Sprecher ----------
  const stage = (r) => `${r.area || 1}-${r.layer + 1}`;
  // Ein Held der Gruppe kommentiert (fester Sprecher je Raum, damit nichts flackert)
  function speaker(r, lines) {
    return null; // Wunsch: keine sich wiederholenden Helden-Kommentare mehr
    if (!lines) return null;
    const list = Array.isArray(lines) ? lines : [lines];
    const here = (id) => r.heroes.some((x) => x.id === id && !x.down);
    const ok = list.filter((l) => here(l.hero));
    const pickL = (ok.length ? ok : list)[(r.layer + 1 + r.path.reduce((a, b) => a + b, 0)) % (ok.length || list.length)];
    const who = here(pickL.hero) ? pickL.hero : (r.heroes.find((x) => !x.down) || r.heroes[0])?.id;
    if (!who) return null;
    return h('div', { class: 'tac-say' }, avatar(who, 40), h('div', { class: 'tac-bubble' }, h('b', {}, HEROES[who].name), h('span', {}, pickL.text)));
  }
  // Bild für die Karte: Ereignis-Ding aus dem Sammelblatt, sonst Symbol, sonst Emoji
  const evArt = (ev) => { const id = propArt(ev.prop); return (id && artThumb(id, ev.prop, 66)) || ico('ereignis', 'pic-ico'); };
  function picCard(art, title, text, cls = '') {
    return h('div', { class: 'tac-pic ' + cls }, h('div', { class: 'tac-pic-art' }, art), h('div', { class: 'tac-pic-body' }, h('b', {}, title), text ? h('p', {}, text) : null));
  }
  // Was ein Raum einbringt (Gold geht bei einer Niederlage mit der restlichen Beute verloren)
  function rewardText(type) {
    const r0 = run(), a0 = r0.area || 1, t = roomReward(type, r0);
    if (type !== 'boss' || (r0.hard ? WD.hardCleared(getState(), a0) : WD.cleared(getState(), a0))) return t;
    return `${t} + 🏆 Erstsieg-Bonus (${Math.round(WD.firstClearGold(a0) * (r0.hard ? TAC_HARD.firstClear * TAC_HARD.reward : 1))} Gold + episches Teil${!r0.hard && T.areaDef(r0).material ? ` + ${WD.materialDef(T.areaDef(r0).material).icon}` : ''})`;
  }

  const supText = (sup) => Object.entries(sup || {}).map(([k, n]) => `${TAC_SUPPLIES[k].icon} ${n}× ${TAC_SUPPLIES[k].name}`).join(' · ');
  // Beute als Kacheln: Gold, Vorräte (gezeichnet, mit Wirkung), Fundstück
  function lootTiles(res) {
    const tiles = [];
    if (res.gold) tiles.push(h('div', { class: 'tac-tile gold' }, supplyIcon('gold', 40), h('b', {}, `+${res.gold}`), h('small', {}, 'Gold')));
    for (const [k, n] of Object.entries(res.supplies || {})) if (n) tiles.push(h('div', { class: 'tac-tile' }, supplyIcon(k, 40), h('b', {}, `+${n}`), h('small', {}, TAC_SUPPLIES[k].name)));
    for (const g of res.gems || []) tiles.push(h('div', { class: 'tac-tile gem' }, ico('gem-' + g, 'tac-gem'), h('b', {}, '+1'), h('small', {}, GM.gemName(g))));
    if (res.seals) tiles.push(h('div', { class: 'tac-tile gem' }, ico('siegel-' + (getState().tactics?.area || 1), 'tac-gem'), h('b', {}, `+${res.seals}`), h('small', {}, 'Siegel')));
    if (res.rune) tiles.push(h('div', { class: 'tac-tile gem' }, ico('rune-' + res.rune, 'tac-gem'), h('b', {}, '+1'), h('small', {}, `${ELEMENTS[res.rune].name}-Rune`)));
    const items = res.item ? h('div', { class: 'tac-tile-item' }, h('small', {}, '✨ Fundstück'), itemChip(res.item, { small: true }), h('small', {}, statText(res.item.stats))) : null;
    const sup = Object.entries(res.supplies || {}).filter(([, n]) => n).map(([k]) => h('li', {}, h('b', {}, TAC_SUPPLIES[k].name + ': '), TAC_SUPPLIES[k].desc));
    return h('div', { class: 'tac-loot' }, h('div', { class: 'tac-tiles' }, tiles), items, sup.length ? h('ul', { class: 'tac-sup-help' }, sup) : null);
  }
  const goldLine = (n) => h('div', { class: 'tac-gold' }, h('span', { class: 'coin' }), h('b', {}, `+${n} Gold`), h('small', {}, 'zur Beute des Laufs'));

  // Erfahrung und Fundstück einer Stufe
  function gains(r, res) {
    const out = [];
    if (res.xp) {
      const ups = r.heroes.filter((x) => HS.canLevel(getState(), x.id)).map((x) => HEROES[x.id].name);
      out.push(h('div', { class: 'tac-xp' }, h('b', {}, `+${res.xp} EP`), h('small', {}, 'für jeden in der Gruppe'),
        ups.length ? h('span', { class: 'tac-up' }, ico('aufsteigen', 'in-text'), ` ${ups.join(', ')} ${ups.length > 1 ? 'können' : 'kann'} aufsteigen!`) : null));
    }
    else if (res.auto) out.push(h('div', { class: 'tac-xp' }, h('small', {}, '🤖 Auto-Kampf: keine Erfahrung, nur Gold und Beute')));
    if (res.item) out.push(revealCards([res.item], 'Gefunden!'));
    if (res.material) { const m = WD.materialDef(res.material); out.push(h('div', { class: 'tac-find mat' }, h('small', {}, '🌟 Selten!'), h('b', {}, `${m.icon} ${m.name}`), h('small', {}, 'für die Entwicklung deiner Helden'))); }
    return out;
  }
  // Beute-Enthüllung: Karten drehen sich nacheinander auf und leuchten in der Farbe ihrer Seltenheit
  function revealCards(items, title = '') {
    if (!items?.length) return null;
    return h('div', { class: 'reveal-box' }, title ? h('small', { class: 'reveal-title' }, '✨ ' + title) : null,
      h('div', { class: 'reveal-row' }, items.map((it, i) => {
        const R = TAC_ITEMS.rarities[it.rarity];
        return h('div', { class: 'reveal r' + it.rarity, style: `--rc:${R.color};--d:${0.35 + i * 0.3}s` },
          h('div', { class: 'reveal-back' }, '?'),
          h('div', { class: 'reveal-front' }, h('span', { class: 'reveal-ico' }, itemIco(it, TAC_ITEMS.slots[it.slot].icon)), h('b', {}, it.name), h('small', {}, R.name)));
      })));
  }
  const lootLine = (r) => {
    const n = r.loot.items?.length || 0, sum = (o) => Object.values(o || {}).reduce((a, x) => a + x, 0), g = sum(r.loot.gems), ru = sum(r.loot.runes), se = sum(r.loot.seals);
    return h('div', { class: 'tac-gold sack' }, icoOr('goldsack', h('span', { class: 'coin' }), 'sack-ico'), h('b', {}, `${r.loot.gold} Gold${n ? ` + ${n} ${n > 1 ? 'Teile' : 'Teil'}` : ''}${g ? ` + ${g} ${g > 1 ? 'Edelsteine' : 'Edelstein'}` : ''}${ru ? ` + ${ru} ${ru > 1 ? 'Runen' : 'Rune'}` : ''}${se ? ` + ${se} Siegel` : ''}`), h('small', {}, 'kommen mit nach Hause'));
  };
  const firstLine = (r) => (r.firstClear ? h('div', { class: 'tac-first' },
    h('b', {}, ico('erfolg', 'in-text'), ` Erstsieg-Bonus: +${r.firstClear.gold} Gold`), h('small', {}, `und ein episches Teil${r.firstClear.material ? ` + ${WD.materialDef(r.firstClear.material).icon} ${WD.materialDef(r.firstClear.material).name}` : ''} – liegt schon in der Tasche`), itemChip(r.firstClear.item)) : null);
  const injLine = (r) => (r.injured?.length ? h('p', { class: 'tac-inj' }, ico('angeschlagen', 'in-text'), ` ${r.injured.map((id) => HEROES[id].name).join(', ')} ${r.injured.length > 1 ? 'sind' : 'ist'} angeschlagen (${VL.injuryHours(getState())} Std. mit weniger LP – oder im Tempel heilen).`) : null);
  // Eispanzer: solange er hält, steht ein Tipp in der Infozeile
  function iceTip(r) {
    const e = r.battle?.enemies.find((x) => TAC_ENEMIES[x.key].iceArmor);
    if (!e) return '';
    if (e.st.melted) return `💧 Eispanzer geschmolzen – alles trifft voll (noch ${e.st.melted} ${e.st.melted > 1 ? 'Runden' : 'Runde'})!`;
    return `🧊 Eispanzer halbiert jeden Schaden – Feuer schmilzt ihn 2 Runden lang.`;
  }
  // Aufgeladene Angriffe: was nächste Runde kommt
  function chargeOf(e) { return e.charging ? T.enemyDef(e).special?.[e.charging] : null; }
  function chargeWarn(r) {
    const e = r.battle?.enemies.find((x) => x.charging); if (!e) return '';
    const sp = chargeOf(e); if (!sp) return '';
    const who = sp.all ? (sp.reach.length >= 4 ? 'alle Helden' : `alle auf Platz ${sp.reach[0]}–${sp.reach[sp.reach.length - 1]}`) : `Platz ${sp.reach.join('/')}`;
    return `⚠️ ${sp.icon} ${sp.name.replace(/!$/, '')} trifft gleich ${who} (${sp.dmg[0]}–${sp.dmg[1]}). ${sp.unstoppable ? 'Heilen, schützen oder tauschen!' : 'Betäuben unterbricht!'}`;
  }
  // Lauf abrechnen (einmal): Gold heim, Fortschritt zählen
  function settleRun(r) {
    if (r.settled) return;
    const s = getState(), res = T.settle(r), gold = res.gold;
    s.gold += gold; s.stats.goldEarned += gold;
    s.items.push(...res.items);
    for (const [k, n] of Object.entries(res.materials || {})) WD.addMaterial(s, k, n);
    GM.addGems(s, res.gems); FG.addSeals(s, res.seals); RS.addRunes(s, res.runes);
    for (const it of res.items) s.stats.bestRarity = Math.max(s.stats.bestRarity || 0, it.rarity);
    HS.injure(s, res.down, Date.now(), VL.injuryHours(s));
    if (r.phase !== 'lost') VL.returnSupplies(s, r.supplies);
    r.injured = res.down;
    const hunted = TV.trackHunt(s, r);
    if (hunted.length) toast(hunted.length > 1 ? `${hunted.length} Kopfgelder erfüllt – ab in die Taverne!` : `Kopfgeld erfüllt: ${TV.bountyText(hunted[0]).title} – ab in die Taverne!`, { duration: 3500 });
    if (r.phase === 'won') {
      r.firstClear = WD.grantFirstClear(s, r.area || 1, r.heroes.map((x) => x.id), r.hard);
      const opened = WD.recordBossWin(s, r.area || 1, r.hard);
      if (opened) { r.opened = opened; toast(`🗺️ Neues Gebiet offen: ${T.areaDef(opened).name}`); }
    }
    persist();
  }
  function beginFromPrep(r) {
    prepPick = -1; pos.clear();
    const s = getState(); s.party = [...prepIds]; s.progress.runs++;
    VL.takeSupplies(s, prepSup);
    if (VL.chosenBlessing(s) && !VL.applyBlessing(s, r)) toast('Zu wenig Gold für den Segen – es geht ohne los.');
    const ev = T.beginRun(r, prepIds, prepSup, Object.fromEntries(prepIds.map((id) => [id, HS.stats(s, id)])));
    const ch = T.nextChoices(r); if (ch.length === 1) T.choosePath(r, ch[0].i); // Stufe 1 hat keine Gabelung
    play(ev); headKey = '';
  }
  // Nach dem Lauf: gleiche Gruppe, gleicher Rucksack (soweit im Lager), sofort wieder los
  function againRun(r) {
    const s = getState(), area = r.area || 1, hard = !!r.hard;
    prepIds = [...s.party].filter((id) => HS.owned(s, id) && !VL.busy(s, id));
    if (prepIds.length < 4) { finishRun(); return; }
    const st = s.stock || {}; prepSup = Object.fromEntries(Object.entries(T.suggestedSupplies()).map(([k, n]) => [k, Math.min(n, st[k] || 0)]));
    s.tactics = T.newRun(area, hard); persist();
    texts = []; bolts = []; dying = []; rings = []; flyers = []; debris = []; banner = null; ctrlKey = ''; headKey = ''; autoLog = []; spell.clear();
    beginFromPrep(s.tactics);
  }
  const againBtn = (r) => (AU.autoAllowed(getState(), r) ? h('button', { class: 'btn btn-secondary', onClick: () => againRun(r) }, ico('nochmal', 'in-btn'), 'Nochmal') : null);
  // Auto-Lauf: ein Schritt = ein ganzer Raum (kein Hin- und Herspringen zwischen Karte, Vor-dem-Kampf und Ergebnis)
  const logAuto = (icon, text) => { autoLog = [...autoLog, { icon, text }].slice(-4); };
  function autoStep(r) {
    selected = null; itemsOpen = false; info = tip = null; ctrlKey = '';
    if (r.phase === 'battle') { const cur = T.current(r); if (cur && !cur.key) { r.autoFight = true; const [id, ref] = AU.autoAction(r); play(T.heroAct(r, id, ref)); } return; }
    if (r.phase === 'map' && r.result) {
      const res = r.result;
      if (res.kind === 'win' || res.kind === 'boss') logAuto('kampf', `${stage(r)} geschafft · +${res.gold || 0} Gold` + (res.item ? ' · Fund' : '') + (res.gems?.length ? ' · Edelstein' : '') + (res.rune ? ' · Rune' : '') + (res.seals ? ' · Siegel' : '') + (res.material ? ' · Glutschuppe' : ''));
      r.result = null;
    }
    if (r.phase === 'map') {
      if (!T.nextChoices(r).length) { persist(); return; }
      T.choosePath(r, AU.autoPath(r)); pos.clear();
    }
    const def = T.roomDef(r);
    if (r.phase === 'ready') { readyPick = -1; play(T.startFight(r)); return; }
    if (r.phase === 'chest') {
      const ev = T.claimChest(r), res = r.result; r.result = null;
      logAuto('truhe', `${stage(r)} Truhe · +${res.gold} Gold` + (supText(res.supplies) ? ' · ' + supText(res.supplies) : '') + (res.item ? ' · Fund' : '') + (res.gems?.length ? ' · Edelstein' : ''));
      play(ev); return;
    }
    if (r.phase === 'rest') { const ev = T.rest(r); r.result = null; logAuto('rast', `${stage(r)} Lagerfeuer · alle geheilt`); play(ev); return; }
    if (r.phase === 'event') {
      if (!r.eventResult) play(T.resolveEvent(r, AU.autoEvent(r)));
      const er = r.eventResult; T.leaveEvent(r); r.result = null;
      if (er) logAuto('ereignis', `${T.eventDef(r)?.title || def?.name}: ` + (er.fx || []).map((f) => f.text).join(' · '));
      persist();
    }
  }
  function autoPanel(r) {
    const s = getState();
    return h('div', { class: 'tac-panel tac-autop' },
      h('p', { class: 'tac-lead' }, h('b', {}, ico('auto', 'in-text'), ` Auto-Lauf · Stufe ${stage(r)}`), r.phase === 'battle' ? ' · Kampf läuft' : ''),
      h('div', { class: 'tac-autolog' }, autoLog.length ? autoLog.map((e, i) => h('div', { class: 'tac-logrow' + (i === autoLog.length - 1 ? ' new' : '') }, h('span', {}, ico(e.icon, 'in-text')), h('span', {}, e.text)))
        : h('div', { class: 'tac-logrow muted' }, h('span', {}, '⏳'), h('span', {}, 'Die Helden ziehen los …'))),
      h('div', { class: 'tac-row' }, smallBtn([ico('selbst', 'in-btn'), 'Selbst spielen'], () => { s.settings.auto = false; persist(); ctrlKey = ''; toast('🤖 Auto-Kampf aus – du spielst'); })));
  }
  function finishRun() { getState().tactics = null; close(); }
  function leaveRoom(r) { r.result = null; if (r.phase === 'event') T.leaveEvent(r); persist(); close(); }

  function readyTap(i) {
    const r = run();
    if (i < 0) return;
    if (readyPick < 0) readyPick = i;
    else if (readyPick === i) readyPick = -1;
    else {
      const ids = r.heroes.map((x) => x.id);
      [ids[readyPick], ids[i]] = [ids[i], ids[readyPick]];
      T.setOrder(r, ids); getState().party = ids; readyPick = -1; persist();
    }
    ctrlKey = '';
  }

  function phasePanel(r) {
    const btns = (...bs) => h('div', { class: 'btn-row' }, ...bs);
    const big = (label, fn, cls = 'btn-primary', dis = false) => h('button', { class: 'btn ' + cls, onClick: fn, disabled: dis }, label);
    const refresh = () => { ctrlKey = ''; headKey = ''; persist(); };
    const s = r.stats;
    const def = T.roomDef(r);

    if (r.phase === 'prep') return prepPanel(r, big);
    if (r.phase === 'map' && r.result) {
      if (busy > 0) return h('div');
      const res = r.result;
      if (res.kind === 'rest') return h('div', { class: 'tac-panel' },
        picCard(icoOr('rast', '🔥', 'pic-ico'), 'Ausgeruht', 'Alle sind geheilt und wieder bei Kräften.', 'rest'), speaker(r, TAC_LINES.rest),
        btns(big('Weiter', () => leaveRoom(r))));
      if (res.kind === 'chest') return h('div', { class: 'tac-panel' },
        h('p', { class: 'tac-lead' }, h('b', {}, ico('truhe', 'in-text'), ' Truhe geöffnet!')), lootTiles(res), ...gains(r, { ...res, item: null }),
        btns(big('Weiter', () => leaveRoom(r))));
      return h('div', { class: 'tac-panel' },
        h('p', { class: 'tac-lead' }, h('b', {}, ico('kampf', 'in-text'), ` Stufe ${stage(r)} geschafft!`)), lootTiles(res), ...gains(r, { ...res, item: null }),
        btns(big('Weiter', () => leaveRoom(r))));
    }
    if (r.phase === 'map') {
      const choices = T.nextChoices(r);
      const lane = (i) => (r.map[r.layer + 1].length < 3 ? '' : ['oben', 'Mitte', 'unten'][i] + ' · ');
      const road = choices.map(({ i, node: n }) => {
        const room = TAC_ROOMS[n.type];
        const foes = n.enemies && n.type !== 'boss' ? [...new Set(n.enemies)].map((k) => ENEMIES[k].name).join(', ') : room.desc;
        return h('button', { class: 'tac-way' + (n.type === 'boss' ? ' boss' : ''), onClick: () => play(T.choosePath(r, i)) },
          h('span', { class: 'tac-ico' }, ico(ROOM_ICO[n.type])), h('span', { class: 'tac-name' }, `${room.name}: ${n.name}`), h('small', {}, lane(i) + foes), rewardText(n.type) ? h('small', { class: 'tac-reward' }, 'Belohnung: ' + rewardText(n.type)) : null);
      });
      return h('div', { class: 'tac-panel' },
        h('p', { class: 'tac-lead' }, h('b', {}, `Stufe ${r.area || 1}-${r.layer + 2}. `), choices.length > 1 ? 'Der Weg gabelt sich. Wohin?' : 'Von hier geht es nur in eine Richtung weiter.'),
        h('div', { class: 'tac-ways' }, road),
        h('div', { class: 'tac-row wrap' }, smallBtn([ico('steckbrief', 'in-btn'), ENEMIES[T.bossKey(r)].name], () => openLore(T.bossKey(r)))));
    }
    if (r.phase === 'ready') return readyPanel(r, big);
    if (r.phase === 'chest') return h('div', { class: 'tac-panel' },
      picCard(icoOr('truhe', '🎁', 'pic-ico'), def.name, 'Eine alte Truhe. Darin: Gold, Vorräte für diesen Lauf und vielleicht ein Fundstück.', 'chest'),
      h('div', { class: 'tac-tiles maybe' }, ['gold', ...Object.keys(TAC_SUPPLIES)].map((k) => h('div', { class: 'tac-tile' }, supplyIcon(k, 32), h('small', {}, k === 'gold' ? 'Gold' : TAC_SUPPLIES[k].name)))),
      btns(big('Truhe öffnen', () => play(T.claimChest(r)))));
    if (r.phase === 'rest') return h('div', { class: 'tac-panel' },
      picCard(icoOr('rast', '🔥', 'pic-ico'), def.name, `Rasten heilt alle um ${Math.round(TAC.restHeal * 100)} % und weckt Gefallene auf.`, 'rest'), speaker(r, TAC_LINES.rest),
      btns(big('Rasten', () => play(T.rest(r)))));
    if (r.phase === 'event') {
      const ev = T.eventDef(r), evKey = def.event;
      if (r.eventResult) return h('div', { class: 'tac-panel' },
        picCard(evArt(ev), `${ev.title}: ${r.eventResult.option}`, r.eventResult.text, 'event ' + (r.eventResult.good ? 'good' : 'bad')),
        r.eventResult.fx ? h('div', { class: 'tac-fx' }, r.eventResult.fx.map((f) => h('div', { class: 'tac-fxrow' + (f.icon === '💥' ? ' bad' : f.icon === '·' ? ' none' : '') }, h('span', {}, fxIco(f.icon)), h('b', {}, f.text)))) : null,
        r.eventResult.secretText ? h('p', { class: 'tac-secret' }, h('b', {}, ico('steckbrief', 'in-text'), ` Über ${ENEMIES[T.bossKey(r)].name}: `), r.eventResult.secretText) : null,
        btns(big('Weiter', () => leaveRoom(r))));
      return h('div', { class: 'tac-panel' },
        picCard(evArt(ev), ev.title, ev.text, 'event'), speaker(r, TAC_LINES.events[evKey]),
        h('div', { class: 'tac-opts' }, ev.options.map((o, i) => (T.optionShown(r, o) ? optBtn(r, o, i) : null))));
    }
    if (['won', 'lost', 'retreat'].includes(r.phase)) {
      if (busy > 0) return h('div');
      settleRun(r);
      const summary = h('p', { class: 'muted small tac-sum' }, `${s.kills} Gegner besiegt · ${s.rounds} Runden · ${s.falls}× gefallen`);
      if (r.phase === 'won') return h('div', { class: 'tac-panel' },
        picCard(icoOr('erfolg', '👑', 'pic-ico'), 'Sieg!', T.areaDef(r).won + (r.opened ? ` Auf der Karte wartet ein neues Gebiet: ${T.areaDef(r.opened).name}.` : ''), 'victory'),
        lootLine(r), revealCards(r.loot.items, 'Eure Beute'), firstLine(r), ...gains(r, { ...(r.result || {}), item: null }), injLine(r), summary, speaker(r, TAC_LINES.bossByArea?.[r.area] || TAC_LINES.boss), btns(big('Heimkehren', finishRun), againBtn(r)));
      if (r.phase === 'lost') return h('div', { class: 'tac-panel' },
        picCard(ico('erschoepft', 'pic-ico'), 'Niederlage', `Die Gruppe ist erschöpft und kehrt um. Die Beute (${r.loot.gold} Gold${r.loot.items?.length ? ` und ${r.loot.items.length} Ausrüstung` : ''}) bleibt zurück. Die gesammelte Erfahrung behaltet ihr.`, 'lost'),
        injLine(r), summary, speaker(r, TAC_LINES.lost), btns(big('Heimkehren', finishRun), againBtn(r)));
      return h('div', { class: 'tac-panel' },
        picCard('↩', 'Umgekehrt', 'Die Gruppe kehrt mit allem Gesammelten heim.', 'retreat'),
        lootLine(r), revealCards(r.loot.items, 'Eure Beute'), injLine(r), summary, btns(big('Heimkehren', finishRun), againBtn(r)));
    }
    return h('div');
  }

  // Ereignis-Wahl: Held (falls nötig), Text, Einschätzung (sicher/Glückssache/riskant) und was es bringen kann
  // Wirkungszeilen eines Ereignisses: Emoji aus der Logik → Bild-Symbol
  const FX_ICO = { '💥': 'warnung', '❤️': 'lp', '💗': 'lp', '💪': 'staerke', '🪙': 'gold', '📖': 'steckbrief', '🎒': 'tasche', '🔥': 'e-feuer', '✨': 'beste' };
  const fxIco = (e) => { const sk = Object.keys(TAC_SUPPLIES).find((k) => TAC_SUPPLIES[k].icon === e); return sk ? ico(supIco(sk), 'in-text') : FX_ICO[e] ? ico(FX_ICO[e], 'in-text') : ''; };
  const GAIN_ICON = { heal: 'lp', maxHp: 'lp', buff: 'staerke', gold: 'gold', secret: 'steckbrief' };
  function optBtn(r, o, i) {
    const block = T.optionBlock(r, o), ok = !block, risk = T.optionRisk(o);
    const tag = risk.risky ? h('i', { class: 'opt-tag risky' }, ico('warnung', 'in-text'), ' riskant') : risk.maybe ? h('i', { class: 'opt-tag maybe' }, ico('riskant', 'in-text'), ' Glückssache') : h('i', { class: 'opt-tag safe' }, '✓ sicher');
    const icons = risk.gains.map((g) => ico(g.startsWith('supply:') ? supIco(g.slice(7)) : GAIN_ICON[g], 'in-text'));
    const why = block === 'needs' ? `kein ${TAC_SUPPLIES[o.needs].name}` : block;
    return h('button', { class: 'tac-opt' + (o.hero ? ' hero' : ''), disabled: !ok, onClick: () => play(T.resolveEvent(r, i)) },
      o.hero ? avatar(o.hero, 34) : null,
      h('span', { class: 'opt-main' }, h('b', {}, o.label + (o.cost ? ` · ${o.cost} Gold` : '')),
        h('small', {}, tag, icons ? h('span', { class: 'opt-gains' }, icons) : null, why ? h('span', { class: 'opt-why' }, `(${why})`) : null)));
  }
  // ---------- Vor dem Kampf ----------
  function readyPanel(r, big) {
    const def = T.roomDef(r), boss = def.type === 'boss';
    const ours = T.partyPower(r), theirs = T.roomShown(r, def);
    const ratio = ours / Math.max(1, theirs);
    const verdict = ratio >= 1.4 ? ['gut', 'Ihr seid klar im Vorteil.'] : ratio >= 1 ? ['mittel', 'Ein fairer Kampf.'] : ['schwer', 'Das wird hart – nutzt die Schwächen der Gegner.'];
    const foes = h('div', { class: 'tac-foes' }, def.enemies.map((k, i) => h('button', { class: 'tac-foe' + (TAC_ENEMIES[k].boss ? ' boss' : ''), onClick: () => openLore(k) },
      enemyMini(k), h('span', {}, ENEMIES[k].name + (def.type === 'elite' && i === def.elite ? ' ★' : '')))));
    const links = T.activeDuos(r.heroes).map((d) => d.slot);
    const slotsRow = h('div', { class: 'tac-slots' }, r.heroes.map((x, i) =>
      h('button', { class: 'tac-slot' + (readyPick === i ? ' sel' : '') + (x.down ? ' down' : ''), onClick: () => readyTap(i) },
        h('small', {}, `Platz ${i + 1}`), avatar(x.id, 30), h('span', {}, x.down ? ico('erschoepft', 'in-text') : `${x.hp}/${x.maxHp}`), links.includes(i + 1) ? h('i', { class: 'tac-link' }, '🔗') : null)));
    return h('div', { class: 'tac-panel' },
      h('p', { class: 'tac-lead' }, h('b', {}, `Vor dem Kampf · Stufe ${stage(r)}${boss ? ' · Boss' : def.type === 'elite' ? ' · Elite' : ''}`)),
      h('div', { class: 'tac-vs ' + verdict[0] },
        h('div', {}, h('small', {}, 'Eure Stärke'), h('b', {}, String(ours))),
        h('span', { class: 'tac-vs-mid' }, 'VS'),
        h('div', {}, h('small', {}, 'Gegner'), h('b', {}, String(theirs))),
        h('p', {}, verdict[1])),
      foes,
      h('p', { class: 'tac-reward-line' }, h('b', {}, 'Belohnung: '), rewardText(def.type)),
      hint(getState(), 'x') ? h('p', { class: 'tac-lead small' }, 'Zwei Plätze antippen zum Tauschen.') : null,
      slotsRow,
      h('div', { class: 'tac-foot' }, big([ico('kampf', 'in-btn'), 'Kampf beginnen'], () => { readyPick = -1; play(T.startFight(r)); }),
      // Vor dem Kampf darf die Gruppe noch umkehren (der Kampf hat ja nicht begonnen)
      h('button', { class: 'btn btn-secondary tac-retreat', onClick: () => openModal({
        title: 'Umkehren?',
        body: h('p', {}, `Die Gruppe kehrt mit ${r.loot.gold} Gold${r.loot.items?.length ? ` und ${r.loot.items.length} Ausrüstung` : ''} heim, ohne diesen Kampf anzufangen. Der Lauf ist damit beendet.`),
        buttons: [{ label: 'Umkehren', primary: true, onClick: () => { readyPick = -1; T.retreat(r); persist(); ctrlKey = ''; } }, { label: 'Doch kämpfen' }],
      }) }, '↩ Umkehren und Beute sichern')));
  }

  // ---------- Vorbereitung ----------
  // Hier wird nur die Gruppe gewählt: Platz antippen, dann einen Helden aus der Reserve. Die Reihenfolge stellt man „Vor dem Kampf“ ein.
  function prepTap(i) {
    if (i < 0) return;
    prepPick = prepPick === i ? -1 : i;
    pos.clear(); ctrlKey = '';
  }
  function prepReserve(id) {
    if (prepPick < 0) { info = { title: HEROES[id].name, text: 'Tippe zuerst einen Helden der Gruppe an, dann diesen hier.' }; ctrlKey = ''; return; }
    prepIds[prepPick] = id; prepPick = -1; pos.clear(); ctrlKey = '';
  }
  function prepPanel(r, big) {
    const used = Object.values(prepSup).reduce((a, n) => a + n, 0);
    const links = T.activeDuos(prepIds.map((id) => ({ id }))).map((d) => d.slot);
    const slotsRow = h('div', { class: 'tac-slots' }, prepIds.map((id, i) =>
      h('button', { class: 'tac-slot' + (prepPick === i ? ' sel' : ''), onClick: () => prepTap(i) },
        h('small', {}, `Platz ${i + 1}`), avatar(id, 30), h('span', {}, HS.injured(getState(), id) ? ico('angeschlagen', 'in-text') : null, HEROES[id].name), links.includes(i + 1) ? h('i', { class: 'tac-link' }, '🔗') : null)));
    const reserve = HS.roster(getState()).filter((id) => !prepIds.includes(id) && !VL.busy(getState(), id));
    const resRow = reserve.length ? h('div', { class: 'tac-reserve' }, h('small', {}, 'Reserve'), reserve.map((id) =>
      h('button', { class: 'tac-res', onClick: () => prepReserve(id) }, avatar(id, 26), h('span', {}, HS.injured(getState(), id) ? ico('angeschlagen', 'in-text') : null, HEROES[id].name)))) : null;
    const bag = h('div', { class: 'tac-bagrows' }, Object.entries(TAC_SUPPLIES).filter(([k, d]) => !d.lvl || (getState().stock[k] || 0) > 0 || prepSup[k]).map(([k, d]) => {
      const n = prepSup[k] || 0, have = getState().stock[k] || 0;
      const step = (dlt) => { prepSup[k] = Math.max(0, n + dlt); ctrlKey = ''; };
      return h('div', { class: 'tac-bagrow' }, h('span', {}, icoOr(supIco(k), d.icon, 'in-text'), ` ${d.name}`),
        h('button', { class: 'tac-step', disabled: n <= 0, onClick: () => step(-1) }, '−'), h('b', {}, String(n)),
        h('button', { class: 'tac-step', disabled: used >= TAC.supplySlots || n >= have, onClick: () => step(1) }, '+'), h('small', { class: 'tac-have' }, `Lager ${have}`));
    }));
    const bagSum = h('button', { class: 'tac-mini' + (bagOpen ? ' on' : ''), onClick: () => { bagOpen = !bagOpen; ctrlKey = ''; } },
      h('b', {}, icoOr('tasche', '🎒', 'in-text'), ` ${used}/${TAC.supplySlots}`), h('small', {}, ...(Object.entries(prepSup).filter(([, n]) => n > 0).flatMap(([k, n]) => [icoOr(supIco(k), TAC_SUPPLIES[k].icon, 'in-text'), `${n} `])), used ? '' : 'Rucksack'));
    const foesSum = h('button', { class: 'tac-mini', onClick: () => { const m = openModal({ title: `👁 Gegner in ${T.areaDef(r).name || 'diesem Gebiet'}`,
      body: h('div', { class: 'tac-foes' }, areaFoes().map((k) => h('button', { class: 'tac-foe' + (TAC_ENEMIES[k].boss ? ' boss' : ''), onClick: () => { m.close(); openLore(k); } }, enemyMini(k), h('span', {}, ENEMIES[k].name)))),
      buttons: [{ label: 'Schließen' }] }); } }, h('b', {}, icoOr('steckbrief', '👁', 'in-text'), ` ${areaFoes().length}`), h('small', {}, 'Gegner'));
    return h('div', { class: 'tac-panel tac-prep' },
      slotsRow, resRow,
      T.ruleOf(r) || blessRow(r) ? h('div', { class: 'tac-rulerow' }, T.ruleOf(r) ? ruleChip(r.area || 1, prepIds) : null, blessRow(r)) : null,
      prepIds.some((id) => HS.injured(getState(), id)) ? h('p', { class: 'tac-inj' }, ico('angeschlagen', 'in-text'), ` Angeschlagene starten mit ${Math.round(TAC_GROWTH.injuryHp * 100)} % LP.`) : null,
      h('div', { class: 'tac-minis' }, teamBox(prepIds) || h('span'), bagSum, foesSum),
      bagOpen ? bag : null,
      h('div', { class: 'btn-row tac-go' }, big('Los geht\'s', () => beginFromPrep(r))));
  }

  // Tempel-Segen in der Vorbereitung: gewählter Segen (bleibt gewählt), Antippen öffnet die Auswahl
  function blessRow(r) {
    const s = getState(), k = VL.chosenBlessing(s), B = TAC_VILLAGE.blessings, area = r.area || 1;
    const any = Object.keys(B).some((x) => VL.blessingOpen(s, x));
    if (!any) return null;
    const low = k && s.gold < VL.blessingCost(k, area);
    return h('button', { class: 'tac-bless' + (k ? ' on' : '') + (low ? ' low' : ''), onClick: () => openBlessings(area, () => { ctrlKey = ''; }) },
      k ? ico('segen-' + k, 'tac-bless-ico') : ico('altar', 'tac-bless-ico'),
      h('b', {}, k ? B[k].short : 'Segen'), k ? h('small', {}, h('span', { class: 'coin' }), ` ${VL.blessingCost(k, area)}`) : null);
  }
  function openBlessings(area, after) {
    const s = getState(), B = TAC_VILLAGE.blessings, cur = VL.chosenBlessing(s);
    const pickIt = (k) => { VL.chooseBlessing(getState(), k); persist(); m.close(); after?.(); };
    const m = openModal({ title: 'Segen für den Lauf',
      body: h('div', {}, h('p', { class: 'small muted' }, 'Wird beim Start bezahlt und bleibt für die nächsten Läufe gewählt.'),
        h('div', { class: 'rank-pick' }, Object.entries(B).map(([k, b]) => {
          const open = VL.blessingOpen(s, k);
          return h('button', { class: 'btn btn-secondary who-btn' + (cur === k ? ' sel' : ''), disabled: !open, onClick: () => pickIt(k) },
            ico('segen-' + k, 'face'), h('span', {}, h('b', {}, b.name), h('small', {}, open ? `${b.text} · ${VL.blessingCost(k, area)} Gold` : `ab Tempel Stufe ${b.lvl}`)));
        }), h('button', { class: 'btn btn-secondary who-btn' + (!cur ? ' sel' : ''), onClick: () => pickIt(null) }, ico('altar', 'face'), h('span', {}, h('b', {}, 'Kein Segen'), h('small', {}, 'kostet nichts'))))),
      buttons: [{ label: 'Schließen' }] });
  }
  // Alle Gegnerarten des Gebiets (Boss zuerst)
  function areaFoes() {
    const R = T.areaDef(run());
    const ks = new Set([...R.boss.slice(0, 1), ...R.entry, ...R.fights.flat(), ...R.elites.flatMap((e) => e.enemies), ...R.boss]);
    return [...ks];
  }
  // ---------- Steckbrief (wächst mit dem Wissen) ----------
  function openLore(k) {
    const d = TAC_ENEMIES[k], e = ENEMIES[k], kills = bestiary()[k]?.kills || 0;
    const c = h('canvas', { class: 'tac-lore-pic' });
    const cw = 200, ch = d.boss ? 120 : 140, s = Math.min(devicePixelRatio || 1, 3);
    c.width = cw * s; c.height = ch * s; c.style.width = cw + 'px'; c.style.height = ch + 'px';
    const g = c.getContext('2d'); g.scale(s, s);
    drawEnemy(g, k, cw / 2, ch - 12, { scale: d.boss ? 0.95 : 1.4 });
    const kind = KIND_DE[e.kind] || e.kind;
    const rows = [h('p', { class: 'tac-lore-stats' }, `${kind} · LP ${d.hp} · Tempo ${d.speed}${d.dodge ? ` · weicht ${Math.round(d.dodge * 100)} % aus` : ''}`),
      h('p', { class: 'muted small' }, kills ? `${kills}× besiegt` : 'Noch nie besiegt')];
    const sec = (title, kids) => rows.push(h('div', { class: 'tac-lore-sec' }, h('b', {}, title), ...kids));
    const locked = (n) => h('p', { class: 'muted small' }, ico('gesperrt', 'in-text'), ` Erfährst du nach ${n} ${n === 1 ? 'Sieg' : 'Siegen'} gegen diesen Gegner.`);
    const moveText = (m) => `${m.icon} ${m.name}: ${m.dmg ? `${m.dmg[0]}–${m.dmg[1]} Schaden` : m.heal ? `heilt ${m.heal[0]}–${m.heal[1]}` : m.charge ? 'kündigt einen schweren Schlag an' : m.summon ? 'holt Verstärkung' : ''}${m.reach ? ` auf Platz ${slots(m.reach)}${m.all ? ' (alle)' : ''}` : ''}${m.slow ? ', verlangsamt' : ''}${m.poison ? `, vergiftet (${m.poison} je Runde)` : ''}`;
    if (d.armor) sec('Panzer', [h('p', {}, `🛡️ Nimmt ${Math.round(d.armor * 100)} % weniger Schaden – außer durch Blitz und Gift. Betäuben (Schildstoß) bricht den Panzer für ${TAC.brokenTurns} Runden.`)]);
    if (d.boss) {
      const lore = TAC_BOSS_LORE[k];
      const known = kills ? lore.secrets.map((x) => x.id) : (bestiary()[k]?.known || []);
      sec('Was man sich erzählt', [h('p', {}, lore.hint)]);
      sec('Angriffe', d.moves.filter((m) => m.dmg).map((m) => h('p', {}, moveText(m))));
      sec(`Geheimnisse (${known.length}/${lore.secrets.length})`, [
        ...lore.secrets.map((x) => (known.includes(x.id) ? h('p', {}, x.text) : h('p', { class: 'muted small' }, ico('unbekannt', 'in-text'), ' Noch unbekannt'))),
        known.length < lore.secrets.length ? h('p', { class: 'muted small tac-lore-note' }, 'Geheimnisse lernst du, sobald sie im Kampf passieren, durch Ereignisse unterwegs – oder alle auf einmal nach dem ersten Sieg.') : null]);
    } else {
      if (kills >= TAC.lore.moves) sec('Angriffe', d.moves.map((m) => h('p', {}, moveText(m))));
      else sec('Angriffe', [locked(TAC.lore.moves)]);
      if (kills >= TAC.lore.weak) {
        const strong = [], weak = [];
        for (const el of Object.keys(ELEMENTS)) { const m = elementMult(el, k); if (m > 1) weak.push(ELEMENTS[el].name); if (m < 1) strong.push(ELEMENTS[el].name); }
        sec('Schwächen', [h('p', {}, weak.length ? `Anfällig für ${weak.join(', ')}.` : 'Keine besondere Schwäche.'),
          strong.length ? h('p', {}, `Widersteht ${strong.join(', ')}.`) : null]);
      } else sec('Schwächen', [locked(TAC.lore.weak)]);
    }
    openModal({ title: e.name, className: 'tac-lore', body: h('div', {}, c, ...rows), buttons: [{ label: 'Schließen' }] });
  }

  // ---------- Kopf: Räume und Zugreihenfolge ----------
  let headKey = '', orderKey = '';
  const miniCache = {};
  function enemyMini(k) {
    if (!miniCache[k]) {
      const c = document.createElement('canvas'), s = 30 * Math.min(devicePixelRatio || 1, 3);
      c.width = c.height = s;
      const g = c.getContext('2d'); g.scale(s / 30, s / 30);
      drawEnemy(g, k, 15, TAC_ENEMIES[k].boss ? 44 : 33, { scale: TAC_ENEMIES[k].boss ? 0.38 : 0.5 });
      miniCache[k] = c;
    }
    const c = h('canvas', { class: 'avatar', width: miniCache[k].width, height: miniCache[k].height });
    c.style.width = c.style.height = '30px';
    c.getContext('2d').drawImage(miniCache[k], 0, 0);
    return c;
  }
  function renderHead() {
    const r = run();
    const hk = r.layer + r.phase + r.path.join('');
    if (hk !== headKey) {
      headKey = hk;
      setText(titleEl, T.areaDef(r).name + (r.hard ? ' 🔥' : ''));
      const inside = ['ready', 'battle', 'chest', 'rest', 'event'].includes(r.phase);
      roomsEl.replaceChildren(...r.map.map((nodes, i) => {
        const walked = i < r.layer || (i === r.layer && !inside);
        const n = i <= r.layer ? nodes[r.path[i]] : nodes.length === 1 ? nodes[0] : null;
        return h('span', { class: 'tac-dot' + (walked ? ' done' : i === r.layer ? ' now' : '') }, n ? ROOM_ICON[n.type] : '·');
      }));
    }
    const b = r.battle;
    const ok = b ? JSON.stringify([b.round, b.turn, b.order.length, b.enemies.map((e) => e.uid), r.heroes.map((x) => x.down)]) : 'none';
    if (ok !== orderKey) {
      orderKey = ok;
      if (!b) { orderEl.replaceChildren(); return; }
      const chips = [h('span', { class: 'tac-round' }, `R${b.round}`)];
      b.order.forEach((ref, i) => {
        const u = T.unitOf(r, ref);
        if (i < b.turn || !u || u.hp <= 0 || u.down) return;
        chips.push(h('span', { class: 'tac-chip' + (i === b.turn ? ' now' : '') + (ref.s === 'e' ? ' foe' : '') }, ref.s === 'h' ? avatar(ref.id, 30) : enemyMini(u.key)));
      });
      orderEl.replaceChildren(...chips);
    }
  }

  // ---------- Zeichnen ----------
  function frame(now) {
    if (!open) return;
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    t += dt;
    const r = run();
    if (!r) { close(); return; }
    if (W !== sceneWrap.clientWidth || H !== sceneWrap.clientHeight || H !== sceneH()) resize();
    busy = Math.max(0, busy - dt);
    // Gegner handeln von selbst, mit kurzer Pause zum Mitlesen
    if (r.phase === 'battle' && busy <= 0) {
      const cur = T.current(r);
      if (cur && cur.key) {
        enemyWait += dt;
        if (enemyWait >= TAC.enemyDelay / speed()) { enemyWait = 0; actor = null; play(T.enemyAct(r)); }
      } else enemyWait = 0;
    }
    // Auto-Kampf: Helden-Züge und Räume von selbst (nicht, solange ein Fenster offen ist)
    const showAuto = AU.autoAllowed(getState(), r) && !['prep', 'won', 'lost', 'retreat'].includes(r.phase);
    if (autoBtn.hidden === showAuto) autoBtn.hidden = !showAuto;
    if (showAuto && !getState().settings.autoSeen) { getState().settings.autoSeen = true; persist(); toast('Neu: 🤖 oben antippen – in befreiten Gebieten kämpfen die Helden selbst.', { duration: 4500 }); }
    autoBtn.classList.toggle('on', showAuto && autoOn());
    if (showAuto && autoOn() && busy <= 0 && !document.querySelector('#modal-root .overlay')) {
      autoWait += dt;
      const heroTurn = r.phase === 'battle' && T.current(r) && !T.current(r).key;
      const wait = heroTurn ? 0.55 / speed() : r.phase === 'battle' ? 99 : 1.8 / Math.min(2, speed()); // Räume ruhig, Kampf nach Tempo
      if (autoWait >= wait) { autoWait = 0; autoStep(r); }
    } else autoWait = 0;
    draw(r, dt);
    renderHead();
    renderCtrl();
    raf = requestAnimationFrame(frame);
  }

  function draw(r, dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBg(r);
    if (r.phase === 'map' && !r.result && busy <= 0 && !autoOn()) { drawMap(r); drawTexts(dt); return; }
    const G = gy();
    const b = r.battle;
    const cur = b ? T.currentRef(r) : null;
    const curU = cur ? T.unitOf(r, cur) : null;
    const valid = selected && curU && !curU.key ? T.targetsFor(r, curU, selected).map(key) : [];
    const targeted = {};
    if (b) for (const e of b.enemies) if (!e.acted) for (const id of T.intentTargets(r, e)) targeted[id] = (targeted[id] || 0) + 1;
    const doomed = new Set();
    if (b) for (const e of b.enemies) if (e.charging) for (const id of T.intentTargets(r, e)) doomed.add(id);

    // Positionen gleiten
    const heroes = heroList(r);
    const refs = [...heroes.map(T.href), ...(b ? b.enemies.map(T.eref) : [])];
    for (const ref of refs) {
      const k = key(ref), tx = targetX(r, ref);
      pos.set(k, pos.has(k) ? pos.get(k) + (tx - pos.get(k)) * Math.min(1, dt * 9) : tx);
    }
    const ad = dt * speed();
    for (const f of fx.values()) { f.lunge = Math.max(0, f.lunge - dt * 3.5); f.shake = Math.max(0, f.shake - dt * 4); f.act += ad; f.hurt += ad; if (f.rise && (f.rise.at += ad) > RISE_END) f.rise = null; }
    quake += ad; if (quake >= 0 && quake < 0.22) { const q = (1 - quake / 0.22) * 4; ctx.translate((Math.random() - 0.5) * q, (Math.random() - 0.5) * q); }

    // Schamanen-Band zum Boss
    if (b) {
      const boss = b.enemies.find((e) => TAC_ENEMIES[e.key].shieldBy);
      const sh = boss && b.enemies.find((e) => e.key === TAC_ENEMIES[boss.key].shieldBy);
      if (sh) {
        const x0 = xOf(r, T.eref(sh)), x1 = xOf(r, T.eref(boss));
        ctx.save(); ctx.strokeStyle = `rgba(139,209,122,${0.6 + Math.sin(t * 5) * 0.25})`; ctx.lineWidth = 3;
        ctx.setLineDash([7, 6]); ctx.lineDashOffset = t * 30;
        ctx.beginPath(); ctx.moveTo(x0, G - 40); ctx.quadraticCurveTo((x0 + x1) / 2, G - 120, x1, G - 60); ctx.stroke(); ctx.restore();
        ctx.fillStyle = 'rgba(139,209,122,.22)'; ctx.beginPath(); ctx.ellipse(x1, G - 48, 40, 54, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Ausrüstungs-Glanz am Boden (grün/blau/lila nach Seltenheit der angelegten Teile)
    for (const ref of refs) if (ref.s === 'h') {
      const lv = auraOf(ref.id), x = pos.get(key(ref)); if (!lv || x == null) continue;
      const col = AURA_COL[lv], w = gap() * (0.38 + lv * 0.05), p = lv >= 3 ? 0.75 + Math.sin(t * 3 + x) * 0.25 : 1;
      const g = ctx.createRadialGradient(x, G, 0, x, G, w); g.addColorStop(0, `rgba(${col},${0.85 * p})`); g.addColorStop(0.55, `rgba(${col},${0.45 * p})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, G, w, 11 + lv * 2, 0, 0, Math.PI * 2); ctx.fill();
      if (lv === 3) for (let i = 0; i < 3; i++) { const k2 = (t * 0.5 + i / 3 + x * 0.01) % 1; ctx.fillStyle = `rgba(214,190,250,${1 - k2})`;
        ctx.beginPath(); ctx.arc(x + Math.sin(i * 2.1 + t) * w * 0.6, G - k2 * 60, 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    // Markierungen am Boden: wer ist dran, was kann getroffen werden
    for (const ref of refs) {
      const k = key(ref), x = pos.get(k);
      if (cur && key(cur) === k) groundRing(x, G, '#F2C14E', 1);
      if (r.phase === 'prep' && prepPick >= 0 && ref.s === 'h' && prepIds[prepPick] === ref.id) groundRing(x, G, '#F2C14E', 0.7 + Math.sin(t * 6) * 0.3);
      if (r.phase === 'ready' && readyPick >= 0 && ref.s === 'h' && r.heroes[readyPick]?.id === ref.id) groundRing(x, G, '#F2C14E', 0.7 + Math.sin(t * 6) * 0.3);
      if (valid.includes(k)) {
        const heal = ['heillicht', 'item:heiltrank', 'segen', 'eiserner', 'tauschen', 'passen'].includes(selected);
        groundRing(x, G, heal ? '#8BD17A' : '#F08A70', 0.7 + Math.sin(t * 6) * 0.3);
      }
    }

    // Duo-Verbindungen zwischen Nachbarn
    for (const d of T.activeDuos(r.heroes)) {
      const xa = pos.get(key(T.href(r.heroes[d.slot - 1]))), xb = pos.get(key(T.href(r.heroes[d.slot])));
      if (xa == null || xb == null) continue;
      ctx.save(); ctx.globalAlpha = 0.55 + Math.sin(performance.now() / 500) * 0.15; ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 2.5; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(xa + 8, G + 3); ctx.quadraticCurveTo((xa + xb) / 2, G + 12, xb - 8, G + 3); ctx.stroke(); ctx.restore();
    }
    // Helden
    heroes.forEach((hero, i) => {
      const ref = T.href(hero), x = pos.get(key(ref)), f = fxOf(ref), sc = heroScale() * formScale(hero);
      if (doomed.has(hero.id) && !hero.down) dangerZone(x, G, sc);
      const am = artOf(ref, r) ? anim(f, 1) : null;
      ctx.save(); ctx.translate(x + (am ? am.dx : 0), G); ctx.scale(sc, sc);
      drawHero(ctx, hero.id, 0, 0, am ? { t, down: hero.down, bear: !!hero.st.bear, pose: am.pose, white: am.white } : { t, lunge: f.lunge, shake: f.shake, down: hero.down, bear: !!hero.st.bear });
      ctx.restore();
      if (!hero.down) hpBar(x, G + 8, hero.hp, hero.maxHp, '#7FB069');
      statusIcons(hero, x, G - 78 * sc);
      if (targeted[hero.id] && !hero.down) targetMark(x, G - 92 * sc, targeted[hero.id]);
      slotLabel(x, G + 30, i + 1);
      if (valid.includes(key(ref)) && selected) previewText(x, G - 100 * sc, T.preview(r, curU, selected, ref));
    });

    // Gegner
    if (b) b.enemies.forEach((e, i) => {
      const ref = T.eref(e), x = pos.get(key(ref)), f = fxOf(ref), sc = enemyScale(e);
      if (e.charging) chargeAura(x, G, sc);
      const iceOn = TAC_ENEMIES[e.key].iceArmor;
      const am = artOf(ref, r) ? anim(f, -1) : null;
      const rs = f.rise, down = rs && rs.at >= 0 && rs.at < RISE_UP;
      if (am && down) { am.pose = 'boden'; am.dx = 0; }
      drawEnemy(ctx, e.key, x + (am ? am.dx : 0), G, am ? { t: t + e.uid, pose: am.pose, white: am.white, charging: !!e.charging, scale: sc, elite: e.elite, stunned: e.st.stun > 0, slowed: !!e.st.slow }
        : { t: t + e.uid, shake: f.shake, lunge: f.lunge, charging: !!e.charging, scale: sc, elite: e.elite, stunned: e.st.stun > 0, slowed: !!e.st.slow });
      if (f.lunge > 0) { /* Gegner „springen“ nicht, Schütteln reicht */ }
      if (iceOn) iceShell(x, G, sc, !!e.st.melted);
      if (rs) {
        // vor dem Einschlag alte LP, dann 0, dann füllt sich die Leiste grün
        const p = rs.at < RISE_UP ? 0 : Math.min(1, (rs.at - RISE_UP) / 0.45);
        hpBar(x, G + 8, rs.at < 0 ? (f.lastHp ?? e.hp) : Math.round(rs.hp * ease(p)), e.maxHp, rs.at >= RISE_UP ? '#7FB069' : '#E07A5F');
      } else { hpBar(x, G + 8, e.hp, e.maxHp, '#E07A5F'); f.lastHp = e.hp; }
      const top = headY(ref, r);
      statusIcons(e, x, top - 4, !e.st.risen && TAC_ENEMIES[e.key]?.reassemble && !down);
      if (rs && rs.at >= RISE_UP) riseLabel(x, top - 54, rs.at - RISE_UP);
      if (!e.acted) intentBubble(r, e, x, top - 26);
      if (e.charging) chargeTag(e, x, top - 50);
      slotLabel(x, G + 30, i + 1);
      if (valid.includes(key(ref)) && selected) previewText(x, top - 52, T.preview(r, curU, selected, ref));
    });

    // Sterbende Gegner zerfallen zu Staub
    dying = dying.filter((d) => d.wait > 0 || (d.life -= dt) > 0);
    for (const d of dying) {
      if (d.wait > 0) { d.wait -= ad; drawEnemy(ctx, d.key, d.x, G, { t, scale: d.scale, pose: 'getroffen', white: d.wait > 0.2 ? 0.6 : 0 }); continue; }
      const k = d.life / d.max;
      drawEnemy(ctx, d.key, d.x, G, { t, scale: d.scale * (hasArt(d.key) ? 1 : 0.7 + 0.3 * k), alpha: k, dead: true });
      ctx.fillStyle = `rgba(242,193,78,${k})`;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(d.x + Math.sin(i * 2.1 + t * 3) * 18 * (1 - k + 0.3), G - 30 - (1 - k) * 40 - i * 4, 2.2, 0, Math.PI * 2); ctx.fill(); }
    }

    // Funken und Staub
    sparks = sparks.filter((p) => p.wait > 0 || (p.life -= dt) > 0);
    for (const p of sparks) {
      if (p.wait > 0) { p.wait -= ad; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt;
      const k = p.life / p.max, sz = p.size * (0.4 + 0.6 * k);
      ctx.globalAlpha = Math.min(1, k * 1.6); ctx.fillStyle = p.color; ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1;
    // Geschosse / Hiebe
    bolts = bolts.filter((bl) => bl.wait > 0 || (bl.life -= dt) > 0);
    for (const bl of bolts) {
      if (bl.wait > 0) { bl.wait -= ad; continue; }
      const k = 1 - bl.life / bl.max;
      if (bl.melee && bl.big) { // breiter Hieb-Bogen
        ctx.save(); ctx.translate(bl.x1, bl.y1 - 6); ctx.scale(bl.dir, 1);
        ctx.strokeStyle = bl.color && bl.color !== ELEMENTS.phys.color ? bl.color : '#FFF8E1'; ctx.globalAlpha = 1 - k; ctx.lineWidth = 7 * (1 - k) + 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(-14, 0, 26 + k * 10, -1.4 + k * 0.6, 0.9 + k * 0.6); ctx.stroke();
        ctx.strokeStyle = `rgba(255,214,120,${0.7 * (1 - k)})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(-14, 0, 20 + k * 10, -1.2 + k * 0.6, 0.7 + k * 0.6); ctx.stroke(); ctx.globalAlpha = 1; ctx.restore(); continue;
      }
      if (bl.melee) { ctx.strokeStyle = 'rgba(251,243,224,' + (1 - k) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(bl.x1, bl.y1, 16 + k * 8, -1.2, 0.8); ctx.stroke(); continue; }
      const x = bl.x0 + (bl.x1 - bl.x0) * k, y = bl.y0 + (bl.y1 - bl.y0) * k - Math.sin(k * Math.PI) * 18;
      ctx.fillStyle = bl.color; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Ringe
    rings = rings.filter((rg) => rg.wait > 0 || (rg.life -= dt) > 0);
    for (const rg of rings) {
      if (rg.wait > 0) { rg.wait -= ad; continue; }
      const k = 1 - rg.life / rg.maxLife;
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = rg.color; ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r + (rg.max - rg.r) * k, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    }
    spell.draw(ctx, dt, ad);
    // Vor dem Kampf: Gegner stehen schon da
    if (r.phase === 'ready') T.roomDef(r).enemies.forEach((k, i) => {
      const elite = T.roomDef(r).type === 'elite' && i === T.roomDef(r).elite, e = { key: k, elite };
      const x = lineX(T.roomDef(r).enemies, i);
      drawEnemy(ctx, k, x, G, { t: t + i, scale: enemyScale(e), elite });
      const hp = Math.round(TAC_ENEMIES[k].hp * (elite ? TAC.eliteHp : 1));
      hpBar(x, G + 8, hp, hp, '#E07A5F');
      slotLabel(x, G + 30, i + 1);
    });
    // Raum ohne Kampf: Truhe / Feuer
    if (!b && r.phase !== 'ready') roomProp(r, G);
    drawFx(dt, G);
    drawTexts(dt);
  }
  const propX = () => W * 0.68;
  // Ereignis-Folgen: fliegende Vorräte, fallende Brocken
  function drawFx(dt, G) {
    evReact = Math.max(0, evReact - dt * 1.4);
    flyers = flyers.filter((f) => ((f.delay -= dt) > 0 ? true : (f.life -= dt) > 0));
    ctx.font = '22px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of flyers) {
      if (f.delay > 0) continue;
      const k = 1 - f.life / f.max, e = Math.min(1, k * 1.25);
      ctx.globalAlpha = e > 0.9 ? (1 - e) * 10 : 1;
      const fx2 = f.x0 + (f.x1 - f.x0) * e, fy2 = f.y0 + (f.y1 - f.y0) * e - Math.sin(e * Math.PI) * 60;
      if (f.ico && hasIco(f.ico)) drawIco(ctx, f.ico, fx2, fy2, f.size || 30); else if (f.kind) drawSupply(ctx, f.kind, fx2, fy2, f.size || 26); else if (f.icon) ctx.fillText(f.icon, fx2, fy2);
    }
    ctx.globalAlpha = 1;
    debris = debris.filter((d) => (d.life -= dt) > 0);
    for (const d of debris) {
      d.y = Math.min(d.y + d.vy * dt, 0); d.rot += dt * 6;
      ctx.save(); ctx.translate(d.x, G - 50 + d.y); ctx.rotate(d.rot); ctx.globalAlpha = Math.min(1, d.life * 3);
      ctx.fillStyle = '#8C857C'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(-5, -4, 10, 8, 2); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  function drawTexts(dt) {
    texts = texts.filter((x) => x.wait > 0 || (x.life -= dt) > 0);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const x of texts) {
      if (x.wait > 0) { x.wait -= dt * speed(); continue; }
      x.y += x.vy * dt;
      ctx.globalAlpha = Math.min(1, x.life / x.max * 2);
      ctx.font = `800 ${x.size}px ui-rounded, system-ui, sans-serif`;
      ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(x.text, x.x, x.y);
      ctx.fillStyle = x.color; ctx.fillText(x.text, x.x, x.y);
    }
    ctx.globalAlpha = 1;
    if (banner) {
      banner.life -= dt;
      if (banner.life <= 0) banner = null;
      else {
        ctx.globalAlpha = Math.min(1, banner.life / banner.max * 3);
        ctx.font = '800 24px ui-rounded, system-ui, sans-serif';
        ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeText(banner.text, W / 2, H * 0.2);
        ctx.fillStyle = banner.color; ctx.fillText(banner.text, W / 2, H * 0.2);
        ctx.globalAlpha = 1;
      }
    }
  }

  let bgT = 0;
  function drawBg(r) {
    const want = H * 0.74; bgT += 1 / 60;
    drawAreaBackdrop(ctx, r.area || 1, W, H, want, bgT);
    groundY = Math.min(H - 54, Math.max(want, areaGround(r.area || 1, W, H, want)));
    const G = gy();
    // Mittellinie zwischen den Seiten
    if (!isPrep()) { ctx.strokeStyle = 'rgba(251,243,224,.12)'; ctx.lineWidth = 2; ctx.setLineDash([4, 6]); ctx.beginPath(); { const sx = split(); ctx.moveTo(sx, G - 6); ctx.lineTo(sx, H); } ctx.stroke(); ctx.setLineDash([]); }
  }
  const AURA_COL = { 1: '94,158,74', 2: '61,124,201', 3: '160,110,220', 4: '240,160,60' };
  let auraCache = { t: 0, v: {} };
  function auraOf(id) { // alle 2 s neu berechnen (Ausrüstung ändert sich selten)
    const now = performance.now();
    if (now - auraCache.t > 2000) auraCache = { t: now, v: {} };
    return (auraCache.v[id] ??= HS.gearAura(getState(), id));
  }
  function groundRing(x, G, color, a) {
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, G + 1, gap() * 0.42, 7, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  function hpBar(x, y, hp, max, color) {
    const w = Math.min(40, gap() * 0.82), hh = 7;
    ctx.fillStyle = 'rgba(59,42,47,.75)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, hh, 3.5); ctx.fill();
    const f = Math.max(0, hp / max);
    if (f > 0) { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - w / 2 + 1.5, y + 1.5, Math.max(4, (w - 3) * f), hh - 3, 2); ctx.fill(); }
    ctx.font = '700 10px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#FBF3E0'; ctx.fillText(String(hp), x, y + 9);
  }
  function slotLabel(x, y, n) {
    ctx.font = '700 9px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(251,243,224,.35)'; ctx.fillText(n, x, y + 4);
  }
  // „steht wieder auf!“ mit Knochen-Plakette, steigt langsam und verblasst
  function riseLabel(x, y, a) {
    const k = Math.min(1, a / 0.15) * Math.min(1, (RISE_END - RISE_UP - a) / 0.3);
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = k; y -= a * 14;
    ctx.font = '800 13px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const txt = 'steht wieder auf!', w = ctx.measureText(txt).width + 22, x0 = x - w / 2;
    drawStatusBadge(ctx, 'bones', x0 + 8, y, 9, 0);
    ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.strokeText(txt, x0 + 22, y);
    ctx.fillStyle = '#E8DFC8'; ctx.fillText(txt, x0 + 22, y);
    ctx.restore();
  }
  function statusIcons(u, x, y, bones = false) {
    const ks = Object.keys(u.st).filter((k) => STATUS_BADGE[k] && u.st[k]);
    if (bones) ks.unshift('bones');
    if (!ks.length) return;
    const r = 8, step = r * 2 + 4;
    ks.forEach((k, i) => drawStatusBadge(ctx, k, x + (i - (ks.length - 1) / 2) * step, y, r, STACKS.includes(k) ? u.st[k] : 0));
  }
  function intentBubble(r, e, x, y) {
    const m = T.moveOf(e); if (!m) return;
    const danger = !!e.intent.special;
    const pulse = danger ? 1 + Math.sin(t * 8) * 0.08 : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
    ctx.fillStyle = danger ? '#F08A70' : m.heal ? '#D8F5C8' : m.charge ? '#F2C14E' : '#FBF3E0';
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-14, -12, 28, 22, 8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, 10); ctx.lineTo(0, 15); ctx.lineTo(4, 10); ctx.fill();
    const gk = moveGlyph(m);
    drawGlyph(ctx, gk, 0, -1, 8.5, danger ? '#FFF4E6' : glyphColor(gk));
    ctx.restore();
  }
  // Aufgeladener Angriff: rotes Glühen hinter dem Gegner, Schild mit Namen, Gefahrenzone unter den Zielen
  function chargeAura(x, G, sc) {
    const p = 0.7 + Math.sin(t * 7) * 0.3, rr = 52 * Math.max(0.8, sc);
    const g = ctx.createRadialGradient(x, G - rr * 0.8, 4, x, G - rr * 0.8, rr * 1.3);
    g.addColorStop(0, `rgba(255,80,50,${0.75 * p})`); g.addColorStop(0.6, `rgba(255,80,50,${0.35 * p})`); g.addColorStop(1, 'rgba(255,80,50,0)');
    ctx.fillStyle = g; ctx.fillRect(x - rr * 1.4, G - rr * 2.2, rr * 2.8, rr * 2.4);
  }
  // Eispanzer als glitzernde Hülle; geschmolzen: Tropfen
  function iceShell(x, G, sc, melted) {
    const rw = 50 * sc, rh = 62 * sc, cy = G - rh * 0.95;
    ctx.save();
    if (!melted) {
      ctx.globalAlpha = 0.4 + Math.sin(t * 3) * 0.06; ctx.fillStyle = '#BFE6F5'; ctx.strokeStyle = '#E8F8FF'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, cy, rw, rh, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 0.8; ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 4; i++) { const a = t * 0.8 + i * 1.6, px = x + Math.cos(a) * rw * 0.8, py = cy + Math.sin(a * 1.3) * rh * 0.8, k = 2 + Math.sin(t * 6 + i) * 1.5;
        ctx.beginPath(); ctx.moveTo(px, py - k * 2); ctx.lineTo(px + k * 0.6, py); ctx.lineTo(px, py + k * 2); ctx.lineTo(px - k * 0.6, py); ctx.closePath(); ctx.fill(); }
    } else {
      ctx.fillStyle = '#8ECAE6';
      for (let i = 0; i < 5; i++) { const px = x + (i - 2) * rw * 0.35, py = cy - rh * 0.2 + ((t * 60 + i * 23) % (rh * 1.1));
        ctx.beginPath(); ctx.arc(px, py, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(px - 2.5, py); ctx.lineTo(px, py - 6); ctx.lineTo(px + 2.5, py); ctx.fill(); }
    }
    ctx.restore();
  }
  function chargeTag(e, x, y) {
    const sp = chargeOf(e); if (!sp) return;
    const txt = `${sp.icon} ${sp.name.replace(/!$/, '')}`, pulse = 1 + Math.sin(t * 8) * 0.06;
    ctx.save(); ctx.translate(Math.min(W - 60, Math.max(60, x)), y); ctx.scale(pulse, pulse);
    ctx.font = '900 12px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(txt).width + 18;
    ctx.fillStyle = '#E2553F'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-w / 2, -11, w, 22, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFF4E6'; ctx.fillText(txt, 0, 1);
    ctx.restore();
  }
  function dangerZone(x, G, sc) {
    const a = 0.7 + Math.sin(t * 7) * 0.3, rw = gap() * 0.48;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(255,80,50,.55)'; ctx.strokeStyle = '#FF6A4D'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, G + 1, rw, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Warnzeichen über dem Kopf
    ctx.globalAlpha = 1; ctx.font = '900 16px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText('!', x - 13, G - 92 * sc); ctx.fillStyle = '#FF6A4D'; ctx.fillText('!', x - 13, G - 92 * sc);
    ctx.restore();
  }
  function targetMark(x, y, n) {
    ctx.fillStyle = '#F08A70'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - 7, y - 6); ctx.lineTo(x + 7, y - 6); ctx.lineTo(x, y + 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (n > 1) { ctx.font = '800 11px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeText('×' + n, x + 8, y - 4); ctx.fillStyle = '#FBF3E0'; ctx.fillText('×' + n, x + 8, y - 4); }
  }
  function previewText(x, y, text) {
    if (!text) return;
    ctx.font = '800 13px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(text, x, y); ctx.fillStyle = '#F2C14E'; ctx.fillText(text, x, y);
  }
  // ---------- Karte ----------
  const mapX = (r, i) => W * (i + 0.5) / r.map.length;
  const mapY = (n, j) => (n === 1 ? H * 0.52 : H * (0.24 + 0.56 * j / (n - 1)));
  const mapR = (r) => Math.min(22, W / r.map.length * 0.36);
  function mapHit(r, px, py) {
    const i = r.layer + 1, nodes = r.map[i] || [];
    let best = -1, bd = mapR(r) + 16;
    for (const { i: j } of T.nextChoices(r)) { const d = Math.hypot(px - mapX(r, i), py - mapY(nodes.length, j)); if (d < bd) { bd = d; best = j; } }
    return best;
  }
  function drawMap(r) {
    ctx.fillStyle = 'rgba(20,14,24,.55)'; ctx.fillRect(0, 0, W, H);
    const R = mapR(r), next = r.layer + 1, can = T.nextChoices(r).map((c) => c.i);
    // erreichbar = vom aktuellen Raum aus noch über die Wege zu erreichen
    const reach = r.map.map(() => new Set());
    if (r.layer >= 0) reach[r.layer].add(r.path[r.layer]); else reach[0].add(0);
    for (let i = Math.max(0, r.layer); i < r.map.length - 1; i++) for (const j of reach[i]) for (const k of r.map[i][j].links) reach[i + 1].add(k);
    ctx.font = '800 15px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FBF3E0'; ctx.fillText(next === 0 ? 'Betritt ' + (T.areaDef(r).short || 'das Gebiet') : 'Wähle deinen Weg', W / 2, H * 0.1);
    // Wege
    for (let i = 0; i < r.map.length - 1; i++) {
      const A = r.map[i], B = r.map[i + 1];
      A.forEach((na, a) => na.links.forEach((bIdx) => {
        const walked = i < r.layer && r.path[i] === a && r.path[i + 1] === bIdx;
        const open2 = i === r.layer && r.path[i] === a;
        const gone = !walked && !(reach[i].has(a) && i >= Math.max(0, r.layer));
        ctx.save();
        ctx.strokeStyle = walked ? '#F2C14E' : open2 ? 'rgba(251,243,224,.85)' : 'rgba(251,243,224,' + (gone ? 0.08 : 0.22) + ')';
        ctx.lineWidth = walked ? 4 : open2 ? 3 : 2;
        if (open2) { ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t * 20; }
        ctx.beginPath(); ctx.moveTo(mapX(r, i), mapY(A.length, a)); ctx.lineTo(mapX(r, i + 1), mapY(B.length, bIdx)); ctx.stroke();
        ctx.restore();
      }));
    }
    // Knoten
    r.map.forEach((nodes, i) => nodes.forEach((n, j) => {
      const x = mapX(r, i), y = mapY(nodes.length, j);
      const walked = i <= r.layer && r.path[i] === j, here = i === r.layer && walked, pickable = i === next && can.includes(j);
      const skipped = !walked && !reach[i].has(j);
      const rr = R * (pickable ? 1.08 + Math.sin(t * 5) * 0.08 : n.type === 'boss' ? 1.15 : 1);
      ctx.globalAlpha = skipped ? 0.35 : 1;
      if (pickable) { ctx.fillStyle = 'rgba(242,193,78,.25)'; ctx.beginPath(); ctx.arc(x, y, rr + 8, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = walked ? '#F2C14E' : n.type === 'boss' ? '#E07A5F' : '#FBF3E0';
      ctx.strokeStyle = INK; ctx.lineWidth = here ? 4 : 2.5;
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = `${Math.round(rr * 0.95)}px system-ui, sans-serif`; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (!drawIco(ctx, ROOM_ICO[n.type], x, y, rr * 1.45)) ctx.fillText(ROOM_ICON[n.type], x, y + 1);
      if (pickable) {
        ctx.font = '700 11px ui-rounded, system-ui, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = INK;
        const ly = y + rr + 14; ctx.strokeText(TAC_ROOMS[n.type].name, x, ly); ctx.fillStyle = '#FBF3E0'; ctx.fillText(TAC_ROOMS[n.type].name, x, ly);
      }
      ctx.globalAlpha = 1;
    }));
    // Gruppe steht auf dem aktuellen Knoten (am Eingang darüber)
    const hx = mapX(r, Math.max(0, r.layer));
    const hy = r.layer < 0 ? mapY(1, 0) - R * 0.9 : mapY(r.map[r.layer].length, r.path[r.layer]);
    ctx.save(); ctx.translate(hx, hy - R - 4 + Math.sin(t * 4) * 2); ctx.scale(0.32, 0.32);
    if (r.heroes[0]) drawHero(ctx, r.heroes.find((x) => !x.down)?.id || r.heroes[0].id, 0, 0, { t });
    ctx.restore();
  }

  function roomProp(r, G) {
    const x = propX(), type = T.roomDef(r)?.type;
    if (r.phase === 'prep') return;
    if (type === 'event') {
      drawProp(ctx, T.eventDef(r)?.prop, x, G, t, { used: !!r.eventResult, react: evReact, good: r.eventResult?.good !== false });
    } else if (type === 'chest' && hasArt('truhe')) {
      // geöffnet: kurz „öffnet“, dann voll glänzend
      if (r.phase === 'chest') chestAt = null; else chestAt ??= t;
      const pose = r.phase === 'chest' ? 'zu' : t - chestAt < 0.25 ? 'oeffnet' : 'voll';
      if (pose !== 'zu') glowAt(x, G - 18, 60, 'rgba(255,214,110,');
      groundShadow(ctx, x, G, 34);
      drawArt(ctx, 'truhe', pose, x, G, { breathe: false });
    } else if (type === 'chest') {
      const open2 = r.phase !== 'chest';
      ctx.fillStyle = '#8A5A3B'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(x - 24, G - 30, 48, 30, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#A8734D'; ctx.beginPath();
      if (open2) ctx.roundRect(x - 24, G - 52, 48, 14, 6); else ctx.roundRect(x - 24, G - 40, 48, 14, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F2C14E'; ctx.fillRect(x - 4, G - 30, 8, 9); ctx.strokeRect(x - 4, G - 30, 8, 9);
    } else if (type === 'rest') campfire(x, G);
  }

  // Lagerfeuer: Lichtschein, Steinkreis, gekreuzte Scheite, flackernde Flammen, aufsteigende Glut
  let chestAt = null;
  function glowAt(x, y, rad, rgba) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rgba + '.45)'); g.addColorStop(0.5, rgba + '.14)'); g.addColorStop(1, rgba + '0)');
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); ctx.restore();
  }
  function campfire(x, G) {
    if (hasArt('lagerfeuer')) {
      // KI-Bild: 4 Flammen-Bilder im Wechsel + Lichtschein + Funken
      glowAt(x, G - 18, 110 * (0.92 + Math.sin(t * 7) * 0.06), 'rgba(255,150,60,');
      groundShadow(ctx, x, G, 40);
      drawArt(ctx, 'lagerfeuer', 'f' + (1 + Math.floor(t * 7) % 4), x, G, { breathe: false });
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 7; i++) {
        const ph = (t * 0.5 + i / 7) % 1, ex = x + Math.sin(i * 2.7 + t * 1.7) * (4 + ph * 16), ey = G - 44 - ph * 70;
        ctx.globalAlpha = (1 - ph) * 0.8; ctx.fillStyle = i % 3 ? '#FFB347' : '#FFE08A'; ctx.fillRect(ex - 1.5, ey - 1.5, 3, 3);
      }
      ctx.restore(); return;
    }
    const fl = 0.85 + Math.sin(t * 7) * 0.08 + Math.sin(t * 13.3) * 0.05;
    ctx.save(); ctx.translate(x, G); ctx.scale(1.3, 1.3); ctx.translate(-x, -G);
    // Lichtschein auf Boden und Luft
    ctx.globalCompositeOperation = 'lighter';
    let g = ctx.createRadialGradient(x, G - 14, 4, x, G - 14, 95 * fl);
    g.addColorStop(0, 'rgba(255,170,70,.45)'); g.addColorStop(0.5, 'rgba(255,120,40,.14)'); g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 110, G - 120, 220, 150);
    ctx.globalCompositeOperation = 'source-over';
    // Steinkreis (hinten)
    const stone = (sx, sy, w, hh) => { ctx.fillStyle = '#7C7A86'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy, w, hh, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#A4A2AE'; ctx.beginPath(); ctx.ellipse(sx - w * 0.25, sy - hh * 0.35, w * 0.45, hh * 0.35, 0, 0, Math.PI * 2); ctx.fill(); };
    for (const [dx, dy, w] of [[-20, -6, 7], [-7, -9, 7], [7, -9, 7], [20, -6, 7]]) stone(x + dx, G + dy, w, 5);
    // Scheite
    const log = (ang) => { ctx.save(); ctx.translate(x, G - 5); ctx.rotate(ang); ctx.fillStyle = '#7A4E2E'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-22, -4.5, 44, 9, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#C28A5A'; ctx.beginPath(); ctx.ellipse(21, 0, 3, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); };
    log(-0.28); log(0.28);
    // Glutbett
    g = ctx.createRadialGradient(x, G - 6, 1, x, G - 6, 16); g.addColorStop(0, '#FFE08A'); g.addColorStop(0.6, '#F06A2E'); g.addColorStop(1, 'rgba(160,40,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, G - 6, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Flammen: drei Zungen je Schicht, außen rot-orange, innen gelb-weiß
    const tongue = (ox, hgt, wid, ph, c0, c1) => {
      const sway = Math.sin(t * 6 + ph) * 3.5, top = G - 8 - hgt * (0.9 + Math.sin(t * 9 + ph * 2) * 0.12);
      const gr = ctx.createLinearGradient(0, G - 6, 0, top); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x + ox - wid, G - 6);
      ctx.bezierCurveTo(x + ox - wid, G - 6 - hgt * 0.5, x + ox + sway - wid * 0.3, top + hgt * 0.25, x + ox + sway, top);
      ctx.bezierCurveTo(x + ox + sway + wid * 0.3, top + hgt * 0.25, x + ox + wid, G - 6 - hgt * 0.5, x + ox + wid, G - 6);
      ctx.closePath(); ctx.fill();
    };
    tongue(-8, 26, 8, 0, '#E2553F', 'rgba(226,85,63,0)'); tongue(8, 24, 8, 2.1, '#E2553F', 'rgba(226,85,63,0)'); tongue(0, 40, 12, 1.2, '#F06A2E', 'rgba(240,106,46,.05)');
    tongue(-4, 26, 7, 3.3, '#F39237', 'rgba(242,193,78,.2)'); tongue(5, 30, 7, 4.4, '#F39237', 'rgba(242,193,78,.2)');
    tongue(0, 22, 6, 5.1, '#FFE08A', 'rgba(255,243,176,.3)'); tongue(0, 12, 4, 6.2, '#FFFFFF', 'rgba(255,255,240,.4)');
    // Steine vorne
    for (const [dx, dy, w] of [[-24, 0, 8], [-9, 3, 8], [9, 3, 8], [24, 0, 8]]) stone(x + dx, G + dy, w, 5.5);
    // Glut-Funken steigen auf
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const ph = (t * 0.55 + i / 9) % 1, ex = x + Math.sin(i * 2.7 + t * 1.7) * (4 + ph * 16), ey = G - 20 - ph * 75;
      ctx.globalAlpha = (1 - ph) * 0.9; ctx.fillStyle = i % 3 ? '#FFB347' : '#FFE08A';
      ctx.fillRect(ex - 1.5, ey - 1.5, 3, 3);
    }
    ctx.restore();
  }

  return { open: openView, close, isOpen: () => open, lore: openLore };
}
