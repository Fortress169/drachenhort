// Prototyp P1: rundenbasierter Dungeon-Lauf. Alle Werte für Helden, Aktionen, Gegner und Räume stehen hier.
// Plätze: 1 = vorne (zur Mitte), 4 = hinten.

export const TAC = {
  maxLevel: 10,          // Höchststufe im neuen System (vorläufig)
  speedRoll: 2,          // Zufall auf Tempo bei der Zugreihenfolge (0..speedRoll)
  crit: 0.08, critMult: 1.5,
  markMult: 1.5,         // Markiertes Ziel nimmt mehr Schaden
  slowSpeed: 3,          // Verlangsamt: so viel weniger Tempo
  shamanShield: 0.7,     // Brockenbauch nimmt so viel weniger Schaden, solange ein Schamane steht
  restHeal: 0.4,         // Rastplatz: Anteil der max. LP
  eliteHp: 1.5, eliteDmg: 1.3,
  enemyDmg: 1.4,        // globaler Regler für Gegnerschaden
  enemyDelay: 0.85,      // Sekunden zwischen Gegner-Zügen (Darstellung)
};

// Helden im Lauf. hp/speed sind feste Prototyp-Werte (entspricht etwa Stufe 3–4).
export const TAC_HEROES = {
  bruno:    { hp: 44, speed: 3, actions: ['hieb', 'schildstoss', 'wirbelhieb', 'eiserner'] },
  wren:     { hp: 30, speed: 6, actions: ['schuss', 'doppelschuss', 'pfeilregen', 'adlerauge'] },
  fizzwick: { hp: 24, speed: 4, actions: ['funke', 'feuerball', 'frostnova', 'kettenblitz'] },
  sela:     { hp: 32, speed: 2, actions: ['kolben', 'heillicht', 'segen', 'laeuterung'] },
};
export const TAC_PARTY = ['bruno', 'wren', 'fizzwick', 'sela']; // Startaufstellung, Platz 1–4

// Aktionen. from: erlaubte eigene Plätze. target: enemy | enemies (alle in reach) | ally | allies | self
// reach: erreichbare Gegner-Plätze. dmg: [min, max]. cd: Abklingzeit in eigenen Zügen.
const ALL = [1, 2, 3, 4];
export const TAC_ACTIONS = {
  // Bruno
  hieb:        { name: 'Hieb', icon: '⚔️', from: [1, 2], target: 'enemy', reach: [1, 2], dmg: [6, 9],
                 desc: 'Kräftiger Schwerthieb gegen die vorderen Gegner.' },
  schildstoss: { name: 'Schildstoß', icon: '🛡️', from: [1, 2], target: 'enemy', reach: [1], dmg: [3, 5], stun: 1, cd: 2,
                 desc: 'Betäubt den vordersten Gegner: Er setzt seinen nächsten Zug aus. Unterbricht auch Ausholen.' },
  wirbelhieb:  { name: 'Wirbelhieb', icon: '🌀', from: [1], target: 'enemies', reach: [1, 2], dmg: [4, 6], cd: 2,
                 desc: 'Trifft die Gegner auf Platz 1 und 2 gleichzeitig. Nur von Platz 1.' },
  eiserner:    { name: 'Eiserner Wille', icon: '🪨', from: ALL, target: 'self', guard: 0.4, taunt: true, turns: 2, cd: 3,
                 desc: '2 Runden: Bruno nimmt 40 % weniger Schaden und zieht alle Angriffe auf sich.' },
  // Wren
  schuss:      { name: 'Schuss', icon: '🏹', from: [2, 3, 4], target: 'enemy', reach: ALL, dmg: [5, 7],
                 desc: 'Ein gezielter Pfeil. Trifft jeden Platz.' },
  doppelschuss:{ name: 'Doppelschuss', icon: '🎯', from: [2, 3, 4], target: 'enemy', reach: ALL, dmg: [3, 5], hits: 2, cd: 2,
                 desc: 'Zwei Pfeile auf dasselbe Ziel.' },
  pfeilregen:  { name: 'Pfeilregen', icon: '🌧️', from: [3, 4], target: 'enemies', reach: ALL, dmg: [2, 4], cd: 3,
                 desc: 'Trifft alle Gegner. Nur von Platz 3–4.' },
  adlerauge:   { name: 'Adlerauge', icon: '👁️', from: ALL, target: 'enemy', reach: ALL, dmg: [2, 3], mark: 2, cd: 2,
                 desc: 'Markiert ein Ziel: 2 Runden lang nimmt es 50 % mehr Schaden.' },
  // Fizzwick
  funke:       { name: 'Funke', icon: '⚡', from: [3, 4], target: 'enemy', reach: ALL, dmg: [4, 6], element: 'blitz',
                 desc: 'Kleiner Blitz. Stark gegen Gepanzerte.' },
  feuerball:   { name: 'Feuerball', icon: '🔥', from: [3, 4], target: 'enemy', reach: ALL, dmg: [6, 9], element: 'feuer', splash: 0.5, cd: 2,
                 desc: 'Feuer auf ein Ziel, die Nachbarn bekommen die Hälfte ab. Stark gegen Natur.' },
  frostnova:   { name: 'Frostnova', icon: '❄️', from: [2, 3, 4], target: 'enemies', reach: ALL, dmg: [2, 3], element: 'eis', slow: 2, cd: 3,
                 desc: 'Trifft alle Gegner und verlangsamt sie 2 Runden (handeln später).' },
  kettenblitz: { name: 'Kettenblitz', icon: '🌩️', from: [3, 4], target: 'enemy', reach: ALL, dmg: [5, 7], element: 'blitz', chain: 2, cd: 3,
                 desc: 'Springt vom Ziel auf 2 weitere Gegner (halber Schaden).' },
  // Sela
  kolben:      { name: 'Kolbenschlag', icon: '🔨', from: [1, 2, 3], target: 'enemy', reach: [1, 2], dmg: [3, 5], element: 'licht',
                 desc: 'Schlag mit dem Sonnenkolben gegen die vorderen Gegner.' },
  heillicht:   { name: 'Heillicht', icon: '✨', from: ALL, target: 'ally', heal: [9, 12],
                 desc: 'Heilt einen Verbündeten. Weckt auch Gefallene auf (mit wenig LP).' },
  segen:       { name: 'Segen', icon: '🌟', from: ALL, target: 'allies', buff: 0.3, turns: 2, cd: 3,
                 desc: 'Alle Verbündeten machen 2 Runden lang 30 % mehr Schaden.' },
  laeuterung:  { name: 'Läuterung', icon: '☀️', from: [2, 3, 4], target: 'enemies', reach: ALL, dmg: [2, 4], element: 'licht', cd: 2,
                 desc: 'Licht trifft alle Gegner.' },
  // für alle
  tauschen:    { name: 'Tauschen', icon: '⇄', from: ALL, target: 'swap',
                 desc: 'Mit einem Nachbarn den Platz tauschen. Kostet den Zug.' },
  passen:      { name: 'Abwarten', icon: '⏭', from: ALL, target: 'self',
                 desc: 'Nichts tun und den Zug beenden.' },
};

