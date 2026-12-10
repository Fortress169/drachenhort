// Prototyp P1: rundenbasierter Dungeon-Lauf. Alle Werte für Helden, Aktionen, Gegner und Räume stehen hier.
// Plätze: 1 = vorne (zur Mitte), 4 = hinten.

export const TAC = {
  maxLevel: 20,          // Höchststufe (Kapitel 2: Stufe 11–20 ab dem Glutschlund)
  speedRoll: 2,          // Zufall auf Tempo bei der Zugreihenfolge (0..speedRoll)
  crit: 0.08, critMult: 1.5,
  markMult: 1.5,         // Markiertes Ziel nimmt mehr Schaden
  slowSpeed: 3,          // Verlangsamt: so viel weniger Tempo
  shamanShield: 0.7,     // Brockenbauch nimmt so viel weniger Schaden, solange ein Schamane steht
  restHeal: 0.4,         // Rastplatz: Anteil der max. LP
  eliteHp: 1.5, eliteDmg: 1.3,
  enemyDmg: 1.68,       // globaler Regler für Gegnerschaden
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
  theo:     { hp: 40, speed: 3, actions: ['lichthieb', 'schutzschild', 'richtspruch', 'weihe'] },
  linde:    { hp: 28, speed: 4, actions: ['dornen', 'ranken', 'sporen', 'baer'] },
  pip:      { hp: 26, speed: 5, actions: ['spottvers', 'schlaflied', 'kriegslied', 'mutmacher'] },
};
// Eigenheiten: eine Spielregel, die nur dieser Held hat (Werte hier, Wirkung in js/game/tactics.js)
export const TAC_TRAITS = {
  bruno:    { name: 'Wut', icon: '😠', per: 0.08, max: 5,
              text: 'Jeder Treffer, den Bruno einsteckt, macht ihn wütender: +8 % Schaden je Wut (bis 5). Gilt für den ganzen Kampf.' },
  wren:     { name: 'Ruhige Hand', icon: '🍃', crit: 0.25,
              text: 'Wurde Wren seit ihrem letzten Zug nicht getroffen, hat sie +25 % Chance auf kritische Treffer.' },
  fizzwick: { name: 'Elementmischung', icon: '🌀', mult: 1.3,
              text: 'Zaubert Fizzwick ein anderes Element als in seinem letzten Zug, wirkt der Zauber 30 % stärker.' },
  sela:     { name: 'Schutzlicht', icon: '🔆', max: 12,
              text: 'Heilung über die vollen LP hinaus wird zu einem Lichtschild, der Schaden auffängt (bis 12).' },
  nyx:      { name: 'Schattenpunkte', icon: '🌑', max: 3, per: 0.4, gain: ['stich', 'giftklinge'], spend: 'schattenschritt',
              text: 'Dolchstich und Giftklinge geben je einen Schattenpunkt (bis 3). Schattenschritt verbraucht alle: +40 % Schaden je Punkt.' },
  theo:     { name: 'Vergeltung', icon: '⚖️', dmg: [3, 5],
              text: 'Wird ein Held unter Theos Lichtschild angegriffen, schlägt Theo sofort mit Licht zurück.' },
  linde:    { name: 'Bärengestalt', icon: '🐻',
              text: 'Linde kann sich für 2 Runden in einen Bären verwandeln: dann hat sie andere, kräftige Aktionen und viel mehr Ausdauer.' },
  pip:      { name: 'Melodie', icon: '🎵', max: 3, songs: ['spottvers', 'schlaflied', 'mutmacher'],
              text: 'Jeder Zug von Pip baut die Melodie auf (bis 3). Bei voller Melodie wirkt sein nächster Spottvers, sein Schlaflied oder Mutmacher auf alle!' },
};
export const TAC_ROSTER = ['bruno', 'nyx', 'wren', 'fizzwick', 'sela', 'theo', 'linde', 'pip'];
export const TAC_BASE_HEROES = ['bruno', 'nyx', 'wren', 'fizzwick', 'sela'];
// Anwerben in der Taverne: nach dem Boss von Gebiet `boss`, ab Taverne-Stufe `taverne`, für Gold. Startet auf Stufe `level`.
export const TAC_RECRUIT = {
  theo:  { boss: 1, taverne: 2, gold: 100, level: 3, line: 'Ich hab gehört, ihr habt den Brockenbauch verjagt. Braucht ihr noch ein Schild?' },
  linde: { boss: 2, taverne: 3, gold: 220, level: 5, line: 'Die Toten ruhen wieder. Der Wald hat mich geschickt, euch zu helfen.' },
  pip:   { boss: 3, taverne: 4, gold: 380, level: 6, line: 'Ein Lied über den Sieg über Grimmzahn? Nur, wenn ich mitkommen darf!' },
};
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
  // Meisterfähigkeiten (kommen mit der Entwicklung, TAC_EVOLVE; höchstens Rang 3)
  schildwall:  { name: 'Schildwall', icon: '🏰', from: ALL, target: 'allies', guard: 0.3, turns: 2, cd: 4, master: true, maxRank: 3,
                 desc: 'Meisterfähigkeit: 2 Runden lang nimmt die ganze Gruppe 30 % weniger Schaden.' },
  sturmpfeil:  { name: 'Sturmpfeil', icon: '🌪️', from: [2, 3, 4], target: 'enemies', reach: ALL, dmg: [5, 7], pierce: true, cd: 3, master: true, maxRank: 3,
                 desc: 'Meisterfähigkeit: Ein Pfeil fegt durch alle Gegner. Geht durch jeden Panzer.' },
  meteor:      { name: 'Meteor', icon: '☄️', from: [3, 4], target: 'enemies', reach: ALL, dmg: [8, 11], element: 'feuer', cd: 4, master: true, maxRank: 3,
                 desc: 'Meisterfähigkeit: Ein Feuerbrocken trifft alle Gegner mit vollem Schaden.' },
  sonnenwunder:{ name: 'Sonnenwunder', icon: '🌞', from: ALL, target: 'allies', heal: [7, 10], purify: true, raise: true, cd: 4, master: true, maxRank: 3,
                 desc: 'Meisterfähigkeit: Heilt alle Verbündeten, entfernt Gift und weckt Gefallene auf.' },
  // Nyx
  stich:       { name: 'Dolchstich', icon: '🗡️', from: [1, 2, 3], target: 'enemy', reach: [1, 2, 3], dmg: [5, 7], element: 'schatten',
                 desc: 'Schneller Stich mit Schatten. Stark gegen Humanoide.' },
  giftklinge:  { name: 'Giftklinge', icon: '🧪', from: [1, 2, 3], target: 'enemy', reach: [1, 2, 3], dmg: [2, 3], poison: 3, turns: 3, cd: 2,
                 desc: 'Vergiftet das Ziel: 3 Runden lang 3 Schaden am Rundenende. Gift wirkt auch durch Panzer.' },
  schattenschritt: { name: 'Schattenschritt', icon: '🌑', from: [2, 3, 4], target: 'enemy', reach: [3, 4], dmg: [6, 8], element: 'schatten', sureCrit: true, cd: 2,
                 desc: 'Taucht hinter die Reihe und trifft garantiert kritisch. Nur Platz 3–4 der Gegner.' },
  rauchbombe:  { name: 'Rauchbombe', icon: '💨', from: ALL, target: 'enemies', reach: ALL, blind: 2, cd: 3,
                 desc: 'Alle Gegner machen 2 Runden lang 30 % weniger Schaden.' },
  // Theo
  lichthieb:   { name: 'Lichthieb', icon: '🔨', from: [1, 2], target: 'enemy', reach: [1, 2], dmg: [6, 9], element: 'licht',
                 desc: 'Hammerschlag mit Licht gegen die vorderen Gegner. Stark gegen Untote.' },
  schutzschild:{ name: 'Lichtschild', icon: '🛡️', from: ALL, target: 'ally', guard: 0.5, turns: 2, cd: 3,
                 desc: 'Ein Verbündeter (oder Theo selbst) nimmt 2 Runden lang 50 % weniger Schaden.' },
  richtspruch: { name: 'Richtspruch', icon: '⚖️', from: [1, 2], target: 'enemy', reach: [1, 2, 3], dmg: [9, 12], element: 'licht', cd: 2, pierce: true,
                 desc: 'Heiliges Urteil bis Platz 3. Geht durch jeden Panzer.' },
  weihe:       { name: 'Weihe', icon: '🕯️', from: ALL, target: 'allies', heal: [3, 5], cd: 3,
                 desc: 'Heilt alle stehenden Verbündeten ein wenig.' },
  // Linde
  dornen:      { name: 'Dornenpeitsche', icon: '🌹', from: [2, 3, 4], target: 'enemy', reach: ALL, dmg: [5, 8],
                 desc: 'Eine Dornenranke schnellt zu jedem Platz.' },
  ranken:      { name: 'Ranken', icon: '🌿', from: [2, 3, 4], target: 'enemies', reach: [1, 2], dmg: [3, 5], slow: 2, cd: 2,
                 desc: 'Ranken halten die Gegner auf Platz 1 und 2 fest: 2 Runden verlangsamt.' },
  sporen:      { name: 'Giftsporen', icon: '🍄', from: [2, 3, 4], target: 'enemy', reach: ALL, dmg: [2, 3], poison: 4, turns: 3, cd: 2,
                 desc: 'Vergiftet ein Ziel: 3 Runden lang 4 Schaden am Rundenende. Wirkt durch Panzer.' },
  kraeuter:    { name: 'Heilkräuter', icon: '🌱', from: ALL, target: 'ally', heal: [7, 9], purify: true,
                 desc: 'Heilt einen Verbündeten und entfernt Gift. Weckt auch Gefallene auf.' },
  // Pip
  spottvers:   { name: 'Spottvers', icon: '🎭', from: [2, 3, 4], target: 'enemy', reach: ALL, dmg: [4, 6], mark: 2, cd: 2,
                 desc: 'Ein frecher Reim: Das Ziel nimmt 2 Runden lang 50 % mehr Schaden.' },
  schlaflied:  { name: 'Schlaflied', icon: '💤', from: [2, 3, 4], target: 'enemy', reach: ALL, dmg: [1, 2], stun: 1, cd: 3,
                 desc: 'Lullt einen beliebigen Gegner ein: Er setzt seinen nächsten Zug aus. Unterbricht Ausholen.' },
  kriegslied:  { name: 'Kriegslied', icon: '🥁', from: ALL, target: 'allies', buff: 0.25, turns: 2, cd: 3,
                 desc: 'Alle Verbündeten machen 2 Runden lang 25 % mehr Schaden.' },
  baer:        { name: 'Bärengestalt', icon: '🐻', from: ALL, target: 'self', bear: 3, cd: 4,
                 desc: 'Linde wird für 2 Runden zum Bären: kräftige Prankenhiebe, Brüllen, und sie nimmt 30 % weniger Schaden.' },
  prankenhieb: { name: 'Prankenhieb', icon: '🐾', from: ALL, target: 'enemy', reach: [1, 2], dmg: [8, 11], pierce: true,
                 desc: 'Der Bär schlägt kräftig zu – von jedem Platz aus, gegen die vorderen Gegner. Geht durch Panzer.' },
  bruellen:    { name: 'Bärengebrüll', icon: '🐻', from: ALL, target: 'enemies', reach: ALL, dmg: [2, 3], blind: 1, taunt: 1,
                 desc: 'Alle Gegner sind 1 Runde eingeschüchtert (−30 % Schaden), und der Bär zieht die Angriffe auf sich.' },
  mutmacher:   { name: 'Mutmacher', icon: '🎶', from: ALL, target: 'ally', heal: [5, 7], purify: true,
                 desc: 'Ein Lied, das Mut macht: heilt etwas und vertreibt Gift.' },
  // für alle
  tauschen:    { name: 'Tauschen', icon: '⇄', from: ALL, target: 'swap',
                 desc: 'Mit einem Nachbarn den Platz tauschen. Kostet den Zug.' },
  passen:      { name: 'Abwarten', icon: '⏭', from: ALL, target: 'self',
                 desc: 'Nichts tun und den Zug beenden.' },
};

