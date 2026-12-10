// Inhalte: Gebiete, Gegner, Helden, Skills. Zahlen zum Balancing in balance.js.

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

// Gerüchte aus der Taverne nach einer Niederlage gegen einen Boss: erst vage, dann deutlicher
export const BOSS_RUMORS = {
  brockenbauch: [
    'Man sagt, Brockenbauch steht nie allein. Irgendwer hinter ihm flickt ihn immer wieder zusammen.',
    'Wer zuerst den Schamanen hinter dem Troll erwischt, hat halb gewonnen. Wer zielt in deiner Gruppe gern auf die Schwächsten?',
  ],
  rasselbein: [
    'Rasselbeins Stundenglas läuft nicht zum Spaß. Wenn der Sand durch ist, rasselt es gewaltig.',
    'Gegen den Knochenkönig zählt Tempo: Wer ihn schnell genug zerlegt, erlebt den Sturm nie. Alles, was viel Schaden macht, hilft.',
  ],
  grimmzahn: [
    'Grimmzahn allein ist halb so wild. Aber seine Horde macht ihn rasend.',
    'Räum die Raufbolde weg, bevor es zu viele werden. Schläge, Pfeile und Zauber, die alle treffen, sind jetzt Gold wert.',
  ],
  glitzerkralle: [
    'Man erzählt sich, Glitzerkralle fürchte nur eines: Hitze.',
    'Feuer bringt ihren Panzer zum Schmelzen. Kennst du jemanden, der Feuer zaubert?',
  ],
};

export const KIND_NAMES = { humanoid: 'Humanoid', natur: 'Natur', untot: 'Untot', riese: 'Riese', geist: 'Geist', gepanzert: 'Gepanzert', frost: 'Frost', drache: 'Drache' };

export const BUILDINGS = {
  dorfplatz:   { name: 'Dorfplatz',  text: 'Das Herz von Moosbrunn. Erlaubt höhere Stufen für alle anderen Gebäude.' },
  holzfaeller: { name: 'Holzfäller', text: 'Schlägt Holz im Flüsterwald, auch wenn du nicht da bist.' },
  farm:        { name: 'Farm',       text: 'Deftiges Essen macht deine Helden zäher.' },
  schmiede:    { name: 'Schmiede',   text: 'Schärfere Klingen, härtere Schläge.' },
  taverne:     { name: 'Taverne',    text: 'Die schiefe Taverne „Zum Krummen Krug“. Hier finden Abenteurer zusammen.' },
};

export const RARITIES = [
  { name: 'Gewöhnlich',   color: '#A7A39A' },
  { name: 'Ungewöhnlich', color: '#6BBF59' },
  { name: 'Selten',       color: '#4F9DDE' },
  { name: 'Episch',       color: '#A066D3' },
  { name: 'Legendär',     color: '#F39237' },
];

export const SLOTS = {
  // Waffen-Namen je Held, siehe HEROES[..].weapon
  weapon: { name: 'Waffe',   gender: 'n', nouns: ['Holzschwert', 'Kurzschwert', 'Breitschwert', 'Runenklinge'] },
  armor:  { name: 'Rüstung', gender: 'f', nouns: ['Stoffrüstung', 'Lederrüstung', 'Kettenrüstung', 'Plattenrüstung'] },
  helm:   { name: 'Helm',    gender: 'm', nouns: ['Lederhelm', 'Eisenhelm', 'Hörnerhelm', 'Kronenhelm'] },
  amulet: { name: 'Amulett', gender: 'n', nouns: ['Holzamulett', 'Kupferamulett', 'Silberamulett', 'Mondamulett'] },
};
export const SLOT_IDS = ['weapon', 'armor', 'helm', 'amulet'];