// Vorräte (zählen als Aktion des Helden, der am Zug ist)
export const TAC_SUPPLIES = {
  heiltrank:  { name: 'Heiltrank', icon: '🧪', target: 'ally', heal: [12, 15], desc: 'Heilt einen Verbündeten, weckt auch Gefallene auf.' },
  feuertrank: { name: 'Feuertrank', icon: '💥', target: 'enemy', reach: ALL, dmg: [8, 11], element: 'feuer', desc: 'Feuer-Wurf auf einen beliebigen Gegner.' },
};
export const TAC_START_SUPPLIES = { heiltrank: 2, feuertrank: 1 };

// Gegner. sprite = Zeichnung aus sprites.js, Typen für Elemente kommen aus ENEMIES[sprite].
// moves: reach = Helden-Plätze, die getroffen werden können. weight = Häufigkeit.
export const TAC_ENEMIES = {
  goblinKrieger: { hp: 18, speed: 4, moves: [
    { id: 'hieb', name: 'Säbelhieb', icon: '⚔️', reach: [1, 2], dmg: [6, 8], weight: 3 },
    { id: 'speer', name: 'Wurfspeer', icon: '🗡️', reach: [3, 4], dmg: [4, 6], weight: 1 } ] },
  fledermaus: { hp: 10, speed: 7, dodge: 0.25, moves: [
    { id: 'biss', name: 'Biss', icon: '🦇', reach: [1, 2, 3, 4], dmg: [4, 5], weight: 1 } ] },
  schleim: { hp: 26, speed: 1, moves: [
    { id: 'klatsch', name: 'Glibberklatscher', icon: '🟢', reach: [1, 2], dmg: [5, 7], slow: 2, weight: 1 } ] },
  schamane: { hp: 13, speed: 3, moves: [
    { id: 'heilung', name: 'Heilzauber', icon: '✚', heal: [9, 12], weight: 3, needsHurt: 0.75 },
    { id: 'feuerblitz', name: 'Feuerblitz', icon: '🔥', reach: [2, 3, 4], dmg: [5, 7], weight: 1 } ] },
  brockenbauch: { hp: 130, speed: 2, boss: true, shieldBy: 'schamane', moves: [
    { id: 'keule', name: 'Keulenhieb', icon: '⚔️', reach: [1, 2], dmg: [9, 12], weight: 3 },
    { id: 'ausholen', name: 'Holt aus …', icon: '⏳', charge: 'felsschlag', weight: 2, every: 3 },
    { id: 'rufen', name: 'Ruft einen Schamanen', icon: '📣', summon: 'schamane', weight: 9, needsNo: 'schamane', cooldown: 3 } ],
    special: { felsschlag: { id: 'felsschlag', name: 'Felsschlag!', icon: '💥', reach: [1, 2], all: true, dmg: [16, 20] } } },
};

// Der Lauf (P1: feste Abfolge in den Goblin-Höhlen)
export const TAC_RUN = {
  area: 1,
  name: 'Goblin-Höhlen',
  rooms: [
    { type: 'fight', name: 'Höhleneingang', enemies: ['goblinKrieger', 'goblinKrieger', 'fledermaus'] },
    { type: 'fight', name: 'Tropfsteinhalle', enemies: ['schleim', 'goblinKrieger', 'schamane'] },
    { type: 'chest', name: 'Vergessene Truhe', supplies: { heiltrank: 1, feuertrank: 1 } },
    { type: 'fight', name: 'Wachposten', elite: true, enemies: ['goblinKrieger', 'schleim', 'fledermaus', 'schamane'], eliteIndex: 0 },
    { type: 'rest', name: 'Lagerfeuer' },
    { type: 'fight', name: 'Brockenbauchs Höhle', boss: true, enemies: ['brockenbauch', 'goblinKrieger', 'schamane'] },
  ],
};
