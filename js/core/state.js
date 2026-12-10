// Spielstand: Form und Anfangswerte. Nur Daten, keine Logik.
// v5: Neustart mit dem rundenbasierten Spiel (der alte Idle-Stand wird nicht übernommen, nur gesichert).
export const SAVE_VERSION = 5;

export function createNewState(now = Date.now()) {
  return {
    version: SAVE_VERSION,
    createdAt: now,
    lastSeen: now,
    gold: 0,
    // Helden: Stufe, Erfahrung, Fähigkeits-Punkte und -Ränge, Verletzung
    heroes: {
      bruno: { level: 1, xp: 0, points: 0, ranks: {}, injuredUntil: 0 },
      wren: { level: 1, xp: 0, points: 0, ranks: {}, injuredUntil: 0 },
      fizzwick: { level: 1, xp: 0, points: 0, ranks: {}, injuredUntil: 0 },
      sela: { level: 1, xp: 0, points: 0, ranks: {}, injuredUntil: 0 },
      nyx: { level: 1, xp: 0, points: 0, ranks: {}, injuredUntil: 0 },
      theo: { level: 1, xp: 0, points: 0, ranks: {}, injuredUntil: 0 },
      linde: { level: 1, xp: 0, points: 0, ranks: {}, injuredUntil: 0 },
      pip: { level: 1, xp: 0, points: 0, ranks: {}, injuredUntil: 0 },
    },
    items: [],            // Ausrüstung in der Tasche (auch die angelegte)
    equip: { bruno: {}, wren: {}, fizzwick: {}, sela: {}, nyx: {}, theo: {}, linde: {}, pip: {} }, // Held → Platz → Teil-id
    herbs: 8,             // Kräuter (für die Kräuterhütte)
    stock: { heiltrank: 3, feuertrank: 1, verband: 2, frosttrank: 0 }, // Vorräte-Lager (der Rucksack wird daraus gepackt)
    village: {
      levels: { truhe: 1, taverne: 1, tempel: 1, kraeuter: 1 },
      chestSince: now,
      missions: { offers: [], active: [] },
      mercs: [],
      freeHealDay: '',
      epoch: 0,        // 0 Dorf, 1 Stadt, 2 Burg
      built: [],       // Sondergebäude auf den Bauplätzen (Reihenfolge = Bauplatz)
    },
    materials: {},        // Entwicklungs-Materialien (z. B. Glutschuppe)
    recruited: [],        // in der Taverne angeworbene Helden (Theo, Linde, Pip)
    party: ['bruno', 'wren', 'fizzwick', 'sela'], // zuletzt gewählte Aufstellung, Platz 1 zuerst
    progress: { area: 1, unlocked: 1, cleared: {}, runs: 0, wins: 0, bossKills: 0, hard: false, hardCleared: {} },
    tactics: null,        // laufender Dungeon-Lauf, wird nach jedem Zug gespeichert
    bestiary: {},         // Wissen über Gegner (Siege, Boss-Geheimnisse)
    notices: [],          // einmalige Hinweise
    stats: { goldEarned: 0, playTime: 0, fights: 0, elites: 0, kills: 0, combos: 0, brews: 0, missions: 0, forges: 0, dailyDone: 0, bestRarity: 0 },
    quests: { day: '', tasks: [], rerolls: 0, bonus: false },   // Tagesaufgaben (game/quests.js)
    achieved: [],                                                // abgeholte Erfolge
    settings: {},
  };
}
