// Grunddaten: Gebiete (Name, Farben), Gegner-Namen und -Texte, Elemente, Helden-Namen. Kampfwerte stehen in tactics.js.

export const AREAS = [
  {
    id: 'fluesterwald',
    name: 'Flüsterwald',
    short: 'Wald',
    palette: {
      skyTop: '#BFE3D0', skyBottom: '#FBF3E0',
      far: '#A9D19B', mid: '#86B874', near: '#5E9450',
      ground: '#9C7A58', groundTop: '#7FB069', trunk: '#7A5640',
    },
    // Welche Gegner ab welcher Stufe auftauchen
    pools: [
      { from: 1, enemies: ['goblin', 'wolf'] },
      { from: 3, enemies: ['goblin', 'wolf', 'pilzling'] },
      { from: 5, enemies: ['goblin', 'wolf', 'pilzling', 'skelett'] },
    ],
    boss: 'grunzbart',
  },
  {
    id: 'hoehlen',
    name: 'Goblin-Höhlen',
    short: 'Höhlen',
    cave: true,
    palette: {
      skyTop: '#1F3A44', skyBottom: '#3E6B6E',
      far: '#2F5257', mid: '#44706F', near: '#5B8A84',
      ground: '#5A4E57', groundTop: '#7C7079', trunk: '#3A4A52',
      crystal: '#8EE3E0', torch: '#F2A65A',
    },
    pools: [
      { from: 1, enemies: ['goblinKrieger', 'fledermaus'] },
      { from: 3, enemies: ['goblinKrieger', 'fledermaus', 'schleim'] },
      { from: 5, enemies: ['goblinKrieger', 'fledermaus', 'schleim', 'schamane'] },
    ],
    boss: 'brockenbauch',
  },
  {
    id: 'friedhof',
    name: 'Nebelfriedhof',
    short: 'Friedhof',
    graveyard: true,
    palette: {
      skyTop: '#5D5A8E', skyBottom: '#C9BEE0',
      far: '#8A82B4', mid: '#6E6898', near: '#57527E',
      ground: '#5E5A72', groundTop: '#86B8A4', trunk: '#4A4262',
      ghost: '#9FE5C8', moon: '#F4F1FF', stone: '#A9A4BC',
    },
    pools: [
      { from: 1, enemies: ['klapperskelett', 'irrlicht'] },
      { from: 3, enemies: ['klapperskelett', 'irrlicht', 'skelettBogner'] },
      { from: 5, enemies: ['klapperskelett', 'irrlicht', 'skelettBogner', 'grabwichtel'] },
    ],
    boss: 'rasselbein',
  },
  {
    id: 'steppe',
    name: 'Ork-Steppe',
    short: 'Steppe',
    steppe: true,
    palette: {
      skyTop: '#E58F65', skyBottom: '#F8D9A0',
      far: '#C98A63', mid: '#B4704C', near: '#9A5A3C',
      ground: '#A0714A', groundTop: '#C9A65A', trunk: '#6E4A33',
      sun: '#FFE2A8', grass: '#D8B560', tent: '#8C5A3C',
    },
    pools: [
      { from: 1, enemies: ['orkRaufbold', 'wargReiter'] },
      { from: 3, enemies: ['orkRaufbold', 'wargReiter', 'orkSchamane'] },
      { from: 5, enemies: ['orkRaufbold', 'wargReiter', 'orkSchamane', 'steingolem'] },
    ],
    boss: 'grimmzahn',
  },
  {
    id: 'frostgipfel',
    name: 'Frostgipfel',
    short: 'Gipfel',
    frost: true,
    palette: {
      skyTop: '#9CC8E8', skyBottom: '#EAF4FB',
      far: '#C3DAEC', mid: '#A5C3DC', near: '#86A9C6',
      ground: '#B9CBDB', groundTop: '#F4F8FC', trunk: '#4E6A82',
      snow: '#FFFFFF', ice: '#BFE6F5', pine: '#3E6E6A',
    },
    pools: [
      { from: 1, enemies: ['eiskobold', 'frostwolf'] },
      { from: 3, enemies: ['eiskobold', 'frostwolf', 'yeti'] },
      { from: 5, enemies: ['eiskobold', 'frostwolf', 'yeti', 'frostgeist'] },
    ],
    boss: 'glitzerkralle',
  },
  {
    id: 'glutschlund',
    name: 'Glutschlund',
    short: 'Schlund',
    volcano: true,
    palette: {
      skyTop: '#5A3A44', skyBottom: '#D9774A',
      far: '#6B4E52', mid: '#584045', near: '#45343A',
      ground: '#4E3E40', groundTop: '#8A5A4A', lava: '#F39237', lavaLight: '#FFD166', rock: '#3A2E33',
    },
    pools: [],
    boss: 'glutmaul',
  },
  {
    id: 'drachenhort',
    name: 'Drachenhort',
    short: 'Hort',
    volcano: true,
    palette: {
      skyTop: '#3A2E3A', skyBottom: '#B8863A',
      far: '#5A4A3E', mid: '#4A3C34', near: '#3A2E2A',
      ground: '#4A3C30', groundTop: '#C9A04A', lava: '#F2C14E', lavaLight: '#FFE58A', rock: '#2E2622',
    },
    pools: [],
    boss: 'hortdrache',
  },
];

