// Inhalte: Gebiete, Gegner, Helden, Skills. Zahlen zum Balancing in balance.js.

export const AREAS = [
  {
    id: 'fluesterwald',
    name: 'Flüsterwald',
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
                   stoneskin: { every: 12, duration: 4, reduce: 0.7 } },
};

export const KIND_NAMES = { humanoid: 'Humanoid', natur: 'Natur', untot: 'Untot', riese: 'Riese' };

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
};

// Helden. weapon: Geschlecht und Namen der Waffen, die nur dieser Held tragen kann.
export const HEROES = {
  bruno: { name: 'Bruno', className: 'Krieger', role: 'Hält die Gegner auf sich.',
           weapon: { gender: 'n', nouns: ['Holzschwert', 'Kurzschwert', 'Breitschwert', 'Runenklinge'] } },
  wren:  { name: 'Wren', className: 'Bogenschützin', role: 'Schießt aus der zweiten Reihe.',
           weapon: { gender: 'm', nouns: ['Kurzbogen', 'Jagdbogen', 'Langbogen', 'Elfenbogen'] } },
};
export const HERO_IDS = ['bruno', 'wren'];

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
};
