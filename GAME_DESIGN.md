# Drachenhort – Game Design

> Variante A: „Das Bilderbuch-Dorf“
> Stand: Phase 0 (Konzept). Alle Zahlen sind Startwerte und werden in Phase 5 feinjustiert.

---

## 1. Story-Aufhänger

Das Dorf **Moosbrunn** lag friedlich am Rand des Flüsterwalds, bis der Drache **Aschenschwinge** kam.
Er brannte alles nieder und verschleppte die Dorfbewohner zu seinen Verbündeten: Goblins,
Untote, Orks und Frostwesen. Übrig geblieben sind eine schiefe Taverne und **Bruno**,
ein Krieger mit mehr Mut als Verstand.

Du baust Moosbrunn wieder auf und schickst Helden Gebiet für Gebiet in Richtung Drachenberg.
Jeder besiegte Gebietsboss befreit einen **Dorfbewohner**. Er kehrt heim und schaltet ein
neues Gebäude frei. Am Ende wartet Aschenschwinge.

Der Ton ist charmant und leicht augenzwinkernd: Goblins tragen Topfhelme, Skelette klappern verlegen,
und besiegte Gegner zerfallen zu **goldenem Glitzerstaub** oder einem Rauchwölkchen.

---

## 2. Core Loop

```
 ┌──────────────────────────────────────────────────────────────┐
 │  Helden kämpfen automatisch  ──►  Gold, XP, Beute, Staub     │
 │          ▲                                    │              │
 │          │                                    ▼              │
 │  Helden werden stärker  ◄──  Ich entscheide: ausrüsten,      │
 │  (Boni aus dem Dorf)         Skills wählen, Gebäude bauen    │
 │          ▲                                    │              │
 │          │                                    ▼              │
 │  Gebäude geben Boni  ◄──────  Dorf produziert Holz, Stein,   │
 │  & schalten Neues frei        Mana, Gold – auch offline      │
 └──────────────────────────────────────────────────────────────┘
```

### Die typische 1–5-Minuten-Session
1. **Öffnen** → das „Willkommen zurück“-Fenster zeigt, wie weit die Helden gekommen sind und was sie und das Dorf gesammelt haben.
2. **Einsammeln** → ein Tipp auf „Alles einsammeln“, mit Münzregen-Animation.
3. **1–3 Entscheidungen**, die das Spiel mit roten Punkten (Badges) anzeigt:
   - Neues Item ist besser → mit einem Tipp anlegen (grüner Pfeil zeigt Verbesserung)
   - Skillpunkt verfügbar → Skill wählen
   - Gebäude-Upgrade bezahlbar → bauen
   - Auftrag erfüllt → Belohnung abholen
4. **Schließen.** Die Helden kämpfen weiter.

### Design-Regeln gegen Frust
- **Keine Bauzeiten.** Upgrades wirken sofort, wenn man sie bezahlen kann.
- **Kein Game Over.** Scheitert die Gruppe an einer Stufe, geht sie automatisch eine Stufe zurück und sammelt dort weiter. Der Boss wird automatisch erneut versucht, sobald die Gruppe spürbar stärker ist, alternativ per Knopf.
- **Keine Tages-Timer, kein FOMO.** Aufträge erneuern sich, sobald man sie abholt, nicht um Mitternacht.
- **Kein voller Rucksack.** Die automatische Zerlegung schlechter Beute schaltet sich früh frei.
- **Immer etwas in Reichweite.** Das nächste Upgrade oder Ziel ist fast immer innerhalb von 1–2 Sessions erreichbar.

---

## 3. Ressourcen

| Ressource | Icon | Quelle | Verwendung |
|---|---|---|---|
| **Gold** | Münze | Gegner, Schatzkammer | Gebäude, Item-Verbesserung, Helden anwerben |
| **XP** | Stern | Gegner (pro Held) | Heldenstufen → Werte + Skillpunkte |
| **Holz** | Holzstapel | Holzfäller | Gebäude |
| **Stein** | Steinblock | Steinbruch (später auch Höhlen-Drops) | Gebäude (ab mittlerer Stufe) |
| **Mana-Kristalle** | blauer Kristall | Magierturm, Elite-Gegner | Element-Runen, Skill-Umverteilung |
| **Sternenstaub** | Glitzerhäufchen | Zerlegen von Ausrüstung | Ausrüstung in der Schmiede verbessern |
| **Drachenglut** *(Phase 7)* | Flamme | Prestige | Dauerhafte Boni |

