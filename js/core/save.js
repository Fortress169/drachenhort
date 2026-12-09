// Speichern, Laden, Migration, Export/Import.
import { SAVE_VERSION, createNewState } from './state.js';

const KEY = 'drachenhort.save';
const BACKUP_KEY = 'drachenhort.save.backup';

// Migrationen: MIGRATIONS[n] hebt einen Stand von Version n auf n+1.
// Nie alte Felder löschen, ohne ihren Wert zu übernehmen.
// Ausnahme v5: Neustart mit dem rundenbasierten Spiel (auf Wunsch, der alte Idle-Stand wird nicht gebraucht).
// load() legt vorher eine Sicherung des alten Stands an (drachenhort.save.backup).
const MIGRATIONS = {};

export function migrate(data) {
  let s = data;
  if (s.version < 5) {
    s = createNewState();
    s.notices = [{ id: 'v5-neustart' }];
  }
  while (s.version < SAVE_VERSION) {
    const step = MIGRATIONS[s.version];
    if (!step) throw new Error(`Keine Migration von Version ${s.version}`);
    s = step(s);
  }
  // v0.18: Welt-Fortschritt aus den bisherigen Boss-Siegen ableiten (Brockenbauch besiegt → Friedhof offen)
  if (s.progress && !s.progress.unlocked) {
    s.progress.cleared = { 1: s.progress.wins || 0 };
    s.progress.unlocked = s.progress.wins > 0 ? 2 : 1;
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
  if (typeof data.version !== 'number' || !data.heroes) throw new Error('Code ist beschädigt.');
  return migrate(data);
}
