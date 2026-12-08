# Drachenhort

Ein gemütliches Offline-Fantasy-Idle-RPG für das iPhone, gebaut als Progressive Web App.
Kein Framework, kein Build-Schritt, keine externen Abhängigkeiten.

**Spielen:** https://fortress169.github.io/drachenhort/
Auf dem iPhone in Safari öffnen → Teilen → „Zum Home-Bildschirm“.

## Dokumente
- `CLAUDE.md`: Projektauftrag und Arbeitsweise
- `GAME_DESIGN.md`: Spieldesign (Core Loop, Gebiete, Helden, Gebäude, Progression)
- `STYLEGUIDE.md`: Farben, Formen, Schrift
- `CHANGELOG.md`: Änderungen pro Version

## Ordnerstruktur
```
index.html, manifest.json, sw.js   PWA-Grundgerüst (sw.js = Offline-Cache)
css/style.css                      Gesamtes Styling mit Styleguide-Tokens
icons/                             App-Icons (PNG, aus tools/icon.svg gerendert)
js/main.js                         Einstieg: verbindet alles, Spielschleife
js/config/balance.js               ALLE Balancing-Zahlen (Kurven, Kosten, Drops)
js/config/content.js               Inhalte: Gebiete, Gegner, Helden, Skills
js/config/version.js               App-Version (muss zu sw.js passen)
js/core/                           Zustand, Speichern/Migration, Event-Bus
js/game/                           Spiellogik ohne Darstellung (Kampf, Held, Offline)
js/ui/                             Darstellung: Canvas-Szene, Figuren, Tabs, Modals
tools/                             Entwicklungs-Werkzeuge (nicht Teil der App)
```

## Grundprinzipien
- **Logik und Darstellung sind getrennt.** `js/game/` kennt kein DOM und kein Canvas. Deshalb läuft die Logik auch in Node für Simulationen.
- **Zeit-Deltas statt Frames:** Die Logik läuft in festen 50-ms-Schritten, unabhängig von der Bildrate.
- **Offline-Fortschritt** ist dieselbe Kampf-Simulation im Zeitraffer (Obergrenze in `balance.js`).
- **Spielstände** haben eine Versionsnummer. Neue Versionen migrieren alte Stände (`js/core/save.js`), vor jeder Migration wird eine Sicherung angelegt.

## Debug-Modus
Tab „Mehr“ → 5× auf „Version“ tippen: Zeit vorspulen, Gold, Heldenstufe, Tempo ×4/×16, Spielstand zurücksetzen.

## Entwicklung
- `node tools/sim.mjs [stunden] [sessionMinuten]`: Balancing-Simulation im Zeitraffer
- `node tools/check.mjs`: Prüft vor dem Veröffentlichen, ob Versionen übereinstimmen und alle Dateien im Offline-Cache stehen
- `node tools/make-icons.mjs`: Icons neu rendern (braucht Playwright)

**Bei jeder Veröffentlichung:** Version in `js/config/version.js` **und** `sw.js` erhöhen, sonst bekommt das iPhone das Update nicht.
