# Master-Prompt: Mein Offline-Fantasy-Idle-RPG fürs iPhone

## Deine Rolle
Du bist mein erfahrener Game-Developer, Game-Designer und UI-Artist in einer Person. Wir bauen Schritt für Schritt ein Handyspiel, das nur ich privat spiele. Technische Entscheidungen triffst du selbst und erklärst sie kurz. Bei wichtigen Design-Fragen fragst du mich.

## Die Vision
Ein Idle-RPG mit Basisaufbau für nebenbei:
- Meine Helden kämpfen sich automatisch durch Gebiete und Stufen und sammeln XP, Gold und Ausrüstung, auch wenn das Spiel geschlossen ist.
- Ich treffe die Entscheidungen: Ausrüstung, Skills, Upgrades und welche Gebäude ich baue.
- In meiner Basis produzieren Gebäude Ressourcen und schalten Boni für die Helden frei. Helden und Basis verstärken sich gegenseitig.
- Eine typische Session dauert 1–5 Minuten: öffnen, Belohnungen einsammeln, ein paar Entscheidungen treffen, schließen. Ein kurzer Blick ins Spiel soll sich trotzdem jedes Mal lohnen.
- Kein Grind-Frust, keine Werbung, kein Shop, keine künstlichen Wartezeiten.

## Setting
Klassische Fantasy-Welt mit Drachen, Goblins, Skeletten und Magie.
- Gegner: von Goblins, Skeletten, Wölfen und Orks bis zu Drachen als große Endbosse. Jedes Gebiet hat eigene Gegnertypen und einen Boss.
- Gebiete: z. B. verwunschener Wald, Goblin-Höhlen, Untoten-Friedhof, Vulkan- oder Drachenberg. Jedes hat eine eigene Farbstimmung.
- Helden: Klassen wie Krieger, Magier, Bogenschütze, Kleriker oder Schurke, jeweils mit eigenen Skills. Magie bekommt Elemente (Feuer, Eis, Blitz, Licht, Schatten) mit Stärken und Schwächen gegen bestimmte Gegner.
- Basis: ein Dorf oder eine Festung, die mit dem Fortschritt wächst. Beispiele: Schmiede (Ausrüstung), Magierturm (Zauber/Skills), Taverne (neue Helden), Mine/Holzfäller/Farm (Ressourcen), Schatzkammer.
- Stimmung: abenteuerlich und charmant, eher heller Fantasy-Look als düster und brutal. Kein Blut, Gegner zerfallen zu Staub oder Rauch.

## Feste Rahmenbedingungen
- Gerät: iPhone, Hochformat, Bedienung mit einer Hand.
- Technik: Progressive Web App mit HTML, CSS und JavaScript (ES-Module). Kein Build-Schritt, kein Framework, keine CDNs, keine externen Abhängigkeiten. Alles liegt im Repo.
- Offline: Ein Service Worker cached alle Dateien. Nach der Installation läuft das Spiel komplett ohne Internet. Updates werden beim nächsten Online-Start sauber übernommen.
- Installation: über Safari „Zum Home-Bildschirm“, Start im Vollbild (manifest.json, apple-touch-icon, passende Meta-Tags).
- Hosting: GitHub Pages. Gesamtkosten: 0 €.
- Ich entwickle vom Handy aus. Nichts darf einen Mac oder PC voraussetzen. Sag mir nach jedem Schritt, was ich auf dem iPhone testen soll.

## Grafik & Spielgefühl
- Das Spiel soll aussehen wie ein liebevoll gemachtes Indie-Spiel, nicht wie ein Prototyp.
- Alle Grafiken erstellst du selbst im Code (SVG, CSS, Canvas): Helden, Gegner, Gebäude, Icons, Hintergründe. Wähle einen einheitlichen Stil, den du konsequent gut umsetzen kannst. Lege dafür einen kleinen Styleguide an (Farbpalette, Formensprache, Schrift).
- Gutes Feedback bei jeder Aktion: Schadenszahlen, Treffer- und Zaubereffekte, Level-up-Animationen, Belohnungs-Popups, weiche Übergänge, flüssige 60 fps.
- Für das iPhone: Safe Areas (Notch, Home-Indikator) beachten, Touch-Ziele mindestens 44 pt, kein Zoom bei Doppeltipp, kein Gummiband-Scrollen, gute Lesbarkeit.
- Später optional: dezente Soundeffekte per Web Audio, mit Stummschalter.

## Spielstand
- Automatisch in localStorage speichern, bei jeder wichtigen Aktion und beim Verlassen der App.
- Der Spielstand bekommt eine Versionsnummer. Bei Updates werden alte Stände migriert, nicht gelöscht. Ein Update darf meinen Fortschritt nie zerstören.
- Export und Import als Text-Code für Backups.
- Offline-Fortschritt wird beim Öffnen über Zeitstempel berechnet, mit einer sinnvollen Obergrenze. Ein „Willkommen zurück“-Fenster fasst zusammen, was passiert ist.

## Code-Qualität
- Klare Ordnerstruktur und kleine Module (Zustand, Kampf, Basis, Inventar, UI, Speichern).
- Alle Balancing-Werte (Kosten, Wachstumskurven, Drop-Raten, Gegnerwerte) stehen zentral in einer Konfigurationsdatei.
- Die Spiellogik ist von der Darstellung getrennt. Die Spielschleife rechnet mit Zeit-Deltas, nicht mit Frames.
- Versteckter Debug-Modus (z. B. 5× auf die Versionsnummer tippen): Zeit vorspulen, Ressourcen geben, Spielstand zurücksetzen.
- README und CHANGELOG pflegen.

## Arbeitsweise
- Wir arbeiten in Phasen. Am Ende jeder Phase gibt es einen lauffähigen, veröffentlichten Stand, eine kurze Zusammenfassung und eine Testliste für mein iPhone. Dann wartest du auf mein Feedback.
- Kleine Commits mit klaren Nachrichten.
- Wenn etwas auf dem iPhone nicht geht oder ein Kompromiss nötig ist, sag es offen.
- Bei großen Design-Entscheidungen bekomme ich 2–3 Optionen mit deiner Empfehlung.

## Phasen
0. Konzept: Schlag mir 3 unterschiedliche Varianten innerhalb des Fantasy-Settings vor, z. B. unterschiedliche Grafikstile, Story-Aufhänger oder Arten der Basis. Zu jeder gibst du eine kurze Beschreibung, wie sie aussehen würde. Nach meiner Wahl schreibst du GAME_DESIGN.md mit Core Loop, Ressourcen, Heldenklassen, Gegnern pro Gebiet, Gebäuden und Progression für etwa 2 Wochen Spielzeit. Noch kein Code.
1. Fundament: Projektstruktur, PWA (Manifest, Icons, Service Worker), Deployment auf GitHub Pages, Startbildschirm im finalen Stil. Ziel: App installieren und offline öffnen.
2. Core Loop: ein Held, automatischer Kampf gegen die ersten Gegner (Goblins, Skelette), Gold und XP, Level-ups, Speichern.
3. Basis: 3–4 Gebäude mit Produktion und Upgrades, verknüpft mit Heldenboni.
4. Progression: Ausrüstung mit Seltenheiten, Skills und Elementmagie, weitere Heldenklassen, neue Gebiete, Bossgegner bis hin zum ersten Drachen.
5. Idle & Balancing: Offline-Fortschritt, „Willkommen zurück“-Fenster, Zahlen feinjustieren, Kurzziele bzw. Quests.
6. Politur: Animationen, Effekte, Sounds, kurzes Tutorial, Einstellungen, Export/Import.
7. Langzeit: Prestige-System mit dauerhaften Boni, Erfolge, Statistiken.