// hp/atk sind Multiplikatoren auf die Stufenwerte, interval = Sekunden pro Angriff
export const ENEMIES = {
  goblin:   { name: 'Goblin-Späher',     kind: 'humanoid', hp: 1.0,  atk: 1.0,  interval: 1.2 },
  wolf:     { name: 'Wildwolf',          kind: 'natur',    hp: 0.75, atk: 0.85, interval: 0.85 },
  pilzling: { name: 'Pilzling',          kind: 'natur',    hp: 1.45, atk: 0.8,  interval: 1.5 },
  skelett:  { name: 'Verirrtes Skelett', kind: 'untot',    hp: 1.1,  atk: 1.15, interval: 1.3 },
  grunzbart:{ name: 'Grunzbart', title: 'Goblin-Häuptling', kind: 'humanoid',
              hp: 1.0, atk: 1.0, interval: 1.8, boss: true,
              summon: { enemy: 'goblin', every: 14, max: 2 } },
  // Goblin-Höhlen
  goblinKrieger: { name: 'Goblin-Krieger',  kind: 'humanoid', hp: 1.3,  atk: 1.05, interval: 1.3 },
  // backline: greift bevorzugt die hintere Reihe an (fliegt über Bruno hinweg)
  fledermaus:    { name: 'Höhlenfledermaus', kind: 'natur',   hp: 0.6,  atk: 0.75, interval: 0.75, backline: true, flying: true },
  schleim:       { name: 'Glibberschleim',  kind: 'natur',    hp: 1.9,  atk: 0.7,  interval: 1.6 },
  schamane:      { name: 'Goblin-Schamane', kind: 'humanoid', hp: 0.9,  atk: 0.6,  interval: 1.7,
                   heal: { every: 6, pct: 0.18 } },
  brockenbauch:  { name: 'Brockenbauch', title: 'Höhlentroll', kind: 'riese',
                   hp: 1.0, atk: 1.0, interval: 2.2, boss: true,
                   tags: ['gepanzert'],
                   // Prüfung „Schamanen-Schutz“: Ein Schamane hinter ihm heilt ihn ständig. Wer ihn nicht erwischt, verliert.
                   guard: { enemy: 'schamane', heal: 0.03, respawn: 14 } },
  // Nebelfriedhof. tags: weitere Wesens-Typen (geist = physischer Schaden nur halb)
  klapperskelett: { name: 'Klapperskelett', kind: 'untot', hp: 1.2, atk: 1.05, interval: 1.25 },
  skelettBogner:  { name: 'Skelett-Bogner', kind: 'untot', hp: 0.8, atk: 0.95, interval: 1.5, backline: true },
  irrlicht:       { name: 'Irrlicht-Geist', kind: 'untot', tags: ['geist'], hp: 0.95, atk: 0.9, interval: 1.1, flying: true },
  grabwichtel:    { name: 'Grabwichtel', kind: 'untot', hp: 0.85, atk: 0.65, interval: 0.7 },
  rasselbein:     { name: 'Rasselbein', title: 'Der Knochenkönig', kind: 'untot', scale: 1.3,
                    hp: 1.0, atk: 1.0, interval: 2.0, boss: true,
                    summon: { enemy: 'klapperskelett', every: 13, max: 2 },
                    // Prüfung „Wut-Uhr“: Läuft das Stundenglas ab, trifft ein Knochensturm alle (Anteil ihrer Max-LP)
                    doom: { every: 30, dmg: 0.7, label: 'Knochensturm!' } },
  // Ork-Steppe
  orkRaufbold:  { name: 'Ork-Raufbold', kind: 'humanoid', tags: ['gepanzert'], hp: 1.25, atk: 1.1, interval: 1.35 },
  wargReiter:   { name: 'Warg-Reiter', kind: 'humanoid', hp: 0.9, atk: 0.9, interval: 0.8 },
  orkSchamane:  { name: 'Ork-Schamane', kind: 'humanoid', hp: 0.9, atk: 0.7, interval: 1.7,
                  heal: { every: 7, pct: 0.15 } },
  steingolem:   { name: 'Steingolem', kind: 'riese', tags: ['gepanzert'], hp: 2.1, atk: 0.85, interval: 2.0 },
  grimmzahn:    { name: 'Grimmzahn', title: 'Ork-Kriegsfürst', kind: 'humanoid', tags: ['gepanzert'], scale: 1.3,
                  hp: 1.0, atk: 1.0, interval: 1.9, boss: true,
                  // Prüfung „Kriegshorde“: ruft ständig Raufbolde; je mehr stehen, desto wütender wird er
                  summon: { enemy: 'orkRaufbold', every: 5, max: 6, minion: true, first: 3 },
                  horde: { per: 0.2 } },
  // Frostgipfel (frost: Feuer stark, Eis schwach)
  eiskobold:  { name: 'Eiskobold', kind: 'frost', hp: 0.72, atk: 0.8, interval: 1.05 },
  frostwolf:  { name: 'Frostwolf', kind: 'frost', hp: 0.65, atk: 0.8, interval: 0.9 },
  yeti:       { name: 'Yeti', kind: 'riese', tags: ['frost'], hp: 1.6, atk: 0.95, interval: 2.0 },
  frostgeist: { name: 'Frostgeist', kind: 'frost', tags: ['geist'], hp: 0.65, atk: 0.75, interval: 1.4, backline: true, flying: true },
  glitzerkralle: { name: 'Glitzerkralle', title: 'Der Frostwyrm', kind: 'drache', tags: ['frost'], scale: 1.45,
                   hp: 0.5, atk: 0.75, interval: 2.1, boss: true,
                   summon: { enemy: 'eiskobold', every: 16, max: 2 },
                   // Prüfung „Eispanzer“: hält fast allen Schaden ab, Feuer schmilzt ihn für ein paar Sekunden
                   iceArmor: { reduce: 0.94, melt: 6 },
                   // Frostatem: trifft die ganze Gruppe und lässt sie langsamer angreifen
                   breath: { every: 12, dmg: 0.4, slow: 0.25, slowTime: 3, label: 'Frostatem!' } },
  // Glutschlund (feuerwesen: Eis stark, Feuer schwach)
  glutsalamander: { name: 'Glutsalamander', kind: 'feuerwesen', hp: 1, atk: 1, interval: 1 },
  feuerkobold:    { name: 'Feuerkobold', kind: 'feuerwesen', hp: 1, atk: 1, interval: 1, backline: true },
  lavagolem:      { name: 'Lavagolem', kind: 'riese', tags: ['feuerwesen', 'gepanzert'], hp: 1, atk: 1, interval: 1 },
  aschegeist:     { name: 'Aschegeist', kind: 'feuerwesen', tags: ['geist'], hp: 1, atk: 1, interval: 1, flying: true },
  glutmaul:       { name: 'Glutmaul', title: 'Der Lavariese', kind: 'riese', tags: ['feuerwesen', 'gepanzert'], scale: 1.4,
                    hp: 1, atk: 1, interval: 2, boss: true },
  // Drachenhort
  drachling:       { name: 'Drachling', kind: 'feuerwesen', tags: ['drache'], hp: 1, atk: 1, interval: 1 },
  koboldWaechter:  { name: 'Kobold-Wächter', kind: 'humanoid', tags: ['gepanzert'], hp: 1, atk: 1, interval: 1 },
  schuppenkrieger: { name: 'Schuppenkrieger', kind: 'humanoid', tags: ['gepanzert', 'drache'], hp: 1, atk: 1, interval: 1 },
  gierkiste:       { name: 'Gierkiste', kind: 'konstrukt', tags: ['gepanzert'], hp: 1, atk: 1, interval: 1 },
  hortdrache:      { name: 'Hortdrache', title: 'Der Goldwächter', kind: 'drache', tags: ['feuerwesen'], scale: 1.45, hp: 1, atk: 1, interval: 2, boss: true },
};

