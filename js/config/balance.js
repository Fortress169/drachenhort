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
    hpBase: 18, hpGrowth: 1.21,
    atkBase: 4, atkGrowth: 1.17,
    goldBase: 2, goldGrowth: 1.15,
    xpBase: 4, xpGrowth: 1.12,
  },
  elite: { hp: 3, atk: 1.4, gold: 4, xp: 3 },
  boss:  { hp: 14, atk: 2.2, gold: 40, xp: 20 },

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

  skills: {
    schildstoss: { cooldown: 8,  dmg: 1.6, dmgPerRank: 0.35, stun: 1.5 },
    wirbelhieb:  { cooldown: 10, dmg: 0.9, dmgPerRank: 0.25 },
    eiserner:    { cooldown: 16, heal: 0.15, healPerRank: 0.05, threshold: 0.6 },
  },
};
