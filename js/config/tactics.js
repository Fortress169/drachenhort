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
  blindMult: 0.7,        // Geblendete Gegner (Rauchbombe) machen so viel Schaden
  supplySlots: 4,        // so viele Vorräte passen in den Rucksack
  partySize: 4,
  // Bestiarium: ab wie vielen Siegen über einen Gegnertyp mehr im Steckbrief steht
  lore: { moves: 1, weak: 3 },
};

// Helden im Lauf. hp/speed sind feste Prototyp-Werte (entspricht etwa Stufe 3–4).
export const TAC_HEROES = {
  bruno:    { hp: 44, speed: 3, actions: ['hieb', 'schildstoss', 'wirbelhieb', 'eiserner'] },
  wren:     { hp: 30, speed: 6, actions: ['schuss', 'doppelschuss', 'pfeilregen', 'adlerauge'] },
  fizzwick: { hp: 24, speed: 4, actions: ['funke', 'feuerball', 'frostnova', 'kettenblitz'] },
  sela:     { hp: 32, speed: 2, actions: ['kolben', 'heillicht', 'segen', 'laeuterung'] },
  nyx:      { hp: 28, speed: 7, actions: ['stich', 'giftklinge', 'schattenschritt', 'rauchbombe'] },
};
export const TAC_ROSTER = ['bruno', 'nyx', 'wren', 'fizzwick', 'sela'];
export const TAC_PARTY = ['bruno', 'wren', 'fizzwick', 'sela']; // Vorschlag für die Aufstellung, Platz 1–4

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
  // Nyx
  stich:       { name: 'Dolchstich', icon: '🗡️', from: [1, 2, 3], target: 'enemy', reach: [1, 2, 3], dmg: [5, 7], element: 'schatten',
                 desc: 'Schneller Stich mit Schatten. Stark gegen Humanoide.' },
  giftklinge:  { name: 'Giftklinge', icon: '🧪', from: [1, 2, 3], target: 'enemy', reach: [1, 2, 3], dmg: [2, 3], poison: 3, turns: 3, cd: 2,
                 desc: 'Vergiftet das Ziel: 3 Runden lang 3 Schaden am Rundenende.' },
  schattenschritt: { name: 'Schattenschritt', icon: '🌑', from: [2, 3, 4], target: 'enemy', reach: [3, 4], dmg: [6, 8], element: 'schatten', sureCrit: true, cd: 2,
                 desc: 'Taucht hinter die Reihe und trifft garantiert kritisch. Nur Platz 3–4 der Gegner.' },
  rauchbombe:  { name: 'Rauchbombe', icon: '💨', from: ALL, target: 'enemies', reach: ALL, blind: 2, cd: 3,
                 desc: 'Alle Gegner machen 2 Runden lang 30 % weniger Schaden.' },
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
  verband:    { name: 'Verband', icon: '🩹', target: 'ally', heal: [6, 8], cleanse: true, desc: 'Kleine Heilung, entfernt Gift und Verlangsamung. Weckt keine Gefallenen auf.' },
};
export const TAC_START_SUPPLIES = { heiltrank: 2, feuertrank: 1, verband: 1 };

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

// Raumtypen auf der Karte
export const TAC_ROOMS = {
  fight: { icon: '⚔️', name: 'Kampf', desc: 'Eine Gruppe Gegner.' },
  elite: { icon: '★', name: 'Elite', desc: 'Stärkere Gegner. Danach gibt es Vorräte.' },
  chest: { icon: '🎁', name: 'Truhe', desc: 'Vorräte, ganz ohne Kampf.' },
  rest:  { icon: '🔥', name: 'Lagerfeuer', desc: 'Heilt alle und weckt Gefallene auf.' },
  event: { icon: '❓', name: 'Ereignis', desc: 'Etwas Unerwartetes. Du entscheidest.' },
  boss:  { icon: '👑', name: 'Boss', desc: 'Der Herr dieses Gebiets.' },
};

// Der Lauf: Karte mit Gabelungen. Ebene 0 = Eingang (Kampf), dann je 2 Wege zur Wahl, am Ende der Boss.
export const TAC_RUN = {
  area: 1,
  name: 'Goblin-Höhlen',
  forks: 4,                                        // so viele Gabelungen zwischen Eingang und Boss
  weights: { fight: 34, elite: 16, chest: 14, rest: 14, event: 22 },
  restBeforeBoss: true,                            // an der letzten Gabelung ist immer ein Lagerfeuer dabei
  fights: [
    ['goblinKrieger', 'goblinKrieger', 'fledermaus'],
    ['schleim', 'goblinKrieger', 'schamane'],
    ['goblinKrieger', 'fledermaus', 'fledermaus'],
    ['goblinKrieger', 'schleim', 'fledermaus'],
  ],
  elites: [
    { enemies: ['goblinKrieger', 'schleim', 'fledermaus', 'schamane'], elite: 0 },
    { enemies: ['schleim', 'goblinKrieger', 'goblinKrieger', 'schamane'], elite: 0 },
  ],
  eliteReward: 1,                                  // zufällige Vorräte nach einem Elite-Sieg
  chest: [1, 2],                                   // Anzahl Vorräte in einer Truhe
  boss: ['brockenbauch', 'goblinKrieger', 'schamane'],
  names: { fight: ['Tropfsteinhalle', 'Schmaler Gang', 'Pilzgrotte', 'Goblin-Wachstube'], elite: ['Wachposten', 'Waffenkammer'],
           chest: ['Vergessene Truhe', 'Goblin-Versteck'], rest: ['Lagerfeuer', 'Stille Nische'], event: ['Seltsamer Ort', 'Weggabelung'],
           boss: ['Brockenbauchs Höhle'] },
};