// Kombos: Ein Held bereitet vor (Zustand am Gegner), ein anderer nutzt es aus.
// by = wer auslöst, actions = nur diese Aktionen (sonst alle mit Schaden), needs = Zustand am Ziel, from = wer vorbereitet.
// mult = Schaden ×, sureCrit = sicher kritisch, breakArmor = Panzer brechen, burst = Gift wirkt sofort ganz, fullSplash = Nachbarn voll
export const TAC_COMBOS = {
  hinterhalt:    { name: 'Hinterhalt', icon: '🗡️', by: 'nyx', needs: 'stun', from: ['bruno', 'pip'], mult: 2,
                   text: 'Nyx trifft betäubte Gegner doppelt. Betäuben: Bruno (Schildstoß) oder Pip (Schlaflied).' },
  zielfeuer:     { name: 'Zielfeuer', icon: '🎯', by: 'fizzwick', actions: ['feuerball'], needs: 'mark', from: ['wren', 'pip'], mult: 1.25, fullSplash: true,
                   text: 'Feuerball auf ein markiertes Ziel: +25 %, und die Nachbarn bekommen den vollen Schaden. Markieren: Wren (Adlerauge) oder Pip (Spottvers).' },
  zerschmettern: { name: 'Zerschmettern', icon: '💥', by: 'bruno', needs: 'slow', from: ['fizzwick', 'linde'], mult: 1.5, breakArmor: true,
                   text: 'Bruno trifft verlangsamte Gegner mit +50 % und bricht ihren Panzer. Verlangsamen: Fizzwick (Frostnova) oder Linde (Ranken).' },
  giftbrand:     { name: 'Giftbrand', icon: '☀️', by: 'sela', actions: ['laeuterung', 'kolben'], needs: 'poison', from: ['nyx', 'linde'], burst: true,
                   text: 'Selas Licht lässt Gift sofort ganz wirken (alle restlichen Runden auf einmal). Vergiften: Nyx (Giftklinge) oder Linde (Giftsporen).' },
  imrauch:       { name: 'Aus dem Rauch', icon: '💨', by: 'wren', needs: 'blind', from: ['nyx'], sureCrit: true,
                   text: 'Wren trifft geblendete Gegner immer kritisch. Nyx blendet mit der Rauchbombe.' },
  urteil:        { name: 'Gottesurteil', icon: '⚖️', by: 'theo', actions: ['richtspruch'], needs: 'mark', from: ['wren', 'pip'], mult: 1.6,
                   text: 'Theos Richtspruch auf ein markiertes Ziel: +60 %. Markieren: Wren (Adlerauge) oder Pip (Spottvers).' },
  dornengrab:    { name: 'Dornengrab', icon: '🌹', by: 'linde', actions: ['dornen'], needs: 'stun', from: ['bruno', 'pip'], mult: 1.75,
                   text: 'Lindes Dornen umschlingen betäubte Gegner: +75 %. Betäuben: Bruno (Schildstoß) oder Pip (Schlaflied).' },
  fluchtlied:    { name: 'Zugabe!', icon: '🎭', by: 'pip', actions: ['spottvers'], needs: 'poison', from: ['nyx', 'linde'], sureCrit: true,
                   text: 'Pips Spottvers trifft vergiftete Gegner immer kritisch. Vergiften: Nyx oder Linde.' },
};
// Duos: stehen diese zwei Helden direkt nebeneinander, bekommen sie einen Bonus.
// dmg/crit/heal = mehr Schaden/Krit/Heilung, armor = weniger erlittener Schaden
export const TAC_DUOS = [
  { id: 'schildsegen', a: 'bruno', b: 'sela', name: 'Schild & Segen', icon: '🛡️', bonus: { bruno: { armor: 0.06 }, sela: { heal: 0.15 } },
    text: 'Bruno nimmt 6 % weniger Schaden, Sela heilt 15 % mehr.' },
  { id: 'deckung', a: 'bruno', b: 'wren', name: 'Deckung', icon: '🏹', bonus: { wren: { armor: 0.08 }, bruno: { dmg: 0.04 } },
    text: 'Wren nimmt 8 % weniger Schaden, Bruno macht 4 % mehr.' },
  { id: 'vorhut', a: 'bruno', b: 'nyx', name: 'Vorhut', icon: '⚔️', bonus: { bruno: { dmg: 0.05 }, nyx: { dmg: 0.06 } },
    text: 'Bruno +5 %, Nyx +6 % Schaden.' },
  { id: 'jaegerinnen', a: 'wren', b: 'nyx', name: 'Jägerinnen', icon: '🐾', bonus: { wren: { crit: 0.06 }, nyx: { crit: 0.06 } },
    text: 'Beide +6 % Chance auf kritische Treffer.' },
  { id: 'fernfeuer', a: 'wren', b: 'fizzwick', name: 'Fernfeuer', icon: '🔥', bonus: { wren: { dmg: 0.05 }, fizzwick: { dmg: 0.05 } },
    text: 'Beide machen 5 % mehr Schaden.' },
  { id: 'lichtflamme', a: 'fizzwick', b: 'sela', name: 'Licht & Flamme', icon: '✨', bonus: { fizzwick: { dmg: 0.05 }, sela: { heal: 0.1, dmg: 0.05 } },
    text: 'Fizzwick +5 % Schaden, Sela +10 % Heilung und +5 % Schaden.' },
  { id: 'eisenwall', a: 'bruno', b: 'theo', name: 'Eisenwall', icon: '🧱', bonus: { bruno: { armor: 0.05 }, theo: { armor: 0.05 } },
    text: 'Beide nehmen 5 % weniger Schaden.' },
  { id: 'heiligeklinge', a: 'theo', b: 'sela', name: 'Heilige Klinge', icon: '☀️', bonus: { theo: { dmg: 0.06 }, sela: { heal: 0.1 } },
    text: 'Theo +6 % Schaden, Sela heilt 10 % mehr.' },
  { id: 'heldenlied', a: 'theo', b: 'pip', name: 'Heldenlied', icon: '🎺', bonus: { theo: { armor: 0.06 }, pip: { dmg: 0.05 } },
    text: 'Theo nimmt 6 % weniger Schaden, Pip macht 5 % mehr.' },
  { id: 'waldlaeufer', a: 'wren', b: 'linde', name: 'Waldläuferinnen', icon: '🍃', bonus: { wren: { crit: 0.05 }, linde: { crit: 0.05 } },
    text: 'Beide +5 % Chance auf kritische Treffer.' },
  { id: 'giftgarten', a: 'nyx', b: 'linde', name: 'Giftgarten', icon: '🍄', bonus: { nyx: { dmg: 0.05 }, linde: { dmg: 0.05 } },
    text: 'Beide machen 5 % mehr Schaden.' },
  { id: 'kreislauf', a: 'linde', b: 'sela', name: 'Kreislauf', icon: '🌱', bonus: { linde: { armor: 0.06 }, sela: { heal: 0.12 } },
    text: 'Linde nimmt 6 % weniger Schaden, Sela heilt 12 % mehr.' },
  { id: 'buehnenzauber', a: 'fizzwick', b: 'pip', name: 'Bühnenzauber', icon: '🎆', bonus: { fizzwick: { dmg: 0.06 }, pip: { dmg: 0.04 } },
    text: 'Fizzwick +6 %, Pip +4 % Schaden.' },
];