// Adjektiv-Stamm je Zusatzeigenschaft (Endung nach Geschlecht: -er / -e / -es)
export const AFFIXES = {
  atkPct:  { stem: 'Scharf',    label: (v) => `+${pct(v)} Angriff` },
  hpPct:   { stem: 'Robust',    label: (v) => `+${pct(v)} Leben` },
  armor:   { stem: 'Fest',      label: (v) => `+${Math.round(v)} Rüstung` },
  crit:    { stem: 'Glücklich', label: (v) => `+${pct(v, 1)} Krit-Chance` },
  critDmg: { stem: 'Wuchtig',   label: (v) => `+${pct(v)} Krit-Schaden` },
  speed:   { stem: 'Flink',     label: (v) => `+${pct(v)} Angriffstempo` },
  goldPct: { stem: 'Golden',    label: (v) => `+${pct(v)} Gold` },
  xpPct:   { stem: 'Weis',      label: (v) => `+${pct(v)} Erfahrung` },
};
export const BASE_LABELS = {
  atk:   (v) => `+${Math.round(v)} Angriff`,
  armor: (v) => `+${Math.round(v)} Rüstung`,
  hp:    (v) => `+${Math.round(v)} Leben`,
  crit:  (v) => `+${pct(v, 1)} Krit-Chance`,
};

export const LEGENDARIES = {
  kochtopf:  { slot: 'helm', boss: 'grunzbart', name: 'Grunzbarts Kochtopf', text: 'Wer die Trägerin oder den Träger angreift, lacht sich manchmal kaputt und ist 2 s betäubt.' },
  steinherz: { slot: 'amulet', boss: 'brockenbauch', name: 'Brockenbauchs Steinherz', text: 'Wer es trägt, steht nach einem Sturz doppelt so schnell wieder auf.' },
  knochenmantel: { slot: 'armor', boss: 'rasselbein', name: 'Rasselbeins Knochenmantel', text: 'Jeder sechste Angriff rasselt einfach durch die Trägerin oder den Träger hindurch.' },
  kriegshorn: { slot: 'amulet', boss: 'grimmzahn', name: 'Grimmzahns Kriegshorn', text: 'Jeder fünfte Angriff ist ein Hornstoß: Das Ziel ist 1 s betäubt.' },
  glitzerschuppe: { slot: 'armor', boss: 'glitzerkralle', name: 'Glitzerkralles Schuppenpanzer', text: 'Wer die Trägerin oder den Träger angreift, friert oft fest: 3 s lang 40 % langsamer.' },
};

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
export const HERO_IDS = ['bruno', 'wren', 'fizzwick', 'sela', 'nyx'];
// Aufstellung im Kampf (vorne → hinten)
export const FORMATION = ['bruno', 'nyx', 'wren', 'fizzwick', 'sela'];
export const WEAPON_NAMES = { bruno: 'Schwert', wren: 'Bogen', fizzwick: 'Stab', sela: 'Kolben', nyx: 'Dolche', theo: 'Hammer', linde: 'Stab', pip: 'Instrument' };