// Elemente. Wirkung gegen Wesens-Typen (fehlend = ×1). Feuer brennt hier auch Untote weg (Abweichung vom Entwurf:
// Sela mit Licht kommt erst nach dem Nebelfriedhof, Fizzwick soll dort nicht schwächer werden).
export const ELEMENTS = {
  phys:     { name: 'Physisch', color: '#C9D1D9' },
  feuer:    { name: 'Feuer',    color: '#F39237' },
  eis:      { name: 'Eis',      color: '#8ECAE6' },
  blitz:    { name: 'Blitz',    color: '#F2C14E' },
  licht:    { name: 'Licht',    color: '#FFF3B0' },
  schatten: { name: 'Schatten', color: '#9B7FD1' },
};
export const ELEMENT_CHART = {
  phys:     { geist: 0.5 },
  feuer:    { natur: 1.5, frost: 1.5, untot: 1.5, feuerwesen: 0.5 },
  eis:      { feuerwesen: 1.5, frost: 0.5 },
  blitz:    { gepanzert: 1.5, natur: 0.5 },
  licht:    { untot: 1.5 },
  schatten: { humanoid: 1.5, untot: 0.5 },
};
// Faktor eines Elements gegen einen Gegner (Typ und Zusatz-Typen multipliziert)
export function elementMult(element, enemyKey) {
  const def = ENEMIES[enemyKey], chart = ELEMENT_CHART[element] || {};
  let m = 1;
  for (const k of [def.kind, ...(def.tags || [])]) m *= chart[k] ?? 1;
  return m;
}

