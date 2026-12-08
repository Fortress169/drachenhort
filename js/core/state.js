// Spielstand: Form und Anfangswerte. Nur Daten, keine Logik.
export const SAVE_VERSION = 1;

export function createNewState(now = Date.now()) {
  return {
    version: SAVE_VERSION,
    createdAt: now,
    lastSeen: now,
    gold: 0,
    hero: {
      level: 1,
      xp: 0,
      skillPoints: 0,
      skills: { schildstoss: 1, wirbelhieb: 0, eiserner: 0 },
    },
    training: { blade: 0, armor: 0 },
    progress: {
      area: 0,
      stage: 1,            // aktuelle Stufe im Gebiet (1–10)
      highestStage: 1,     // höchste freigeschaltete Stufe
      bossDefeated: [],    // je Gebiet true/false
      autoAdvance: true,
      blocked: null,       // { stage, power } nach Niederlage
    },
    stats: { kills: 0, goldEarned: 0, playTime: 0, bossKills: 0 },
    settings: {},
  };
}
