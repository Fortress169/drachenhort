// Erklärtexte: nur in den ersten Läufen.
export const HINT_RUNS = 5;
export const hintsOn = (s) => (s.progress?.runs || 0) < HINT_RUNS;
export const hint = (s, text) => (hintsOn(s) ? text : '');
