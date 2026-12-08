// Speichern, Laden, Migration, Export/Import.
import { SAVE_VERSION, createNewState } from './state.js';

const KEY = 'drachenhort.save';
const BACKUP_KEY = 'drachenhort.save.backup';

// Migrationen: MIGRATIONS[n] hebt einen Stand von Version n auf n+1.
// Nie alte Felder löschen, ohne ihren Wert zu übernehmen.
const MIGRATIONS = {
  // v1 → v2: Ausbildung durch Dorf (Schmiede/Farm) ersetzt. Ausgegebenes Gold wird erstattet.
  // Die alten Kostenwerte stehen hier fest, damit spätere Balancing-Änderungen die Migration nicht verfälschen.
  1: (s) => {
    let refund = 0;
    for (const lvl of Object.values(s.training || {})) {
      for (let i = 0; i < lvl; i++) refund += Math.round(12 * Math.pow(1.6, i));
    }
    s.gold = (s.gold || 0) + refund;
    delete s.training;
    s.notices = [...(s.notices || []), { id: 'v2-dorf', refund }];
    s.version = 2;
    return s;
  },
  // v2 → v3: Ausrüstung. Neue Felder (inventory, resources.staub) ergänzt deepFill automatisch.
  2: (s) => {
    s.notices = [...(s.notices || []), { id: 'v3-beute' }];
    s.version = 3;
    return s;
  },
  // v3 → v4: Gruppe. Bruno zieht von state.hero nach state.heroes.bruno, Ausrüstung je Held,
  // höchste Stufe je Gebiet, Taverne als Gebäude.
  3: (s) => {
    s.heroes = { bruno: s.hero };
    delete s.hero;
    s.party = ['bruno'];
    const eq = s.inventory?.equipped || {};
    if (s.inventory) {
      s.inventory.equipped = { bruno: eq };
      // Alte Waffen sind Schwerter → gehören Bruno
      for (const it of [...Object.values(eq), ...(s.inventory.bag || [])]) if (it && it.slot === 'weapon') it.for = 'bruno';
    }
    const p = s.progress;
    p.highest = [p.highestStage || 1];
    if (p.bossDefeated?.[0]) p.highest.push(1); // Grunzbart schon besiegt → Höhlen offen
    delete p.highestStage;
    if (p.blocked) p.blocked.area = 0;
    s.village.buildings.taverne = 1;
    s.notices = [...(s.notices || []), { id: 'v4-gruppe' }];
    s.version = 4;
    return s;
  },
};

export function migrate(data) {
  let s = data;
  while (s.version < SAVE_VERSION) {
    const step = MIGRATIONS[s.version];
    if (!step) throw new Error(`Keine Migration von Version ${s.version}`);
    s = step(s);
  }
  // Fehlende Felder aus dem Grundgerüst ergänzen (robust gegen Teil-Stände)
  return deepFill(s, createNewState(s.createdAt || Date.now()));
}

function deepFill(target, defaults) {
  for (const [k, v] of Object.entries(defaults)) {
    if (!(k in target)) target[k] = structuredCloneSafe(v);
    else if (v && typeof v === 'object' && !Array.isArray(v) && target[k] && typeof target[k] === 'object') {
      deepFill(target[k], v);
    }
  }
  return target;
}

function structuredCloneSafe(v) { return v === null || typeof v !== 'object' ? v : JSON.parse(JSON.stringify(v)); }

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { state: createNewState(), isNew: true };
    const data = JSON.parse(raw);
    if (data.version > SAVE_VERSION) {
      // Stand aus neuerer Version: nicht anfassen, Kopie sichern
      localStorage.setItem(BACKUP_KEY, raw);
    } else if (data.version < SAVE_VERSION) {
      localStorage.setItem(BACKUP_KEY, raw); // Sicherung vor Migration
    }
    return { state: migrate(data), isNew: false };
  } catch (e) {
    console.error('Laden fehlgeschlagen', e);
    const raw = localStorage.getItem(KEY);
    if (raw) localStorage.setItem(BACKUP_KEY + '.' + Date.now(), raw);
    return { state: createNewState(), isNew: true, error: e };
  }
}

export function save(state, now = Date.now()) {
  state.lastSeen = now;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    console.error('Speichern fehlgeschlagen', e);
    return false;
  }
}

export function reset() {
  const raw = localStorage.getItem(KEY);
  if (raw) localStorage.setItem(BACKUP_KEY, raw);
  localStorage.removeItem(KEY);
}

// Export als Text-Code: Präfix + Base64(JSON)
export function exportCode(state) {
  const json = JSON.stringify(state);
  const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(json)));
  return 'DH1:' + b64;
}

export function importCode(code) {
  const clean = code.trim().replace(/\s+/g, '');
  if (!clean.startsWith('DH1:')) throw new Error('Das ist kein Drachenhort-Code.');
  const bytes = Uint8Array.from(atob(clean.slice(4)), (c) => c.charCodeAt(0));
  const data = JSON.parse(new TextDecoder().decode(bytes));
  if (typeof data.version !== 'number' || !(data.hero || data.heroes)) throw new Error('Code ist beschädigt.');
  return migrate(data);
}
