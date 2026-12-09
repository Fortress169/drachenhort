// Spielstand: Form und Anfangswerte. Nur Daten, keine Logik.
export const SAVE_VERSION = 4;

export function createNewState(now = Date.now()) {
  return {
    version: SAVE_VERSION,
    createdAt: now,
    lastSeen: now,
    gold: 0,
    heroes: {
      bruno: { level: 1, xp: 0, skillPoints: 0, skills: { schildstoss: 1, wirbelhieb: 0, eiserner: 0 }, spec: [null, null, null], talent: [0, 0, 0] },
      wren:  { level: 1, xp: 0, skillPoints: 0, skills: { doppelschuss: 1, pfeilregen: 0, adlerauge: 0 }, spec: [null, null, null], talent: [0, 0, 0] },
      fizzwick: { level: 1, xp: 0, skillPoints: 0, skills: { feuerball: 1, frostnova: 0, kettenblitz: 0 }, spec: [null, null, null], talent: [0, 0, 0] },
      sela: { level: 1, xp: 0, skillPoints: 0, skills: { heillicht: 1, segen: 0, laeuterung: 0 }, spec: [null, null, null], talent: [0, 0, 0] },
      nyx: { level: 1, xp: 0, skillPoints: 0, skills: { giftklinge: 1, schattenschritt: 0, rauchbombe: 0 }, spec: [null, null, null], talent: [0, 0, 0] },
    },
    party: ['bruno'],     // wer mitkämpft (Reihenfolge = vorne nach hinten, höchstens 4)
    bench: [],            // Reserve: gehört zur Truppe, kämpft gerade nicht
    resources: { holz: 0, staub: 0 },
    inventory: {
      equipped: {           // je Held
        bruno: { weapon: null, armor: null, helm: null, amulet: null },
        wren:  { weapon: null, armor: null, helm: null, amulet: null },
        fizzwick: { weapon: null, armor: null, helm: null, amulet: null },
        sela: { weapon: null, armor: null, helm: null, amulet: null },
        nyx: { weapon: null, armor: null, helm: null, amulet: null },
      },
      bag: [],
      nextId: 1,
      autoSalvage: [false, false, false, false, false], // je Seltenheit
      bossesSinceLegendary: 0,
    },
    village: {
      buildings: { dorfplatz: 1, holzfaeller: 1, farm: 0, schmiede: 0, taverne: 1 },
      stored: { holz: 0 },
    },
    notices: [],          // einmalige Hinweise (z. B. nach Updates)
    progress: {
      area: 0,
      stage: 1,            // aktuelle Stufe im Gebiet (1–10)
      highest: [1],        // je Gebiet: höchste freigeschaltete Stufe (Länge = freigeschaltete Gebiete)
      bossDefeated: [],    // je Gebiet true/false
      autoAdvance: true,
      blocked: null,       // { stage, power } nach Niederlage
    },
    stats: { kills: 0, goldEarned: 0, playTime: 0, bossKills: 0 },
    settings: {},
    tactics: null,        // laufender Dungeon-Lauf (Prototyp P1), wird nach jedem Zug gespeichert
  };
}