Die Ressourcen werden bewusst knapp gehalten: 6 aktive plus 1 für Prestige. Jede hat genau einen klaren Zweck.

**Lager:** Die Produktion sammelt sich in den Gebäuden. Kleine Bubbles über den Dächern zeigen, dass dort etwas wartet.
Die Lagergrenze entspricht der Offline-Obergrenze (s. u.), damit nichts verfällt, wenn man innerhalb dieser Zeit wiederkommt.

---

## 4. Kampf

### Ablauf
- Jedes **Gebiet** hat **10 Stufen**. Jede Stufe besteht aus **5 Wellen** mit 1–3 Gegnern.
- In Welle 5 jeder Stufe kämpft ein **Elite-Gegner**: größer, mit goldenem Rand, besserer Beute und Chance auf Mana.
- **Stufe 10 ist der Gebietsboss.** Der erste Sieg befreit einen Dorfbewohner und öffnet das nächste Gebiet.
- Die Helden laufen von links nach rechts durch die gemalte Gebietsszene, Gegner kommen von rechts.
  Die Szene liegt in der oberen Bildschirmhälfte, der Daumen-Bereich unten bleibt frei für die Bedienung.

### Kampfsystem (automatisch, echtzeitbasiert)
- Jeder Held und jeder Gegner hat einen **Angriffstakt** (z. B. 1 Angriff / 1,2 s).
- **Skills** lösen automatisch aus, sobald ihre Abklingzeit vorbei ist. Heilung zielt auf den verletztesten Helden.
- Gegner greifen bevorzugt den **Krieger** an (Spott), sonst ein zufälliges Ziel.
- Ein besiegter Held steht nach 10 s wieder auf. Der Tempel verkürzt diese Zeit, die Klerikerin hat einen Sofort-Wiederbeleber.
- Fällt die ganze Gruppe, geht sie eine Stufe zurück (siehe Frust-Regeln).
- Die Logik läuft mit Zeit-Deltas. Offline wird **nicht Frame für Frame simuliert**, sondern über die gemessene Siegrate und die Kampfzeit pro Stufe hochgerechnet.

### Werte
| Wert | Wirkung |
|---|---|
| Leben (LP) | klar |
| Angriff | Basisschaden |
| Rüstung | reduziert erlittenen Schaden: `Schaden × 100 / (100 + Rüstung)` |
| Tempo | Angriffe pro Sekunde |
| Krit-Chance / Krit-Schaden | Start 5 % / ×1,5 |
| Element | Feuer, Eis, Blitz, Licht, Schatten oder physisch |

### Elemente
Jeder Gegner hat einen **Wesens-Typ**. Seine Schwäche und Resistenz stehen als kleine Icons neben dem Lebensbalken.

| Element | Stark gegen (×1,5) | Schwach gegen (×0,5) |
|---|---|---|
| 🔥 Feuer | Natur, Frost | Feuerwesen, Drachen |
| ❄️ Eis | Feuerwesen, Drachen | Frost |
| ⚡ Blitz | Gepanzerte (Orks, Golems) | Natur |
| ☀️ Licht | Untote | – |
| 🌑 Schatten | Humanoide (Goblins, Orks) | Untote |
| ⚔️ Physisch | – | Geister (×0,5) |

Dadurch zählt die Gruppen-Zusammenstellung: Im Friedhof glänzt die Klerikerin, am Drachenberg der Eis-Magier.

---

## 5. Heldenklassen

Die Gruppe hat bis zu **4 Plätze** bei **5 Klassen**. Eine Klasse bleibt also immer in Reserve, und das ist eine echte Entscheidung.
Reserve-Helden bekommen anteilig XP (Taverne: 25 % → 75 %).