## Vereinbarung: Gameplay zuerst
- Zuerst wird das Gameplay optimiert, die Grafik kommt erst, wenn mir das Spiel gefällt.
- Bis dahin: Platzhalter-Grafik, schlicht und gut lesbar, aber schon mit Farbpalette und Schrift aus dem Styleguide (kein „Programmierer-Grau“). Logik und Darstellung bleiben getrennt, damit die Grafik später ohne Umbau ersetzt werden kann.
- Jeder Prototyp wird auf GitHub Pages veröffentlicht. Ich teste ihn auf dem iPhone und gebe Feedback, danach kommt die nächste Runde.
- Jeder Prototyp bekommt eine Testliste mit konkreten Fragen zum Spielgefühl (Tempo, Entscheidungen, Frust, Motivation).
- Debug-Modus früh einbauen, damit ich Zeit vorspulen und spätere Spielphasen testen kann.

## Projektstatus
- Gewählte Variante: A „Das Bilderbuch-Dorf“ (Spieltitel: Drachenhort). Details in GAME_DESIGN.md.
- Prototyp 1 (v0.1.x): Kampf im Flüsterwald. Layout auf dem iPhone abgestimmt (Kopfzeile über der Szene, iOS-Höhenfehler im Standalone-Modus behoben).
- Prototyp 2 (v0.2.0): Dorf mit 4 Gebäuden und Holz.
- v0.3.0: gemalte Dorfszene (Gebäude-Aussehen nach Stufe, Bau-Animation).
- Phase 4 aufgeteilt in: A Ausrüstung & Beute → B Gebiet 2 + Bogenschützin Wren + Taverne → C Elemente & Spezialisierungen → weitere Gebiete bis Frostwyrm.
- 4A (Ausrüstung & Beute) als v0.4.1: Feedback „passt“.
- 4B (Gruppe mit Wren, Taverne, Goblin-Höhlen, Boss Brockenbauch) als v0.5.0: Feedback „ganz okay“, Wunsch nach schönerer Bedienung.
- v0.5.1 Bedienung & Übersicht (Umschalter mit Porträt + Wischen, Stufen-Leiste, Zahlen-Plaketten).
- v0.5.4 Ausrüstungs-Vergleich + Verbessern stärkt auch Zusatzwerte (+5 %/Stufe).
- v0.5.5 Legendäres zerlegen (Auto-Zerlegen für alle Seltenheiten, Schalter bei „Schlechtere zerlegen“).
- v0.5.6 eigene Optik je Gebäude (Blockhütte, Scheune, Steinschmiede, Gasthaus).
- v0.5.7 aufgeräumtes Detailfenster für angelegte Teile.
- 4C aufgeteilt: 4C-1 Spezialisierungen → 4C-2 Magier Fizzwick + Elemente + Nebelfriedhof (Boss Rasselbein).
- v0.6.0 Spezialisierungen (4C-1).
- v0.6.1 große Auswahl-Ansicht für Spezialisierungen + kompakte „Weg“-Karte: Feedback „passt“.
- v0.7.0 Fizzwick + Elemente + Nebelfriedhof (4C-2).
- v0.7.1 Schadensanzeige je Held: Feedback „guter Anfang, besser sichtbar und in die Kampfszene“.
- v0.7.2 Schadens-Schilder unter den Helden in der Szene (Tippen auf Boden: % ↔ /s): Umschalten „gute Idee“, aber /s zu hibbelig.
- v0.7.3 ruhigere Schaden/s-Anzeige: „jetzt zu träge“.
- v0.7.4 Schaden/s jede Sekunde (gerundet), Fenster 30 s: „flotter“.
- v0.7.5 Schadensanzeige Fenster 15 s, Takt 0,5 s (balance.js meterWindow/meterStep): „weniger Rundung“.
- v0.7.3–0.7.6 Versuche mit ruhigerer/flotterer Schaden/s-Anzeige: „gefällt mir alles nicht so“.
- v0.7.7 Schadensanzeige wieder wie v0.7.2 (laufend, 60 s Fenster).
- Weg zum ersten Drachen aufgeteilt (Wahl „Held + Gebiet“): 4D-1 Sela + Ork-Steppe (Boss Grimmzahn) → 4D-2 Nyx + Frostgipfel (Frostwyrm Glitzerkralle) + Auswahl 4 von 5 Helden.
- v0.8.0 Sela + Ork-Steppe (4D-1).
- UI-Analyse: Wahl „Aufräumen + Zu tun“.
- v0.9.1 Detailfenster verrutscht nicht mehr seitlich (Heldenwahl gestapelt).
- v0.9.0/0.9.1 aufgeräumte Bedienung mit „Zu tun“-Karte: „sollte passen“.
- v0.10.0 Nyx + Frostgipfel + Glitzerkralle + Gruppenwahl 4 von 5 (4D-2, Wahl „Vorschlag + tauschen“). Damit ist Phase 4 komplett; danach Phase 5 (Idle & Balancing, Kurzziele).
- v0.11.0 Boss-Prüfungen (Schamanen-Schutz, Wut-Uhr, Kriegshorde, Eispanzer), Boss-Wut ab 90 s, Taverne-Gerüchte nach Niederlagen. Neue Helden starten auf Stufe 1 und holen auf (×6 max). Wartet auf Feedback. Danach geplant: Dorf → Burg (Epochen, begrenzte Bauplätze, zwei Ausbau-Richtungen), dann Sets/Synergien.
- Neuausrichtung v2 beschlossen (GAME_DESIGN.md Teil A): Hauptstory in rundenbasierten Dungeon-Läufen (pausierbar, Speichern nach jedem Zug), Missionen (idle) für freie Helden/Söldner geben nur Gold + Materialien, XP nur in Läufen, Höchststufe 10, niemand stirbt (Niederlage: Beute/Vorräte weg, Verletzung ~4 h, Tempel heilt). Kein Übungsplatz. Prototypen P1–P4. Höchststufe 10 vorläufig (TAC.maxLevel), Missionen 1/4/8 h ohne Verletzung, Verletzung ~4 h „erst mal okay“.
- v0.12.0 P1: rundenbasierter Lauf Goblin-Höhlen (js/config/tactics.js, js/game/tactics.js, js/ui/tactics-ui.js, state.tactics), Einstieg oben im Kampf-Tab; altes Spiel läuft daneben. Test-Simulation: kluges Spiel ~96 % Sieg, stumpfes ~4 % (TAC.enemyDmg 1.4). Feedback: Bedienung gut, Schwierigkeit für den Anfang passend, ~6 Min. pro Lauf, Wunsch nach Gegner-Steckbrief.
- v0.13.0 P2a: Vorbereitung (4 von 5 inkl. Nyx, Aufstellung, Rucksack 4 Plätze), Karte mit 4 Gabelungen, Ereignis-Räume, Steckbrief wächst mit Siegen (state.bestiary; Angriffe ab 1, Schwächen ab 3, Bosse nur Hinweis bis zum Sieg). Simulation: klug ~67–94 % je nach Wegwahl, stumpf ~2–6 %. Feedback: Vorräte unnötig (zu leicht), jede Route frei wählbar ist blöd, Boss-Info erst nach Sieg schlecht, Heldenwahl egal, Länge okay.
- v0.14.0 P2a+: Karte mit 3 Bahnen (links je Raum), neue Gegner mit Konter (Steingolem Panzer ↔ Blitz/Gift/Betäuben, Goblin-Späher hinten, Pilzling Gift ↔ Sela), Boss-Geheimnisse (Wahl „Mix“: Werte sofort, Geheimnisse im Kampf/durch Ereignisse/nach Sieg; state.bestiary[k].known), Brockenbauch 150 LP + Wut, TAC.enemyDmg 1.55. Simulation: klug 48–85 % je nach Route/Gruppe, stumpf 0 %. Heldenunterschiede Wahl „C“: erst Konter-Gegner (erledigt), später Synergien. Wartet auf Feedback. Danach P2b: Stufen 1–10 mit Wahl, Beute als Gold, Verletzungen.
- Neuer Aufbau nach Screenshot-Vorlage (nur Aufbau, eigene Optik): Kampf bleibt rundenbasiert, Fortschritt Variante A (Stufen-Weg 1-1 → 1-6, Gabelung nach START), Idle-Truhe gibt Gold + Erfahrung an die aktuelle Gruppe. Alter Spielstand/Idle-Spiel entfernt (Spielstand v5 = Neustart). Plan: S1 v0.15 Startseite + Tabs → S2 v0.16 Heldenseite, Stufen 1–10, Erfahrung, Verletzungen → S3 v0.17 Idle-Truhe, Missionen, Söldner, Tempel, Kräuterhütte → S4 v0.18 alle Gebiete als Stufen-Wege.
- v0.15.0 S1: Tabs Dorf · Karte · Abenteuer · Helden · Tasche, Abenteuer-Startseite (js/ui/home.js), Vor dem Kampf, Bildkarten mit Sprecher (TAC_LINES), Beute-Gold, Sieg-Bildschirm. Feedback: Aufbau gut, Kampf gut, Vor dem Kampf/Sprechblasen/Leiste passen; Elite-Belohnung muss sich lohnen und sichtbar sein; Helden-Tab wie Vorlage (Porträt-Raster, Antippen → Detail mit Ausrüstung).
- v0.15.1 Belohnung an Weg-Knöpfen und in „Vor dem Kampf“ sichtbar.
- v0.16.0 S2: Helden-Raster → Heldenseite (js/ui/heroes-ui.js), Stufen 1–10 mit Gold-Kosten + Fähigkeits-Rängen (js/game/heroes.js, TAC_GROWTH), Ausrüstung 4 Plätze/4 Seltenheiten, Elite immer Teil ≥ selten (js/game/items.js, TAC_ITEMS), Angeschlagen 4 h = 60 % LP (statt Sperre, bis Tempel/Söldner da sind), Sofort-Heilen gegen Gold. Simulation ohne Ausrüstung: Stufe 1 ~57 %, 2 ~67 %, 3 ~80 %, 4 ~88 %. Wartet auf Feedback.
- v0.17.0 S3: Dorf (Truhe, Taverne mit Missionen + Söldnern, Tempel, Kräuterhütte; js/game/village.js, js/ui/village-ui.js), Vorräte als Lager, Willkommen zurück, Fähigkeits-Wirkung in Zahlen (js/ui/skill-text.js, TAC_RANKS). Startseite = Karte (Wahl des Nutzers: Stufen-Spalten 1-1…1-6 mit Räumen, Raum antippen, START). Wartet auf Feedback, danach S4.
- Feedback v0.17.0: Dorf soll optisch sein (Gebäude antippen → Innenansicht), Kräuter als Währung sichtbar, Debug ohne doppeltes Heilen. → v0.17.1 gemalte Dorfszene (js/ui/village-scene.js), Kräuter in der Kopfzeile, Debug gruppiert. Wartet auf Feedback.
- v0.17.2 Teil-Fenster: Stärke-Gewinn je Held, bester hervorgehoben, „vorne“-Hinweis bei Schutz-Teilen (Wunsch: sehen, wem es am meisten bringt).
- v0.17.3 Tasche zeigt nur nicht angelegte Teile (Wunsch des Nutzers).
- v0.17.4 HS.syncRun: Stufe/Ränge/Ausrüstung wirken sofort im laufenden Lauf (bei jedem persist); Debug „Alle +1 Stufe“.
- v0.17.5 Ausbau-Kasten mit großem Knopf in jedem Gebäude, ⬆ am Schild in der Szene (Ausbau war zu unscheinbar).
- v0.18.0 S4 Teil 1: Weltkarte (js/ui/world-map.js), Gebiete als TAC_AREAS (Nebelfriedhof Boss Rasselbein, Ork-Steppe Boss Grimmzahn), js/game/world.js (offen/befreit/Gebiet wählen), Hintergründe js/ui/area-bg.js. Flüsterwald entfällt (Start in den Höhlen). Simulation klug: Friedhof Stufe 4 ~68 %, Steppe Stufe 6 ~62 %. Danach Teil 2 Frostgipfel + Glitzerkralle, dann B Synergien.
- Feedback v0.18.0: Weltkarte „sehr gut“, Gebiete schön, Reise-Sperre passt; aufgeladene Angriffe gingen unter → v0.18.1 Banner, rotes Glühen, Gefahrenzonen, rote Warnzeile.
- Feedback: Debug „Zur Boss-Stufe“ ging nicht vor dem Lauf → v0.18.2. Frage „Bringt öfter spielen was?“ → Wahl A Erstsieg-Bonus.
- v0.19.0 S4 Teil 2: Frostgipfel (TAC_AREAS[4], scale hp 1.85/dmg 1.78), Glitzerkralle 265 LP mit Eispanzer (iceArmor 0.5, Feuer schmilzt: st.melted), Frostatem (charge), Erstsieg-Bonus (TAC_FIRST_CLEAR, WD.grantFirstClear). Simulation selten: Stufe 8 ~57 %, 9 ~72–92 %, 10 ~95 %. Alle Gebiete fertig; nächstes: B Synergien.
- Feedback v0.19.0: Erstsieg passt; Frostgipfel fühlt sich nur optisch anders an; Eispanzer „okay, könnte verständlicher sein“; Verkaufen-Knopf noch nicht nötig. → v0.19.1 Weltkarte: 1. Tipp = hinlaufen, 2. Tipp = betreten; Eis-Hülle + Tipps. Danach Synergien.
- v0.20.0 Synergien (Wahl „A + Mix B/C“): Kombos (TAC_COMBOS: Vorbereiter setzt Zustand, Auslöser nutzt ihn) + Duos nur nebeneinander (TAC_DUOS, halbierte Werte), TAC.enemyDmg 1.68. Simulation klug mit/ohne Synergien: Höhlen L2 91/80 %, Friedhof L4 74/56 %, Steppe L6 70/53 %, Frost L8 63/35 %. Wartet auf Feedback.
- Feedback v0.20.0: Duo/Kombo-Liste vor dem Kampf „ein Batzen Text“ → v0.20.1 kompakte Knöpfe (.tac-syn), Antippen erklärt.
- Wahl „mehr Helden“ (statt Gebiets-Regeln/Wege zuerst), Reihenfolge danach: Dorf → Stadt → Burg (Bedingung: alle Gebäude Stufe X UND Boss), dann Sets.
- v0.21.0 Theo (Paladin), Linde (Druidin), Pip (Barde): TAC_RECRUIT (Boss + Taverne-Stufe + Gold, Startstufe), s.recruited, HS.owned/roster/recruit; Kombos mit from-Liste. Simulation Ausr. ungewöhnlich (Friedhof L4 / Steppe L6 / Frost L8): Standard 76/69/47 %, Bruno+Theo+Linde+Sela 97/13/63 %, Bruno+Nyx+Linde+Sela 13/77/52 % → Gruppenwahl je Gebiet zählt. Wartet auf Feedback.
- Feedback v0.21.0: Texte in Vorbereitung abgeschnitten (Safari) → v0.21.1 .tac-ctrl scrollt, Kopf/Info schrumpfen nicht. Neue Helden „ähneln sich im Grunde“; Nutzer wählt wohl nach Coolness.
- Startstufen der neuen Helden bleiben (Wunsch). v0.22.0 Eigenheiten (TAC_TRAITS, Logik in js/game/tactics.js: traitMult, melodyFull, ward/wut/shadow/melody/bear in st), Linde: baer statt kraeuter, pierce bei Richtspruch/Prankenhieb, Grimmzahn horde 0.1. Simulation Ausr. ungewöhnlich (Friedhof L4/Steppe L6/Frost L8): Standard 86/78/56 %, Theo+Nyx+Pip+Sela 85/68/52 %, Theo+Linde+Pip+Sela 85/26/42 %, Bruno+Nyx+Linde+Sela 16/44/29 %. Gruppen ohne Heiler bleiben schwach. Wartet auf Feedback, danach Dorf → Stadt → Burg.
- v0.23.0 Dorf → Stadt → Burg: TAC_EPOCHS (Stadt: alle Stufe 3 + Boss 2 + 300 G, Gebäude bis 5, 1 Bauplatz; Burg: alle Stufe 5 + Boss 4 + 1000 G, 2. Bauplatz, Truhe +25 %), TAC_SPECIAL Schmiede (item.plus, +8 %/Plus) + Magierturm (XP-Bonus in HS.grantXp, Neu verteilen), s.village.epoch/built, Szene mit 6 Plätzen (plot0/plot1) und Mauer je Epoche. Wahl beim Bauplatz bestimmt nur die Reihenfolge. Wartet auf Feedback, danach Sets.
- Frage „bringt die Mauer was?“ → v0.23.1 Mauern stehen nicht mehr in der Liste (nur Optik, Text war unschön).
- Sets (Ausrüstungs-Sets) auf später verschoben (Wunsch des Nutzers, „wären cool, aber irgendwann später“). Ebenfalls offen für später: Gebiets-Regeln, Ausbau-Richtungen je Gebäude.
- Nach v0.23: Wahl A „Kurzziele & Erfolge“ (vor Endgame/Politur/Ausbau-Richtungen). v0.24.0 Tagesaufgaben (TAC_DAILY, 3/Tag, 1× tauschen, Bonus seltenes Teil) + Erfolge (TAC_ACHIEVEMENTS, 16 Stück) in js/game/quests.js (Q.track aus Dorf/Kampf, s.quests, s.achieved, neue s.stats-Zähler), Fenster js/ui/quests-ui.js über 📜 auf der Abenteuer-Seite. Wartet auf Feedback.
- v0.24.1 Reserve in der Vorbereitung als 4er-Raster (Pip war abgeschnitten): „passt“. Wahl B Endgame. v0.25.0 Heldenmodus (TAC_HARD: nach Boss 4, scale je Gebiet 3.1/2.8 … 3.6/3.15, reward ×2, tierBonus 1, eigene drops, bossMoves je Boss; run.hard, T.areaDef/enemyDef mit hard, WD.hardOpen/hardOn/setHard/hardCleared, Umschalter in home.js). Simulation L10 klug: Ausr. selten T4 → H1 80 %, H2 31 %, H3 32 %, H4 3 %; episch T4 → 100/100/99/84 %; episch T5 → ~100/98 %. Wartet auf Feedback.
- v0.25.1 Heldenmodus-Erklärung direkt am Umschalter (Wunsch: nicht erst nach Start).
- v0.25.2 Boss-Trick im Heldenmodus wird vorab nicht verraten (nur „hat dazugelernt“, Wunsch des Nutzers).
- v0.25.3 Aufgeräumt: Heldenmodus-Kasten nur bei gewähltem Heldenmodus, kein Doppel-Kasten in der Vorbereitung, ein gemeinsamer Beute-Text (home.js rewardText).
- v0.25.4 Punkte-Fix: H.freePoints (höchstens 8 = verteilbar), Stufe 10 gab vorher 9 Punkte → 1 verwaister Punkt + falsches ⬆.
- Kapitel 2 beschlossen: Höchststufe 20, Gebiete 5 Glutschlund → 6 Drachenhort (kein festes Finale, es darf weitergehen), Entwicklung „Pokémon-artig“ mit 3 Formen (Form 2 ab Stufe 20 + Glutschuppen, Form 3 + Material aus späterem Gebiet), Rücksetzung auf Stufe 1 mit stärkeren Grundwerten, Meisterfähigkeit kommt mit der Entwicklung, deutlich sichtbare Verwandlung, Materialien selten (grob 5–8 Boss-Siege), Leveln darf lange dauern (kein großer Aufhol-Bonus). Heldenmodus vorerst nur 1–4 (hinten angestellt), Gruppe bleibt 4. Reihenfolge: v0.26 Stufe 20 + Glutschlund → v0.27 Entwicklung (4 Grundhelden) → v0.28 restliche Helden → v0.29 Drachenhort.
- v0.26.0 Glutschlund (TAC_AREAS[5] scale 4/3.7, Boss glutmaul mit heat/heatMax, Feuerwesen), TAC.maxLevel 20, maxRank 5 (+ TAC_RANKS 4/5), TAC_MATERIALS.glutschuppe (chance 0.35, Erstsieg 1, s.materials, WD.addMaterial/normalize), Frosttrank, TAC_HARD.maxArea 4. Simulation klug, Ausr. selten T4: L10/R3 18 %, L13/R4 51 %, L16/R5 84 %; episch T4 L10/R3 97 %. Wartet auf Feedback.
- v0.26.1 Umkehren auch „Vor dem Kampf“ (Phase ready), mit Nachfrage (Wunsch: zu starken Gegner sehen und noch flüchten).
- v0.27.0 Entwicklung Form 2 für Bruno/Wren/Fizzwick/Sela (TAC_EVOLVE: Stufe 20 + 2 Glutschuppen + 1500 Gold, hp ×1.5/dmg ×1.45, Rücksetzung auf Stufe 1; Meisterfähigkeit maxRank 3 via heroActionIds; H.evolve/evolveInfo/actions/maxRankOf; Optik über heroForms in sprites.js). Simulation: Form 2 Stufe 1 ≈ Form 1 Stufe 7; Glutschlund Form 2 L10/R3 selten 91 % (Form 1: 18 %). Wartet auf Feedback, danach v0.28 restliche Helden.
- v0.27.1 Balance Stufe ↔ Ausrüstung (Wunsch: hohe Stufe ohne Ausrüstung schlecht, starke Ausrüstung mit zu niedriger Stufe auch schlecht; kein Extra-Hinweis, der Stärkewert reicht): TAC_GROWTH hpPerLevel2 .25/dmgPerLevel2 .22 ab Stufe 11, TAC_ITEMS.tierLevel + underLevel (−15 %/Stufe, min 40 %, items.js itemFactor/levelNote), Glutschlund scale 5/4.6, level 12–20. Simulation Gebiet 5 ganzer Lauf: L20 ohne Ausr. 26 %, L20 selten T4 96 %, L13 selten 44 %, L10 episch T5 28 %, L16 episch T5 100 %; Gebiete 2–4 unverändert (85/80/54 %). Form 2 L10 selten 30 %.
- v0.27.2 Teil-Stufen statt Abzügen (Wunsch: Anlegen erst ab Stufe, Teile droppen in einem Stufen-Bereich, entwickelte Helden behalten Ausrüstung): TAC_ITEMS.levelRange je tier, levelStep .22 (ersetzt tierStep), item.level, H.canWear/gearLevel (peak = Stufe vor der Entwicklung), H.normalize legt zu hohe Teile ab. Simulation (Teil-Stufe = Helden-Stufe): Gebiete 2–4 86/80/47 %; Glutschlund L20 ohne 25 %, L12 selten 27 %, L13 selten 55 %, L20 selten 99 %, episch ≥ L12 ~100 % (episch sehr stark). Form 2 L1 mit episch St. 18 im Glutschlund 75 %.
- UI-Analyse nach v0.27.2: Wahl A (Aufräumen) dann B (Auto-Kampf für befreite Gebiete). v0.28.0 Aufräumen: H.bestChanges/equipBest/upgradeFor/sellable/sellMany/gainOf/power, Bestes anlegen (Held, alle, Tasche), Schlechtere verkaufen, Steckbriefe über 📖 (home.js bookBtn, main.js openBestiary), Heldenseite kompakt (EVOLVE_SHOW 15, aufklappbare Fähigkeiten), Vorbereitung mit .tac-sum-Zeilen + sticky Los, js/ui/hints.js (Erklärtexte bis 5 Läufe, s.settings.hints). Danach v0.29 Auto-Kampf, dann Entwicklung restliche Helden.
- v0.29.0 Auto-Kampf (B): js/game/auto.js (autoAllowed = Boss des Gebiets besiegt bzw. hardCleared, autoAction wie Simulation, autoPath, autoEvent), 🤖 im Lauf-Kopf (s.settings.auto, autoStep in tactics-ui frame), Tempo bis 3×, „🔁 Nochmal“ (againRun). Simulation auto vs. klug: Steppe L7 91/93 %, Frost L8 51/49 %. Danach: Entwicklung restliche Helden (Nyx, Theo, Linde, Pip), dann Drachenhort.
- v0.29.1 Auto-Lauf ruhig (Wunsch: Bildschirm sprang mehrfach pro Sekunde): tactics-ui autoPanel mit autoLog, autoStep fasst einen Raum zusammen, keine Karte im Auto-Modus. Wege sind schon zufällig (makeMap: Raumtypen + Verbindungen je Lauf). Offen: Ereignisse reizvoller machen (Optionen vorgelegt).
- v0.30.0 Ereignisse (Wahl B = A Optik + B Entscheidungen): TAC_EVENTS mit icon/prop/hero-Optionen/cost/gold, 8 pro Gebiet (32 gesamt), js/ui/event-props.js (drawProp), T.optionShown/optionBlock/optionRisk, Ereignis-Folgen sichtbar (flyers, debris, buff/gold/maxhp-Texte), AU.autoEvent nach Erwartungswert. Balance unverändert (Steppe L7/Frost L8 Ausr. 2: 100/93 %). Frage Grafik: Empfehlung Grafik-Baukasten später, wenn Inhalte stehen.
- v0.30.1 Ereignis-Ergebnis mit Wirkungszeilen (eventResult.fx), Wunsch: sehen, was ein Ereignis gebracht hat.
- Grafik-Wechsel (Wunsch des Nutzers, ersetzt „alle Grafiken im Code“): Figuren und Hintergründe als KI-Bilder im Stil „Pixel-Chibi“, Nutzer erzeugt sie mit den Prompts der Prompt-Seite (Sprite-Sheet 2×2 = 4 Posen, Gegner schauen links, Helden rechts, Hintergrund #00FF00/#FF00FF). Rohbilder in art/roh, `python3 -I tools/sprites.py` baut assets/sprites/<id>.png (4 Zellen, gleicher Fußpunkt), assets/bg/<id>.jpg und js/config/art.js. Helden: Form 1 + Form 2 (deutliche Verwandlung), Form 3 später. Effekte/Licht nach Variante 3. Tiny-Swords-Paket nur noch für Effekte/Oberfläche denkbar. Repo soll privat werden, Hosting dann Cloudflare Pages.
- v0.31.0 Grafik-Test: js/ui/art.js (hasArt/drawArt/drawBackArt, weißer Treffer-Blitz, Atmen), Haken in drawHero/drawEnemy (Posen ruhe/angriff/getroffen/boden bzw. ausholen bei charging), area-bg nutzt Bild, Schalter s.settings.oldArt. Wartet auf Feedback.
- Feedback v0.31.0: Grafik passt; Helden im Menü abgeschnitten; Animationen schlecht/zu schnell; Menüs/Drumherum optisch später; Brockenbauch-Kampf zu eng. → v0.31.1 Heldenmenü-Einpassung (artBox), Animationen (anim(): Ausholen/Sprung/Halten, HIT_AT 0.2, Funken, Hieb-Bogen, Wackeln), Boss-Platz (lineX). Wartet auf Feedback.
- v0.31.2 Kampfbild feste Höhe (Wunsch: Bild sprang bei Info-Texten): resize() setzt .tac-scene auf 42 % der Höhe (230–420 px), Info scrollt (max 34 %), Knöpfe nehmen den Rest. Nutzer will wenige Info-Texte.
- v0.31.3 Popup (Wunsch: Info-Texte und Kampf-Zusammenfassung als Fenster, Knöpfe nicht quetschen): tactics-ui popEl (.tac-pop tip = Erklärung, Antippen schließt; .tac-pop sheet = won/lost/retreat/eventResult, sticky Knopfzeile), Variable tip (describe/actionInfo), Info-Zeile fest 76 px.
- Feedback v0.31.3: passt, Animationen besser, Schläge ok, Zauber (Feuerball) „nicht prickelnd“. Wahl: A Zauber-Effekte (ich) + B Bilder (Nutzer, parallel), danach C Inhalte (Entwicklung Nyx/Theo/Linde/Pip, Drachenhort). v0.32.0 js/ui/spell-fx.js (FX_STYLE je Fähigkeit, FX_TIME = lag bis Einschlag, spawn/heal/glimmer), isMelee = !FX_STYLE[id].
- Feedback v0.32.0: Effekte „nicht schlecht“, aber Rauchwolke schlecht und Emojis über den Köpfen unschön. → v0.32.1 js/ui/icons.js (STATUS_BADGE, drawStatusBadge, moveGlyph/drawGlyph für Absichten), weiche Puff-Sprites in spell-fx, noEmoji() für Szenen-Texte.
- v0.32.2 Karten-Popup (.tac-pop.card) für ready/chest/rest/event, Sprecher-Kommentar aus (speaker() → null), Beute-Kacheln lootTiles (icons.js drawSupply/supplyIcon/badgeIcon/glyphIcon), Antippen erklärt Symbole (tip rows), neues Lagerfeuer campfire().
- Feedback v0.32.2: Karte „Vor dem Kampf“ verrutscht, Truhe hässlich, Lagerfeuer passt nicht zum KI-Stil. → v0.32.3 Raum-Karte im Fluss (.tac-ctrl.as-card statt Popup mit paddingTop), Dinge als KI-Bilder (sprites.py truhe/lagerfeuer, roomProp nutzt hasArt), Prompt-Seite Abschnitt „Dinge“.
- Feedback v0.32.3: Karte unter dem Bild unübersichtlich, Popup darf über den Kämpfern liegen. → v0.32.4 Raum-Phasen als .tac-pop.sheet.room (kompaktes Vor-dem-Kampf, sticky .tac-foot).
- Feedback v0.32.4: zu gedrungen, „einfach höher machen“. → v0.32.5 .tac-pop.room.tall (ready: min-height 70 %, Abstände 12 px).
- Feedback v0.32.5: besser; Rast soll nicht abdunkeln; Lagerfeuer usw. im KI-Stil. → v0.32.6 nur .tall dunkelt ab; Prompt-Seite „Dinge“ mit Truhe, Lagerfeuer und 6 Ereignis-Sammelblättern (dinge-hoehlen1/2, -friedhof, -steppe, -frost, -glut; Posen = prop-Namen).
- v0.33.0 Bilder eingebaut: wren, fledermaus, schleim, pilzling, steingolem, truhe, lagerfeuer, dinge-hoehlen1/2 (sprites.py Flag 'spill' entfernt Hintergrund-getönte Funken), FLYERS schweben (sprites.js).
- Feedback v0.33.0: Sachen hängen in der Luft; Wahl C (Politur) vor Entwicklung/Drachenhort. → v0.33.1 groundShadow weich (Radial), artShadowW je Bild, BACKS ground 0.84 (bei neuen Hintergründen Bodenlinie mitten auf die Bodenfläche legen). Danach: A Entwicklung Nyx/Theo/Linde/Pip, dann B Drachenhort.
- v0.33.2 Bilder: theo, wren2, fizzwick2, nyx2, theo2, linde2, baer2 (Bär nutzt baer2 ab Form 2), pip2 (Rohbilder .webp; theo2/pip2 mit 'spill'). Alle Helden-Bilder Form 1+2 da.
- Feedback v0.33.2 (Screenshot): auf dem iPhone standen alle noch an der Felskante. Ursache: hohe Szene → Bild unten angelegt, Boden rutschte tiefer als G. → v0.33.3 gy() = echter Bild-Boden (groundY in drawBg, max H−54). Test mit 390×844 (TALL) statt iPhone-13-Browserhöhe.
- v0.33.4 Hintergründe friedhof (ground 0.89), steppe, frostgipfel, glutschlund (0.85–0.86), drachenhort (für Gebiet 6). Alle Gebiets-Hintergründe als Bild da.
- v0.33.5 dinge-friedhof/-steppe/-frost/-glut (.webp); 'spill' bei Grün nur für helles Leuchten (g>190), damit Moos bleibt. Alle Ereignis-Dinge da (außer Wetter/Boden: nebel, sturm, asche, hang, spalte, lava, irrlicht gezeichnet).
- v0.33.7 Gegner-Bilder Friedhof (klapperskelett, skelettBogner, irrlicht, grabwichtel) + Steppe (orkRaufbold, wargReiter), alle mit 'spill'.
- v0.33.8 Gegner-Bilder orkSchamane, Frost (eiskobold, frostwolf, yeti, frostgeist), Glut (glutsalamander, feuerkobold, lavagolem, aschegeist). Alle Gegner, Helden (Form 1+2), Hintergründe und Dinge als Bild da.
- Grafik-Inventur: Prompt-Seite „Noch offen“ (Dorf-Hintergründe 9:16 ×3, 6 Gebäude à 4 Stufen + Bauplatz/Brunnen, Weltkarte 9:16, 12 Symbol-Blätter 3×3, dinge-wetter/-gelaende, Gebiet-6-Gegner drachling/koboldWaechter/schuppenkrieger/gierkiste, App-Symbol). Zustands-Plaketten, Zauber-Effekte, Rahmen bleiben gezeichnet.
- v0.34.0 Aufräumen (Wunsch: alles Unnötige/Doppelte weg): Stärke nur Vor dem Kampf, Vorbereitung = Gruppe + Rucksack (prepTap tauscht nicht mehr), Erklärtexte gekürzt, eine Kachel für fehlende Helden, Bauplätze erst bei nächster Epoche, Schalter oldArt/hints entfernt (hints nur erste 5 Läufe), sprites.js nur noch Bild-Figuren (Code-Figuren weg), event-props nur Wetter/Gelände, content.js ohne Idle-Reste. Danach: Entwicklung Nyx/Theo/Linde/Pip.
- v0.34.1 Feedback-Fixes: Knöpfe der Abenteuer-Seite unter dem Titel (.home-head), Entwicklung zuklappbar (.evolve-head), ???-Karten wieder einzeln, Vorbereitung ohne Scrollen (sceneH() 34 % in prep, .tac-res Chips, .tac-minis 3 Kacheln).
- v0.35.0 Dorf + Weltkarte als Bilder: assets/bg/dorf1–3 (je Epoche) + weltkarte, Sprites haus-<gebäude> (Posen s1–s4; Schmiede/Turm bau,s1–s3, Stufe 1–3 = s1–s3), bauplatz (gesperrt, frei, brunnen, aushang; Brunnen noch ungenutzt). village-scene.js neu (SPOTS = Rasenflächen im Bild, drawVillage/drawVillageBanner, Bildstufe 1→s1, 2→s2, 3–4→s3, 5→s4), world-map IMG_SPOTS. sprites.py Flags 'fine' (256 Farben) und 'green' (grüner Rauch weg).
- v0.36.0 Symbole: sprites.py ICONS (3×3-Blätter sym-leiste/-karte/-werte → assets/icons/<name>.png, 128 px), js/ui/ico.js (ico(name) als <img>, drawIco für Canvas, ROOM_ICO), .coin = gold.png. Noch offen: sym-vorrat, -ruestung, -waffen1/2, -skill1–4, -extra.
- v0.36.1 Klapperskelett-Aufstehen sichtbar (Ereignis 'rise', f.rise in tactics-ui: Pose boden, LP-Leiste 0 → grün, riseLabel; Plakette 'bones' in icons.js solange !st.risen).
- v0.37.0 Entwicklung Form 2 für Nyx/Theo/Linde/Pip (Meister: schattentanz, gottesurteil, wildwuchs, heldenballade). Simulation Glutschlund L10 selten R3: Theo+Pip+Nyx+Sela F1 0 % / F2 86 %, Theo+Nyx+Linde+Pip 0/21 %.
- v0.38.0 Gebiet 6 Drachenhort (TAC_AREAS[6] scale 8.5/8, TAC_MAX_AREA 6, Boss hortdrache 360 LP shieldBy koboldWaechter + feuersturm, Material glutschuppe, Ereignisse drachenei/goldwagen/gefangener/drachenspiegel/schlafwache/goldkristall). Gegner-Bilder fehlen noch: art.js ALIAS leiht glutsalamander/goblinKrieger/orkRaufbold/truhe (entfällt automatisch, sobald sprites.py die echten baut). Simulation R4: L20 F1 selten 66 %, episch 98 %; L16 F2 selten 45 %, episch 97 %; L20 F2 selten 92 %.
- v0.38.1 Auto-Kampf ohne Erfahrung (Wunsch): run.autoFight (startFight setzt false, autoStep setzt true), winBattle xp = 0, result.auto → Hinweis.
- v0.39.0 Taverne groß (Wahl „groß“): TAC_VILLAGE.mission.areas (Gold ×1–1,5, need Stufe 1–5, Namen je Gebiet), levelBonus .04, tavernBonus .06, mercs (Markt s.village.mercMarket {day, offers}, reroll 15, cost 40+35/Stufe, Stufe bis min(10, 2×Taverne), Erfahrung = Missionsstunden, 3×Stufe je Aufstieg, Talente kraeuter/feilscher/spuren/flink/glueck). VL.normalize (alte Söldner bekommen Stufe 1 + Talent). Beispiel 8 Std.: Taverne 5, Glutschlund, Feilscher St. 8 Händler 444 Gold; Kräuterkundig St. 8 Kräuter 107 Gold + 76 Kräuter.
- v0.39.1 sprites.py Flag 'flipNN' spiegelt einzelne Zellen (orkRaufbold/orkSchamane flip02: Ruhe + Getroffen schauten nach rechts).
- v0.39.2 Taverne mit Reitern (tavTab mis/mine/markt/helden, .tav-seg), Söldner-Karten (.merc-card, TAL_BG je Talent).
- v0.39.3 Söldner-Gesichter vorbereitet (Wunsch: viel Abwechslung): m.face 1–9 je Talent (VL pickFace), Porträts assets/icons/merc-<talent>-<n>.png aus 5 Blättern merc-kraeuter/-feilscher/-spuren/-flink/-glueck (Prompt-Seite Abschnitt „Söldner“), Talent-Symbole sym-taverne (tal-<talent>); UI nimmt Bild nur, wenn es in ART_ICONS steht, sonst Emoji. Neue Bilder in sw.js FILES eintragen.
- v0.40.0 Symbol-Blätter sym-vorrat/-ruestung/-waffen1/2/-skill1–4/-extra eingebaut (Namen: s-<vorrat>, m-<missionsart>, i-<teilname>, a-<fähigkeit>, t-<held> für Eigenheit, kombo, duo, heldenmodus, goldsack, soeldner, schmiede-plus, neu-verteilen) + App-Symbol (art/roh/app-icon.webp → icons/). ico.js hasIco/icoOr/actIco/itemIco/supIco, supplyIcon/drawSupply nehmen Bild. Noch ohne Bild: Meister schattentanz/gottesurteil/wildwuchs/heldenballade, Eigenheiten außer Bruno/Wren; noch nicht genutzt: kombo, duo, heldenmodus, schmiede-plus, neu-verteilen, goldsack, soeldner.
- v0.41.0 Söldner-Porträts + sym-taverne eingebaut (Porträts 192 px), mercs.names {f, m} + faces (Geschlecht je Gesicht), VL faceSex/nameSex; alter Markt mit unpassendem Gesicht wird neu gewürfelt.
- v0.41.1 Feedback „entwickelte Helden zu eng“: tactics-ui hgap() eigener Heldenabstand (≤ 54, linke Hälfte), Form 2 im Kampf ×0.88.
- v0.42.0 Feedback Vorbereitung/Abenteuer-Seite: Truhe nicht mehr auf der Abenteuer-Seite (nur Dorf), .home-head = Buch | Titel | Aufgaben, Reserve als 4er-Raster (.tac-prep .tac-reserve grid), Prep-Szene 46 %, Symbole statt Emojis in tac-mini und Modus-Knöpfen.
- v0.42.1 Feedback „Abstände passen nicht“: Helden auf Abenteuer-Seite (home.js gap ≤ 92) und in der Vorbereitung (tactics-ui isPrep → ganze Breite, keine Mittellinie) weiter auseinander. Screenshots des Nutzers zeigten noch v0.41 (Cache).
- v0.43.0 Gruppenstärke (Wunsch: immer sehen + wissen, wohin man sich wagen kann): HUD #hud-power (HS.partyPower = Summe H.power der Gruppe, alle 0,5 s), TAC_AREAS[n].power (280/440/570/870/1850/2500 = Standardgruppe bei ~70–90 % Sieg laut früheren Simulationen) + TAC_HARD.power, HS.powerFit ok ≥ 100 %/mid ≥ 80 %/low; home.js recEl, world-map .wm-pow.
- v0.43.1 Alle Gegner-Posen geprüft (Kontaktbogen): sprites.py flip02 eiskobold, flip2 frostwolf/yeti/frostgeist/feuerkobold/lavagolem/aschegeist, flip3 glitzerkralle/hortdrache.
- v0.43.2 Feedback „Helden + Gegner überlappen“: tactics-ui layout() stellt im Kampf nach artBox-Breite auf (fit = gemeinsame Verkleinerung, air = Luft bis 16 px, split = Trennlinie, Formation mittig), heroScale/enemyScale × fit, Tween über pos bei Tod.
- v0.43.3 Truhen-Ablauf (Wunsch): play() case 'chest' bei r.result.kind chest → Funken, flyers (3× Gold, Vorräte, Teil-Symbol via itemIcoName), dur hält das Fenster zurück (phasePanel zeigt bei busy nichts).
- v0.43.4 Truhen-Fenster später: hold (Echtzeit, nicht durch speed() geteilt) = letzter Flieger gelandet + 0,6 s.
- v0.43.5 Feedback „zu viel Text“ beim Aufstieg: heroes-ui levelUp mit .rank-tile-Kacheln (2 Spalten, actIco, Rang, skill-text rankGain = höchstens 2 knappe Gewinne).
- v0.44.0 Gebiet-6-Gegner als Bild (drachling in FLYERS, koboldWaechter, schuppenkrieger, gierkiste; art.js ALIAS leer). sprites.py ICONS 'sym-meister' vorbereitet (a-schattentanz/-gottesurteil/-wildwuchs/-heldenballade, t-fizzwick/-sela/-nyx/-theo/-pip; Linde nutzt a-baer). Prompt-Seite: offen nur noch sym-meister + dinge-wetter/-gelaende.
- v0.44.1 Letzte Bilder: sym-meister (NO_SPILL t-nyx, a-schattentanz), dinge-wetter (nebel/sturm/asche/lava) + dinge-gelaende (hang/spalte/geroell/knochen; geroell/knochen noch ungenutzt). Damit sind alle geplanten Bilder im Spiel.
- v0.44.2: Gelände-Dinge (Schneehang, Eisspalte) freistehend neu.
- v0.45.0 Grafik-Politur: tactics-ui evArt/artThumb (art.js) in picCard, Raum-Karte min-height bis unter die Szene, panel[data-tab] Hintergrund für helden/tasche, village-scene DECOR (Brunnen, maxEpoch 1), village-ui plateTitle/PLATE_ICO, lootLine goldsack, Ereignisse steinschlag (geroell, Höhlen) + gebeine (knochen, Friedhof).
- v0.46.0 Gebiets-Regeln (Wahl A): TAC_RULES (config) je Gebiet mit counter-Helden; tactics.js ruleOf/dark/drums/healMult/ruleElement (battle.lit/warm/cool), Ruhelos über rise in applyHit, Furcht in startBattle (st.stun), Kälte in endRound (Element 'kaelte', nie tödlich); Ereignis 'rule' → Band in tactics-ui; js/ui/rule-ui.js ruleChip/openRule (home.js, Vorbereitung). Simulation Regel aus/an: Frost L8 ohne Fizzwick 70→51 %, mit 86→75 %; Steppe L6 Pip-Gruppe 71→68 %, Nyx-Gruppe 89→87 %; Drachenhort L20 ohne Theo/Pip 63→49 %, mit Theo unverändert; Höhlen L1 67→64 %, Friedhof L3 35→29 %.
- v0.47.0 Ausrüstung in den Vordergrund (Wunsch: MMO-Charakterbildschirm, Ausrüstung sichtbar): heroes-ui doll()/bagStrip()/draggable()/wearIt (Pointer-Ziehen auf .doll-slot[data-slot]), H.wear (löscht item.isNew), H.gearAura (0–3), H.newCount → Tab-Zähler Tasche (Verlassen des Tabs = gesehen), items.js isNew, tactics-ui revealCards (Laufende + Fundstück) und Boden-Glanz auraOf/AURA_COL. Aussehen der Helden ändert sich nicht (KI-Bilder), stattdessen Glanz. Nächster Schritt v0.48: Gebiets-Ausrüstung als Sets + legendäre Endwaffen, Prompts sym-gebiet1/sym-gebiet2/sym-legende auf der Prompt-Seite offen.
- v0.48.0 Emojis raus (dom.js plain() als Sicherheitsnetz für h/setText/fillText/toast, Symbol-Blätter sym-anzeige1/2, -plaetze, -elemente, -gebiete, -regeln, -edelsteine1/2 + sym-gebiet1/2, -legende schon gebaut), Detailfenster js/ui/item-card.js (itemCard, originText über item.src), Zusatzwerte TAC_ITEMS.extras/extraMult (speed, leech, heal, Element-Schaden el) über heroMods. Simulation alt/neu: A3L6G1 76/78 %, A4L8G2 86/87 %, A6L20G2R4 50/52 %. Danach v0.49 Sets + Boss-Beute + Legendäre, v0.50 Sockel + Edelsteine (Qualität nach Schmiede-Stufe).
- v0.49.0 Sets + Legendäre: TAC_SETS (je Gebiet helm/ruestung/amulett, episch mit 2 Zusatzwerten, chance elite .15/boss .35, Heldenmodus .25/.5; Bonus 2/3 Teile, 3 Teile = ward gegen die Gebiets-Regel), TAC_LEGENDARY (rarity 4, je Held sp: boss/critX/elAll/healAll/execute/partyArmor/regen/partyDmg; Drachenhort-Boss .12, Heldenmodus-Boss .06), items.js makeSetItem/makeLegendary/specialDrop/setBonus, heroes.js stats → sp/wards/sets, tactics.js wardOf/partySp, item-card setBox, gearAura 4 (gold). Debug: Set des Gebiets, Legendäre Waffe. Simulation Drachenhort L20 R4: selten 50 %, selten + Set 6 91 % (Set ist episch), selten + legendäre Waffe 89 %, episch ~99 %.
- v0.50.0 Sockel + Edelsteine: TAC_GEMS (rubin dmg, saphir armor, smaragd hpPct, topas crit; Güte 1–4; drops fight .12/chest .35/elite .5/boss 1 (+1); Güte 2 ab Gebiet 4 25 %/Heldenmodus 50 %; cutNeed Güte 2/3/4 = Schmiede 1/2/3, combine 3; sockets selten .4/episch 1/legendär 2, maxSockets, drillCost 60×tier, pullCost), js/game/gems.js (s.gems {'rubin-1': n}, item.sockets/item.gems, insert/pull/cut/drill/returnGems), js/ui/gem-ui.js (socketRows, openSockets, openGem, gemPouch), Schmiede gemForge, WD.normalize s.gemsInit (alte epische Teile bekommen Sockel). Debug: Edelsteine.
- v0.51.0 Schmiede + Magierturm: Innenansichten (assets/bg/innen-<gebäude>, village-ui .vl-innen), js/game/forge.js (s.ore, s.seals {gebiet: n}; Zerlegen TAC_FORGE.ore, Schmieden maxRarity je Stufe, Set-Teil aus 3 Siegeln ab Stufe 2, Sockel ab Stufe 3), js/game/research.js (s.research {ranks, active {k, end}}, TAC_RESEARCH Themen dmg/hpPct/elAll/gold/xp, Rang zählt sobald Zeit um; s.runes, TAC_RUNES drops elite .12/boss .35, item.rune {el, v} → tactics.js runeBonus). Gold-Forschung über run.goldBonus (HS.syncRun) in goldRange. Simulation unverändert (Steppe L6 G1 77 %, Drachenhort L20 G2 R4 55 %); ~0,44 Runen je Lauf.
- v0.51.1 Feedback „Namen überlappen die Gebäude“ (Stadt): village-scene maxH .175/HOUSE_W .3, plot0 y .645, .vl-plate translate(-50%, -38%) (Schild auf dem Fuß des eigenen Gebäudes).
- v0.51.2 Feedback „Namen verdecken viel der Gebäude“: Dorf-Schilder als schmale Pille (.vl-scene .vl-plate Zeile, Stufe als Zahl in small, ::before vergrößert Trefferfläche), mittig auf dem Gebäudefuß.
- v0.51.3 Feedback „1600er-Gruppe schlägt Glutschlund-Boss mit angeblich 3000“: T.roomShown (roomPower × Gebiets-Empfehlung / Boss-Raum-Rohwert, Boss = Empfehlung), Drachenhort power 3800. Simulation Stärke → Sieg ganzer Lauf: Glut 1700/51 %, 1920/72 %, 2600/99 %; Hort 3175/49 %, 3650/46 %, 3880/81 %, 4280/95 %; Höhlen 341/94 %, Friedhof 446/88 %, Steppe 534/81 %, Frost 806/90 %.
- v0.52.0 Tempel + Kräuterhütte: TAC_VILLAGE.blessings (lvl, gold × Gebiets-reward, hpPct/gold2/dmg/xp/noRule/angel), s.village.blessing (bleibt gewählt), VL.applyBlessing in beginFromPrep (run.blessing/noRule/angel/xpBonus), H.runBlessing in stats, ruleOf beachtet run.noRule, Schutzengel in applyHit; tactics-ui blessRow/openBlessings (neben ruleChip). Neue Vorräte mit lvl (gegengift, feuerflasche, steinhaut, kraftelixier, schattentinktur, phoenixfeder), VL.recipeOpen, nicht in Truhen. T.itemPower = scale.dmg^0.6 (Vorräte wachsen mit dem Gebiet). Simulation: Glut L13 G2 72→80 %, Hort L17 G3 81→90 %, L20 G2 46→56 %.
- Gebäude-Aufwertung (Wahl des Nutzers nach v0.50): Innenansicht je Gebäude (innen-<gebäude>, 16:9). Schmiede: Zerlegen → Erz + gezielt Schmieden, Set-Teile aus Boss-Siegeln schmieden (kein Umschmieden). Magierturm: Forschung MIT Wartezeit (ausdrücklicher Wunsch, Ausnahme von „keine künstlichen Wartezeiten“) + Verzaubern nur mit Runen-Drops (Orakel nein). Tempel: Segen vor dem Lauf. Kräuterhütte: Rezepte (neue Tränke je Stufe). Taverne: Kopfgeld-Brett (Favorit) + Wanderhändler + Expeditionen. Truhe: Edelsteine/Kräuter + tägliches Bonus-Teil. Reihenfolge: v0.51 Schmiede + Turm → v0.52 Tempel + Kräuterhütte → v0.53 Taverne + Truhe. Bilder dafür (sym-schmiede/-turm/-tempel/-traenke/-taverne2, innen-*) sind alle da.
- Simulation v0.11 (30-Min-Sessions, mit Feuer): Grunzbart ~2 h, Brockenbauch ~14 h, Rasselbein ~23 h, Grimmzahn ~34 h, Glitzerkralle ~53 h (ohne Feuer ~71 h).
- Feedback zum Tempo: „grundsätzlich in Ordnung, aber auf Dauer fehlt Spieltiefe“ → Spieltiefe ist Schwerpunkt der nächsten Phase(n).
- Simulation (30-Min-Sessions): Grimmzahn ~29–33 h, Glitzerkralle ~48–54 h (Frostgipfel etwas länger als die anderen Gebiete).
- Abweichung: Feuer ist auch stark gegen Untote (Sela mit Licht kommt erst nach dem Friedhof). Fizzwick kommt nach Brockenbauch, Sela nach Rasselbein (statt nach Grunzbart; Grunzbart befreit niemanden). Nyx kommt nach Grimmzahn.
- Abweichung: Spezialisierungen haben je 5 Ränge (Skillpunkte), damit Punkte nach vollen Skills nicht verpuffen. Wechsel kostenlos, bis es den Magierturm gibt.
- Abweichung: Wren schon ab Stufe 6 im Flüsterwald (Taverne Stufe 2), damit die Gruppe früh spielbar ist. Simulation (30-Min-Sessions): Wren ~1 h, Grunzbart ~2,5 h, Brockenbauch ~11,5 h.
- Abweichung vom GAME_DESIGN für den Prototyp: Schmiede ab Stufe 5 statt nach dem Boss (es gibt noch kein Gebiet 2).
- Live: https://fortress169.github.io/drachenhort/
- Bei jeder Veröffentlichung: Version in js/config/version.js UND sw.js erhöhen, `node tools/check.mjs` ausführen, CHANGELOG ergänzen.
- Repo: Fortress169/drachenhort (öffentlich, für GitHub Pages).