export const SKILLS = {
  schildstoss: {
    hero: 'bruno', name: 'Schildstoß', unlock: 1, maxRank: 5,
    desc: (v) => `Stößt den vordersten Gegner für ${pct(v.dmg)} Schaden und betäubt ihn ${v.stun} s.`,
  },
  wirbelhieb: {
    hero: 'bruno', name: 'Wirbelhieb', unlock: 3, maxRank: 5,
    desc: (v) => `Trifft alle Gegner für ${pct(v.dmg)} Schaden.`,
  },
  eiserner: {
    hero: 'bruno', name: 'Eiserner Wille', unlock: 5, maxRank: 5,
    desc: (v) => `Heilt ${pct(v.heal)} der Max-LP, sobald Bruno unter ${pct(v.threshold)} fällt.`,
  },
  doppelschuss: {
    hero: 'wren', name: 'Doppelschuss', unlock: 1, maxRank: 5,
    desc: (v) => `Zwei schnelle Pfeile auf den schwächsten Gegner, je ${pct(v.dmg)} Schaden.`,
  },
  pfeilregen: {
    hero: 'wren', name: 'Pfeilregen', unlock: 3, maxRank: 5,
    desc: (v) => `Trifft alle Gegner für ${pct(v.dmg)} Schaden.`,
  },
  adlerauge: {
    hero: 'wren', name: 'Adlerauge', unlock: 5, maxRank: 5,
    desc: (v) => `Die ganze Gruppe bekommt ${v.duration} s lang +${pct(v.crit)} Krit-Chance.`,
  },
  feuerball: {
    hero: 'fizzwick', name: 'Feuerball', unlock: 1, maxRank: 5, element: 'feuer',
    desc: (v) => `Trifft den vordersten Gegner für ${pct(v.dmg)} Feuerschaden, alle anderen für die Hälfte.`,
  },
  frostnova: {
    hero: 'fizzwick', name: 'Frostnova', unlock: 3, maxRank: 5, element: 'eis',
    desc: (v) => `${pct(v.dmg)} Eisschaden an allen Gegnern. Sie greifen ${v.slowTime} s lang ${pct(v.slow)} langsamer an.`,
  },
  kettenblitz: {
    hero: 'fizzwick', name: 'Kettenblitz', unlock: 5, maxRank: 5, element: 'blitz',
    desc: (v) => `Ein Blitz springt durch bis zu ${v.jumps} Gegner, je ${pct(v.dmg)} Blitzschaden.`,
  },
  heillicht: {
    hero: 'sela', name: 'Heillicht', unlock: 1, maxRank: 5, element: 'licht',
    desc: (v) => `Heilt die am schwersten verletzte Figur um ${pct(v.heal)} von Selas Max-LP.`,
  },
  segen: {
    hero: 'sela', name: 'Segen', unlock: 3, maxRank: 5, element: 'licht',
    desc: (v) => `Die ganze Gruppe bekommt ${v.duration} s lang +${pct(v.atk)} Angriff.`,
  },
  laeuterung: {
    hero: 'sela', name: 'Läuterung', unlock: 5, maxRank: 5, element: 'licht',
    desc: (v) => `Lichtsäulen treffen alle Gegner für ${pct(v.dmg)} Lichtschaden.`,
  },
  giftklinge: {
    hero: 'nyx', name: 'Giftklinge', unlock: 1, maxRank: 5, element: 'schatten',
    desc: (v) => `Vergiftet ihr Ziel: ${v.duration} s lang ${pct(v.dps)} Schattenschaden pro Sekunde.`,
  },
  schattenschritt: {
    hero: 'nyx', name: 'Schattenschritt', unlock: 3, maxRank: 5, element: 'schatten',
    desc: (v) => `Springt hinter den hintersten Gegner und trifft garantiert kritisch für ${pct(v.dmg)} Schaden.`,
  },
  rauchbombe: {
    hero: 'nyx', name: 'Rauchbombe', unlock: 5, maxRank: 5,
    desc: (v) => `Alle Gegner treffen ${v.duration} s lang ${pct(v.blind)} schwächer.`,
  },
};

export function pct(x, d = 0) { return `${(x * 100).toFixed(d).replace('.', ',')} %`; }