Jede Klasse hat **3 aktive Skills**, die automatisch auslösen, und eine **Passive**.
Bei Stufe **10, 20 und 30** wählt man zwischen **2 Spezialisierungen**. Diese Wahl prägt die Spielweise
und kann im Magierturm gegen Mana-Kristalle zurückgesetzt werden.

| Klasse | Rolle | Element | Freischaltung | Skills (Beispiele) | Spezialisierungen |
|---|---|---|---|---|---|
| **Krieger** (Bruno) | Tank, zieht Angriffe auf sich | Physisch | Start | Schildstoß (Betäubung), Wirbelhieb (Fläche), Eiserner Wille (Schild) | *Bollwerk* (mehr Rüstung, Konter) ↔ *Berserker* (mehr Schaden bei wenig LP) |
| **Bogenschützin** (Wren) | Einzelziel-Schaden | Physisch / Blitz | Tavernen-Stufe 2 (Tag 1) | Doppelschuss, Pfeilregen, Adlerauge (Krit-Buff) | *Sturmpfeile* (Blitz) ↔ *Scharfschützin* (Krit) |
| **Klerikerin** (Sela) | Heilung, Support | Licht | Boss Gebiet 1 befreit sie (Tag 2) | Heillicht, Segen (Angriff +), Läuterung (Licht-Fläche) | *Hüterin* (Heilung, Wiederbelebung) ↔ *Inquisitorin* (Licht-Schaden) |
| **Magier** (Fizzwick) | Flächenschaden, Elemente | Feuer / Eis / Blitz | Boss Gebiet 2 (Tag 4) | Feuerball, Frostnova (Verlangsamung), Kettenblitz | *Pyromant* ↔ *Kryomant*. Der Blitz-Skill bleibt in beiden Zweigen |
| **Schurke** (Nyx) | Krit, Gift, Ausweichen | Schatten | Boss Gebiet 3 (Tag 6) | Schattenschritt, Giftklinge (Schaden über Zeit), Meucheln (Exekution < 20 % LP) | *Assassine* ↔ *Giftmischer* |

**Heldenstufen:** Die Obergrenze liegt in den ersten 2 Wochen bei **Stufe 50**. Jede Stufe bringt feste Wertzuwächse je Klasse und
**1 Skillpunkt** für Skill-Ränge (1–5 pro Skill).

---

## 6. Gebiete & Gegner

Jedes Gebiet hat eine eigene Farbstimmung, 4 Gegnertypen plus Elite-Varianten und einen Boss.

| # | Gebiet | Farbstimmung | Gegner (Wesens-Typ) | Boss | Befreit |
|---|---|---|---|---|---|
| 1 | **Flüsterwald** | Moosgrün, Honiggold, Sonnenflecken | Goblin-Späher (Humanoid), Wildwolf (Natur), Pilzling (Natur), Verirrtes Skelett (Untot) | **Grunzbart**, Goblin-Häuptling mit Kochtopfhelm | Schmiedin **Hilde** → Schmiede, + Klerikerin Sela |
| 2 | **Goblin-Höhlen** | Türkis, Fackelorange, Kristallglitzern | Goblin-Krieger (Humanoid), Höhlenfledermaus (Natur), Glibberschleim (Natur), Goblin-Schamane (Humanoid, heilt) | **Brockenbauch**, Höhlentroll (gepanzert) | Steinmetz **Oskar** → Steinbruch, + Magier Fizzwick |
| 3 | **Nebelfriedhof** | Lavendel, Mintgrün-Geisterlicht, Mondblau | Klapperskelett (Untot), Skelett-Bogner (Untot), Irrlicht-Geist (Untot, Geist), Grabwichtel (Untot) | **Rasselbein**, der Knochenkönig | Priester **Anselm** → Tempel, + Schurke Nyx |
| 4 | **Ork-Steppe** | Ocker, Sandrot, Abendhimmel | Ork-Raufbold (Humanoid, gepanzert), Warg-Reiter (Humanoid), Ork-Schamane (Humanoid), Steingolem (gepanzert) | **Grimmzahn**, Ork-Kriegsfürst | Schatzmeisterin **Goldine** → Schatzkammer |
| 5 | **Frostgipfel** | Eisblau, Weiß, Polarlicht | Eiswolf (Frost), Schneeyeti (Frost), Frostgeist (Frost, Geist), Eis-Elementar (Frost, gepanzert) | **Glitzerkralle**, die Frostwyrm. Der **erste Drache** | Zauberin **Mirabel** → Magierturm-Stufen 10+ |
| 6 | **Glutberg** | Glutrot, Orange, Aschgrau | Feuersalamander (Feuer), Magma-Golem (Feuer, gepanzert), Drachenkultist-Kobold (Humanoid), Jungdrache (Drache) | **Aschenschwinge**, der Drache | Das ganze Dorf feiert → Prestige freigeschaltet |