// Vorräte (zählen als Aktion des Helden, der am Zug ist)
export const TAC_SUPPLIES = {
  heiltrank:  { name: 'Heiltrank', icon: '🧪', target: 'ally', heal: [12, 15], desc: 'Heilt einen Verbündeten, weckt auch Gefallene auf.' },
  feuertrank: { name: 'Feuertrank', icon: '💥', target: 'enemy', reach: ALL, dmg: [8, 11], element: 'feuer', desc: 'Feuer-Wurf auf einen beliebigen Gegner.' },
  frosttrank: { name: 'Frosttrank', icon: '🧊', target: 'enemy', reach: ALL, dmg: [8, 11], element: 'eis', desc: 'Eis-Wurf auf einen beliebigen Gegner. Stark gegen Feuerwesen.' },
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

  // ---------- Nebelfriedhof (Untote: Feuer und Licht stark; Irrlichter sind Geister: Waffen nur halb) ----------
  // reassemble: setzt sich einmal mit diesem LP-Anteil wieder zusammen – außer Feuer oder Licht hat es erledigt
  klapperskelett: { hp: 20, speed: 3, reassemble: 0.5, moves: [
    { id: 'knochenhieb', name: 'Knochenhieb', icon: '🦴', reach: [1, 2], dmg: [6, 8], weight: 3 },
    { id: 'schaedelwurf', name: 'Schädelwurf', icon: '💀', reach: [2, 3], dmg: [4, 6], weight: 1 } ] },
  skelettBogner: { hp: 13, speed: 5, moves: [
    { id: 'knochenpfeil', name: 'Knochenpfeil', icon: '🏹', reach: [3, 4], dmg: [6, 8], weight: 3 },
    { id: 'bogenstoss', name: 'Bogenstoß', icon: '🦴', reach: [1, 2], dmg: [3, 4], weight: 1 } ] },
  irrlicht: { hp: 14, speed: 6, moves: [
    { id: 'spukhauch', name: 'Spukhauch', icon: '👻', reach: [1, 2, 3, 4], dmg: [4, 6], slow: 1, weight: 2 },
    { id: 'flackern', name: 'Flackerlicht', icon: '✨', reach: [1, 2, 3, 4], dmg: [3, 4], weight: 1 } ] },
  grabwichtel: { hp: 11, speed: 7, dodge: 0.2, moves: [
    { id: 'kratzen', name: 'Kratzen', icon: '🪦', reach: [1, 2, 3], dmg: [4, 6], weight: 2 },
    { id: 'erdklumpen', name: 'Erdklumpen', icon: '🟤', reach: [3, 4], dmg: [4, 5], weight: 1 } ] },
  rasselbein: { hp: 150, speed: 3, boss: true, rage: true, moves: [
    { id: 'zepter', name: 'Knochenzepter', icon: '⚔️', reach: [1, 2], dmg: [9, 12], weight: 3 },
    { id: 'stundenglas', name: 'Dreht das Stundenglas …', icon: '⏳', charge: 'knochensturm', weight: 3, every: 4 },
    { id: 'rufen', name: 'Ruft ein Skelett', icon: '📣', summon: 'klapperskelett', weight: 6, maxCount: { klapperskelett: 2 }, cooldown: 3 } ],
    special: { knochensturm: { id: 'knochensturm', name: 'Knochensturm!', icon: '🌪️', reach: [1, 2, 3, 4], all: true, dmg: [5, 7], unstoppable: true } } },

  // ---------- Ork-Steppe (gepanzerte Orks: Blitz, Gift und Betäuben helfen) ----------
  orkRaufbold: { hp: 24, speed: 3, armor: 0.35, moves: [
    { id: 'axthieb', name: 'Axthieb', icon: '🪓', reach: [1, 2], dmg: [7, 9], weight: 3 },
    { id: 'kopfnuss', name: 'Kopfnuss', icon: '💢', reach: [1], dmg: [9, 11], weight: 1 } ] },
  wargReiter: { hp: 16, speed: 7, moves: [
    { id: 'ueberrennen', name: 'Überrennen', icon: '🐺', reach: [3, 4], dmg: [5, 7], weight: 2 },
    { id: 'wargbiss', name: 'Wargbiss', icon: '🦷', reach: [1, 2], dmg: [5, 7], weight: 2 } ] },
  orkSchamane: { hp: 15, speed: 3, moves: [
    { id: 'heilung', name: 'Heilzauber', icon: '✚', heal: [10, 13], weight: 3, needsHurt: 0.75 },
    { id: 'trommel', name: 'Kriegstrommel', icon: '🥁', rally: 0.3, turns: 2, weight: 2, cooldown: 3 },
    { id: 'ahnenblitz', name: 'Ahnenblitz', icon: '⚡', reach: [2, 3, 4], dmg: [5, 7], weight: 1 } ] },
  // horde: +Schaden je anderem Gegner, der noch steht
  grimmzahn: { hp: 190, speed: 4, boss: true, rage: true, armor: 0.3, horde: 0.1, moves: [
    { id: 'kriegsaxt', name: 'Kriegsaxt', icon: '🪓', reach: [1, 2], dmg: [10, 13], weight: 3 },
    { id: 'kriegshorn', name: 'Bläst ins Kriegshorn', icon: '📯', summon: 'orkRaufbold', weight: 6, maxCount: { orkRaufbold: 2 }, cooldown: 2 },
    { id: 'schlachtruf', name: 'Schlachtruf', icon: '📣', rally: 0.25, turns: 2, weight: 2, cooldown: 4 } ] },

  // ---------- Frostgipfel (Frostwesen: Feuer stark, Eis schwach; Frostgeister sind Geister: Waffen nur halb) ----------
  eiskobold: { hp: 17, speed: 5, moves: [
    { id: 'eiszapfen', name: 'Eiszapfen', icon: '🧊', reach: [3, 4], dmg: [6, 8], weight: 2 },
    { id: 'frostbiss', name: 'Frostbiss', icon: '❄️', reach: [1, 2], dmg: [5, 7], slow: 1, weight: 2 } ] },
  // Rudel: +10 % Schaden je anderem Gegner, der noch steht
  frostwolf: { hp: 16, speed: 8, dodge: 0.15, horde: 0.1, moves: [
    { id: 'rudelbiss', name: 'Rudelbiss', icon: '🐺', reach: [1, 2, 3], dmg: [6, 8], weight: 1 } ] },
  yeti: { hp: 36, speed: 1, moves: [
    { id: 'pranke', name: 'Pranke', icon: '🐾', reach: [1, 2], dmg: [8, 11], weight: 3 },
    { id: 'schneeball', name: 'Hebt einen Schneeball …', icon: '⏳', charge: 'lawinenwurf', weight: 2, every: 3 } ],
    special: { lawinenwurf: { id: 'lawinenwurf', name: 'Lawinenwurf!', icon: '☃️', reach: [1, 2], all: true, dmg: [11, 14] } } },
  frostgeist: { hp: 14, speed: 6, moves: [
    { id: 'frosthauch', name: 'Frosthauch', icon: '🌬️', reach: [1, 2, 3, 4], dmg: [3, 5], slow: 2, weight: 2 },
    { id: 'eisblick', name: 'Eisblick', icon: '👁️', reach: [2, 3, 4], dmg: [6, 8], weight: 1 } ] },
  // iceArmor: schluckt Schaden, nur Feuer geht hindurch und schmilzt ihn ein paar Runden lang
  glitzerkralle: { hp: 265, speed: 3, boss: true, rage: true, iceArmor: 0.5, moves: [
    { id: 'krallen', name: 'Kristallkrallen', icon: '⚔️', reach: [1, 2], dmg: [12, 15], weight: 3 },
    { id: 'luftholen', name: 'Holt tief Luft …', icon: '⏳', charge: 'frostatem', weight: 3, every: 3 },
    { id: 'kristallruf', name: 'Lässt Eiskristalle klirren', icon: '💎', summon: 'eiskobold', weight: 5, maxCount: { eiskobold: 2 }, cooldown: 3 } ],
    special: { frostatem: { id: 'frostatem', name: 'Frostatem!', icon: '🌨️', reach: [1, 2, 3, 4], all: true, dmg: [7, 9], slow: 2 } } },

  // ---------- Glutschlund (Feuerwesen: Eis stark, Feuer schwach; Aschegeister sind Geister: Waffen nur halb) ----------
  glutsalamander: { hp: 20, speed: 6, moves: [
    { id: 'glutbiss', name: 'Glutbiss', icon: '🦎', reach: [1, 2], dmg: [7, 9], weight: 3 },
    { id: 'funkenspucke', name: 'Funkenspucke', icon: '✨', reach: [2, 3], dmg: [5, 7], weight: 1 } ] },
  feuerkobold: { hp: 15, speed: 6, moves: [
    { id: 'feuerwurf', name: 'Feuerwurf', icon: '🔥', reach: [2, 3, 4], dmg: [7, 9], weight: 2 },
    { id: 'funkenregen', name: 'Funkenregen', icon: '🎇', reach: [1, 2, 3, 4], all: true, dmg: [3, 4], weight: 1, cooldown: 2 } ] },
  lavagolem: { hp: 38, speed: 1, armor: 0.5, moves: [
    { id: 'magmafaust', name: 'Magmafaust', icon: '👊', reach: [1, 2], dmg: [9, 12], weight: 3 },
    { id: 'aufgluehen', name: 'Glüht auf …', icon: '⏳', charge: 'lavaschwall', weight: 2, every: 3 } ],
    special: { lavaschwall: { id: 'lavaschwall', name: 'Lavaschwall!', icon: '🌋', reach: [1, 2], all: true, dmg: [13, 16] } } },
  aschegeist: { hp: 15, speed: 7, dodge: 0.15, moves: [
    { id: 'aschewolke', name: 'Aschewolke', icon: '🌫️', reach: [1, 2, 3, 4], dmg: [4, 6], slow: 1, weight: 2 },
    { id: 'glutblick', name: 'Glutblick', icon: '👁️', reach: [2, 3, 4], dmg: [6, 8], weight: 1 } ] },
  // heat: wird jede eigene Runde heißer (+12 % Schaden je Stufe). Eis oder Betäuben kühlen ihn wieder ab.
  glutmaul: { hp: 300, speed: 3, boss: true, rage: true, armor: 0.25, heat: 0.12, heatMax: 6, moves: [
    { id: 'lavafaust', name: 'Lavafaust', icon: '⚔️', reach: [1, 2], dmg: [12, 15], weight: 3 },
    { id: 'schoepfen', name: 'Schöpft Lava …', icon: '⏳', charge: 'ausbruch', weight: 3, every: 4 },
    { id: 'ruft', name: 'Ruft Salamander', icon: '🦎', summon: 'glutsalamander', weight: 5, maxCount: { glutsalamander: 2 }, cooldown: 3 } ],
    special: { ausbruch: { id: 'ausbruch', name: 'Vulkanausbruch!', icon: '🌋', reach: [1, 2, 3, 4], all: true, dmg: [9, 11] } } },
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

// Gebiete als Läufe. scale = Stärke der Gegner, reward = Gold-Faktor, xp = Erfahrungs-Faktor, Beute-Stufe = Gebiet − 1.
// events: welche Ereignisse unterwegs vorkommen. Die übrigen Regeln (Bahnen, Raum-Gewichte …) stehen in TAC_RUN.
export const TAC_AREAS = {
  1: { name: 'Goblin-Höhlen', short: 'die Höhlen', level: '1–3', scale: { hp: 1, dmg: 1 }, reward: 1, xp: 1,
    entry: TAC_RUN.entry, fights: TAC_RUN.fights, elites: TAC_RUN.elites, boss: TAC_RUN.boss, names: TAC_RUN.names,
    events: ['kritzeleien', 'goblin', 'pilze', 'schrein', 'bruecke'],
    won: 'Brockenbauch ist besiegt, die Goblin-Höhlen sind frei.' },
  2: { name: 'Nebelfriedhof', short: 'den Friedhof', level: '3–5', scale: { hp: 1.25, dmg: 1.15 }, reward: 1.5, xp: 1.8,
    entry: ['klapperskelett', 'klapperskelett', 'irrlicht'],
    fights: [
      ['klapperskelett', 'klapperskelett', 'skelettBogner'],
      ['klapperskelett', 'irrlicht', 'skelettBogner'],
      ['grabwichtel', 'klapperskelett', 'irrlicht'],
      ['irrlicht', 'irrlicht', 'skelettBogner'],
      ['klapperskelett', 'grabwichtel', 'grabwichtel'],
      ['klapperskelett', 'grabwichtel', 'skelettBogner'],
    ],
    elites: [
      { enemies: ['klapperskelett', 'klapperskelett', 'skelettBogner', 'irrlicht'], elite: 0 },
      { enemies: ['grabwichtel', 'irrlicht', 'skelettBogner', 'skelettBogner'], elite: 1 },
      { enemies: ['klapperskelett', 'irrlicht', 'irrlicht', 'skelettBogner'], elite: 0 },
    ],
    boss: ['rasselbein', 'klapperskelett', 'skelettBogner'],
    names: { fight: ['Moosige Gräber', 'Knochenacker', 'Verfallene Kapelle', 'Nebelpfad', 'Alte Gruft'], elite: ['Mausoleum', 'Glockenturm', 'Beinhaus'],
             chest: ['Vergessenes Grab', 'Opferstock'], rest: ['Laternenschein', 'Stille Kapelle'], event: ['Flüsternder Stein', 'Nebelbank'], boss: ['Rasselbeins Thron'] },
    events: ['grabstein', 'gruft', 'nebel', 'schrein', 'bruecke'],
    won: 'Rasselbein ist besiegt, der Nebel über dem Friedhof lichtet sich.' },
  3: { name: 'Ork-Steppe', short: 'die Steppe', level: '5–7', scale: { hp: 1.5, dmg: 1.38 }, reward: 2.1, xp: 3,
    entry: ['orkRaufbold', 'wargReiter', 'wargReiter'],
    fights: [
      ['orkRaufbold', 'orkRaufbold', 'wargReiter'],
      ['orkRaufbold', 'wargReiter', 'orkSchamane'],
      ['steingolem', 'orkRaufbold', 'wargReiter'],
      ['wargReiter', 'wargReiter', 'orkSchamane'],
      ['orkRaufbold', 'steingolem', 'orkSchamane'],
      ['orkRaufbold', 'orkRaufbold', 'orkSchamane'],
    ],
    elites: [
      { enemies: ['orkRaufbold', 'orkRaufbold', 'wargReiter', 'orkSchamane'], elite: 0 },
      { enemies: ['steingolem', 'orkRaufbold', 'wargReiter', 'orkSchamane'], elite: 0 },
      { enemies: ['orkRaufbold', 'wargReiter', 'wargReiter', 'orkSchamane'], elite: 3 },
    ],
    boss: ['grimmzahn', 'orkRaufbold', 'orkSchamane'],
    names: { fight: ['Staubige Ebene', 'Wargpfad', 'Felsenring', 'Verlassenes Lager', 'Dornensenke'], elite: ['Kriegslager', 'Totempfahl', 'Golemfelsen'],
             chest: ['Ork-Beutekiste', 'Händlerkarren'], rest: ['Wasserloch', 'Windschatten'], event: ['Rauchzeichen', 'Seltsamer Ort'], boss: ['Grimmzahns Zelt'] },
    events: ['orklager', 'wasserloch', 'sturm', 'schrein', 'bruecke'],
    won: 'Grimmzahn ist besiegt, seine Horde zerstreut sich in alle Winde.' },
  4: { name: 'Frostgipfel', short: 'den Gipfel', level: '7–10', scale: { hp: 1.85, dmg: 1.78 }, reward: 2.8, xp: 4.5,
    entry: ['eiskobold', 'eiskobold', 'frostwolf'],
    fights: [
      ['frostwolf', 'frostwolf', 'eiskobold'],
      ['yeti', 'eiskobold', 'frostgeist'],
      ['eiskobold', 'frostwolf', 'frostgeist'],
      ['frostwolf', 'frostwolf', 'frostwolf'],
      ['yeti', 'frostwolf', 'eiskobold'],
      ['eiskobold', 'frostgeist', 'frostgeist'],
    ],
    elites: [
      { enemies: ['yeti', 'frostwolf', 'frostwolf', 'eiskobold'], elite: 0 },
      { enemies: ['frostwolf', 'frostwolf', 'frostwolf', 'frostgeist'], elite: 3 },
      { enemies: ['yeti', 'eiskobold', 'frostgeist', 'frostgeist'], elite: 0 },
    ],
    boss: ['glitzerkralle', 'eiskobold', 'frostgeist'],
    names: { fight: ['Verschneiter Pass', 'Eisfeld', 'Gletscherzunge', 'Wolfsschlucht', 'Kristallhang'], elite: ['Yeti-Höhle', 'Rudelplatz', 'Eiswand'],
             chest: ['Eingefrorene Kiste', 'Verlassenes Bergcamp'], rest: ['Warme Quelle', 'Windstille Hütte'], event: ['Glitzern im Schnee', 'Steiler Grat'], boss: ['Glitzerkralles Hort'] },
    events: ['eisgrotte', 'quelle', 'spalte', 'schrein', 'bruecke'],
    won: 'Glitzerkralle ist besiegt! Der Hort glitzert – und der Gipfel gehört euch.' },
  5: { name: 'Glutschlund', short: 'den Schlund', level: '12–20', scale: { hp: 5, dmg: 4.6 }, reward: 3.6, xp: 6,
    entry: ['glutsalamander', 'glutsalamander', 'feuerkobold'],
    fights: [
      ['glutsalamander', 'glutsalamander', 'feuerkobold'],
      ['lavagolem', 'glutsalamander', 'aschegeist'],
      ['glutsalamander', 'aschegeist', 'feuerkobold'],
      ['lavagolem', 'feuerkobold', 'feuerkobold'],
      ['glutsalamander', 'glutsalamander', 'aschegeist'],
      ['aschegeist', 'aschegeist', 'feuerkobold'],
    ],
    elites: [
      { enemies: ['lavagolem', 'glutsalamander', 'feuerkobold', 'feuerkobold'], elite: 0 },
      { enemies: ['glutsalamander', 'glutsalamander', 'aschegeist', 'feuerkobold'], elite: 1 },
      { enemies: ['lavagolem', 'aschegeist', 'aschegeist', 'feuerkobold'], elite: 0 },
    ],
    boss: ['glutmaul', 'glutsalamander', 'feuerkobold'],
    names: { fight: ['Aschefeld', 'Lavarinne', 'Schwefelgrube', 'Glühende Halle', 'Schlackenhang'], elite: ['Golemschmiede', 'Koboldnest', 'Feuerkessel'],
             chest: ['Verkohlte Truhe', 'Zwergenkiste'], rest: ['Kühle Höhle', 'Erkaltete Lava'], event: ['Rauchsäule', 'Seltsames Glühen'], boss: ['Glutmauls Kessel'] },
    events: ['lavafluss', 'esse', 'aschenregen', 'schrein', 'bruecke'],
    material: 'glutschuppe',
    won: 'Glutmaul ist besiegt! Der Vulkan grollt nur noch leise.' },
};
export const TAC_MAX_AREA = 5;
// Entwicklungs-Materialien: selten vom Boss eines Gebiets (der Erstsieg gibt sicher eins)
export const TAC_MATERIALS = {
  glutschuppe: { name: 'Glutschuppe', icon: '🔶', chance: 0.35,
    text: 'Eine glühende Schuppe von Glutmaul. Mit 2 davon entwickeln sich Bruno, Wren, Fizzwick und Sela zur Form 2 (Heldenseite).' },
};
// Kapitel 2: Entwicklung in 3 Formen. Danach wieder Stufe 1 (Ränge zurück), aber mit stärkeren Grundwerten
// (Form 2 auf Stufe 1 ≈ Form 1 auf Stufe 7) und einer Meisterfähigkeit. Form 3 kommt mit einem späteren Gebiet.
export const TAC_EVOLVE = {
  forms: {
    2: { name: 'Form 2', hp: 1.5, dmg: 1.45, cost: { level: 20, material: 'glutschuppe', count: 2, gold: 1500 } },
  },
  heroes: {
    bruno:    { 2: { title: 'der Wächter', master: 'schildwall' } },
    wren:     { 2: { title: 'die Sturmjägerin', master: 'sturmpfeil' } },
    fizzwick: { 2: { title: 'der Erzmagier', master: 'meteor' } },
    sela:     { 2: { title: 'die Sonnenhüterin', master: 'sonnenwunder' } },
  },
};
// Fähigkeiten eines Helden in seiner Form (Grundfähigkeiten + Meisterfähigkeiten bis zu dieser Form)
export function heroActionIds(id, form = 1) {
  const out = [...TAC_HEROES[id].actions], ev = TAC_EVOLVE.heroes[id] || {};
  for (let f = 2; f <= form; f++) if (ev[f]?.master) out.push(ev[f].master);
  return out;
}
export const formMult = (form = 1) => TAC_EVOLVE.forms[form] || { hp: 1, dmg: 1 };

// Erster Sieg über einen Gebiets-Boss: einmaliger Bonus (Gold × Gebiets-Belohnung, sicheres Teil dieser Seltenheit)
export const TAC_FIRST_CLEAR = { gold: 120, rarity: 3 };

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
  // Nebelfriedhof
  grabstein: {
    title: 'Ein sprechender Grabstein',
    text: 'Ein alter Grabstein räuspert sich. „Wollt ihr wissen, was der Knochenkönig fürchtet? Oder legt ihr mir lieber ein paar Blumen hin?“',
    options: [
      { label: 'Zuhören', outcomes: [{ p: 1, text: 'Der Stein erzählt lange und umständlich – aber ein Teil davon ist sehr nützlich.', secret: true }] },
      { label: 'Blumen hinlegen', outcomes: [
        { p: 0.7, text: 'Der Stein seufzt zufrieden. Eine warme Brise heilt eure Kratzer.', heal: 0.25 },
        { p: 0.3, text: 'Nichts passiert. Der Stein schnarcht.' } ] },
    ],
  },
  gruft: {
    title: 'Eine offene Gruft',
    text: 'Eine Steintür steht einen Spalt offen. Drinnen glitzert etwas zwischen den Spinnweben.',
    options: [
      { label: 'Hineinklettern', outcomes: [
        { p: 0.6, text: 'Zwei verstaubte Fläschchen – noch gut!', supply: { heiltrank: 1, feuertrank: 1 } },
        { p: 0.4, text: 'Ein Knochenarm greift nach euch! Ihr entkommt mit blauen Flecken.', dmg: 0.15 } ] },
      { label: 'Tür zuschieben', outcomes: [{ p: 1, text: 'Rumms. Irgendwie fühlt ihr euch mutiger: Im nächsten Kampf macht ihr 2 Runden lang mehr Schaden.', buff: 2 }] },
    ],
  },
  nebel: {
    title: 'Dichter Nebel',
    text: 'Der Nebel wird so dicht, dass ihr eure eigenen Füße nicht mehr seht. Irgendwo kichert etwas.',
    options: [
      { label: 'Zusammenbleiben', outcomes: [{ p: 1, text: 'Ihr haltet euch an den Händen. Sela summt ein Lied – allen geht es besser.', heal: 0.15 }] },
      { label: 'Abkürzung suchen', outcomes: [
        { p: 0.5, text: 'Ihr stolpert über eine verlorene Tasche.', supply: { verband: 1, heiltrank: 1 } },
        { p: 0.5, text: 'Ihr stolpert über eine Grabkante. Autsch.', dmg: 0.12 } ] },
    ],
  },
  // Ork-Steppe
  orklager: {
    title: 'Ein schlafender Ork-Späher',
    text: 'Hinter einem Felsen schnarcht ein Ork. Neben ihm liegt eine Karte voller Kritzeleien.',
    options: [
      { label: 'Karte stibitzen', outcomes: [
        { p: 0.7, text: 'Die Karte zeigt Grimmzahns Zelt – mit Notizen, wie er kämpft.', secret: true },
        { p: 0.3, text: 'Er wacht auf und brüllt! Ihr rennt, aber nicht schnell genug.', dmg: 0.15 } ] },
      { label: 'Vorbeischleichen', outcomes: [{ p: 1, text: 'Leise, leise … geschafft. Nyx grinst.' }] },
    ],
  },
  wasserloch: {
    title: 'Ein klares Wasserloch',
    text: 'Mitten in der staubigen Steppe: kühles, klares Wasser. Ein paar Gazellen schauen euch misstrauisch an.',
    options: [
      { label: 'Trinken und rasten', outcomes: [{ p: 1, text: 'Herrlich. Alle kommen wieder zu Kräften.', heal: 0.3 }] },
      { label: 'Flaschen füllen', outcomes: [{ p: 1, text: 'Sela mischt Kräuter hinein: ein Heiltrank für später.', supply: { heiltrank: 1 } }] },
    ],
  },
  sturm: {
    title: 'Ein Staubsturm zieht auf',
    text: 'Am Horizont wächst eine braune Wand. In wenigen Augenblicken ist sie da.',
    options: [
      { label: 'Durchlaufen', outcomes: [
        { p: 0.6, text: 'Ihr kämpft euch durch und seid danach hellwach: Im nächsten Kampf 2 Runden mehr Schaden.', buff: 2 },
        { p: 0.4, text: 'Sand überall. Wirklich überall.', dmg: 0.15 } ] },
      { label: 'Unterstellen', outcomes: [{ p: 1, text: 'Ihr wartet unter einem Felsvorsprung und verschnauft.', heal: 0.1 }] },
    ],
  },
  eisgrotte: {
    title: 'Eine glitzernde Grotte',
    text: 'In den Eiswänden sind Kratzspuren riesiger Krallen. Zwischen den Kristallen liegt ein halb erfrorener Bergsteiger.',
    options: [
      { label: 'Kratzspuren lesen', outcomes: [{ p: 1, text: 'Fizzwick betrachtet die Spuren lange. „Ich weiß jetzt, wie sie kämpft.“', secret: true }] },
      { label: 'Bergsteiger wärmen', outcomes: [
        { p: 0.7, text: 'Er taut auf und schenkt euch zum Dank seinen Proviant.', supply: { heiltrank: 1, verband: 1 } },
        { p: 0.3, text: 'Er taut auf, niest – und rennt davon. Euch ist jetzt kalt.', dmg: 0.1 } ] },
    ],
  },
  quelle: {
    title: 'Eine heiße Quelle',
    text: 'Mitten im Schnee dampft ein Becken mit warmem Wasser. Daneben wachsen rote Feuerbeeren.',
    options: [
      { label: 'Baden', outcomes: [{ p: 1, text: 'Wohlig warm. Alle kommen wieder zu Kräften.', heal: 0.35 }] },
      { label: 'Feuerbeeren pflücken', outcomes: [{ p: 1, text: 'Fizzwick braut daraus einen Feuertrank. Gegen Eis genau das Richtige.', supply: { feuertrank: 1 } }] },
    ],
  },
  spalte: {
    title: 'Eine Gletscherspalte',
    text: 'Der Weg endet an einer tiefen Spalte. Eine Schneebrücke führt hinüber – oder ein langer Umweg.',
    options: [
      { label: 'Über die Schneebrücke', outcomes: [
        { p: 0.6, text: 'Sie hält! Drüben steht eine vergessene Vorratskiste.', supply: { heiltrank: 1, feuertrank: 1 } },
        { p: 0.4, text: 'Die Brücke bricht ein Stück. Ihr rettet euch, aber es tut weh.', dmg: 0.18 } ] },
      { label: 'Umweg gehen', outcomes: [{ p: 1, text: 'Lang und kalt, aber sicher.' }] },
    ],
  },
  lavafluss: {
    title: 'Ein Lavafluss',
    text: 'Ein Strom aus glühender Lava versperrt den Weg. Ein paar schwarze Steine ragen heraus – oder ihr wartet, bis er abkühlt.',
    options: [
      { label: 'Über die Steine springen', outcomes: [
        { p: 0.6, text: 'Geschafft! Am anderen Ufer liegt eine verkohlte Kiste mit Vorräten.', supply: { heiltrank: 1, frosttrank: 1 } },
        { p: 0.4, text: 'Ein Stein wackelt. Heiße Füße für alle.', dmg: 0.18 } ] },
      { label: 'Warten', outcomes: [{ p: 1, text: 'Die Lava erkaltet langsam. Ihr ruht euch derweil aus.', heal: 0.15 }] },
    ],
  },
  esse: {
    title: 'Eine alte Zwergen-Esse',
    text: 'In einer Felsnische steht eine verlassene Esse, noch warm. Auf dem Amboss liegt eine Zeichnung von einem riesigen Lavawesen.',
    options: [
      { label: 'Zeichnung studieren', outcomes: [{ p: 1, text: 'Fizzwick liest die Notizen am Rand. „Er wird immer heißer … und Kälte bringt ihn zur Ruhe.“', secret: true }] },
      { label: 'Waffen nachschärfen', outcomes: [{ p: 1, text: 'Funken sprühen. Im nächsten Kampf trefft ihr 2 Runden lang härter.', buff: 2 }] },
    ],
  },
  aschenregen: {
    title: 'Ascheregen',
    text: 'Aus dem Krater regnet feine graue Asche. Man sieht kaum die eigene Hand.',
    options: [
      { label: 'Weitergehen', outcomes: [
        { p: 0.5, text: 'Ihr tastet euch durch und findet einen Kühltrank im Staub.', supply: { frosttrank: 1 } },
        { p: 0.5, text: 'Husten, Augenbrennen, aber ihr kommt durch.', dmg: 0.12 } ] },
      { label: 'Unterstellen', outcomes: [{ p: 1, text: 'Unter einem Felsdach wartet ihr den Regen ab.', heal: 0.1 }] },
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
  rasselbein: {
    hint: 'Der Knochenkönig zählt die Zeit. Wenn sein Stundenglas abläuft, fliegen Knochen. Und seine Diener bleiben selten liegen …',
    secrets: [
      { id: 'knochensturm', text: '⏳ „Dreht das Stundenglas“ kündigt einen Knochensturm auf die ganze Gruppe an. Den kann niemand unterbrechen – vorher heilen, Eiserner Wille oder Rauchbombe dämpfen ihn.' },
      { id: 'aufstehen', text: '🦴 Klapperskelette setzen sich einmal wieder zusammen – außer Feuer oder Licht erledigt sie.' },
      { id: 'rufen', text: '📣 Stehen weniger als zwei Klapperskelette neben ihm, ruft er alle paar Runden ein neues.' },
      { id: 'wut', text: '😡 Unter der Hälfte seiner LP macht er 30 % mehr Schaden.' },
    ],
  },
  grimmzahn: {
    hint: 'Grimmzahn kämpft nie allein. Je größer seine Horde, desto lauter brüllt er – und desto härter schlägt er zu.',
    secrets: [
      { id: 'horde', text: '🪓 Für jeden Gegner, der noch neben ihm steht, macht er 15 % mehr Schaden. Erst die Horde ausdünnen!' },
      { id: 'rufen', text: '📯 Mit dem Kriegshorn ruft er Raufbolde, bis zwei neben ihm stehen.' },
      { id: 'panzer', text: '🛡️ Sein Panzer schluckt 30 % Schaden. Blitz und Gift gehen hindurch, Betäuben bricht ihn.' },
      { id: 'wut', text: '😡 Unter der Hälfte seiner LP macht er 30 % mehr Schaden.' },
    ],
  },
  glitzerkralle: {
    hint: 'Der Frostwyrm schläft auf einem Berg aus Kristallen. Ihre Schuppen sind aus Eis – und Eis hat eine Schwäche.',
    secrets: [
      { id: 'eispanzer', text: '🧊 Ihr Eispanzer schluckt die Hälfte jedes Schadens. Nur Feuer geht hindurch – und schmilzt den Panzer 2 Runden lang.' },
      { id: 'frostatem', text: '⏳ „Holt tief Luft“ kündigt den Frostatem an: trifft die ganze Gruppe und verlangsamt. Betäuben unterbricht ihn.' },
      { id: 'rufen', text: '💎 Mit klirrenden Kristallen ruft sie Eiskobolde, bis zwei neben ihr stehen.' },
      { id: 'wut', text: '😡 Unter der Hälfte ihrer LP macht sie 30 % mehr Schaden.' },
    ],
  },
  glutmaul: {
    hint: 'Glutmaul brodelt wie der Vulkan selbst. Je länger der Kampf dauert, desto heißer wird es. Was kühlt so einen Riesen ab?',
    secrets: [
      { id: 'hitze', text: '🌡️ Jede Runde wird er heißer und macht 12 % mehr Schaden (bis zu 6×). Ein Treffer mit Eis oder Betäuben kühlt ihn wieder ganz ab.' },
      { id: 'ausbruch', text: '⏳ „Schöpft Lava“ kündigt einen Vulkanausbruch auf die ganze Gruppe an. Betäuben unterbricht ihn.' },
      { id: 'rufen', text: '🦎 Er ruft Glutsalamander, bis zwei neben ihm stehen.' },
      { id: 'wut', text: '😡 Unter der Hälfte seiner LP macht er 30 % mehr Schaden.' },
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
  bossByArea: {
    2: [{ hero: 'sela', text: 'Rasselbein ruht. Endlich können die Toten schlafen.' }],
    3: [{ hero: 'bruno', text: 'Grimmzahns Horde ist zerstreut. Die Steppe atmet auf!' }],
    4: [{ hero: 'fizzwick', text: 'Ein Drache! Wir haben einen echten Drachen besiegt! Das glaubt uns im Dorf keiner.' }],
    5: [{ hero: 'bruno', text: 'Glutmaul ist abgekühlt. Und ich auch, endlich.' }],
  },
  ready:  [{ hero: 'bruno', text: 'Aufstellung prüfen, dann los!' }, { hero: 'wren', text: 'Ich hab sie im Blick.' }],
  bossReady: [{ hero: 'bruno', text: 'Da ist er. Denkt an das, was wir über ihn wissen.' }],
  lost:   [{ hero: 'sela', text: 'Wir müssen zurück … das nächste Mal schaffen wir es.' }],
  events: {
    kritzeleien: { hero: 'fizzwick', text: 'Faszinierend! Ein Troll mit … ist das ein Schamane auf seiner Schulter?' },
    goblin: { hero: 'wren', text: 'Dem trau ich nicht weiter, als ich ihn werfen kann.' },
    pilze: { hero: 'sela', text: 'Die riechen heilsam. Glaube ich. Hoffe ich.' },
    schrein: { hero: 'sela', text: 'Ein Ort des Lichts. Hier dürfen wir um Segen bitten.' },
    bruecke: { hero: 'bruno', text: 'Die hält. Bestimmt. Ziemlich sicher.' },
    grabstein: { hero: 'fizzwick', text: 'Ein sprechender Stein! Ich habe SO viele Fragen.' },
    gruft: { hero: 'nyx', text: 'Glitzert da was? Ich hol es. Ganz leise.' },
    nebel: { hero: 'wren', text: 'Ich sehe nichts. Und ich sehe sonst alles.' },
    orklager: { hero: 'nyx', text: 'Schläft wie ein Stein. Das ist meine Spezialität.' },
    wasserloch: { hero: 'sela', text: 'Frisches Wasser. Ein Geschenk in dieser Hitze.' },
    eisgrotte: { hero: 'fizzwick', text: 'Diese Krallenspuren … das war kein Wolf.' },
    quelle: { hero: 'sela', text: 'Warmes Wasser! Wer hätte das hier oben gedacht.' },
    spalte: { hero: 'wren', text: 'Ich geh zuerst. Ich bin die Leichteste.' },
    sturm: { hero: 'bruno', text: 'Augen zu und durch. Oder lieber nicht durch?' },
    lavafluss: { hero: 'wren', text: 'Springen? Ich spring zuerst. Nicht nachmachen, Bruno.' },
    esse: { hero: 'fizzwick', text: 'Eine Zwergen-Esse! Hier wurde mal etwas Großes geschmiedet.' },
    aschenregen: { hero: 'sela', text: 'Tücher vor den Mund. Und nah beieinander bleiben.' },
  },
};

// ---------- Schritt 2: Stufen, Erfahrung, Ausrüstung, Verletzung ----------
export const TAC_GROWTH = {
  base: 0.9,             // Stufe 1 hat 90 % der Grundwerte aus TAC_HEROES
  hpPerLevel: 0.09,      // +9 % LP je Stufe
  dmgPerLevel: 0.08,     // +8 % Schaden und Heilung je Stufe
  hpPerLevel2: 0.25,     // ab Stufe 11 bringt jede Stufe mehr: +25 % LP
  dmgPerLevel2: 0.22,    // und +22 % Schaden (Stufe und Ausrüstung sollen beide zählen)
  rankBonus: 0.2,        // je Fähigkeits-Rang über 1: +20 % Schaden bzw. Heilung (dazu TAC_RANKS)
  maxRank: 5,
  // Erfahrung bis zur nächsten Stufe (Index = aktuelle Stufe)
  xpNeed: [0, 60, 110, 170, 240, 320, 410, 510, 620, 740,
    1000, 1250, 1500, 1800, 2100, 2450, 2800, 3200, 3600, 4000],   // Stufe 11–20 dauert spürbar länger
  // Gold-Kosten fürs Aufsteigen (Index = aktuelle Stufe)
  goldCost: [0, 20, 40, 65, 95, 130, 170, 215, 265, 320,
    380, 450, 530, 620, 720, 830, 950, 1080, 1220, 1380],
  areaCap: { 1: 3, 2: 5, 3: 7, 4: 12, 5: 20 },     // über dieser Stufe gibt das Gebiet nur noch wenig Erfahrung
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
    sela: ['Streitkolben', 'Lichtkolben'], nyx: ['Dolche', 'Schattenklingen'], theo: ['Streithammer', 'Sonnenhammer'],
    linde: ['Wurzelstab', 'Blütenstab'], pip: ['Laute', 'Silberlaute'] },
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
  // Jedes Teil hat eine Stufe (zufällig im Bereich seines Gebiets). Anlegen erst ab dieser Helden-Stufe.
  // Werte wachsen mit der Teil-Stufe: × (1 + levelStep · (Stufe − 1)). Hält ältere Teile ohne Stufe über tier am Leben.
  levelRange: { 1: [1, 3], 2: [3, 6], 3: [5, 8], 4: [7, 11], 5: [12, 20], 6: [15, 20] },
  levelStep: 0.22,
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
  schutzschild:{ 2: { guard: 0.6 }, 3: { guard: 0.6, turns: 3 } },
  richtspruch: {},
  weihe:       { 3: { cd: 2 } },
  ranken:      { 3: { slow: 3, reach: [1, 2, 3] } },
  baer:        { 2: { cd: 3 }, 3: { cd: 3, bear: 4 } },
  sporen:      { 2: { poison: 4 }, 3: { poison: 5, turns: 4 } },
  spottvers:   { 3: { mark: 3 } },
  schlaflied:  { 3: { cd: 2 } },
  kriegslied:  { 2: { buff: 0.3 }, 3: { buff: 0.35, turns: 3 }, 4: { buff: 0.4 }, 5: { buff: 0.45, cd: 2 } },
};
// Ränge 4–5 (Kapitel 2): Schaden/Heilung steigt ohnehin, Hilfs-Fähigkeiten bekommen hier eigene Verbesserungen
for (const [k, v] of Object.entries({
  eiserner: { 4: { guard: 0.65 }, 5: { guard: 0.7, cd: 2 } },
  segen: { 4: { buff: 0.55 }, 5: { buff: 0.6, cd: 2 } },
  rauchbombe: { 4: { blind: 4 }, 5: { blind: 5 } },
  schutzschild: { 4: { guard: 0.65 }, 5: { guard: 0.7, cd: 2 } },
  baer: { 4: { bear: 5 }, 5: { bear: 5, cd: 2 } },
  frostnova: { 5: { slow: 4 } },
  giftklinge: { 4: { poison: 6 }, 5: { poison: 7, turns: 5 } },
  sporen: { 4: { poison: 6 }, 5: { poison: 7, turns: 5 } },
  ranken: { 5: { slow: 4 } },
  adlerauge: { 5: { mark: 4 } },
  spottvers: { 5: { mark: 4 } },
  kettenblitz: { 5: { chain: 4 } },
  doppelschuss: { 5: { hits: 4 } },
  schildwall: { 2: { guard: 0.4 }, 3: { guard: 0.45, turns: 3 } },
  sturmpfeil: { 3: { cd: 2 } },
  meteor: { 3: { cd: 3 } },
  sonnenwunder: { 3: { cd: 3 } },
})) Object.assign(TAC_RANKS[k] ||= {}, v);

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
  recipes: { heiltrank: { herbs: 4, gold: 0 }, verband: { herbs: 2, gold: 0 }, feuertrank: { herbs: 3, gold: 10 }, frosttrank: { herbs: 3, gold: 15 } },
  herbCut: [0, 0, 0, 1, 1, 2],
  startStock: { heiltrank: 3, feuertrank: 1, verband: 2 },
  startHerbs: 8,
};

// Epochen: Dorf → Stadt → Burg. Bedingung: alle Grundgebäude auf Stufe `need`, Boss von Gebiet `boss` besiegt, Gold.
// maxLevel = Höchststufe der Grundgebäude in dieser Epoche, plots = Bauplätze für Sondergebäude.
export const TAC_EPOCHS = [
  { name: 'Dorf', icon: '🏡', maxLevel: 3, plots: 0 },
  { name: 'Stadt', icon: '🏘️', maxLevel: 5, plots: 1, need: 3, boss: 2, gold: 300,
    gain: ['Gebäude bis Stufe 5', 'ein Bauplatz: Schmiede oder Magierturm'] },
  { name: 'Burg', icon: '🏰', maxLevel: 5, plots: 2, need: 5, boss: 4, gold: 1000, chestBonus: 0.25,
    gain: ['zweiter Bauplatz', 'Schatztruhe +25 % Ertrag'] },
];
// Sondergebäude auf den Bauplätzen (je 3 Stufen)
export const TAC_SPECIAL = {
  build: 250,                    // Gold zum Bauen
  maxLevel: 3,
  upgradeCost: [0, 400, 800],
  buildings: {
    schmiede: { name: 'Schmiede', icon: '⚒️', desc: 'Schmiedet Ausrüstung nach: +1, +2 … macht jedes Teil stärker.',
      pick: 'Stärkere Ausrüstung. Gut, wenn ihr schon schöne Teile habt.' },
    turm: { name: 'Magierturm', icon: '🔮', desc: 'Mehr Erfahrung aus Läufen und der Truhe, Fähigkeiten neu verteilen.',
      pick: 'Schneller aufsteigen und Fähigkeits-Punkte frei umverteilen.' },
  },
  forge: { step: 0.08, maxPlus: [0, 2, 4, 6], cost: 25 },   // Kosten: cost × (Seltenheit+1) × Gebiet × (Plus+1)
  tower: { xp: [0, 0.1, 0.2, 0.3], respec: [0, 50, 0, 0] }, // Neu verteilen: Stufe 1 kostet 50 Gold, ab Stufe 2 frei
};

// Tagesaufgaben: jeden Tag 3 aus diesem Pool (nur solche, die gerade machbar sind). {n} = Anzahl, {hero}/{area} werden eingesetzt.
// ev = Ereignis, das zählt (siehe game/quests.js). Belohnung: gold × Gebiets-Faktor, dazu Kräuter.
export const TAC_DAILY = {
  count: 3,
  rerolls: 1,                       // Aufgaben tauschen pro Tag
  reward: { gold: 40, herbs: 3 },   // je Aufgabe, Gold × (1 + 0,5 je offenem Gebiet über 1)
  bonus: { rarity: 2 },             // alle 3 geschafft: ein seltenes Teil
  pool: {
    fights:  { ev: 'fight', n: 4, text: 'Gewinne {n} Kämpfe', icon: '⚔️' },
    elite:   { ev: 'elite', n: 1, text: 'Besiege einen Elite-Gegner', icon: '💀' },
    kills:   { ev: 'kill', n: 15, text: 'Besiege {n} Gegner', icon: '🗡️' },
    combos:  { ev: 'combo', n: 3, text: 'Löse {n} Kombos aus', icon: '⚡' },
    hero:    { ev: 'fight', n: 2, text: 'Gewinne {n} Kämpfe mit {hero} in der Gruppe', icon: '🧑', needHero: true },
    area:    { ev: 'fight', n: 3, text: 'Gewinne {n} Kämpfe in {area}', icon: '🗺️', needArea: true },
    brew:    { ev: 'brew', n: 3, text: 'Braue {n} Vorräte in der Kräuterhütte', icon: '🌿' },
    mission: { ev: 'mission', n: 2, text: 'Schicke {n} Missionen los', icon: '🐴' },
    chest:   { ev: 'chest', n: 1, text: 'Leere die Schatztruhe', icon: '🧰' },
    supply:  { ev: 'supply', n: 2, text: 'Benutze {n} Vorräte im Kampf', icon: '🧪' },
  },
};

// Erfolge: einmalige Ziele mit Belohnung. stat = Zähler in s.stats bzw. besondere Prüfung in game/quests.js
export const TAC_ACHIEVEMENTS = [
  { id: 'boss1', icon: '👑', name: 'Höhlenfrei', text: 'Besiege Brockenbauch', check: 'boss', arg: 1, goal: 1, gold: 100 },
  { id: 'boss2', icon: '💀', name: 'Ruhe in Frieden', text: 'Besiege Rasselbein', check: 'boss', arg: 2, goal: 1, gold: 200 },
  { id: 'boss3', icon: '🪓', name: 'Steppenwind', text: 'Besiege Grimmzahn', check: 'boss', arg: 3, goal: 1, gold: 300 },
  { id: 'boss4', icon: '🐉', name: 'Drachenbezwinger', text: 'Besiege Glitzerkralle', check: 'boss', arg: 4, goal: 1, gold: 500 },
  { id: 'boss5', icon: '🌋', name: 'Abgekühlt', text: 'Besiege Glutmaul', check: 'boss', arg: 5, goal: 1, gold: 800 },
  { id: 'heroes', icon: '🤝', name: 'Volle Taverne', text: 'Wirb alle Helden an', check: 'heroes', goal: 8, gold: 300 },
  { id: 'lvl10', icon: '⭐', name: 'Zweistellig', text: 'Bringe einen Helden auf Stufe 10', check: 'level', goal: 10, gold: 300 },
  { id: 'lvl20', icon: '🌟', name: 'Ganz oben', text: 'Bringe einen Helden auf Stufe 20', check: 'level', goal: 20, gold: 1500 },
  { id: 'stadt', icon: '🏘️', name: 'Stadtrecht', text: 'Baue das Dorf zur Stadt aus', check: 'epoch', goal: 1, gold: 200 },
  { id: 'burg', icon: '🏰', name: 'Burgherr', text: 'Baue die Stadt zur Burg aus', check: 'epoch', goal: 2, gold: 500 },
  { id: 'plus6', icon: '⚒️', name: 'Meisterstück', text: 'Schmiede ein Teil auf +6', check: 'plus', goal: 6, gold: 300 },
  { id: 'legend', icon: '🌟', name: 'Prachtstück', text: 'Finde ein episches Teil', check: 'rarity', goal: 3, gold: 200 },
  { id: 'fights100', icon: '⚔️', name: 'Kampferprobt', text: 'Gewinne 100 Kämpfe', check: 'stat', arg: 'fights', goal: 100, gold: 200 },
  { id: 'kills500', icon: '🗡️', name: 'Staubwolke', text: 'Besiege 500 Gegner', check: 'stat', arg: 'kills', goal: 500, gold: 250 },
  { id: 'combos50', icon: '⚡', name: 'Eingespielt', text: 'Löse 50 Kombos aus', check: 'stat', arg: 'combos', goal: 50, gold: 200 },
  { id: 'brew50', icon: '🧪', name: 'Kräuterkunde', text: 'Braue 50 Vorräte', check: 'stat', arg: 'brews', goal: 50, gold: 150 },
  { id: 'mission30', icon: '🐴', name: 'Viel unterwegs', text: 'Schließe 30 Missionen ab', check: 'stat', arg: 'missions', goal: 30, gold: 150 },
  { id: 'hard4', icon: '🔥', name: 'Wahre Helden', text: 'Besiege alle vier Bosse im Heldenmodus', check: 'hard', goal: 4, gold: 800 },
  { id: 'daily10', icon: '📜', name: 'Fleißig', text: 'Schaffe an 10 Tagen alle Tagesaufgaben', check: 'stat', arg: 'dailyDone', goal: 10, gold: 300 },
];

// Heldenmodus: nach dem Sieg über den Boss von Gebiet `unlock` gibt es jedes Gebiet in schwer.
// scale ersetzt die Gebiets-Werte, reward/tier verbessern die Beute, drops ersetzt die Seltenheits-Chancen,
// bossMoves geben jedem Boss einen neuen Trick (moves + special wie bei TAC_ENEMIES).
export const TAC_HARD = {
  unlock: 4,
  maxArea: 4,             // Heldenmodus gibt es (vorerst) nur für die Gebiete 1–4
  name: 'Heldenmodus', icon: '🔥',
  scale: { 1: { hp: 3.1, dmg: 2.8 }, 2: { hp: 3.2, dmg: 2.85 }, 3: { hp: 3.3, dmg: 2.9 }, 4: { hp: 3.6, dmg: 3.15 } },
  reward: 2,          // × Beute-Gold
  tierBonus: 1,       // Ausrüstung zählt wie 1 Gebiet weiter
  firstClear: 2,      // × Erstsieg-Bonus
  drops: {
    fight: { chance: 0.35, odds: [0, 55, 35, 10] },
    chest: { chance: 0.6, odds: [0, 35, 45, 20] },
    elite: { chance: 1, odds: [0, 0, 50, 50] },
    boss:  { chance: 1, odds: [0, 0, 0, 100] },     // Boss: immer episch
  },
  bossMoves: {
    brockenbauch: { text: 'Brüllt die Goblins an: alle Gegner schlagen 2 Runden lang härter zu.',
      moves: [{ id: 'hart_bruellen', name: 'Wutgebrüll', icon: '😤', rally: 0.35, turns: 2, weight: 3, cooldown: 4 }] },
    rasselbein: { text: 'Grabesfluch: trifft alle Helden und vergiftet sie.',
      moves: [{ id: 'hart_fluch', name: 'Grabesfluch', icon: '☠️', reach: [1, 2, 3, 4], all: true, dmg: [3, 4], poison: 3, turns: 3, weight: 2, cooldown: 4 }] },
    grimmzahn: { text: 'Wirbelaxt: holt aus und trifft dann alle vorne mit voller Wucht.',
      moves: [{ id: 'hart_wirbel', name: 'Holt zur Wirbelaxt aus …', icon: '⏳', charge: 'wirbelaxt', weight: 2, every: 4 }],
      special: { wirbelaxt: { id: 'wirbelaxt', name: 'Wirbelaxt!', icon: '🌀', reach: [1, 2], all: true, dmg: [15, 19] } } },
    glitzerkralle: { text: 'Eissplitter-Regen: trifft alle Helden und verlangsamt sie.',
      moves: [{ id: 'hart_splitter', name: 'Eissplitter-Regen', icon: '💠', reach: [1, 2, 3, 4], all: true, dmg: [5, 7], slow: 1, weight: 2, cooldown: 3 }] },
  },
};
