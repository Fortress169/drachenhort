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
    meterWindow: 60,     // Schadensanzeige: Sekunden Kampfzeit im gleitenden Fenster
    walkTime: 1.2,        // Laufzeit zwischen Wellen
    walkRegen: 0.08,      // Anteil Max-LP pro Sekunde beim Laufen
    clearTime: 1.0,       // Pause nach Stufen-Sieg
    defeatTime: 2.5,      // Pause nach Niederlage
    armorK: (s) => 20 + 4 * s, // Rüstungsformel: Reduktion = R / (R + K)
    variance: 0.1,        // ±10 % Schadensstreuung
    retryPowerFactor: 1.15, // gesperrte Stufe wird erneut versucht ab +15 % Kampfkraft
    reviveTime: 10,       // Sekunden, bis eine gefallene Heldin / ein gefallener Held wieder aufsteht
    reviveHp: 0.4,        // mit diesem Anteil der Max-LP
  },

  // Grundwerte je Held (Stufe 1) und Wachstum pro Stufe
  heroes: {
    bruno: { hp: 70, hpGrowth: 1.11, atk: 7, atkGrowth: 1.10, armor: 4, armorPerLevel: 1.2,
             interval: 1.1, crit: 0.05, critMult: 1.5 },
    wren:  { hp: 44, hpGrowth: 1.11, atk: 6.2, atkGrowth: 1.10, armor: 2, armorPerLevel: 0.7,
             interval: 0.95, crit: 0.10, critMult: 1.6 },
    fizzwick: { hp: 40, hpGrowth: 1.11, atk: 7.2, atkGrowth: 1.10, armor: 1.5, armorPerLevel: 0.6,
             interval: 1.3, crit: 0.06, critMult: 1.6 },
    sela:  { hp: 52, hpGrowth: 1.11, atk: 4.6, atkGrowth: 1.10, armor: 3, armorPerLevel: 0.9,
             interval: 1.25, crit: 0.05, critMult: 1.5 },
    nyx:   { hp: 46, hpGrowth: 1.11, atk: 4.4, atkGrowth: 1.10, armor: 2.5, armorPerLevel: 0.8,
             interval: 0.72, crit: 0.14, critMult: 1.8 },
  },
  // Wer nach welchem Boss (Gebiet) dazukommt
  bossRecruit: { 1: 'fizzwick', 2: 'sela', 3: 'nyx' },
  hero: {
    skillPointsPerLevel: 1,
    // Neue Helden starten auf Stufe 1. Aufholen: +catchUpPerLevel Erfahrung je Stufe Abstand zur Stärksten, höchstens ×catchUpMax
    catchUpPerLevel: 0.35,
    catchUpMax: 6,
    partySize: 4,         // so viele kämpfen gleichzeitig, der Rest wartet in der Reserve
    benchXp: 0.6,         // Anteil der Erfahrung, den die Reserve mitbekommt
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
  // Boss-Wut: Nach so vielen Sekunden Kampf wird jeder Boss alle 10 s stärker (Schaden und Tempo). Bosskämpfe sind damit begrenzt.
  bossFury: { after: 90, per10s: 0.25 },
  minion: { hp: 0.45, atk: 0.5, gold: 0.3, xp: 0.3 }, // gerufene Helfer (Kriegshorde), keine Beute
  guard:  { hp: 3, atk: 0.8, gold: 0.5, xp: 0.5 },    // Beschützer eines Bosses (Schamanen-Schutz), keine Beute

  // Dorf Moosbrunn. Kosten für das Upgrade VON Stufe L auf L+1: base × growth^L
  village: {
    storageHours: 8, // so viel Produktion passt ins Lager (= Offline-Obergrenze)
    // needsStage: nötiger Fortschritt für Stufe n. Fortschritt = Stufe im Flüsterwald (1–10), 11 = Grunzbart besiegt,
    // 12–21 = Stufe 1–10 in den Goblin-Höhlen, 22 = Brockenbauch besiegt
    dorfplatz: {
      capPerLevel: 3,            // andere Gebäude bis Stufe Dorfplatz × 3
      goldBonus: 0.05,           // +5 % Gold je Stufe über 1
      // 23–32 = Stufe 1–10 im Nebelfriedhof, 33 = Rasselbein besiegt, 34–43 Ork-Steppe, 44 = Grimmzahn besiegt,
      // 45–54 Frostgipfel, 55 = Glitzerkralle besiegt
      maxLevel: 13,
      needsStage: [0, 0, 3, 5, 8, 11, 15, 19, 25, 29, 34, 39, 45, 50],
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
    taverne: {
      recruit: { 2: 'wren' },   // Stufe → wer einzieht
      xpBonus: 0.05,            // +5 % Erfahrung je Stufe über 2
      needsStage: [0, 0, 6],    // Stufe 2 (Wren) ab Stufe 6 im Flüsterwald
      cost: { gold: [110, 1.9], holz: [30, 1.6] },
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
    plusBonus: 0.08,               // +8 % des Grundwerts je Verbesserungsstufe
    affixPlusBonus: 0.05,          // +5 % jeder Zusatzeigenschaft je Verbesserungsstufe
    maxPlus: 10,                  // zusätzlich begrenzt durch Schmiede-Stufe
    upgradeCost: { gold: [80, 1.6], staub: [6, 1.55] }, // × (1 + Gegenstandsstufe / 10)
    salvage: [1, 2, 5, 12, 30],   // Sternenstaub je Seltenheit, × (1 + Gegenstandsstufe / 10)
    kochtopfChance: 0.1,
    knochenmantelDodge: 1 / 6,    // Legendär „Rasselbeins Knochenmantel“: Angriff geht hindurch
    kriegshornEvery: 5, kriegshornStun: 1, // Legendär „Grimmzahns Kriegshorn“: jeder 5. Angriff betäubt
    glitzerChance: 0.35, glitzerSlow: 0.4, glitzerTime: 3, // Legendär „Glitzerkralles Schuppenpanzer“: Angreifer frieren
  },

  skills: {
    schildstoss: { cooldown: 8,  dmg: 1.6, dmgPerRank: 0.35, stun: 1.5 },
    wirbelhieb:  { cooldown: 10, dmg: 0.9, dmgPerRank: 0.25 },
    eiserner:    { cooldown: 16, heal: 0.15, healPerRank: 0.05, threshold: 0.6 },
    doppelschuss:{ cooldown: 6,  dmg: 0.75, dmgPerRank: 0.15 },
    pfeilregen:  { cooldown: 12, dmg: 0.7, dmgPerRank: 0.2 },
    adlerauge:   { cooldown: 18, crit: 0.15, critPerRank: 0.04, duration: 6 },
    feuerball:   { cooldown: 7,  dmg: 1.4, dmgPerRank: 0.3, splash: 0.5 },
    frostnova:   { cooldown: 12, dmg: 0.6, dmgPerRank: 0.15, slow: 0.35, slowTime: 4 },
    kettenblitz: { cooldown: 9,  dmg: 0.9, dmgPerRank: 0.2, jumps: 3 },
    // Heilung in Anteil von Selas Max-LP; wird nur gewirkt, wenn jemand unter healBelow steht
    heillicht:   { cooldown: 5,  heal: 0.45, healPerRank: 0.1, healBelow: 0.75 },
    segen:       { cooldown: 16, atk: 0.12, atkPerRank: 0.03, duration: 7 },
    laeuterung:  { cooldown: 11, dmg: 1.0, dmgPerRank: 0.25 },
    // Gift: Anteil von Nyx' Angriff pro Sekunde
    giftklinge:  { cooldown: 6,  dps: 0.45, dpsPerRank: 0.1, duration: 5 },
    schattenschritt: { cooldown: 10, dmg: 1.5, dmgPerRank: 0.3 },
    rauchbombe:  { cooldown: 18, blind: 0.25, blindPerRank: 0.04, duration: 5 },
  },

  // Spezialisierungen: Wert je Rang (Rang 1–5, 1 Skillpunkt je Rang). fix = unabhängig vom Rang.
  talents: {
    maxRank: 5,
    bollwerk:          { armorPct: 0.10, counter: 0.05, fix: { counterDmg: 0.8 } },
    berserker:         { atkPct: 0.04, rage: 0.06 },
    schildwall:        { dr: 0.03, guard: 0.10 },
    blutrausch:        { leech: 0.025 },
    unerschuetterlich: { hpPct: 0.06, healPlus: 0.04 },
    raserei:           { speed: 0.05 },
    sturmpfeile:       { chain: 0.15, fix: { every: 3 } },
    scharfschuetzin:   { crit: 0.015, critDmg: 0.10 },
    gewitter:          { rainPlus: 0.15, fix: { stun: 0.6 } },
    schwachstelle:     { bigDmg: 0.08 },
    sturmauge:         { speed: 0.04, buffPlus: 1 },
    todesschuss:       { exec: 0.10, fix: { below: 0.4 } },
    pyromant:          { firePct: 0.08, fix: { splashFull: 1 } },
    kryomant:          { icePct: 0.08, fix: { iceBasic: 1, chill: 0.25 } },
    kettenmeister:     { chainPlus: 0.10, fix: { jumpsPlus: 2 } },
    arkanschild:       { partyDr: 0.025 },
    elementarfokus:    { weakDmg: 0.08 },
    zeitkruemmer:      { cdr: 0.05 },
    hueterin:          { healPct: 0.08, fix: { healAll: 0.3 } },
    inquisitorin:      { lightPct: 0.08, fix: { purgeCdr: 0.3 } },
    schutzengel:       { reviveFast: 0.08, fix: { reviveHp: 0.7 } },
    kreuzzug:          { segenPlus: 0.03, segenSpeed: 0.03 },
    gnade:             { healCdr: 0.05 },
    sonnenzorn:        { purgePlus: 0.12, fix: { purgeStun: 1 } },
    giftmischerin:     { poisonPct: 0.10, fix: { poisonAll: 1 } },
    meuchlerin:        { opener: 0.12 },
    schattentanz:      { dodge: 0.04 },
    hinterhalt:        { stepPlus: 0.15, fix: { stepReset: 1 } },
    nebelmeisterin:    { smokePlus: 0.03, fix: { smokeTime: 2 } },
    klingensturm:      { speed: 0.05 },
  },
};