// Helden. weapon: Geschlecht und Namen der Waffen, die nur dieser Held tragen kann.
export const HEROES = {
  bruno: { name: 'Bruno', className: 'Krieger', role: 'Hält die Gegner auf sich.',
           weapon: { gender: 'n', nouns: ['Holzschwert', 'Kurzschwert', 'Breitschwert', 'Runenklinge'] } },
  wren:  { name: 'Wren', className: 'Bogenschützin', role: 'Schießt aus der zweiten Reihe.',
           weapon: { gender: 'm', nouns: ['Kurzbogen', 'Jagdbogen', 'Langbogen', 'Elfenbogen'] } },
  fizzwick: { name: 'Fizzwick', className: 'Magier', role: 'Zaubert aus der letzten Reihe: Feuer, Eis und Blitz.',
           weapon: { gender: 'm', nouns: ['Zauberstab', 'Eichenstab', 'Kristallstab', 'Sternenstab'] } },
  sela: { name: 'Sela', className: 'Klerikerin', role: 'Heilt die Gruppe und straft mit Licht.',
           weapon: { gender: 'm', nouns: ['Holzkolben', 'Streitkolben', 'Sonnenkolben', 'Lichtkolben'] } },
  nyx: { name: 'Nyx', className: 'Schurkin', role: 'Schleicht zur hinteren Reihe: Gift und Schatten.',
           weapon: { gender: 'p', nouns: ['Holzdolche', 'Wurfdolche', 'Schattendolche', 'Nachtdolche'] } },
  theo: { name: 'Theo', className: 'Paladin', role: 'Steht vorne, schützt andere mit Lichtschilden.',
           weapon: { gender: 'm', nouns: ['Holzhammer', 'Streithammer', 'Sonnenhammer', 'Himmelshammer'] } },
  linde: { name: 'Linde', className: 'Druidin', role: 'Ranken, Sporen – und verwandelt sich in einen Bären.',
           weapon: { gender: 'm', nouns: ['Zweigstab', 'Wurzelstab', 'Blütenstab', 'Weltenstab'] } },
  pip: { name: 'Pip', className: 'Barde', role: 'Lieder, die Gegner einlullen und Freunde stärken.',
           weapon: { gender: 'f', nouns: ['Holzflöte', 'Laute', 'Silberlaute', 'Sternenharfe'] } },
};
export function pct(x, d = 0) { return `${(x * 100).toFixed(d).replace('.', ',')} %`; }
