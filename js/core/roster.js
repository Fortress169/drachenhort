// Wer gehört zur Truppe? Gruppe (kämpft) + Reserve (wartet im Dorf). Reine Daten-Hilfen.
import { FORMATION } from '../config/content.js';

// Alle in Aufstellungs-Reihenfolge (wie die Umschalter)
export function roster(state) {
  return sortFormation([...state.party, ...(state.bench || [])]);
}

// Aufstellung vorne → hinten
export function sortFormation(ids) {
  return [...ids].sort((a, b) => FORMATION.indexOf(a) - FORMATION.indexOf(b));
}