Bosse haben **1–2 eigene Mechaniken**, z. B. Grunzbart ruft Goblin-Späher und Rasselbein setzt sich nach dem ersten „Tod“ wieder zusammen.
Glitzerkralle hat eine Frost-Atem-Fläche, Aschenschwinge eine Feuerphase, in der Eis-Schaden doppelt zählt.

---

## 7. Ausrüstung

**4 Plätze:** Waffe, Rüstung, Helm, Amulett.

| Seltenheit | Farbe | Bonus-Eigenschaften | Quelle |
|---|---|---|---|
| Gewöhnlich | Grau | 0 | überall |
| Ungewöhnlich | Grün | 1 | überall |
| Selten | Blau | 2 | ab Gebiet 1 Stufe 5, Elite |
| Episch | Lila | 3 | Elite, Bosse |
| Legendär | Orange | 3 + Spezialeffekt | nur Bosse, kleine Chance (mit Glücksschutz: garantiert nach X Kills) |

- **Gegenstandsstufe** = Stufe des Gebiets, in dem das Item fiel. Neuere Gebiete bringen bessere Basiswerte.
- **Bonus-Eigenschaften:** +Angriff %, +LP %, +Rüstung, +Tempo %, +Krit, +Elementschaden %, +Goldfund %, +XP %.
- **Legendäre Beispiele:** *Grunzbarts Kochtopf* (Helm: 10 % Chance, Gegner lachen sich kampfunfähig), *Rasselbeins Krone* (Licht-Schaden heilt).
- **Schmiede:** Items mit Gold und Sternenstaub verbessern, von +1 bis +10. Das klappt immer, es gibt **keine Fehlschläge**.
- **Zerlegen** gibt Sternenstaub. Die **Auto-Zerlegung** nach Seltenheit schaltet sich mit Schmiede-Stufe 2 frei.
- **Rucksack:** 30 Plätze, über die Schmiede erweiterbar. Ist er voll, wird automatisch zerlegt statt verworfen.

---

## 8. Das Dorf Moosbrunn

Moosbrunn ist eine waagerecht wischbare Bilderbuch-Szene mit festen Bauplätzen. Jedes Gebäude hat **sichtbare Ausbaustufen**:
Stufe 1–4 Holzhütte, 5–9 Fachwerk, 10–14 Stein mit Fahne, 15+ prächtig mit Goldverzierung.
Upgrades wirken **sofort**. Zu sehen sind ein Baugerüst-Puff und dann das neue Gebäude.

| Gebäude | Freischaltung | Produziert | Boni für Helden / Spiel |
|---|---|---|---|
| **Dorfplatz** (Brunnen) | Start | – | Legt die Höchststufe aller anderen Gebäude fest. Für das Upgrade braucht man Gebietsfortschritt (Boss-Siege). |
| **Taverne** | Start | – | Helden anwerben, Gruppengröße (2 → 3 → 4), Reserve-XP % |
| **Holzfäller** | Start | Holz | – |
| **Farm** | Gebiet 1 Stufe 3 | – | +Max-LP %, LP-Regeneration außerhalb von Kämpfen |
| **Schmiede** | Boss 1 (Hilde) | – | Item-Verbesserung, Auto-Zerlegung, Rucksackplätze, +Waffenschaden % |
| **Steinbruch** | Boss 2 (Oskar) | Stein | +Rüstung % |
| **Magierturm** | Gebiet 2 Stufe 5 | Mana-Kristalle | Element-Runen (+Feuer %, +Eis % …), Skill-Umverteilung |
| **Tempel** | Boss 3 (Anselm) | – | Kürzere Wiederbelebung, +Heilung %, +Licht % |
| **Schatzkammer** | Boss 4 (Goldine) | Gold | +Goldfund %, Offline-Obergrenze +1 h je 2 Stufen |

