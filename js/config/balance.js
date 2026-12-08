// Zentrale Balancing-Werte. Alle Zahlen zum Feintunen stehen hier.
// s = globale Stufe (Gebiet 1 Stufe 1 = 1, Gebiet 2 Stufe 1 = 11, ...)

export const BALANCE = {
  offline: {
    capHours: 8,          // Obergrenze Offline-Fortschritt
    minSecondsForPopup: 60, // ab wann "Willkommen zurück" erscheint
    step: 0.25,           // Simulationsschritt offline (Sekunden)
  },

  combat: {
    step: 0.05,           // fester Logik-Schritt online (Sekunden)
    wavesPerStage: 5,
    stagesPerArea: 10,
    walkTime: 1.2,        // Laufzeit zwischen Wellen
    walkRegen: 0.08,      // Anteil Max-LP pro Sekunde beim Laufen
    clearTime: 1.0,       // Pause nach Stufen-Sieg
    defeatTime: 2.5,      // Pause nach Niederlage
    armorK: (s) => 20 + 4 * s, // Rüstungsformel: Reduktion = R / (R + K)
    variance: 0.1,        // ±10 % Schadensstreuung
    retryPowerFactor: 1.15, // gesperrte Stufe wird erneut versucht ab +15 % Kampfkraft
  },

  hero: {
    hp: 70, hpGrowth: 1.11,
    atk: 7, atkGrowth: 1.10,
    armor: 4, armorPerLevel: 1.2,
    interval: 1.1,        // Sekunden pro Angriff
    crit: 0.05, critMult: 1.5,
    skillPointsPerLevel: 1,
  },

  xpToNext: (level) => Math.round(40 * Math.pow(level, 2.5)),

  enemy: {
    hpBase: 18, hpGrowth: 1.235,
    atkBase: 4, atkGrowth: 1.185,
    goldBase: 2, goldGrowth: 1.15,
    xpBase: 4, xpGrowth: 1.12,
  },
  elite: { hp: 3, atk: 1.4, gold: 4, xp: 3 },
  boss:  { hp: 16, atk: 2.2, gold: 40, xp: 20 },

  // Dorf Moosbrunn. Kosten für das Upgrade VON Stufe L auf L+1: base × growth^L
  village: {
    storageHours: 8, // so viel Produktion passt ins Lager (= Offline-Obergrenze)
    dorfplatz: {
      maxLevel: 5,
      capPerLevel: 3,            // andere Gebäude bis Stufe Dorfplatz × 3
      goldBonus: 0.05,           // +5 % Gold je Stufe über 1
      needsStage: [0, 0, 3, 5, 8, 11], // nötige höchste Stufe für Dorfplatz-Stufe n (11 = Boss besiegt)
      cost: { gold: [150, 3.0], holz: [40, 2.4] },
    },
    holzfaeller: {
      perHour: 90, perHourGrowth: 1.3,
      cost: { gold: [20, 1.6], holz: [0, 1] },
    },
    farm: {
      unlockStage: 3, hpBonus: 0.08,
      cost: { gold: [40, 1.62], holz: [12, 1.45] },
    },
    schmiede: {
      unlockStage: 5, atkBonus: 0.08,
      cost: { gold: [55, 1.62], holz: [16, 1.45] },
    },
  },

  // Ausrüstung & Beute
  loot: {
    bagSize: 30,
    dropChance: { normal: 0.01, elite: 0.15, boss: 1 },
    bossDrops: 2,
    // Gewichte für Seltenheit: [Gewöhnlich, Ungewöhnlich, Selten, Episch, Legendär]
    rarityWeights: {
      normal: [70, 25, 5, 0, 0],
      elite:  [30, 45, 20, 5, 0],
      boss:   [0, 25, 45, 25, 5],
    },
    legendaryPity: 8,             // spätestens beim 8. Boss-Sieg ohne Legendär gibt es eins
    rarityMult: [1, 1.15, 1.3, 1.5, 1.75], // Grundwert-Faktor je Seltenheit
    affixCount: [0, 1, 2, 3, 3],
    // Grundwerte je Platz, wachsen mit der Gegenstandsstufe (= globale Stufe, wo es fiel)
    base: {
      weapon: { stat: 'atk',   value: 1.4, growth: 1.12 },
      armor:  { stat: 'armor', value: 2,   growth: 1.10 },
      helm:   { stat: 'hp',    value: 9,   growth: 1.12 },
      amulet: { stat: 'crit',  value: 0.015, growth: 1.0 },
    },
    // Zusatzeigenschaften: Spanne [min, max] bei Gewöhnlich, wird mit der Seltenheit größer
    affixes: {
      atkPct:  [0.02, 0.05],
      hpPct:   [0.03, 0.06],
      armor:   [1, 3],          // × Wachstum der Gegenstandsstufe
      crit:    [0.008, 0.018],
      critDmg: [0.05, 0.12],
      speed:   [0.02, 0.04],
      goldPct: [0.05, 0.12],
      xpPct:   [0.05, 0.12],
    },
    affixRarityMult: [1, 1, 1.2, 1.45, 1.7],
    plusBonus: 0.08,               // +10 % der Grundwerte je Verbesserungsstufe
    maxPlus: 10,                  // zusätzlich begrenzt durch Schmiede-Stufe
    upgradeCost: { gold: [80, 1.6], staub: [6, 1.55] }, // × (1 + Gegenstandsstufe / 10)
    salvage: [1, 2, 5, 12, 30],   // Sternenstaub je Seltenheit, × (1 + Gegenstandsstufe / 10)
    kochtopfChance: 0.1,          // Legendär „Grunzbarts Kochtopf“: Angreifer lacht sich kaputt
  },

  skills: {
    schildstoss: { cooldown: 8,  dmg: 1.6, dmgPerRank: 0.35, stun: 1.5 },
    wirbelhieb:  { cooldown: 10, dmg: 0.9, dmgPerRank: 0.25 },
    eiserner:    { cooldown: 16, heal: 0.15, healPerRank: 0.05, threshold: 0.6 },
  },
};
