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
  enemyDmg: 1.55,       // globaler Regler für Gegnerschaden
  enemyDelay: 0.85,      // Sekunden zwischen Gegner-Zügen (Darstellung)
  blindMult: 0.7,        // Geblendete Gegner (Rauchbombe) machen so viel Schaden
  brokenTurns: 2,        // Betäuben bricht einen Panzer für so viele Runden
  rageAt: 0.5, rageMult: 1.3, // Boss-Wut: unter diesem LP-Anteil macht er mehr Schaden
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
                 desc: 'Betäubt den vordersten Gegner: Er setzt seinen nächsten Zug aus. Unterbricht Ausholen und bricht Panzer.' },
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
                 desc: 'Kleiner Blitz. Geht durch jeden Panzer.' },
  feuerball:   { name: 'Feuerball', icon: '🔥', from: [3, 4], target: 'enemy', reach: ALL, dmg: [6, 9], element: 'feuer', splash: 0.5, cd: 2,
                 desc: 'Feuer auf ein Ziel, die Nachbarn bekommen die Hälfte ab. Stark gegen Natur.' },
  frostnova:   { name: 'Frostnova', icon: '❄️', from: [2, 3, 4], target: 'enemies', reach: ALL, dmg: [2, 3], element: 'eis', slow: 2, cd: 3,
                 desc: 'Trifft alle Gegner und verlangsamt sie 2 Runden (handeln später).' },
  kettenblitz: { name: 'Kettenblitz', icon: '🌩️', from: [3, 4], target: 'enemy', reach: ALL, dmg: [5, 7], element: 'blitz', chain: 2, cd: 3,
                 desc: 'Springt vom Ziel auf 2 weitere Gegner (halber Schaden).' },
  // Sela
  kolben:      { name: 'Kolbenschlag', icon: '🔨', from: [1, 2, 3], target: 'enemy', reach: [1, 2], dmg: [3, 5], element: 'licht',
                 desc: 'Schlag mit dem Sonnenkolben gegen die vorderen Gegner.' },
  heillicht:   { name: 'Heillicht', icon: '✨', from: ALL, target: 'ally', heal: [9, 12], purify: true,
                 desc: 'Heilt einen Verbündeten und entfernt Gift. Weckt auch Gefallene auf (mit wenig LP).' },
  segen:       { name: 'Segen', icon: '🌟', from: ALL, target: 'allies', buff: 0.3, turns: 2, cd: 3,
                 desc: 'Alle Verbündeten machen 2 Runden lang 30 % mehr Schaden.' },
  laeuterung:  { name: 'Läuterung', icon: '☀️', from: [2, 3, 4], target: 'enemies', reach: ALL, dmg: [2, 4], element: 'licht', cd: 2,
                 desc: 'Licht trifft alle Gegner.' },
  // Nyx
  stich:       { name: 'Dolchstich', icon: '🗡️', from: [1, 2, 3], target: 'enemy', reach: [1, 2, 3], dmg: [5, 7], element: 'schatten',
                 desc: 'Schneller Stich mit Schatten. Stark gegen Humanoide.' },
  giftklinge:  { name: 'Giftklinge', icon: '🧪', from: [1, 2, 3], target: 'enemy', reach: [1, 2, 3], dmg: [2, 3], poison: 3, turns: 3, cd: 2,
                 desc: 'Vergiftet das Ziel: 3 Runden lang 3 Schaden am Rundenende. Gift wirkt auch durch Panzer.' },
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
  goblin: { hp: 12, speed: 5, moves: [
    { id: 'schleuder', name: 'Steinschleuder', icon: '🪨', reach: [3, 4], dmg: [6, 8], weight: 3 },
    { id: 'messer', name: 'Messerstich', icon: '🔪', reach: [1, 2], dmg: [3, 4], weight: 1 } ] },
  steingolem: { hp: 30, speed: 1, armor: 0.6, moves: [
    { id: 'steinfaust', name: 'Steinfaust', icon: '👊', reach: [1, 2], dmg: [7, 9], weight: 1 } ] },
  pilzling: { hp: 16, speed: 3, moves: [
    { id: 'sporen', name: 'Giftsporen', icon: '🍄', reach: [1, 2, 3, 4], dmg: [2, 3], poison: 3, turns: 3, weight: 2 },
    { id: 'ranke', name: 'Rankenpeitsche', icon: '🌿', reach: [1, 2], dmg: [4, 5], weight: 1 } ] },
  schamane: { hp: 13, speed: 3, moves: [
    { id: 'heilung', name: 'Heilzauber', icon: '✚', heal: [9, 12], weight: 3, needsHurt: 0.75 },
    { id: 'feuerblitz', name: 'Feuerblitz', icon: '🔥', reach: [2, 3, 4], dmg: [5, 7], weight: 1 } ] },
  brockenbauch: { hp: 150, speed: 2, boss: true, shieldBy: 'schamane', rage: true, moves: [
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

// Der Lauf: Karte mit 3 Bahnen. Ebene 0 = Eingang (Kampf), dann `forks` Ebenen mit je 3 Räumen, am Ende der Boss.
// Jeder Raum führt geradeaus weiter und manchmal zusätzlich in eine Nachbarbahn – man plant also eine Route.
export const TAC_RUN = {
  area: 1,
  name: 'Goblin-Höhlen',
  forks: 4,                                        // Ebenen zwischen Eingang und Boss
  lanes: 3,
  crossChance: 0.55,                               // Chance auf einen zusätzlichen Weg in eine Nachbarbahn
  weights: { fight: 34, elite: 14, chest: 12, rest: 12, event: 22 },
  noRestFirst: true,                               // auf der ersten Ebene noch kein Lagerfeuer
  restBeforeBoss: true,                            // auf der letzten Ebene liegt mindestens ein Lagerfeuer
  entry: ['goblinKrieger', 'goblinKrieger', 'fledermaus'],
  fights: [
    ['goblinKrieger', 'goblinKrieger', 'goblin'],
    ['steingolem', 'goblinKrieger', 'goblin'],
    ['goblinKrieger', 'pilzling', 'goblin'],
    ['schleim', 'goblinKrieger', 'schamane'],
    ['pilzling', 'fledermaus', 'goblin'],
    ['steingolem', 'fledermaus', 'schamane'],
  ],
  elites: [
    { enemies: ['steingolem', 'goblinKrieger', 'goblin', 'schamane'], elite: 0 },
    { enemies: ['goblinKrieger', 'pilzling', 'goblin', 'goblin'], elite: 0 },
    { enemies: ['schleim', 'steingolem', 'pilzling', 'schamane'], elite: 1 },
  ],
  eliteReward: 2,                                  // zufällige Vorräte nach einem Elite-Sieg
  chest: [1, 2],                                   // Anzahl Vorräte in einer Truhe
  gold: { fight: [8, 12], elite: [18, 24], boss: [45, 55], chest: [6, 10] }, // Beute-Gold je Raum (geht bei Niederlage verloren)
  boss: ['brockenbauch', 'goblinKrieger', 'schamane'],
  names: { fight: ['Tropfsteinhalle', 'Schmaler Gang', 'Pilzgrotte', 'Goblin-Wachstube', 'Steinbruch'], elite: ['Wachposten', 'Waffenkammer', 'Golemhalle'],
           chest: ['Vergessene Truhe', 'Goblin-Versteck'], rest: ['Lagerfeuer', 'Stille Nische'], event: ['Seltsamer Ort', 'Dunkle Ecke'],
           boss: ['Brockenbauchs Höhle'] },
};

// Ereignisse: Text, dann 2 Möglichkeiten. Ergebnisse werden ausgewürfelt (p = Wahrscheinlichkeit).
// Wirkungen: heal/dmg (je Held, Anteil der max. LP), supply, maxHp (je Held, bleibt für diesen Lauf), buff (nächster Kampf, Runden)
export const TAC_EVENTS = {
  kritzeleien: {
    title: 'Goblin-Kritzeleien',
    text: 'An der Wand: krakelige Bilder eines riesigen Trolls. Darunter steht eine verstaubte Kiste.',
    options: [
      { label: 'Bilder studieren', outcomes: [{ p: 1, text: 'Ihr rätselt eine Weile – und versteht plötzlich, was da gezeichnet ist.', secret: true }] },
      { label: 'Kiste öffnen', outcomes: [
        { p: 0.7, text: 'Zwei Fläschchen, gut verkorkt.', supply: { heiltrank: 1, feuertrank: 1 } },
        { p: 0.3, text: 'Nur alte Socken. Igitt.' } ] },
    ],
  },
  goblin: {
    title: 'Ein gefesselter Goblin',
    text: 'In einer Nische zappelt ein Goblin in Seilen. „Psst! Bindet mich los, und ich zeig euch was Feines!“',
    options: [
      { label: 'Losbinden', outcomes: [
        { p: 0.6, text: 'Er führt euch zu einem Vorratslager und plaudert dabei über seinen Boss.', supply: { heiltrank: 1 }, secret: true },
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

// Boss-Steckbrief: Werte und einfache Angriffe sind sofort bekannt, die Geheimnisse lernt man
// im Kampf (sobald sie passieren), durch Ereignisse unterwegs – oder alle nach dem ersten Sieg.
export const TAC_BOSS_LORE = {
  brockenbauch: {
    hint: 'Man sagt, Brockenbauch steht nie allein. Und wenn er ausholt, sollte man nicht in der ersten Reihe stehen …',
    secrets: [
      { id: 'schutz', text: '🟢 Solange ein Goblin-Schamane steht, nimmt er 70 % weniger Schaden. Der Schamane steht hinten – nur Fernkämpfer erreichen ihn gut.' },
      { id: 'rufen', text: '📣 Steht kein Schamane mehr, ruft er alle paar Runden einen neuen herbei.' },
      { id: 'felsschlag', text: '⏳ „Holt aus“ kündigt einen Felsschlag auf Platz 1 und 2 an (sehr viel Schaden). Betäuben unterbricht ihn, Eiserner Wille fängt ihn ab.' },
      { id: 'wut', text: '😡 Unter der Hälfte seiner LP wird er wütend und macht 30 % mehr Schaden. Dann schnell sein.' },
    ],
  },
};

// Wer kommentiert was (Bildkarten). hero: bevorzugter Sprecher, sonst jemand aus der Gruppe.
export const TAC_LINES = {
  chest:  [{ hero: 'nyx', text: 'Eine Truhe! Lasst mich das Schloss machen …' }, { hero: 'bruno', text: 'Schauen wir mal, was da drin ist.' }],
  rest:   [{ hero: 'sela', text: 'Ruht euch aus. Ich kümmere mich um die Wunden.' }, { hero: 'bruno', text: 'Endlich ein Feuer. Meine Füße danken es euch.' }],
  win:    [{ hero: 'bruno', text: 'Das wäre geschafft. Weiter!' }, { hero: 'wren', text: 'Sauber getroffen. Wer ist der Nächste?' },
           { hero: 'fizzwick', text: 'Hab ich das angezündet? Hab ich das angezündet!' }, { hero: 'nyx', text: 'Leise rein, leise raus.' }],
  boss:   [{ hero: 'bruno', text: 'Brockenbauch liegt am Boden. Die Höhlen sind frei!' }],
  ready:  [{ hero: 'bruno', text: 'Aufstellung prüfen, dann los!' }, { hero: 'wren', text: 'Ich hab sie im Blick.' }],
  bossReady: [{ hero: 'bruno', text: 'Da ist er. Denkt an das, was wir über ihn wissen.' }],
  lost:   [{ hero: 'sela', text: 'Wir müssen zurück … das nächste Mal schaffen wir es.' }],
  events: {
    kritzeleien: { hero: 'fizzwick', text: 'Faszinierend! Ein Troll mit … ist das ein Schamane auf seiner Schulter?' },
    goblin: { hero: 'wren', text: 'Dem trau ich nicht weiter, als ich ihn werfen kann.' },
    pilze: { hero: 'sela', text: 'Die riechen heilsam. Glaube ich. Hoffe ich.' },
    schrein: { hero: 'sela', text: 'Ein Ort des Lichts. Hier dürfen wir um Segen bitten.' },
    bruecke: { hero: 'bruno', text: 'Die hält. Bestimmt. Ziemlich sicher.' },
  },
};

// ---------- Schritt 2: Stufen, Erfahrung, Ausrüstung, Verletzung ----------
export const TAC_GROWTH = {
  base: 0.9,             // Stufe 1 hat 90 % der Grundwerte aus TAC_HEROES
  hpPerLevel: 0.09,      // +9 % LP je Stufe
  dmgPerLevel: 0.08,     // +8 % Schaden und Heilung je Stufe
  rankBonus: 0.2,        // Fähigkeits-Rang 2/3: +20 %/+40 % Schaden bzw. Heilung (dazu TAC_RANKS)
  maxRank: 3,
  // Erfahrung bis zur nächsten Stufe (Index = aktuelle Stufe)
  xpNeed: [0, 60, 110, 170, 240, 320, 410, 510, 620, 740],
  // Gold-Kosten fürs Aufsteigen (Index = aktuelle Stufe)
  goldCost: [0, 20, 40, 65, 95, 130, 170, 215, 265, 320],
  areaCap: { 1: 3 },     // über dieser Stufe gibt das Gebiet nur noch wenig Erfahrung
  overCap: 0.25,
  // Erfahrung je geschafftem Raum, für jeden Helden der Gruppe (auch bei späterer Niederlage behalten)
  xp: { fight: 10, elite: 22, boss: 60, chest: 0, rest: 0, event: 4 },
  injuryHours: 4,        // wer am Ende eines Laufs am Boden liegt, ist so lange angeschlagen
  injuryHp: 0.6,         // angeschlagen: startet den Lauf mit diesem Anteil der LP
  healCost: 8,           // sofort heilen: Gold je Heldenstufe
};

export const TAC_ITEMS = {
  slots: {
    waffe:    { name: 'Waffe',   icon: '🗡️' },
    helm:     { name: 'Helm',    icon: '⛑️' },
    ruestung: { name: 'Rüstung', icon: '🦺' },
    amulett:  { name: 'Amulett', icon: '📿' },
  },
  slotOrder: ['waffe', 'helm', 'ruestung', 'amulett'],
  // Waffen passen nur zu einem Helden, der Rest zu allen
  weapons: { bruno: ['Kurzschwert', 'Breitschwert'], wren: ['Jagdbogen', 'Langbogen'], fizzwick: ['Zauberstab', 'Kristallstab'],
    sela: ['Streitkolben', 'Lichtkolben'], nyx: ['Dolche', 'Schattenklingen'] },
  names: { helm: ['Lederkappe', 'Eisenhelm', 'Hörnerhelm'], ruestung: ['Lederwams', 'Kettenhemd', 'Schuppenpanzer'], amulett: ['Glücksbringer', 'Amulett', 'Talisman'] },
  rarities: [
    { name: 'Gewöhnlich',   color: '#8E8A86', mult: 1,   extras: 0, sell: 4 },
    { name: 'Ungewöhnlich', color: '#5E9E4A', mult: 1.4, extras: 0, sell: 8 },
    { name: 'Selten',       color: '#3D7CC9', mult: 1.9, extras: 1, sell: 15 },
    { name: 'Episch',       color: '#8C5BC2', mult: 2.6, extras: 2, sell: 30 },
  ],
  // Hauptwert je Platz (Gebiet 1, Seltenheit „gewöhnlich“)
  main: { waffe: { dmg: 0.06 }, helm: { hp: 3 }, ruestung: { hp: 4, armor: 0.03 }, amulett: { crit: 0.03 } },
  // Zusatzwerte für seltene und epische Teile
  extras: [{ dmg: 0.03 }, { hp: 3 }, { crit: 0.02 }, { armor: 0.02 }],
  tierStep: 0.6,         // spätere Gebiete: +60 % je Gebiet
  // Chancen je Seltenheit (gewöhnlich … episch) und Raumart
  drops: {
    fight: { chance: 0.3, odds: [60, 35, 5, 0] },
    chest: { chance: 0.5, odds: [40, 45, 15, 0] },
    elite: { chance: 1, odds: [0, 0, 80, 20] },  // immer, mindestens selten
    boss:  { chance: 1, odds: [0, 0, 55, 45] },
  },
};

// Was ein Fähigkeits-Rang zusätzlich ändert (überschreibt Werte aus TAC_ACTIONS). Schaden/Heilung steigen immer um rankBonus.
export const TAC_RANKS = {
  schildstoss: { 3: { cd: 1 } },
  eiserner:    { 2: { guard: 0.5 }, 3: { guard: 0.6, turns: 3 } },
  adlerauge:   { 3: { mark: 3 } },
  frostnova:   { 3: { slow: 3 } },
  feuerball:   { 3: { splash: 0.75 } },
  kettenblitz: { 3: { chain: 3 } },
  heillicht:   {},
  segen:       { 2: { buff: 0.4 }, 3: { buff: 0.5, turns: 3 } },
  giftklinge:  { 2: { poison: 4 }, 3: { poison: 5, turns: 4 } },
  rauchbombe:  { 2: { blind: 3 }, 3: { blind: 3, cd: 2 } },
  pfeilregen:  { 3: { cd: 2 } },
  doppelschuss:{ 3: { hits: 3 } },
};

// ---------- Schritt 3: Dorf (Schatztruhe, Taverne mit Missionen/Söldnern, Tempel, Kräuterhütte) ----------
export const TAC_VILLAGE = {
  maxLevel: 5,
  upgradeCost: [0, 80, 200, 400, 700],   // Gold für Stufe n → n+1 (Index = aktuelle Stufe)
  buildings: {
    truhe:    { name: 'Schatztruhe', icon: '🧰', desc: 'Füllt sich mit der Zeit mit Gold, Erfahrung für die Gruppe und Kräutern.' },
    taverne:  { name: 'Taverne', icon: '🍺', desc: 'Missionen für Helden, die nicht in der Gruppe sind, und Söldner anwerben.' },
    tempel:   { name: 'Tempel', icon: '⛪', desc: 'Heilt Angeschlagene. Einmal am Tag kostenlos.' },
    kraeuter: { name: 'Kräuterhütte', icon: '🌿', desc: 'Braut aus Kräutern Vorräte für den Rucksack.' },
  },
  // Schatztruhe: je Stunde, Stufe n: × (1 + step·(n−1)); nach dem ersten Boss-Sieg × bossBonus
  chest: { gold: 10, xp: 8, herbs: 1, step: 0.5, bossBonus: 1.5, capHours: 8, capPerLevel: 2 },
  // Missionen: Ertrag je Stunde (vor Art und Helden-Bonus)
  mission: {
    hours: [1, 4, 8],
    gold: 12, herbs: 2,
    heroBonus: 0.1,                      // +10 % je Heldenstufe über 1 (Söldner: Stufe 1)
    slots: [0, 2, 2, 3, 3, 4],           // gleichzeitige Missionen je Taverne-Stufe
    kinds: {
      kraeuter: { name: 'Kräuter sammeln', icon: '🌿', gold: 0.5, herbs: 2, item: 0 },
      handel:   { name: 'Händler begleiten', icon: '🐴', gold: 1.6, herbs: 0.3, item: 0 },
      jagd:     { name: 'Goblin-Spuren folgen', icon: '🐾', gold: 0.8, herbs: 0.5, item: 0.12 }, // Teil-Chance je Stunde
    },
    places: ['am Flüsterbach', 'im Moorwald', 'an der alten Mühle', 'auf dem Hügelpfad', 'bei den Höhlen', 'am Waldrand'],
  },
  mercs: { cost: 60, max: [0, 1, 2, 3, 4, 5], names: ['Hagen', 'Ida', 'Bertel', 'Runa', 'Matz', 'Elske', 'Torf', 'Wilma'] },
  temple: { injuryCut: 0.5, costCut: 0.15 }, // je Stufe über 1: −0,5 Std. Verletzung, −15 % Heilkosten
  // Kräuterhütte: Rezepte (Kräuter, Gold). Ab Stufe 3 kostet alles 1 Kraut weniger, ab Stufe 5 noch eins.
  recipes: { heiltrank: { herbs: 4, gold: 0 }, verband: { herbs: 2, gold: 0 }, feuertrank: { herbs: 3, gold: 10 } },
  herbCut: [0, 0, 0, 1, 1, 2],
  startStock: { heiltrank: 3, feuertrank: 1, verband: 2 },
  startHerbs: 8,
};