### Wie Helden und Dorf sich gegenseitig verstärken
- **Helden → Dorf:** Gold und Boss-Siege (befreite Bewohner, Dorfplatz-Upgrades) treiben den Ausbau.
- **Dorf → Helden:** Prozent-Boni, neue Helden, bessere Ausrüstung.
- So hat man fast immer zwei Fortschrittswege. Hängt der Kampf, hilft das Dorf und umgekehrt.

---

## 9. Idle & Offline

- **Offline-Obergrenze:** 8 h zum Start, mit der Schatzkammer bis 12 h. Über Nacht geht damit nichts verloren.
- **Offline-Kampf:** Die Gruppe farmt die höchste Stufe, die sie sicher schafft, mit 100 % Effizienz (kein künstlicher Abzug).
  Bosse werden offline **nicht** angegriffen. Boss-Siege passieren, wenn man zuschaut, damit man den Moment erlebt.
- **„Willkommen zurück“:** abwesende Zeit, Gold, XP, Stufenaufstiege, beste Beute (mit Seltenheits-Leuchten) und gefüllte Lager.

---

## 10. Aufträge & Ziele

- **Chronik (Hauptquest):** eine Kette von Story-Zielen, z. B. „Besiege Grunzbart“ oder „Baue die Schmiede“. Sie dient gleichzeitig als sanftes Tutorial.
- **Aufträge:** Es gibt immer **3 kleine Kurzziele**, die in 1–2 Sessions erreichbar sind, z. B. „Verbessere ein Item auf +3“ oder „Besiege 50 Untote“.
  Nach dem Abholen kommt sofort ein neuer Auftrag. Belohnung: Gold, Mana und gelegentlich Sternenstaub.
- **Erfolge** *(Phase 7):* langfristige Meilensteine mit kleinen dauerhaften Boni.

---

## 11. Progression: ca. 2 Wochen (bei ~6–8 kurzen Sessions pro Tag)

| Zeitraum | Gebiet | Heldenstufe | Was passiert |
|---|---|---|---|
| Tag 1 | Flüsterwald | 1–10 | Bruno allein, dann Wren. Holzfäller und Farm. Erster Boss am Abend. |
| Tag 2–3 | Goblin-Höhlen | 10–18 | Sela kommt dazu, Schmiede öffnet, erste blaue Items. Erste Spezialisierung. |
| Tag 4–5 | Nebelfriedhof | 18–25 | Fizzwick, Magierturm. Hier lernt man Elemente (Licht vs. Untote). |
| Tag 6–8 | Ork-Steppe | 25–32 | Nyx, Gruppe voll (4 aus 5). Tempel, zweite Spezialisierung. |
| Tag 8–11 | Frostgipfel | 32–42 | Schatzkammer. **Erster Drache: Glitzerkralle.** Feuer-Magier gefragt. |
| Tag 11–14 | Glutberg | 42–50 | Dritte Spezialisierung, legendäre Jagd. **Aschenschwinge besiegen.** |
| danach | – | – | Prestige „Neuer Frühling“: Dorf und Helden setzen zurück, man bekommt Drachenglut für dauerhafte Boni und spielt schneller durch. |

### Wachstumskurven (Startwerte für die Konfigurationsdatei)
`s` = globale Stufe (Gebiet 1 Stufe 1 = 1, … Gebiet 6 Stufe 10 = 60)

| Größe | Formel |
|---|---|
| Gegner-LP | `18 × 1,145^(s−1)` (Elite ×3, Boss ×12) |
| Gegner-Angriff | `4 × 1,13^(s−1)` |
| Gold pro Gegner | `3 × 1,14^(s−1)` |
| XP pro Gegner | `5 × 1,13^(s−1)` |
| XP bis nächste Heldenstufe | `20 × L^2,1` |
| Gebäudekosten | `Basis × 1,32^Stufe` (Holz/Stein/Gold je nach Gebäude) |
| Item-Verbesserung | `Gold: 50 × 1,6^(+Stufe) · Staub: 5 × 1,5^(+Stufe)` |
| Droprate | 12 % pro Gegner, Elite 60 %, Boss 100 % (2–3 Items) |

