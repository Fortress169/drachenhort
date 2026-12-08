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
};

export const KIND_NAMES = { humanoid: 'Humanoid', natur: 'Natur', untot: 'Untot' };

export const BUILDINGS = {
  dorfplatz:   { name: 'Dorfplatz',  text: 'Das Herz von Moosbrunn. Erlaubt höhere Stufen für alle anderen Gebäude.' },
  holzfaeller: { name: 'Holzfäller', text: 'Schlägt Holz im Flüsterwald, auch wenn du nicht da bist.' },
  farm:        { name: 'Farm',       text: 'Deftiges Essen macht Bruno zäher.' },
  schmiede:    { name: 'Schmiede',   text: 'Schärfere Klingen, härtere Schläge.' },
};

export const HERO = { id: 'bruno', name: 'Bruno', className: 'Krieger' };

export const SKILLS = {
  schildstoss: {
    name: 'Schildstoß', unlock: 1, maxRank: 5,
    desc: (v) => `Stößt den vordersten Gegner für ${pct(v.dmg)} Schaden und betäubt ihn ${v.stun} s.`,
  },
  wirbelhieb: {
    name: 'Wirbelhieb', unlock: 3, maxRank: 5,
    desc: (v) => `Trifft alle Gegner für ${pct(v.dmg)} Schaden.`,
  },
  eiserner: {
    name: 'Eiserner Wille', unlock: 5, maxRank: 5,
    desc: (v) => `Heilt ${pct(v.heal)} der Max-LP, sobald Bruno unter ${pct(v.threshold)} fällt.`,
  },
};

function pct(x) { return `${Math.round(x * 100)} %`; }
