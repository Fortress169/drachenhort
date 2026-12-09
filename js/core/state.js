// Spielstand: Form und Anfangswerte. Nur Daten, keine Logik.
// v5: Neustart mit dem rundenbasierten Spiel (der alte Idle-Stand wird nicht übernommen, nur gesichert).
export const SAVE_VERSION = 5;

export function createNewState(now = Date.now()) {
  return {
    version: SAVE_VERSION,
    createdAt: now,
    lastSeen: now,
    gold: 0,
    // Helden: Stufe und Erfahrung (Stufen kommen in Schritt 2)
    heroes: {
      bruno: { level: 1, xp: 0 },
      wren: { level: 1, xp: 0 },
      fizzwick: { level: 1, xp: 0 },
      sela: { level: 1, xp: 0 },
      nyx: { level: 1, xp: 0 },
    },
    party: ['bruno', 'wren', 'fizzwick', 'sela'], // zuletzt gewählte Aufstellung, Platz 1 zuerst
    progress: { area: 1, runs: 0, wins: 0, bossKills: 0 },
    tactics: null,        // laufender Dungeon-Lauf, wird nach jedem Zug gespeichert
    bestiary: {},         // Wissen über Gegner (Siege, Boss-Geheimnisse)
    notices: [],          // einmalige Hinweise
    stats: { goldEarned: 0, playTime: 0 },
    settings: {},
  };
}