// Spezialisierungen: bei Heldenstufe 10, 20 und 30 je eine von zwei Richtungen.
// Links eher Schutz/Streuung, rechts eher Schaden/Präzision. Wechseln ist (vorerst) kostenlos, Ränge bleiben erhalten.
export const SPEC_LEVELS = [10, 20, 30];
export const TALENTS = {
  bollwerk:          { hero: 'bruno', tier: 0, name: 'Bollwerk', short: 'Rüstung & Konter',
                       desc: (v) => `+${pct(v.armorPct)} Rüstung. ${pct(v.counter)} Chance, nach einem Treffer mit ${pct(v.counterDmg)} Schaden zurückzuschlagen.` },
  berserker:         { hero: 'bruno', tier: 0, name: 'Berserker', short: 'Wut bei wenig Leben',
                       desc: (v) => `+${pct(v.atkPct)} Angriff, dazu bis zu +${pct(v.rage)}, je weniger Leben Bruno hat.` },
  schildwall:        { hero: 'bruno', tier: 1, name: 'Schildwall', short: 'Beschützt die Gruppe',
                       desc: (v) => `Nimmt ${pct(v.dr)} weniger Schaden. ${pct(v.guard)} Chance, Angriffe auf die hintere Reihe abzufangen.` },
  blutrausch:        { hero: 'bruno', tier: 1, name: 'Blutrausch', short: 'Heilt sich beim Zuschlagen',
                       desc: (v) => `Heilt sich um ${pct(v.leech, 1)} des Schadens, den er austeilt.` },
  unerschuetterlich: { hero: 'bruno', tier: 2, name: 'Unerschütterlich', short: 'Mehr Leben',
                       desc: (v) => `+${pct(v.hpPct)} Leben. Eiserner Wille heilt zusätzlich ${pct(v.healPlus)} der Max-LP.` },
  raserei:           { hero: 'bruno', tier: 2, name: 'Raserei', short: 'Schneller zuschlagen',
                       desc: (v) => `+${pct(v.speed)} Angriffstempo.` },
  sturmpfeile:       { hero: 'wren', tier: 0, name: 'Sturmpfeile', short: 'Blitz trifft alle',
                       desc: (v) => `Jeder ${v.every}. Schuss ist ein Blitzpfeil: Er springt auf alle anderen Gegner über, je ${pct(v.chain)} Schaden.` },
  scharfschuetzin:   { hero: 'wren', tier: 0, name: 'Scharfschützin', short: 'Kritische Treffer',
                       desc: (v) => `+${pct(v.crit, 1)} Krit-Chance und +${pct(v.critDmg)} Krit-Schaden.` },
  gewitter:          { hero: 'wren', tier: 1, name: 'Gewitter', short: 'Stärkerer Pfeilregen',
                       desc: (v) => `Pfeilregen macht +${pct(v.rainPlus)} Schaden und betäubt alle Getroffenen ${String(v.stun).replace('.', ',')} s.` },
  schwachstelle:     { hero: 'wren', tier: 1, name: 'Schwachstelle', short: 'Gegen Elite & Bosse',
                       desc: (v) => `+${pct(v.bigDmg)} Schaden gegen Elite-Gegner und Bosse.` },
  sturmauge:         { hero: 'wren', tier: 2, name: 'Sturmauge', short: 'Schneller schießen',
                       desc: (v) => `+${pct(v.speed)} Angriffstempo. Adlerauge wirkt ${v.buffPlus} s länger.` },
  todesschuss:       { hero: 'wren', tier: 2, name: 'Todesschuss', short: 'Erledigt Angeschlagene',
                       desc: (v) => `+${pct(v.exec)} Schaden gegen Gegner unter ${pct(v.below)} Leben.` },
  pyromant:          { hero: 'fizzwick', tier: 0, name: 'Pyromant', short: 'Alles brennt',
                       desc: (v) => `+${pct(v.firePct)} Feuerschaden. Der Feuerball trifft alle Gegner mit voller Wucht.` },
  kryomant:          { hero: 'fizzwick', tier: 0, name: 'Kryomant', short: 'Eis verlangsamt',
                       desc: (v) => `Angriffe werden zu Eis und verlangsamen Gegner um ${pct(v.chill)}. +${pct(v.icePct)} Eisschaden.` },
  kettenmeister:     { hero: 'fizzwick', tier: 1, name: 'Kettenmeister', short: 'Blitz springt weiter',
                       desc: (v) => `Kettenblitz springt ${v.jumpsPlus} Gegner weiter und macht +${pct(v.chainPlus)} Schaden.` },
  arkanschild:       { hero: 'fizzwick', tier: 1, name: 'Arkaner Schild', short: 'Schützt die Gruppe',
                       desc: (v) => `Die ganze Gruppe nimmt ${pct(v.partyDr)} weniger Schaden, solange Fizzwick steht.` },
  elementarfokus:    { hero: 'fizzwick', tier: 2, name: 'Elementarfokus', short: 'Trifft Schwächen härter',
                       desc: (v) => `+${pct(v.weakDmg)} Schaden, wenn ein Gegner schwach gegen das Element ist.` },
  zeitkruemmer:      { hero: 'fizzwick', tier: 2, name: 'Zeitkrümmer', short: 'Kürzere Abklingzeiten',
                       desc: (v) => `Alle Zauber sind ${pct(v.cdr)} schneller wieder bereit.` },
  hueterin:          { hero: 'sela', tier: 0, name: 'Hüterin', short: 'Heilt alle',
                       desc: (v) => `Heilung +${pct(v.healPct)}. Heillicht heilt dazu alle anderen um ${pct(v.healAll)} davon.` },
  inquisitorin:      { hero: 'sela', tier: 0, name: 'Inquisitorin', short: 'Licht-Schaden',
                       desc: (v) => `+${pct(v.lightPct)} Lichtschaden. Läuterung ist ${pct(v.purgeCdr)} schneller wieder bereit.` },
  schutzengel:       { hero: 'sela', tier: 1, name: 'Schutzengel', short: 'Schneller wieder auf',
                       desc: (v) => `Gefallene stehen ${pct(v.reviveFast)} schneller wieder auf, mit ${pct(v.reviveHp)} statt 40 % Leben.` },
  kreuzzug:          { hero: 'sela', tier: 1, name: 'Kreuzzug', short: 'Stärkerer Segen',
                       desc: (v) => `Segen gibt zusätzlich +${pct(v.segenPlus)} Angriff und +${pct(v.segenSpeed)} Angriffstempo.` },
  gnade:             { hero: 'sela', tier: 2, name: 'Gnade', short: 'Öfter heilen',
                       desc: (v) => `Heillicht ist ${pct(v.healCdr)} schneller wieder bereit.` },
  sonnenzorn:        { hero: 'sela', tier: 2, name: 'Sonnenzorn', short: 'Läuterung betäubt',
                       desc: (v) => `Läuterung macht +${pct(v.purgePlus)} Schaden und betäubt alle ${String(v.purgeStun).replace('.', ',')} s.` },
  giftmischerin:     { hero: 'nyx', tier: 0, name: 'Giftmischerin', short: 'Gift für alle',
                       desc: (v) => `Gift wirkt +${pct(v.poisonPct)} stärker. Giftklinge vergiftet alle Gegner.` },
  meuchlerin:        { hero: 'nyx', tier: 0, name: 'Meuchlerin', short: 'Starke Eröffnung',
                       desc: (v) => `+${pct(v.opener)} Schaden gegen Gegner mit fast vollem Leben (über 80 %).` },
  schattentanz:      { hero: 'nyx', tier: 1, name: 'Schattentanz', short: 'Weicht aus',
                       desc: (v) => `${pct(v.dodge)} Chance, Angriffen auszuweichen.` },
  hinterhalt:        { hero: 'nyx', tier: 1, name: 'Hinterhalt', short: 'Stärkerer Schattenschritt',
                       desc: (v) => `Schattenschritt macht +${pct(v.stepPlus)} Schaden. Besiegt er das Ziel, ist er sofort wieder bereit.` },
  nebelmeisterin:    { hero: 'nyx', tier: 2, name: 'Nebelmeisterin', short: 'Dichterer Rauch',
                       desc: (v) => `Rauchbombe schwächt +${pct(v.smokePlus)} mehr und hält ${v.smokeTime} s länger.` },
  klingensturm:      { hero: 'nyx', tier: 2, name: 'Klingensturm', short: 'Schneller zustechen',
                       desc: (v) => `+${pct(v.speed)} Angriffstempo.` },
};