// Ereignisse: Text, dann 2 Möglichkeiten. Ergebnisse werden ausgewürfelt (p = Wahrscheinlichkeit).
// Wirkungen: heal/dmg (je Held, Anteil der max. LP), supply, maxHp (je Held, bleibt für diesen Lauf), buff (nächster Kampf, Runden)
export const TAC_EVENTS = {
  goblin: {
    title: 'Ein gefesselter Goblin',
    text: 'In einer Nische zappelt ein Goblin in Seilen. „Psst! Bindet mich los, und ich zeig euch was Feines!“',
    options: [
      { label: 'Losbinden', outcomes: [
        { p: 0.6, text: 'Er führt euch zu einem Vorratslager und verschwindet kichernd.', supply: { feuertrank: 1, heiltrank: 1 } },
        { p: 0.4, text: 'Kaum frei, schlägt er Alarm! Steine prasseln auf euch herab.', dmg: 0.15 } ] },
      { label: 'Weitergehen', outcomes: [{ p: 1, text: 'Ihr lasst ihn zappeln. Sein Schimpfen hallt noch lange durch die Gänge.' }] },
    ],
  },
  pilze: {
    title: 'Leuchtende Pilze',
    text: 'Ein Teppich aus blau glimmenden Pilzen. Sie riechen nach Zimt und … ein bisschen nach Socken.',
    options: [
      { label: 'Probieren', outcomes: [
        { p: 0.55, text: 'Köstlich! Alle fühlen sich gestärkt.', heal: 0.3, maxHp: 4 },
        { p: 0.45, text: 'Bäh. Allen ist übel.', dmg: 0.12 } ] },
      { label: 'Einpacken', outcomes: [{ p: 1, text: 'Sela braut daraus unterwegs einen Verband.', supply: { verband: 1 } }] },
    ],
  },
  schrein: {
    title: 'Ein alter Schrein',
    text: 'Ein moosiger Steinaltar mit einer kleinen Opferschale. Darüber flackert ein warmes Licht.',
    options: [
      { label: 'Heiltrank opfern', needs: 'heiltrank', outcomes: [{ p: 1, text: 'Das Licht hüllt euch ein. Alle werden dauerhaft zäher (für diesen Lauf).', supply: { heiltrank: -1 }, maxHp: 8, heal: 0.2 }] },
      { label: 'Kurz beten', outcomes: [
        { p: 0.7, text: 'Ihr fühlt euch gesegnet: Im nächsten Kampf macht ihr 2 Runden lang mehr Schaden.', buff: 2 },
        { p: 0.3, text: 'Nichts passiert. Wahrscheinlich war es nur eine Laterne.' } ] },
    ],
  },
  bruecke: {
    title: 'Die wackelige Brücke',
    text: 'Eine Hängebrücke über einen tiefen Spalt. Ein paar Bretter fehlen. Daneben führt ein langer Umweg durch den Schlamm.',
    options: [
      { label: 'Drüberlaufen', outcomes: [
        { p: 0.65, text: 'Geschafft! Auf der anderen Seite liegt eine vergessene Tasche.', supply: { heiltrank: 1 } },
        { p: 0.35, text: 'Ein Brett bricht! Alle schrammen sich die Knie auf.', dmg: 0.18 } ] },
      { label: 'Umweg', outcomes: [{ p: 1, text: 'Matschig, aber sicher. Bruno flucht über seine Stiefel.' }] },
    ],
  },
};

// Boss-Steckbrief: Hinweis, solange der Boss nie besiegt wurde; danach die Erklärung
export const TAC_BOSS_LORE = {
  brockenbauch: {
    hint: 'Man sagt, Brockenbauch steht nie allein. Und wenn er ausholt, sollte man nicht in der ersten Reihe stehen … oder ihn vorher aus dem Takt bringen.',
    full: 'Solange ein Goblin-Schamane steht, nimmt Brockenbauch 70 % weniger Schaden. Ist keiner da, ruft er einen neuen. „Holt aus“ kündigt einen Felsschlag auf Platz 1 und 2 an – Betäuben unterbricht ihn.',
  },
};
