// Erklärtexte: am Anfang immer, nach ein paar Läufen nur noch, wenn in den Einstellungen eingeschaltet.
export const HINT_RUNS = 5;
export const hintsOn = (s) => s.settings?.hints ?? (s.progress?.runs || 0) < HINT_RUNS;
export const hint = (s, text) => (hintsOn(s) ? text : '');