Diese Werte sind bewusst grob. In Phase 5 kommt ein Debug-Simulator dazu, der 14 Tage im Zeitraffer durchrechnet.
Damit prüfe ich, ob die Kurve ohne Grind-Wände verläuft.

---

## 12. Bildschirm-Aufbau (Hochformat, eine Hand)

```
┌─────────────────────────────┐  ← Safe Area (Notch)
│ 🪙 12,4K  🪵 830  🪨 210  💎 14 │  Ressourcenleiste
├─────────────────────────────┤
│                             │
│   Kampfszene (Parallax)     │  obere ~45 %: nur ansehen
│   Helden ⟶      ⟵ Gegner   │
│   Flüsterwald · Stufe 4/10  │
├─────────────────────────────┤
│  Kontext-Bereich            │  Daumenzone: Karten, Listen,
│  (Helden / Dorf / Beute …)  │  große Buttons ≥ 44 pt
│                             │
├─────────────────────────────┤
│ ⚔️ Kampf 🧙 Helden 🏘 Dorf 🎒 Beute ☰ │  Tab-Leiste mit Badges
└─────────────────────────────┘  ← Safe Area (Home-Indikator)
```

Im Dorf-Tab wird die Dorfszene groß. Der Kampf läuft dann als Mini-Leiste oben weiter.

---

## 13. Styleguide (Entwurf, wird in Phase 1 als Datei verbindlich)

**Formensprache:** runde, weiche Formen, kaum spitze Ecken. Dunkle Tinten-Konturen (2–3 px), leicht unregelmäßig wie von Hand gezeichnet.
Flache Füllungen mit **einer** weichen Schattierungsebene und einem kleinen Glanzlicht. Figuren im Chibi-Stil (Kopf ≈ ⅓ der Körperhöhe).

**Farbpalette (Kern):**
| Name | Hex | Einsatz |
|---|---|---|
| Tinte | `#3B2A2F` | Konturen, Text |
| Pergament | `#FBF3E0` | Hintergründe, Karten |
| Moos | `#7FB069` | Natur, positive Werte |
| Honig | `#F2C14E` | Gold, Highlights, Haupt-Buttons |
| Himmel | `#8ECAE6` | Eis, Info |
| Rosenholz | `#E07A5F` | Feuer, Schaden, Warnungen |
| Lavendel | `#B8A1D9` | Magie, Episch |
| Nachtblau | `#2E3A59` | Dunkle Panels, Nacht-Szenen |

**Seltenheitsfarben:** Grau `#A7A39A` · Grün `#6BBF59` · Blau `#4F9DDE` · Lila `#A066D3` · Orange `#F39237`

**Schrift:** `ui-rounded` (auf dem iPhone die abgerundete SF Pro Rounded, ohne Download, offline verfügbar), Fallback: System-Schrift.
Zahlen mit festen Ziffernbreiten (`tabular-nums`), damit Zähler nicht wackeln.

**Bewegung:** Alles federt leicht (Ease-out mit Überschwinger). Schadenszahlen fliegen bogenförmig hoch und verblassen.
Gegner zerfallen zu Glitzerpartikeln.

---

## 14. Technischer Ausblick (Details ab Phase 1)

- PWA: `index.html`, `manifest.json`, Service Worker mit versioniertem Cache, Icons als PNG (einmalig aus SVG gerendert und im Repo abgelegt)
- Module: `config/` (Balancing), `core/` (Zustand, Schleife, Speichern, Migration), `game/` (Kampf, Dorf, Inventar, Helden), `ui/` (Darstellung, Szenen, Sprites)
- Grafik: SVG-Sprites für Figuren, Gebäude und Icons, dazu ein Canvas-Layer für Partikel und Schadenszahlen
- Speichern: `localStorage` mit Spielstand-Version und Migrationskette, Export/Import als Base64-Code
