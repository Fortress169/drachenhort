# Changelog

## 0.53.1 – Edelstein-Infos beim Einsetzen
- Sockel-Fenster: Stein antippen markiert ihn und zeigt Name und Wirkung, „Einsetzen“ setzt ihn dann ein (vorher sofort eingesetzt, ohne Info).

## 0.53.0 – Taverne und Schatztruhe ausgebaut
- Kopfgeld-Brett (Taverne): jeden Tag 2–3 Steckbriefe – besiege n Gegner einer Art, Elite-Gruppen oder einen Boss. Zählt in jedem Lauf (auch Auto-Kampf). Belohnung Gold je Gebiet plus Erz, Kräuter, Edelstein, Rune oder Siegel.
- Wanderhändler (ab Taverne Stufe 2): jeden Tag 3–5 Waren – ein Teil passend zur Gruppe (ab Stufe 3 auch episch), Edelstein, Rune, Erz oder seltene Tränke.
- Expeditionen (ab Taverne Stufe 3, ab Stufe 5 zwei gleichzeitig): zwei Söldner oder freie Helden ziehen 12 Std. in ein befreites Gebiet und bringen Gold, Erz, Edelsteine und mit Glück Runen, Siegel oder eine Glutschuppe.
- Neue Helden anwerben steht jetzt im Reiter Söldner (Taverne hat 4 Reiter).
- Schatztruhe: ab Stufe 2 auch Edelsteine (Stufe 4 teils Güte 2), dazu einmal am Tag ein Tagesgeschenk (ein Teil für die Gruppe und Kräuter).
- Debug: „Kopfgelder erfüllen“, „Neuer Tag (Taverne, Truhe)“.

## 0.52.0 – Tempel-Segen und neue Rezepte
- Tempel mit Reitern Segen / Heilen. Segen vor dem Lauf (in der Vorbereitung neben der Gebiets-Regel): Lebenskraft (+15 % LP), Glück (+25 % Gold), Kampfgeist (+12 % Schaden, ab Stufe 2), Weisheit (+25 % Erfahrung, ab 3), Reinheit (Gebiets-Regel aus, ab 4), Schutzengel (erster Fall wird aufgefangen, ab 5). Kostet Gold je nach Gebiet und bleibt gewählt.
- Kräuterhütte: neue Rezepte je Stufe – Gegengift und Feuerflasche (2), Steinhaut und Kraftelixier (3), Schattentinktur (4), Phönixfeder (5).
- Vorräte wirken in späteren Gebieten stärker (Heiltrank, Feuertrank usw. wachsen mit dem Gebiet).
- Debug: „Neue Tränke“.

## 0.51.3 – Gegner-Stärke passt zur Gruppenstärke
- „Vor dem Kampf“: Gegner-Stärke ist jetzt auf die Empfehlung des Gebiets geeicht (Boss = Empfehlung). Vorher war sie in späten Gebieten viel zu hoch (Glutmaul zeigte ~3000, nötig sind ~1850).
- Drachenhort-Empfehlung 2500 → 3800 (laut Simulation nötig für ~75–80 % Sieg).

## 0.51.2 – Dorf: schmale Namensschilder
- Schilder als schmale Pille (Symbol, Name, Stufe als kleine Zahl) mittig auf dem Fuß des Gebäudes; Gebäude bleiben fast ganz sichtbar. Trefferfläche weiterhin groß genug.

## 0.51.1 – Dorf: Schilder überdecken keine Gebäude mehr
- Gebäude in der Dorfszene etwas kleiner, Namensschild sitzt am Fuß des eigenen Gebäudes, Schmiede-Bauplatz etwas tiefer.

## 0.51.0 – Schmiede und Magierturm ausgebaut
- Innenansicht als Bild in jedem Gebäude (Schmiede, Turm, Tempel, Kräuterhütte, Taverne, Truhe).
- Schmiede mit Reitern: Werkstatt, Verbessern, Edelsteine.
  - Zerlegen: Teile werden zu Erz (auch „Schlechtere zerlegen“ und im Teil-Fenster).
  - Schmieden: Seltenheit, Gebiet, Platz und bei Waffen den Helden selbst wählen. Episch ab Stufe 2; ab Stufe 3 haben geschmiedete Teile einen Sockel.
  - Boss-Siegel: jeder Boss-Sieg gibt ein Siegel des Gebiets (Heldenmodus 2). 3 Siegel + Erz + Gold = Set-Teil nach Wahl (ab Stufe 2).
- Magierturm mit Reitern: Forschung, Verzaubern, Neu verteilen.
  - Forschung mit echter Wartezeit (1–12 Std., eine zur Zeit): Waffenkunde, Lebenskraft, Elementlehre, Schatzkunde, Weisheit. Höchster Rang je Turm-Stufe 2/4/5.
  - Runen (Feuer, Eis, Blitz, Licht, Schatten) fallen selten bei Elite-Gegnern und Bossen. Eine Rune verzaubert eine Waffe: Zusatz-Schaden im Element, gegen anfällige Gegner mehr.
- Debug: „Erz, Siegel, Runen“ und „Forschung fertig“.

## 0.50.0
- Edelsteine: Rubin (Schaden), Saphir (Schutz), Smaragd (Lebenspunkte), Topas (Krit) in 4 Güten. Fallen in Läufen (Kämpfe, Truhen, Elite, Boss), ab Gebiet 4 und im Heldenmodus öfter bessere.
- Sockel: seltene Teile manchmal einer, epische und Set-Teile einer, legendäre zwei. Vorhandene epische/legendäre Teile bekommen ihre Sockel nachträglich.
- Einsetzen kostenlos, Herausnehmen kostet etwas Gold (Stein bleibt). Verkaufte Teile geben ihre Steine zurück.
- Schmiede: 3 gleiche Steine zu 1 besserem schleifen – Stufe 1 bis normale, Stufe 2 bis edle, Stufe 3 bis strahlende Steine; Sockel bohren.
- Edelstein-Beutel in der Tasche, Sockel im Detailfenster.

## 0.49.0
- Gebiets-Sets: jedes Gebiet hat ein Set aus Helm, Rüstung und Amulett (Grubenwerk, Totengräber, Wolfsjäger, Frostwacht, Obsidian, Drachenschuppe). Fällt bei Elite-Gegnern und Bossen des Gebiets.
- Set-Bonus ab 2 und 3 Teilen; mit allen 3 Teilen schützt das Set den Träger vor der Gebiets-Regel (z. B. keine Dunkelheit, keine Kälte, keine Drachenfurcht).
- Legendäre Waffen (orange): eine pro Held mit eigener Eigenschaft, z. B. Drachentöter +35 % gegen Bosse, Goldharfe +8 % Schaden für die ganze Gruppe. Nur vom Drachenhort-Boss und von Bossen im Heldenmodus.
- Detailfenster zeigt Set-Teile, Set-Boni und die legendäre Eigenschaft; Heldenseite zeigt getragene Sets; goldener Glanz mit legendärer Waffe.
- Set-Teile und Legendäres werden nie automatisch verkauft.

## 0.48.0
- Keine Emojis mehr im Spiel: überall gemalte Symbole (Leisten, Knöpfe, Dorf, Karte, Lauf, Aufgaben, Regeln, Gebiete).
- Detailfenster für Ausrüstung (Antippen im Charakter-Bildschirm, Tasche, Auswahl): Name in Seltenheitsfarbe, alle Werte mit Symbol, Vergleich ▲/▼ mit dem angelegten Teil, Stärke-Gewinn, Herkunft, Verkaufswert.
- Zusatzwerte: ungewöhnlich 1, selten 2, episch 3 – Tempo, Lebensraub, Heilkraft (nur Heiler), Elementschaden (Feuer/Eis/Blitz/Licht/Schatten, nur passende Helden) und mehr.
- Neue Werte in der Heldenübersicht. Balance nur leicht stärker.

## 0.47.0
- Charakter-Ansicht: Held groß in der Mitte, Helm/Waffe links, Rüstung/Amulett rechts, Rahmen in Seltenheitsfarbe (episch pulsiert), ⬆ wenn ein besseres Teil da ist, Stärke unter dem Helden.
- „Passt zu …“: passende Teile aus der Tasche mit Stärke-Gewinn – antippen oder auf den Platz ziehen.
- NEU-Zeichen an frisch gefundenen Teilen, Zähler am Tasche-Tab.
- Beute-Enthüllung: gefundene Teile drehen sich als Karten auf (episch mit Strahlen).
- Ausrüstungs-Glanz unter den Helden im Kampf (grün/blau/lila).

## 0.46.0
- Gebiets-Regeln: Höhlen Dunkelheit (hinten −15 %, Licht/Feuer erhellt), Friedhof Ruhelose Tote (stehen einmal auf, außer Feuer/Licht), Steppe Kriegstrommeln (Gegner ab Runde 3 +8 %/Runde, Pip übertönt), Frostgipfel Eisige Kälte (−4 % LP pro Runde, Feuer wärmt), Glutschlund Gluthitze (Heilung −30 %, Eis kühlt), Drachenhort Drachenfurcht (ein Held setzt aus, Theo/Pip machen Mut).
- Regel als Knopf auf der Abenteuer-Seite und in der Vorbereitung (grün, wenn jemand aus der Gruppe hilft), Antippen erklärt sie.

## 0.45.0
- Ereignis-, Truhen- und Rast-Karten zeigen das gemalte Bild statt Emoji und füllen den Platz bis unter die Szene (Wahl bleibt unten).
- Helden- und Tasche-Seite auf zartem Dorf-Hintergrund, leere Tasche mit Rucksack-Bild.
- Dorf: Brunnen am Teich (Dorf + Stadt), Schilder mit gemalten Symbolen (Taverne, Kräuterhütte, Schatztruhe).
- Beute am Ende eines Laufs mit Goldsack.
- Neue Ereignisse: „Ein verschütteter Gang“ (Höhlen, Geröll) und „Alte Gebeine“ (Friedhof, Knochen).

## 0.44.2
- Schneehang und Eisspalte neu gezeichnet: freistehend, nicht mehr abgeschnitten.

## 0.44.1
- Gemalte Symbole für die 4 Meisterfähigkeiten und die Eigenheiten von Fizzwick, Sela, Nyx, Theo und Pip.
- Wetter- und Gelände-Ereignisse (Nebel, Sturm, Asche, Lava, Schneehang, Eisspalte) als Bilder statt gezeichnet.

## 0.44.0
- Eigene Bilder für die Drachenhort-Gegner: Drachling (schwebt), Kobold-Schatzwächter, Schuppenkrieger, Gierkiste.
- Lindes Eigenheit nutzt das Bärengestalt-Symbol.

## 0.43.5
- Aufstieg: Fähigkeiten als Kacheln mit gemaltem Symbol, Rang und kurzem Gewinn (z. B. „+2 Schaden“) statt langer Texte.

## 0.43.4
- Truhen-Fenster kommt erst, wenn alles bei den Helden gelandet ist (auch bei 3×).

## 0.43.3
- Truhe im Lauf: erst geht sie auf (Funken), dann fliegen Gold, Vorräte und Fundstück zu den Helden, danach kommt das Übersichtsfenster.

## 0.43.2
- Kampf-Aufstellung nach echter Bildbreite: Helden und Gegner überlappen sich nicht mehr; bei vielen großen Figuren wird alles gemeinsam etwas kleiner, bei wenigen bekommen alle mehr Luft.

## 0.43.1
- Alle Gegner schauen jetzt nach links: Eiskobold (Ruhe + Getroffen), Getroffen-Pose bei Frostwolf, Yeti, Frostgeist, Feuerkobold, Lavagolem, Aschegeist, Glitzerkralle und Hortdrache gespiegelt.

## 0.43.0
- Gruppenstärke immer oben in der Kopfzeile (antippen erklärt).
- Weltkarte und Abenteuer-Seite zeigen die empfohlene Stärke je Gebiet: grün = passt, gelb = knapp, rot = zu schwach.

## 0.42.1
- Helden stehen auf der Abenteuer-Seite und in der Vorbereitung mit mehr Abstand (über die ganze Breite).

## 0.42.0
- Abenteuer-Seite: Truhe entfernt (steht im Dorf), Kopf = Steckbriefe | Titel | Aufgaben; Normal/Heldenmodus mit gemalten Symbolen.
- Vorbereitung: Reserve als 4er-Raster (nichts läuft mehr aus dem Bild), Kacheln Duos/Kombos, Rucksack, Gegner mit gemalten Symbolen, Szene höher (46 %).

## 0.41.1
- Kampf: Heldenreihe nutzt die linke Hälfte ganz aus (hgap), entwickelte Helden (Form 2) etwas kleiner gezeichnet (×0,88) – weniger Gedränge.

## 0.41.0
- 45 Söldner-Porträts (9 je Talent) und Talent-Symbole sind da.
- Namen passen zum Gesicht (Namenslisten f/m, TAC_VILLAGE.mercs.faces). Alte Söldner behalten ihren Namen und bekommen ein passendes Gesicht.
- „Neue Gesichter“ mit Symbol.

## 0.40.0
- 81 gemalte Symbole: Vorräte, Ausrüstung (jedes Teil eigenes Bild), alle Fähigkeiten von Bruno bis Pip, Meisterfähigkeiten-Teil, Eigenheiten, Missionsarten.
- Neues App-Symbol (Drache auf dem Goldhort).
- Kampf-Knöpfe, Heldenseite, Tasche, Rucksack und Taverne zeigen die Bilder; fehlende bleiben Emoji (ico.js icoOr/actIco/itemIco).

## 0.39.3
- Söldner-Porträts vorbereitet: jeder Söldner bekommt ein festes Gesicht (1–9 je Talent, möglichst nicht doppelt). Sobald die Bilder da sind, ersetzen sie die Emojis.
- tools/sprites.py: Blätter merc-<talent> (3×3) und sym-taverne (Talent-Symbole), art.js listet vorhandene Symbole (ART_ICONS).

## 0.39.2
- Taverne mit Reitern (Aufträge · Söldner · Markt · Helden) statt langer Liste; Söldner als Karten mit Bild, Stufe, Talent und Erfahrungsbalken.

## 0.39.1
- Ork-Raufbold und Ork-Schamane schauen jetzt nach links (Ruhe- und Treffer-Pose gespiegelt).

## 0.39.0
- Taverne ausgebaut: Söldner-Markt (3 Angebote am Tag, neu würfeln für 15 Gold) mit Stufe und Talent (Kräuterkundig, Feilscher, Spurenleser, Flink, Glückspilz), Söldner steigen durch Missionen auf (bis 2× Taverne-Stufe, max. 10), Entlassen.
- Missionen in befreiten Gebieten mit mehr Gold und Mindeststufe, +6 % Ertrag je Taverne-Stufe.

## 0.38.1
- Auto-Kampf gibt keine Erfahrung mehr, nur Gold und Beute (Ausrüstung, Vorräte, Material). Hinweis im Kampf und im Ergebnis.

## 0.38.0
- Gebiet 6 Drachenhort (Stufe 15–20): Drachling, Kobold-Wächter, Schuppenkrieger, Gierkiste und Boss Hortdrache (geschützt durch Kobold-Wächter, Feuersturm). 6 neue Ereignisse, Weltkarte mit 6. Ort. Gegner nutzen vorerst Platzhalter-Bilder.

## 0.37.0
- Entwicklung Form 2 auch für Nyx (Schattenklinge, Schattentanz), Theo (Lichtritter, Gottesurteil), Linde (Waldhüterin, Wildwuchs) und Pip (Meisterbarde, Heldenballade).

## 0.36.1
- Klapperskelett: Aufstehen sichtbar – fällt erst zum Knochenhaufen (LP 0), steht dann mit „steht wieder auf!“ auf, Leiste füllt sich grün. Knochen-Plakette zeigt, ob der Trick noch übrig ist.

## 0.36.0
- Gemalte Symbole (3 Blätter): Leiste unten, Gold/Kräuter/Einstellungen oben, Truhe/Steckbriefe/Aufgaben auf der Abenteuer-Seite, Räume der Lauf-Karte, Werte auf der Heldenseite, Aufsteigen, Angeschlagen, Aufgaben/Erfolge.

## 0.35.0
- Dorf als gemaltes Bild: eigener Hintergrund für Dorf, Stadt und Burg, alle 6 Gebäude als Bilder mit 4 Ausbaustufen, Bauplätze (gesperrt/frei) und Aushang am Weg.
- Gebäude-Ansicht zeigt das Gebäude auf seinem Platz im Dorf, Epochen-Ansicht den Ortsrand (Zaun, Mauer, Burg).
- Weltkarte als gemaltes Bild mit Weg von den Höhlen bis zum Drachenberg; Medaillons kleiner.

## 0.34.1
- Abenteuer: Truhe, Steckbriefe und Aufgaben sitzen jetzt unter dem Gebietsnamen statt über den Helden.
- Heldenseite: aufgeklappte Entwicklung lässt sich über ihren Kopf wieder zuklappen.
- Helden-Raster: wieder eine ???-Karte je fehlendem Helden.
- Vorbereitung passt ohne Scrollen: Szene etwas niedriger, Reserve als kleine Chips, Duos/Rucksack/Gegner als drei Kacheln.

## 0.34.0 – Aufgeräumt
- Stärke nur noch bei „Vor dem Kampf“ (nicht mehr oben in der Leiste und auf der Heldenseite).
- Vorbereitung: nur Gruppe wählen und Rucksack packen; die Reihenfolge stellt man „Vor dem Kampf“ ein.
- Weniger Erklärtexte: Tasche, Heldenseite, Helden-Raster, Gebäude, Weltkarte, Dorf-Schilder, START-Knopf.
- Noch nicht angeworbene Helden als eine Kachel („3 weitere“).
- Gesperrte Bauplätze erst, wenn die nächste Epoche sie freigibt.
- Einstellungen ohne „Neue Grafik (Test)“ und „Erklärtexte“ (die gibt es nur noch in den ersten Läufen).
- Alte gezeichnete Figuren, alte Ereignis-Zeichnungen und Daten vom alten Idle-Spiel entfernt.

## 0.33.8
- Gegner-Bilder: Ork-Schamane, Eiskobold, Frostwolf, Yeti, Frostgeist, Glutsalamander, Feuerkobold, Lavagolem, Aschegeist. Damit haben alle Gegner ein Bild.

## 0.33.7
- Gegner-Bilder: Klapperskelett, Skelett-Bogner, Irrlicht, Grabwichtel (Friedhof), Ork-Raufbold, Warg-Reiter (Steppe).

## 0.33.6
- Fix: die neuen Ereignis-Bilder sind jetzt auch offline verfügbar (fehlten im Service-Worker-Cache).

## 0.33.5
- Ereignis-Dinge als Bilder für Friedhof, Steppe, Frostgipfel und Glutschlund (16 Stück).

## 0.33.4
- Neue Hintergründe: Nebelfriedhof, Ork-Steppe, Frostgipfel, Glutschlund (und Drachenhort für später).

## 0.33.3
- Figuren und Dinge stehen auch bei hohem Kampfbild (iPhone-Vollbild) auf dem Boden: die Bodenlinie folgt jetzt dem echten Boden im Hintergrundbild (art.js backGroundY, area-bg areaGround).

## 0.33.2
- Neue Bilder: Theo (Form 1), Form 2 für Wren, Fizzwick, Nyx, Theo, Linde, Pip und den Geisterbären.
- Wren und Fizzwick zeigen nach der Entwicklung jetzt ihr eigenes Form-2-Bild. Nyx, Theo, Linde und Pip folgen mit ihrer Entwicklung.

## 0.33.1
- Figuren und Dinge stehen fest auf dem Boden: weicher dunkler Kontaktschatten (Breite passend zum Bild) unter Helden, Gegnern, Truhe, Lagerfeuer und Ereignis-Dingen.
- Höhlen-Hintergrund: Bodenlinie mitten auf die Bodenfläche gelegt (vorher an der hinteren Felskante).

## 0.33.0
- Neue Bilder: Wren (Form 1), Höhlenfledermaus, Glibberschleim, Pilzling, Steingolem.
- Truhe (zu → öffnet → voll Gold) und Lagerfeuer (flackernde Flammen) als Bilder.
- Ereignis-Dinge der Höhlen als Bilder: Kritzel-Wand, gefesselter Goblin, Leuchtpilze, Lore, Würfel-Kiste, Tropfstein-Becken, Schrein, Hängebrücke.
- Fliegende Gegner schweben leicht über dem Boden.

## 0.32.6
- Truhe, Rast und Ereignis: Fenster ohne Abdunkeln (nur „Vor dem Kampf“ dunkelt ab).
- Vorbereitet: Ereignis-Dinge als KI-Bilder (6 Sammelblätter dinge-*.jpg mit je 4 Dingen, sprites.py fit 'max', art.js propArt). Nebel, Sturm, Asche, Hang, Spalte, Lava und Irrlicht bleiben gezeichnet.

## 0.32.5
- „Vor dem Kampf“ als großes Fenster (mind. 70 % der Höhe), luftig verteilt, Knöpfe unten. Lange Gegnernamen ragen nicht mehr heraus.

## 0.32.4
- „Vor dem Kampf“, Truhe, Rast und Ereignis als Fenster über der Szene (unten angedockt, leicht abgedunkelt).
- „Vor dem Kampf“ kompakt: Stärke in einer Zeile, Gegner in 3 Spalten, alles ohne Scrollen sichtbar.

## 0.32.3
- Raum-Karte („Vor dem Kampf“, Truhe, Rast, Ereignis) sitzt jetzt fest im Bereich unter dem Kampfbild (war auf dem iPhone nach unten verrutscht).
- Vorbereitet: Truhe und Lagerfeuer als KI-Bilder (truhe.jpg: zu/öffnet/voll/leer, lagerfeuer.jpg: 4 Flammen-Bilder als Animation). Bis die Bilder da sind, bleibt die gezeichnete Version.

## 0.32.2
- „Vor dem Kampf“, Truhe, Rast und Ereignis als Karte über dem Kampfbild, Knöpfe unten fest.
- Helden-Kommentar unter der Vorbereitung entfernt.
- Truhen-Beute als gezeichnete Kacheln (Gold, Tränke, Verband) mit kurzer Erklärung; vor dem Öffnen Vorschau, was drin sein kann.
- Figur antippen: Fenster zeigt Zustands-Symbole und Absicht als Icons mit Erklärung.
- Neues Lagerfeuer: Steinkreis, Scheite, flackernde Flammen, Funken, Lichtschein.

## 0.32.1
- Zustände über den Köpfen als gezeichnete Plaketten statt Emojis (js/ui/icons.js: eigene Farbe + Symbol je Zustand, Stapelzahl als kleiner Kreis).
- Gegner-Absichten in der Sprechblase mit gezeichneten Symbolen (Schwert, Pfeil, Stein, Flamme, Eis, Blitz, Heilen, Ausholen, Rufen, Stärken …).
- Weiche, quellende Rauchwolken (Rauchbombe, Aschewolke, Explosionsrauch, Sporen, Schatten) statt flacher Kreise; Rauchbombe zeigt jetzt bei jedem Ziel eine Wolke.
- Schwebende Texte in der Szene ohne Emojis; weißer Treffer-Blitz dezenter.

## 0.32.0
- Neue Zauber- und Fernkampf-Effekte (js/ui/spell-fx.js): Feuerball mit Glutschweif und Explosion, Meteor von oben, zuckende Blitze (Kettenblitz springt von Ziel zu Ziel), Eiszacken aus dem Boden, Eissplitter, Lichtsäule, Schattenhieb mit Rauch, Pfeile, Steine, Pfeil- und Funkenregen, Ranken, Sporen, Noten, Brüll-Wellen, Geisterlichter, Rauchwolken, Frost-/Aschehauch, Lavawelle, Knochensturm, Schneeball.
- Treffer kommen genau beim Einschlag an; Heilen mit grüner Lichtsäule, Stärkungen mit Schimmer; Nahkampf-Hiebe in Elementfarbe.
- Alle Angriffe, die kein Zauber/Fernkampf sind, springen jetzt zum Ziel (auch Gegner).

## 0.31.3
- Popup-Fenster im Lauf: Erklärungen (lange drücken, Gegner/Helden antippen) und Ergebnisse (Sieg, Niederlage, Umkehr, Ereignis-Ausgang) erscheinen über der Szene; Knöpfe bleiben im Fenster immer sichtbar.
- Info-Zeile im Kampf hat eine feste Höhe (Titel + max. 2 Zeilen), kürzere Warn-/Eispanzer-Texte; die Aktions-Knöpfe werden nicht mehr gequetscht.
- Reihenfolge-Leiste behält ihren Platz, das Kampfbild bleibt an derselben Stelle.

## 0.31.2
- Kampfbild bleibt immer gleich groß: Info-Texte und Knöpfe verschieben die Szene nicht mehr (langer Text scrollt im Info-Kasten).

## 0.31.1
- Heldenmenü: Figuren mit neuer Grafik werden passend eingepasst (nicht mehr abgeschnitten).
- Kampf-Animationen: Ausholen, Sprung zum Ziel, Pose halten, Treffer beim Aufprall, weißer Blitz, Funken in Elementfarbe, Hieb-Bogen, Staub, Bildschirm-Wackeln bei Krit/Boss.
- Bosskämpfe: mehr Platz für den Boss, Gegnerreihe wird sauber verteilt.

## 0.31.0 – Grafik-Test mit Bild-Figuren
- Neue Bild-Grafik (KI-Bilder, aufbereitet mit tools/sprites.py): Bruno, Sela (je Form 1 + 2), Fizzwick, Nyx, Linde, Bär, Pip, Goblin-Späher, Goblin-Krieger, Goblin-Schamane und alle 5 Bosse.
- Posen im Kampf: Ruhe (atmet), Angriff, Getroffen (weißer Blitz), Am Boden; Bosse holen beim Aufladen sichtbar aus.
- Goblin-Höhlen mit gemaltem Hintergrund.
- Figuren ohne Bild bleiben wie bisher. Einstellungen: „🎨 Neue Grafik (Test)“ schaltet zurück auf die alte Grafik.

## 0.30.1
- Ereignis-Ergebnis zeigt klar, was es gebracht hat (z. B. „❤️ Geheilt: +18 LP“, „🧪 +1 Heiltrank im Rucksack“, „💪 Nächster Kampf: 2 Runden mehr Schaden“, „💥 −12 LP“). Heilung bei voller Gruppe sagt jetzt „alle waren schon fit“. Auch im Auto-Verlauf.

## 0.30.0
- Ereignisse neu: Statt „?“ steht eine gezeichnete Szene da (gefesselter Goblin, Schrein, Geist, Schneemann, Lavafluss …), die auf die Wahl reagiert: Vorräte fliegen zu den Helden, Gold blinkt auf, bei Pech prasseln Brocken herab.
- Jede Wahl zeigt „✓ sicher“, „🎲 Glückssache“ oder „⚠ riskant“ und was sie bringen kann (🧪 ❤️ 💪 🪙 📖 …).
- Helden-Optionen: Ist der passende Held dabei (z. B. Wren spannt ein Seil, Pip singt den Goblin weich), gibt es eine eigene, meist bessere Wahl.
- 15 neue Ereignisse: 8 statt 5 pro Gebiet. Neu sind auch Gold-Belohnungen und ein Händler.
- Auto-Kampf wählt bei Ereignissen die beste Möglichkeit.

## 0.29.1
- Auto-Lauf ruhiger: ein festes 🤖-Feld mit Verlauf der letzten Räume statt springender Menüs; Karte, Vor-dem-Kampf und Ergebnis werden übersprungen, ein Raum = ein Schritt (~1–2 s). „✋ Selbst spielen“ schaltet zurück.

## 0.29.0 – Auto-Kampf
- 🤖 oben im Lauf (nur in Gebieten, deren Boss du schon besiegt hast; im Heldenmodus erst nach dem Heldenmodus-Sieg): die Helden spielen selbst – Züge, Wegwahl, Truhen, Rasten, Ereignisse – bis der Lauf endet. Jederzeit wieder ausschalten.
- Gleiche Spielweise wie die Test-Simulation (heilt rechtzeitig, unterbricht Ausholen, kühlt Glutmaul, nimmt Heiler zuerst). Simulation: ungefähr so gut wie klug selbst gespielt.
- Tempo jetzt 1× / 2× / 3×.
- Nach dem Lauf: „🔁 Nochmal“ startet sofort einen neuen Lauf mit gleicher Gruppe und Rucksack.

## 0.28.0 – Aufgeräumt
- ✨ Bestes anlegen: auf jeder Heldenseite, für alle im Helden-Raster und in der Tasche. Nimmt nur freie Teile, die der Held tragen darf.
- Tasche: ⬆ an Teilen, die einen Helden stärker machen (stehen oben), 🧹 „Schlechtere verkaufen“ mit Nachfrage. Teile, die noch niemand tragen darf, bleiben.
- Steckbriefe jetzt über 📖 auf der Abenteuer-Seite.
- Heldenseite kürzer: Entwicklung bis Stufe 15 nur als kleine Zeile, Fähigkeiten kompakt (Antippen zeigt Beschreibung).
- Vorbereitung kompakt: Duos/Kombos, Rucksack und Gegner als Zeilen zum Antippen, „Los geht's“ bleibt unten sichtbar. „Vor dem Kampf“ ohne doppelte Duo-Liste.
- Erklärtexte verschwinden nach 5 Läufen (Einstellungen: 💡 Erklärtexte an/aus).

## 0.27.2 – Teile mit eigener Stufe
- Jedes Teil hat eine Stufe, zufällig im Bereich seines Gebiets (Höhlen 1–3, Friedhof 3–6, Steppe 5–8, Frostgipfel 7–11, Glutschlund 12–20). Anlegen geht erst ab dieser Helden-Stufe (statt Abzügen).
- Höhere Teil-Stufe = bessere Werte (+22 % je Stufe). Lohnt sich also, auch innerhalb eines Gebiets weiter zu sammeln.
- Entwickelte Helden behalten ihre Ausrüstung und dürfen alles tragen, was sie vor der Entwicklung tragen konnten.
- Teile zeigen „St. X“. Zu hohe Teile stehen grau mit 🔒 in der Auswahl.
- Ältere Teile bekommen die untere Stufe ihres Gebiets. Was ein Held noch nicht tragen darf, kommt zurück in die Tasche.

## 0.27.1 – Stufe und Ausrüstung im Gleichgewicht
- Ab Stufe 11 bringt jede Stufe deutlich mehr (+25 % LP und +22 % Schaden statt +9 %/+8 %).
- Teile haben eine Mindest-Stufe (Gebiet 2: 3, 3: 5, 4: 8, Glutschlund/Heldenmodus 4: 12). Darunter wirken sie schwächer: −15 % je fehlende Stufe, höchstens −60 %. Zu sehen an den Teilen, in der Tasche und auf der Heldenseite (⚠).
- Glutschlund stärker (LP ×5, Schaden ×4.6), empfohlen ab Stufe 12.
- Simulation Glutschlund (klug, ganzer Lauf): Stufe 20 ohne Ausrüstung 26 %, Stufe 20 + selten 96 %, Stufe 13 + selten 44 %, Stufe 10 + episch (Glutschlund) 28 %, Stufe 16 + episch 100 %.

## 0.27.0 – Entwicklung (Form 2)
- Bruno, Wren, Fizzwick und Sela können sich auf der Heldenseite entwickeln: ab Stufe 20, mit 2 Glutschuppen und 1500 Gold.
- Danach Stufe 1 mit 0 Erfahrung, die Fähigkeits-Ränge gehen zurück. Dafür +50 % LP und +45 % Schaden (Form 2 auf Stufe 1 ≈ Form 1 auf Stufe 7). Ausrüstung bleibt.
- Neuer Titel (Bruno der Wächter, Wren die Sturmjägerin, Fizzwick der Erzmagier, Sela die Sonnenhüterin) und neues Aussehen: goldenes Leuchten, Lichtring, Funken, Stern über dem Kopf, etwas größer.
- Meisterfähigkeit je Held (Rang 1–3): 🏰 Schildwall (ganze Gruppe nimmt weniger Schaden), 🌪️ Sturmpfeil (alle Gegner, durch Panzer), ☄️ Meteor (Feuer auf alle), 🌞 Sonnenwunder (heilt alle, weckt Gefallene auf).
- Verwandlungs-Szene mit Lichtstrahlen, Blitz und Funkenregen.
- Debug: „Alle Stufe 20“.

## 0.26.1
- „Vor dem Kampf“: neuer Knopf „↩ Umkehren und Beute sichern“. Wer den nächsten Gegner sieht und ihn zu stark findet, kann noch heimkehren, solange der Kampf nicht begonnen hat.

## 0.26.0 – Kapitel 2, Teil 1: Glutschlund
- Höchststufe 20 (Stufe 11–20 braucht deutlich mehr Erfahrung und Gold), Fähigkeiten bis Rang 5 (Hilfs-Fähigkeiten bekommen eigene Verbesserungen auf Rang 4/5).
- Gebiet 5 Glutschlund (Stufe 10–20): Glutsalamander, Feuerkobold, Lavagolem (Panzer, Lavaschwall), Aschegeist (Geist). Feuerwesen: Eis stark, Feuer schwach.
- Boss Glutmaul, der Lavariese: wird jede Runde heißer (+12 % Schaden, bis 6×), Eis oder Betäuben kühlen ihn ab; Vulkanausbruch auf alle; ruft Salamander.
- Glutschuppe: seltenes Material vom Boss (35 %, Erstsieg sicher), für die kommende Entwicklung der Helden. In der Tasche unter „Besondere Materialien“.
- Frosttrank (Kräuterhütte), drei neue Ereignisse, Weltkarte mit 5 Gebieten, Erfolge „Abgekühlt“ und „Ganz oben“ (Stufe 20).
- Wer Glitzerkralle schon besiegt hat, hat den Glutschlund sofort offen. Heldenmodus bleibt bei den Gebieten 1–4.

## 0.25.4
- Fähigkeits-Punkte: Es zählen nur noch Punkte, die sich verteilen lassen (4 Fähigkeiten × 2 Ränge = 8). Kein ⬆ mehr bei Stufe-10-Helden mit vollen Fähigkeiten; Aufstiegs-Fenster sagt „Alle Fähigkeiten voll“ statt grauer Knöpfe.

## 0.25.3
- Heldenmodus-Kasten erscheint nur noch, wenn der Heldenmodus gewählt ist (nicht mehr bei „Normal“).
- Doppelter Erklärkasten in der Vorbereitung entfernt (🔥 im Titel bleibt).
- Beute-Text im Lauf und auf der Startseite einheitlich (auch Ausrüstungs-Chance und Rast/Überraschung).

## 0.25.2
- Heldenmodus verrät den Boss-Trick nicht mehr vorab: nur noch „… hat dazugelernt und kennt einen neuen Trick“.

## 0.25.1
- Erklärung zum Heldenmodus direkt unter dem Umschalter (kurz bei „Normal“, ausführlich mit Boss-Trick bei „Heldenmodus“).

## 0.25.0 – Heldenmodus
- Nach dem Sieg über Glitzerkralle gibt es jedes Gebiet im 🔥 Heldenmodus (Umschalter auf der Abenteuer-Seite vor dem Start).
- Gegner deutlich stärker (Höhlen am leichtesten, Frostgipfel am schwersten), dafür doppeltes Beute-Gold, Ausrüstung eine Gebietsstufe besser und häufiger selten/episch, Boss immer episch, eigener Erstsieg-Bonus (episch).
- Jeder Boss hat im Heldenmodus einen neuen Trick: Brockenbauch Wutgebrüll, Rasselbein Grabesfluch, Grimmzahn Wirbelaxt, Glitzerkralle Eissplitter-Regen.
- Neuer Erfolg „Wahre Helden“ (alle vier Bosse im Heldenmodus).
- Debug: „Heldenmodus öffnen“.

## 0.24.1
- Vorbereitung: Reserve als Raster mit 4 Spalten – Pip wird nicht mehr abgeschnitten.

## 0.24.0 – Aufgaben & Erfolge
- 📜 Knopf unten rechts auf der Abenteuer-Seite (zeigt 0/3 und ein Abzeichen, wenn etwas abzuholen ist).
- Tagesaufgaben: jeden Tag 3 kleine Aufgaben (Kämpfe, Elite, Kombos, mit einem bestimmten Helden, in einem Gebiet, Brauen, Missionen, Truhe, Vorräte). Je 40 Gold (mehr in späteren Gebieten) + 3 Kräuter; alle drei → seltenes Ausrüstungsteil. Eine Aufgabe pro Tag tauschbar.
- Erfolge: 16 einmalige Ziele (Bosse, alle Helden, Stufe 10, Stadt/Burg, +6-Teil, Zähler für Kämpfe, Gegner, Kombos, Brauen, Missionen, Tagesaufgaben) mit Gold-Belohnung. Bereits Erreichtes ist sofort abholbar.
- Debug: „Aufgaben fertig“, „Neue Tagesaufgaben“.

## 0.23.2
- Epochen-Liste: Mauern nicht mehr aufgeführt (sie sind nur Optik).

## 0.23.0 – Dorf → Stadt → Burg
- Epochen: Das Dorf wächst zur Stadt (alle Gebäude Stufe 3 + Rasselbein + 300 Gold) und zur Burg (alle Gebäude Stufe 5 + Glitzerkralle + 1000 Gold).
- Im Dorf gehen die Gebäude nur bis Stufe 3, ab der Stadt bis 5. Ältere höhere Stufen bleiben erhalten.
- Bauplätze: einer in der Stadt, der zweite in der Burg. Zur Wahl stehen Schmiede (Ausrüstung +1 … +6, je +8 % auf alle Werte) und Magierturm (+10/20/30 % Erfahrung, Fähigkeiten neu verteilen).
- Burg: Schatztruhe +25 % Ertrag.
- Dorfszene neu angeordnet (drei Reihen), Zaun → Steinmauer → Burgmauer mit Türmen und Burgfried. Schild oben links zeigt die Epoche und was zur nächsten fehlt.
- Debug: „Nächste Epoche“.

## 0.22.0 – Eigenheiten: jeder Held spielt sich anders
- **Bruno – Wut:** jeder eingesteckte Treffer +8 % Schaden (bis 5×).
- **Wren – Ruhige Hand:** seit dem letzten Zug nicht getroffen → +25 % Krit-Chance.
- **Fizzwick – Elementmischung:** anderes Element als zuletzt → Zauber 30 % stärker.
- **Sela – Schutzlicht:** Heilung über volle LP wird zu einem Lichtschild (bis 12).
- **Nyx – Schattenpunkte:** Dolchstich/Giftklinge sammeln, Schattenschritt verbraucht (+40 % je Punkt).
- **Theo – Vergeltung:** wird ein Held unter seinem Lichtschild angegriffen, schlägt Theo zurück. Richtspruch geht durch Panzer.
- **Linde – Bärengestalt:** neue Aktion statt Heilkräuter; 2 Runden Bär mit Prankenhieb (durch Panzer) und Bärengebrüll, −30 % Schaden.
- **Pip – Melodie:** jeder Zug baut sie auf; bei voller Melodie wirken Spottvers, Schlaflied und Mutmacher auf alle.
- Zähler über den Köpfen (😠 🎵 🌑 🔆 🐻), Eigenheit auf der Heldenseite und beim Antippen im Kampf.
- Grimmzahns Horde-Bonus etwas kleiner (15 → 10 % je Begleiter).

## 0.21.1 – Kampf-Ansicht bei wenig Platz
- Infozeile wird nicht mehr abgeschnitten; der untere Bereich (Aufstellung, Aktionen) scrollt, wenn der Bildschirm knapp ist (z. B. Safari mit Adressleiste).

## 0.21.0 – Drei neue Helden
- **Theo, Paladin:** vorne, Lichthieb, Lichtschild für einen Verbündeten, Richtspruch, Weihe (heilt alle ein wenig).
- **Linde, Druidin:** Dornenpeitsche, Ranken (verlangsamen), Giftsporen, Heilkräuter.
- **Pip, Barde:** Spottvers (markiert), Schlaflied (betäubt jeden Platz), Kriegslied (+Schaden für alle), Mutmacher.
- Anwerben in der Taverne: Theo nach Brockenbauch (Taverne 2, 100 Gold, Stufe 3), Linde nach Rasselbein (Taverne 3, 220 Gold, Stufe 5), Pip nach Grimmzahn (Taverne 4, 380 Gold, Stufe 6). Noch nicht angeworbene Helden erscheinen als „?“ im Helden-Raster.
- Neue Kombos: Gottesurteil (Theo), Dornengrab (Linde), Zugabe! (Pip). Bestehende Kombos haben jetzt mehrere mögliche Vorbereiter.
- Sieben neue Duos (z. B. Eisenwall Bruno + Theo, Giftgarten Nyx + Linde, Heldenlied Theo + Pip).

## 0.20.1 – Duos & Kombos kompakt
- Vor dem Kampf statt Textliste eine Reihe kleiner Knöpfe: goldene Duos (aktiv), gestrichelte (nicht nebeneinander), Kombos der Gruppe. Antippen erklärt.

## 0.20.0 – Synergien: Kombos & Duos
- **Kombos:** Ein Held bereitet vor, ein anderer nutzt es aus. Hinterhalt (Bruno betäubt → Nyx ×2), Zielfeuer (Wren markiert → Feuerball voll auf alle), Zerschmettern (verlangsamt → Bruno ×1,5 + Rüstung bricht), Giftbrand (Gift → Sela lässt es sofort wirken), Im Rauch (geblendet → Wren trifft sicher kritisch).
- Kombo-bereite Aktionen leuchten golden mit „⚡ Kombo“, im Kampf erscheint ein Banner. Langes Drücken erklärt, welche Kombo eine Aktion auslöst oder vorbereitet.
- **Duos:** Sechs Paare geben kleine Boni (Schaden, Krit, Rüstung, Heilung), aber nur nebeneinander. Goldene Kette am Boden und 🔗 in der Aufstellung; Liste aktiver und möglicher Duos samt Kombos der Gruppe.
- Gegner etwas stärker (Schaden ×1,68 statt ×1,55), damit Zusammenspiel zählt.

## 0.19.1 – Reisen auf der Weltkarte, Eispanzer verständlicher
- Weltkarte: Der erste Tipp auf ein anderes Gebiet lässt dein Männchen den Weg entlang dorthin laufen. Der zweite Tipp betritt das Gebiet („📍 Hier bist du · Tippen: betreten“).
- Glitzerkralle: Der Eispanzer ist als glitzernde Eis-Hülle zu sehen, geschmolzen tropft es. Treffer zeigen „🧊 Eis halbiert – Feuer nutzen!“, das Schmelzen kommt mit großem Banner. Die Infozeile erklärt, was zu tun ist und wie lange der Panzer noch weg ist.

## 0.19.0 – Frostgipfel, Glitzerkralle und Erstsieg-Bonus (Schritt 4, Teil 2)
- **Frostgipfel** (Stufe 7–10) ist offen, sobald Grimmzahn besiegt ist: Eiskobolde, Frostwölfe im Rudel (je mehr, desto bissiger), Yetis mit Lawinenwurf und Frostgeister, gegen die Waffen nur halb wirken. Eigener Hintergrund mit Schneefall, neue Ereignisse (Eisgrotte, heiße Quelle, Gletscherspalte).
- **Glitzerkralle, der Frostwyrm**: Ihr Eispanzer schluckt die Hälfte jedes Schadens. Nur Feuer geht hindurch und schmilzt ihn 2 Runden lang (💧). „Holt tief Luft“ kündigt den Frostatem an, der alle trifft und verlangsamt; Betäuben unterbricht ihn. Sie ruft Eiskobolde zu Hilfe.
- **Erstsieg-Bonus**: Der erste Sieg über den Boss eines Gebiets bringt einmalig viel Gold und ein sicheres episches Teil in der Stufe des Gebiets. Auf der Weltkarte und am Boss-Raum steht „🏆 Erstsieg-Bonus“, solange er noch zu holen ist.
- Simulation (klug gespielt, seltene Ausrüstung): Frostgipfel mit Stufe 8 etwa jeder zweite Lauf, Stufe 9 etwa drei von vier, Stufe 10 fast immer.

## 0.18.2 – Debug „Zur Boss-Stufe“ repariert
- Funktioniert jetzt auch vor dem Start eines Laufs und nach einem beendeten Lauf (vorher nur zwischen zwei Räumen). Danach öffnet sich direkt das Abenteuer; START führt zum Boss.
- Erfahrung aus einem Lauf zählt immer für das Gebiet des Laufs.

## 0.18.1 – Aufgeladene Angriffe deutlich sichtbar
- Holt ein Boss zu einem schweren Angriff aus (Felsschlag, Knochensturm), erscheint ein großes rotes Banner „… holt aus!“.
- Solange er auflädt: rotes Glühen hinter dem Gegner, ein rotes Schild mit dem Namen des Angriffs, rote Gefahrenzonen und ein „!“ unter bzw. über allen Helden, die es treffen wird.
- Die Info-Zeile warnt in Rot: wen es trifft, wie viel Schaden und ob Betäuben es unterbricht oder ob du heilen, schützen oder tauschen solltest.
- Herbeigerufene Gegner werden jetzt mit dem richtigen Namen angekündigt (vorher stand immer „Ein Schamane eilt herbei!“).

## 0.18.0 – Weltkarte, Nebelfriedhof und Ork-Steppe (Schritt 4, Teil 1)
- **Weltkarte** im Karte-Tab: eine gemalte Landschaft mit Weg von den Goblin-Höhlen hinauf zum Frostgipfel. Jedes Gebiet ist ein Medaillon mit Boss, daneben ein Schild mit empfohlener Stufe und Fortschritt (📍 Hier bist du, ✔ n× befreit, 🔒 gesperrt). Antippen reist dorthin und öffnet das Abenteuer. Während ein Lauf unterwegs ist, kannst du nicht reisen.
- **Nebelfriedhof** (Stufe 3–5, Boss Rasselbein): Klapperskelette setzen sich nach dem Fall einmal wieder zusammen (außer durch Feuer oder Licht), Skelett-Bogner, Irrlichter, flinke Grabwichtel. Rasselbein holt neue Skelette und lädt den Knochensturm, der die ganze Gruppe trifft und sich nicht unterbrechen lässt.
- **Ork-Steppe** (Stufe 5–7, Boss Grimmzahn): gepanzerte Raufbolde, Warg-Reiter, Schamanen mit Kriegstrommel. Grimmzahn ruft Verstärkung und wird mit jedem Ork an seiner Seite stärker.
- Neue Ereignisse je Gebiet, eigene Raumnamen, eigener Kampf-Hintergrund; mehr Gold und Erfahrung in den späteren Gebieten, Beute-Teile eine Stufe besser.
- Ein Boss-Sieg öffnet das nächste Gebiet. Alte Spielstände: Wer Brockenbauch schon besiegt hat, hat den Friedhof gleich offen.

## 0.17.5 – Ausbau gut sichtbar
- In jedem Gebäude steht der Ausbau jetzt direkt unter dem Bild in einem eigenen Kasten: „Ausbau auf Stufe n“, was er bringt, und ein großer goldener Knopf. Reicht das Gold, leuchtet der Kasten; sonst steht dort, wie viel noch fehlt.
- Sterne neben dem Gebäudenamen zeigen die Stufe (★★☆☆☆).
- In der Dorfszene zeigt ein grüner ⬆-Punkt am Schild, dass du dir einen Ausbau leisten kannst.

## 0.17.4 – Aufsteigen wirkt sofort
- Fehler behoben: Während eines laufenden Abenteuers galten die Werte vom Start des Laufs. Aufsteigen, Fähigkeits-Ränge und Ausrüstung wirken jetzt sofort, auch mitten im Lauf; die Kampfkraft oben steigt mit. Erlittener Schaden bleibt erhalten.
- Debug: neuer Knopf „Alle +1 Stufe“ (direkt aufsteigen, ohne Gold). „+100 EP“ gibt wie bisher nur Erfahrung – aufsteigen musst du dann auf der Heldenseite.

## 0.17.3 – Angelegtes verschwindet aus der Tasche
- Sobald ein Held ein Teil trägt, ist es nicht mehr in der Tasche. Darunter steht, wie viele Teile deine Helden tragen. Ablegen auf der Heldenseite bringt ein Teil zurück in die Tasche.

## 0.17.2 – Wem bringt ein Teil am meisten?
- Tippst du in der Tasche auf ein Teil, siehst du jetzt für jeden Helden eine Karte mit Bild, dem bisherigen Teil auf dem Platz und dem **Stärke-Gewinn (💪 +12)**. Sortiert vom größten Gewinn abwärts; der beste ist golden hervorgehoben mit „⭐ am meisten“.
- Bei Helm, Rüstung und Teilen mit LP/Schutz steht bei den Helden auf Platz 1 und 2 „🛡️ vorne“: Sie werden am meisten getroffen.
- Auch auf der Heldenseite zeigt die Teile-Auswahl jetzt den Stärke-Gewinn statt nur ▲/▼.

## 0.17.1 – Dorf zum Anschauen
- **Gemaltes Dorf:** Der Dorf-Tab zeigt jetzt eine Szene mit Tempel, Taverne, Kräuterhütte und Schatzkammer. Jedes Gebäude sieht auf Stufe 1–2, 3–4 und 5 anders aus. Die Truhe vor der Schatzkammer füllt sich sichtbar mit Münzen, die Taverne raucht, aus dem Tempel strahlt Licht, wenn die kostenlose Heilung bereitsteht.
- **Schilder an den Gebäuden** zeigen Stufe und Zustand (z. B. „75 % gefüllt“, „1 unterwegs“, „1 angeschlagen“). Ein roter Punkt bedeutet: Hier gibt es etwas zu tun.
- **Gebäude antippen → Innenansicht** mit großem Bild des Gebäudes und allen Aktionen. „‹ Dorf“ führt zurück.
- **Kräuter in der Kopfzeile:** 🌿 steht jetzt neben dem Gold. Antippen öffnet die Kräuterhütte.
- **Debug aufgeräumt:** in Gruppen Ressourcen, Zeit und Abenteuer. „Alle heilen“ und „Gruppe heilen“ sind weg (dafür gibt es den Tempel).

## 0.17.0 – Neuer Aufbau, Schritt 3: Dorf + Karte als Startseite
- **Startseite = Karte:** Die Abenteuer-Seite zeigt das ganze Gebiet. Oben stehen die Stufen 1-1 bis 1-6, darunter die Räume jeder Stufe (Kampf, ★ Elite, Truhe, ? Ereignis, Lagerfeuer, 👑 Boss). Dein gegangener Weg leuchtet gelb, die erreichbaren Räume der nächsten Stufe pulsieren. Tippe einen an, dann nennt START Ziel und Belohnung. Abgeschnittene Räume werden blass.
- **Dorf-Tab mit 4 Gebäuden** (je bis Stufe 5 ausbaubar):
  - 🧰 **Schatztruhe:** füllt sich mit der Zeit (bis 8 Std., +2 je Stufe) mit Gold, Erfahrung für die aktuelle Gruppe und Kräutern. Auch auf der Startseite unten links antippbar.
  - 🍺 **Taverne:** Missionen von 1, 4 und 8 Std. für Helden, die nicht in der Gruppe sind, und für angeworbene Söldner. Sie bringen Gold, Kräuter und manchmal Ausrüstung.
  - ⛪ **Tempel:** heilt Angeschlagene, einmal am Tag kostenlos. Ausbau verkürzt die Verletzung.
  - 🌿 **Kräuterhütte:** braut aus Kräutern Heiltränke, Verbände und Feuertränke.
- **Vorräte sind jetzt ein Lager:** Der Rucksack wird aus dem Lager gepackt. Was übrig bleibt, kommt bei Sieg oder Umkehren zurück, bei einer Niederlage ist es weg.
- **Willkommen zurück:** Nach mindestens 15 Min. Pause fasst ein Fenster zusammen, was die Truhe gesammelt hat, welche Missionen fertig sind und wer wieder gesund ist.
- **Fähigkeiten zeigen ihre Wirkung:** Auf der Heldenseite und beim Aufsteigen steht, was der nächste Rang konkret bringt, z. B. „Schaden 6–9 → 7–11“ oder „nimmt 40 % → 50 % weniger Schaden“. Einige Fähigkeiten bekommen auf Rang 2/3 zusätzlich mehr Wirkung oder kürzere Abklingzeit.
- Debug: +1 Std. / +8 Std. vorspulen, +20 Kräuter.

## 0.16.0 – Neuer Aufbau, Schritt 2: Helden, Stufen, Ausrüstung
- **Helden-Tab wie gewünscht:** Raster mit allen 5 Helden (Bild, Stufe, Erfahrungsbalken, ⬆ wenn Aufsteigen möglich, 🤕 wenn angeschlagen). Antippen öffnet die **Heldenseite**: große Figur, Erfahrung, Aufsteigen, Werte, 4 Ausrüstungsplätze, Fähigkeiten. Mit ‹ › blätterst du zwischen den Helden.
- **Stufen 1–10:** Jeder geschaffte Kampf gibt allen in der Gruppe Erfahrung (Kampf 10, Elite 22, Boss 60). Die Erfahrung behaltet ihr auch bei einer Niederlage. **Aufsteigen** kostet Gold (Stufe 2: 20, Stufe 3: 40 …) und bringt mehr LP und Schaden.
- **Fähigkeits-Ränge:** Jeder Aufstieg gibt einen Punkt. Damit verbesserst du eine Fähigkeit auf Rang 2 oder 3 (+20 % / +40 % Schaden bzw. Heilung).
- In den Goblin-Höhlen gibt es ab Stufe 3 nur noch ein Viertel der Erfahrung (später kommt mehr in neuen Gebieten).
- Helden starten jetzt etwas schwächer (Stufe 1). Simulation: Stufe 1 gewinnt ~57 %, Stufe 2 ~67 %, Stufe 3 ~80 %, Stufe 4 ~88 % (ohne Ausrüstung).
- **Ausrüstung:** Waffe, Helm, Rüstung, Amulett in 4 Seltenheiten (gewöhnlich, ungewöhnlich, selten, episch). Waffen passen nur zu einem Helden. **Elite-Gegner geben immer ein Teil (mindestens selten)**, der Boss immer ein gutes, normale Kämpfe und Truhen manchmal. Teile gehören zur Beute des Laufs: Bei einer Niederlage bleiben sie in den Höhlen.
- **Tasche:** alle Teile, antippen zum Anlegen (mit ▲/▼-Vergleich) oder Verkaufen.
- **Angeschlagen:** Wer am Ende eines Laufs am Boden liegt, startet 4 Stunden lang mit nur 60 % LP. Sofort heilen kostet etwas Gold (Tempel kommt in Schritt 3). Niemand wird gesperrt.
- Ergebniskarten im Lauf zeigen Erfahrung, Fundstück und wer aufsteigen kann.
- Debug: +100 EP, 4 Teile würfeln, alle heilen.

## 0.15.1 – Belohnung sichtbar
- Die Weg-Knöpfe und „Vor dem Kampf“ zeigen jetzt die Belohnung: Kampf 8–12 Gold, Elite 18–24 Gold + 2 Vorräte, Truhe 6–10 Gold + 1–2 Vorräte, Boss 45–55 Gold.

## 0.15.0 – Neuer Aufbau, Schritt 1: Abenteuer-Startseite
- **Neustart:** Das alte Idle-Spiel und der alte Spielstand sind entfernt (wie besprochen; eine Sicherung liegt intern noch bereit). Drachenhort ist jetzt ganz das rundenbasierte Abenteuer.
- **Untere Leiste:** 🏘️ Dorf · 🗺️ Karte · ⚔️ Abenteuer (Mitte, Startseite) · 🛡️ Helden · 🎒 Tasche. Oben stehen Gold, Stärke der Gruppe und ⚙️ Einstellungen (Export, Import, Zurücksetzen; 5× auf die Version tippen öffnet das Debug-Menü).
- **Abenteuer-Startseite:** Höhlenszene mit dem Stufen-Weg 1-1 bis 1-6 (Boss), davor die Gruppe, darunter LP und ein großer START-Knopf. Jede Stufe ist ein Abschnitt des Laufs; an Gabelungen wählst du nach START den Weg. Nach jeder Stufe geht es zurück zur Startseite.
- **Vor dem Kampf:** Gegner stehen schon in der Szene, Stärke gegen Stärke mit Einschätzung, Gegnerliste mit Steckbrief, Aufstellung tauschen, dann „Kampf beginnen“.
- **Bildkarten mit Sprecher** für Truhe, Lagerfeuer, Ereignis und Ergebnis: ein Held aus der Gruppe kommentiert mit Porträt und Sprechblase.
- **Beute als Gold:** Kämpfe, Truhen und der Boss geben Gold in die Beute des Laufs. Bei Sieg oder Umkehren kommt sie heim, bei einer Niederlage bleibt sie in den Höhlen. „Umkehren und Beute sichern“ gibt es auf der Startseite.
- **Sieg-Bildschirm** nach dem Boss, eigene Karten für Niederlage und Umkehren.
- Platzhalter-Tabs: Karte (Gebiete, nur die Höhlen offen), Helden (Werte und Aktionen), Tasche (Gold, Steckbriefe), Dorf (kommt in Schritt 3).

## 0.14.0 – Dungeon-Lauf P2a+: Routen, Boss-Geheimnisse, Helden mit Aufgaben
- **Karte mit 3 Bahnen:** Jeder Raum führt nur geradeaus weiter, manchmal zusätzlich in eine Nachbarbahn. Du siehst die ganze Karte und planst deine Route. Nicht erreichbare Räume werden blass.
- Die Weg-Knöpfe zeigen die Gegner im Raum (z. B. „Steingolem, Goblin-Krieger, Goblin-Späher“).
- **Neue Gegner, die bestimmte Helden verlangen:**
  - **Steingolem** (gepanzert): nimmt 60 % weniger Schaden – außer durch Blitz (Fizzwick) und Gift (Nyx). Schildstoß (Bruno) bricht den Panzer.
  - **Goblin-Späher:** schießt mit der Schleuder auf die hintere Reihe (Platz 3–4). Fernkämpfer erreichen ihn, Brunos Eiserner Wille lenkt ab.
  - **Pilzling:** vergiftet mit Sporen die ganze Gruppe. Selas Heillicht entfernt jetzt Gift.
- **Boss-Geheimnisse statt „erst nach dem Sieg“:** Werte und einfache Angriffe von Brockenbauch stehen sofort im Steckbrief. Seine 4 Geheimnisse (Schamanen-Schutz, Verstärkung, Felsschlag, Wut) lernst du, sobald sie im Kampf passieren, durch Ereignisse unterwegs (neu: Goblin-Kritzeleien; der gefesselte Goblin plaudert) – oder alle nach dem ersten Sieg.
- Brockenbauch ist stärker: mehr LP und **Wut** unter der Hälfte seiner LP (+30 % Schaden).
- **Schwerer insgesamt:** Gegner machen mehr Schaden, Elite-Kämpfe geben 2 Vorräte. Simulation: kluges Spiel gewinnt je nach Route und Gruppe 50–85 %, unbedachtes fast nie.
- In der Vorbereitung siehst du alle Gegner der Höhlen und kannst ihre Steckbriefe öffnen. Auf der Karte öffnet „📖 Brockenbauch“ den Boss-Steckbrief.
- Ein noch laufender Lauf wird durch einen neuen ersetzt.

## 0.13.0 – Prototyp P2a: Vorbereitung, Karte, Ereignisse, Steckbrief
- **Vorbereitung** vor jedem Lauf: 4 von 5 Helden wählen (Nyx ist jetzt dabei), Aufstellung auf Platz 1–4 festlegen, Rucksack mit bis zu 4 Vorräten packen.
- **Karte mit Weggabelungen:** Nach dem Eingang gabelt sich der Weg 4×, du wählst jeweils zwischen 2 Räumen (Kampf, Elite, Truhe, Lagerfeuer, Ereignis). Vor dem Boss ist immer ein Lagerfeuer zur Wahl. Jeder Lauf hat eine neue Karte.
- **Ereignis-Räume** mit Entscheidungen: gefesselter Goblin, leuchtende Pilze, alter Schrein, wackelige Brücke. Der Ausgang wird ausgewürfelt.
- **Nyx** im Lauf: Dolchstich, Giftklinge (Gift wirkt am Rundenende), Schattenschritt (immer kritisch), Rauchbombe (blendet alle Gegner, −30 % Schaden).
- Neuer Vorrat **Verband**: kleine Heilung, entfernt Gift und Verlangsamung.
- **Gegner-Steckbrief:** Gegner antippen → „📖 Steckbrief“. Er wächst mit deinem Wissen: Werte sofort, Angriffe nach 1 Sieg, Schwächen nach 3 Siegen. Bosse zeigen bis zum ersten Sieg nur einen Hinweis.
- Ein noch laufender P1-Lauf wird durch einen neuen Lauf ersetzt (das restliche Spiel bleibt unberührt).
- Fenster des alten Spiels (Gerüchte, Boss-Sieg) erscheinen nicht mehr mitten im Lauf.

## 0.12.0 – Prototyp P1: rundenbasierter Dungeon-Lauf
- Neu im Kampf-Tab ganz oben: **Dungeon-Lauf (Prototyp)**, eine eigene Vollbild-Ansicht. Das bisherige Spiel läuft daneben unverändert weiter.
- Ein Lauf durch die Goblin-Höhlen: 6 Räume (2 Kämpfe, Truhe, Elite-Kampf, Lagerfeuer, Boss Brockenbauch). Lebenspunkte und Vorräte bleiben von Raum zu Raum. Nach jedem Raum: weiter oder umkehren.
- Rundenbasierter Kampf mit 4 Plätzen je Seite:
  - Jede Aktion geht nur von bestimmten Plätzen aus und trifft nur bestimmte Plätze.
  - Die Zugreihenfolge steht oben als Leiste.
  - Gegner zeigen ihr Vorhaben als Sprechblase, rote Pfeile markieren, wen sie treffen wollen.
- Je Held 4 Aktionen plus Tauschen, Abwarten und Vorräte (Heiltrank, Feuertrank).
- Bedienung: Aktion antippen → Ziele leuchten mit Schadens-Vorschau → Ziel antippen. Nochmal antippen wählt ab. Lange drücken erklärt. Gegner antippen zeigt ihr Vorhaben.
- Brockenbauch: Ein Schamane schützt ihn (−70 % Schaden, grünes Band). Er holt zu einem Felsschlag aus, den Schildstoß unterbrechen kann. Er ruft neue Schamanen.
- Der Lauf wird nach jedem Zug gespeichert und geht nach dem Schließen der App an derselben Stelle weiter. Tempo der Gegnerzüge 1×/2×.

## 0.11.0 – Boss-Prüfungen
- Jeder Boss außer Grunzbart hat jetzt eine **Prüfung**, die man mit roher Stärke kaum schafft:
  - **Brockenbauch:** Ein Schamane heilt ihn laufend (grünes Band), nach seinem Tod kommt er wieder.
  - **Rasselbein:** Stundenglas über dem Kopf. Läuft es ab, trifft ein Knochensturm die ganze Gruppe.
  - **Grimmzahn:** Ruft ständig Raufbolde. Je mehr stehen, desto wütender wird er (rote Aura).
  - **Glitzerkralle:** Eispanzer schluckt fast allen Schaden. Nur Feuer schmilzt ihn für ein paar Sekunden.
- **Boss-Wut:** Dauert ein Bosskampf länger als 90 s, wird jeder Boss immer stärker (roter Dampf). Bosskämpfe dauern dadurch nicht mehr ewig.
- **Gerüchte aus der Taverne:** Nach der 1. und 2. Niederlage gegen einen Boss gibt es einen Hinweis, erst vage, dann deutlicher. Der letzte Hinweis steht auch im Kampf-Tab.
- **Neue Helden starten auf Stufe 1:**
  - Wer hinter den anderen liegt, bekommt viel mehr Erfahrung, bis zu ×6, und holt schnell auf.
  - Neue Helden kommen in die Gruppe, wenn ein Platz frei ist, sonst in die Reserve.
  - Bestehende Helden behalten ihre Stufe.

## 0.10.0 – Nyx, Frostgipfel & der erste Drache (4D-2)
- Neue Heldin **Nyx** (Schurkin, Schatten): greift die hinterste Gegnerreihe an. Skills Giftklinge (Gift über Zeit), Schattenschritt (garantiert kritisch), Rauchbombe (Gegner treffen schwächer). Wege: Giftmischerin/Meuchlerin, Schattentanz/Hinterhalt, Nebelmeisterin/Klingensturm. Kommt nach Grimmzahn.
- **4 von 5:** Höchstens 4 kämpfen, der Rest wartet in der Reserve (60 % Erfahrung). Gruppe im Tab „Kampf“ → „Gruppe → Ändern“, mit „Vorschlag“ (Bruno + Sela + die Stärksten fürs Gebiet, Element-Eignung „▲ stark hier / ▼ schwach hier“).
- Neues Gebiet **Frostgipfel**: Eiskobold, Frostwolf, Yeti, Frostgeist (Typ Frost: Feuer stark, Eis schwach). Boss **Glitzerkralle, die Frostwyrm** mit Frostatem (trifft alle, verlangsamt). Legendär: Glitzerkralles Schuppenpanzer (Angreifer frieren fest).
- Dorfplatz bis Stufe 13. Wer Grimmzahn schon besiegt hat, bekommt Nyx und den Frostgipfel sofort.

## 0.9.1
- Detailfenster von Ausrüstung verrutscht nicht mehr seitlich: Heldenwahl bei 3+ Helden als vier gleich breite Knöpfe (Porträt über Name), Fenster lässt sich nur noch senkrecht scrollen.

## 0.9.0 – Aufgeräumte Bedienung + „Zu tun“
- Kampf-Tab: neue Karte **„Zu tun“** ganz oben mit allen offenen Entscheidungen und je einem Knopf
  (Weg wählen, Skillpunkte verteilen, bessere Teile anlegen, Gebäude ausbauen, Holz einsammeln, Ausrüstung verbessern, Rucksack fast voll).
  Höchstens drei Zeilen, der Rest hinter „weitere anzeigen“. Wege eines Helden werden nacheinander angeboten.
- Kampf-Tab: Gruppen-Zeilen kompakt (ohne Skill-Balken), „Letzte Ereignisse“ nur, wenn etwas passiert ist
- Held-Tab: „Weg“ steht vor den Fähigkeiten; Fähigkeiten als kurze Kacheln (Beschreibung beim Antippen); „+1“ erscheint nur, wenn ein Punkt frei ist
- Plakette „Held“ zählt Helden mit offenen Entscheidungen statt aller Punkte
- Beute: „Bestes für alle“ (legt für alle Helden an); „Automatisch zerlegen“ eingeklappt
- Kopfzeile: ab drei Helden kleine Porträts mit Stufe nebeneinander
- Szene: Skill-Namen kleiner, Texte starten nie unter der Kopfzeile

## 0.8.0 – Sela & die Ork-Steppe (Phase 4D-1)
- Neue Heldin: Klerikerin **Sela**, befreit durch den Sieg über Rasselbein (bestehende Spielstände bekommen sie sofort)
  - Skills: Heillicht (heilt die am schwersten verletzte Figur), Segen (Gruppe +Angriff), Läuterung (Licht auf alle Gegner)
  - Wege: Hüterin ↔ Inquisitorin · Schutzengel ↔ Kreuzzug · Gnade ↔ Sonnenzorn
  - Normale Angriffe sind Licht (stark gegen Untote); trägt Streitkolben
  - Ihr Schild in der Szene zeigt Heilung pro Sekunde (grün)
- Gruppe aus vier Helden: Szene, Umschalter und Kopfzeile passen sich an
- Neues Gebiet 4: **Ork-Steppe** (Abendhimmel, Tafelberge, Zelte und Totems)
  - Gegner: Ork-Raufbold (gepanzert), Warg-Reiter (schnell), Ork-Schamane (heilt), Steingolem (gepanzert, zäh)
  - Boss **Grimmzahn**, Ork-Kriegsfürst: ruft Raufbolde und stößt einen **Kriegsschrei** aus (greift kurz viel schneller an)
  - Neues Legendär: **Grimmzahns Kriegshorn** (jeder 5. Angriff betäubt 1 s)
- Boss-Leiste sitzt jetzt unten auf dem Weg, damit sie große Bosse nicht verdeckt
- Dorfplatz bis Stufe 11
- Simulation: Rasselbein nach ~21–22 h, Grimmzahn nach ~29–35 h

## 0.7.7 – Schadensanzeige wieder wie in 0.7.2
- Zurück zur ursprünglichen Messung: laufend aktualisiert, exakt, letzte Minute Kampfzeit (Versuche 0.7.3–0.7.6 rückgängig)

## 0.7.6 – Schadensanzeige ohne Rundung
- Schaden/s wird exakt angezeigt (ab 10.000 wie überall im Spiel abgekürzt, z. B. 12,3 K)

## 0.7.5 – Flottere Schadensanzeige
- Messfenster 15 statt 30 Sekunden Kampfzeit, Aktualisierung alle halbe Sekunde
- Weniger Rundung (unter 1.000 exakt, darüber 3 Stellen)
- Werte erscheinen schon nach 3 Sekunden Kampf

## 0.7.4 – Schadensanzeige: Mitte zwischen ruhig und flott
- Schaden/s wird wieder jede abgeschlossene Sekunde aktualisiert (gerundet), ohne 3-%-/4-Sekunden-Sperre
- Messfenster 30 statt 60 Sekunden Kampfzeit: reagiert schneller auf neue Ausrüstung

## 0.7.3 – Ruhigere Schadensanzeige
- Schaden pro Sekunde zählt nur abgeschlossene Sekunden (nicht mehr jeden einzelnen Treffer)
- Anzeige wird auf 2–3 Stellen gerundet und nur bei spürbarer Änderung (≥ 3 %) oder alle 4 Sekunden aktualisiert
- Werte erscheinen erst nach 5 Sekunden Kampf (vorher schwanken sie stark)

## 0.7.2 – Schadensanzeige in der Kampfszene
- Unter jedem Helden steht jetzt ein kleines Schild mit seinem Schadensanteil (letzte Minute Kampfzeit), Rand und Füllbalken in seiner Farbe
- Der stärkste Held der Gruppe wird gold hervorgehoben
- Boden in der Szene antippen: wechselt zwischen Anteil (%) und Schaden pro Sekunde (wird gespeichert)
- Geteilter Balken im Kampf-Tab entfernt (Werte stehen weiter in den Gruppen-Zeilen)

## 0.7.1 – Schadensanzeige
- Kampf-Tab: Karte „Schaden“ mit geteiltem Balken (Anteil je Held) und Gruppen-Schaden pro Sekunde
- Je Held: Anteil in % und Schaden pro Sekunde, gemessen über die letzte Minute Kampfzeit (Laufwege zählen nicht, Überschuss-Schaden auf fast tote Gegner auch nicht)
- Heldenfarben: Bruno blau, Wren grün, Fizzwick lila

## 0.7.0 – Fizzwick, Elemente & Nebelfriedhof (Phase 4C-2)
- Neuer Held: Gnom-Magier **Fizzwick**, befreit durch den Sieg über Brockenbauch (bestehende Spielstände bekommen ihn sofort)
  - Skills: Feuerball (Fläche), Frostnova (verlangsamt alle), Kettenblitz (springt durch mehrere Gegner)
  - Wege: Pyromant ↔ Kryomant · Kettenmeister ↔ Arkaner Schild · Elementarfokus ↔ Zeitkrümmer
  - Trägt Zauberstäbe; die Kugel am Stab leuchtet in der Farbe seines Elements
- **Elemente:** Feuer, Eis, Blitz (Licht, Schatten vorbereitet). Feuer stark gegen Natur und Untote, Blitz gegen Gepanzerte, Physisch schwach gegen Geister
  - Kreise unter dem Lebensbalken zeigen Schwäche (▲ grün) und Widerstand (▼ rot) für die Elemente der Gruppe
  - Treffer auf Schwachstellen in Elementfarbe und größer, Widerstand grau
  - Wrens Sturmpfeile sind jetzt Blitzschaden (gut gegen Brockenbauch)
- **Gebiet 3: Nebelfriedhof** (Lavendel, Mond, Nebel, Irrlichter) mit Klapperskelett, Skelett-Bogner, Irrlicht-Geist und Grabwichtel
- **Boss Rasselbein**, der Knochenkönig: ruft Skelette und hebt einen Knochenpanzer, der nur physischen Schaden abhält
- Neues Legendär: Rasselbeins Knochenmantel (jeder sechste Angriff geht hindurch)
- Dorfplatz bis Stufe 9 (Fortschritt im Nebelfriedhof)
- Umschalter für drei Helden bzw. Gebiete kompakter; Szene mit drei Helden
- Simulation: Brockenbauch ~10 h, Rasselbein ~21–22 h

## 0.6.1 – Schönere Spezialisierungs-Wahl
- Bei Stufe 10, 20 und 30 öffnet sich ein großes Fenster: Porträt mit Strahlenkranz, zwei Wege als Karten mit Symbol, Knopf „Bruno wird …“
- Erscheint pro Held und Stufe nur einmal von selbst; „Später“ geht, die Plakette am Tab „Held“ erinnert
- Tab „Held“: Karte „Weg“ mit drei kompakten Zeilen (Symbol, Name, Rang, +1). Tippen öffnet das Fenster zum Wechseln
- Eigene Symbole für alle 12 Wege; Titel im Tab zeigt den ersten Weg (z. B. „Bruno · Berserker“)

## 0.6.0 – Spezialisierungen (Phase 4C-1)
- Neue Karte „Spezialisierung“ im Tab „Held“: bei Heldenstufe 10, 20 und 30 je eine von zwei Richtungen
- Bruno: Bollwerk ↔ Berserker · Schildwall ↔ Blutrausch · Unerschütterlich ↔ Raserei
- Wren: Sturmpfeile ↔ Scharfschützin · Gewitter ↔ Schwachstelle · Sturmauge ↔ Todesschuss
- Jede Richtung hat 5 Ränge und kostet Skillpunkte, damit Stufenaufstiege nach den vollen Skills (ab ca. Stufe 16) wieder etwas bringen
- Wechseln jederzeit kostenlos, gelernte Ränge wandern mit
- Effekte im Kampf: „Konter!“, „Abgefangen!“, Blitzpfeile, die auf andere Gegner überspringen
- Plakette am Tab „Held“ zählt offene Spezialisierungs-Wahlen mit
- Simulation: wählt eine Richtung (SPEC=0/1) und lernt Talente

## 0.5.7 – Aufgeräumtes Detailfenster
- Angelegte Teile: Werte nur noch einmal, in einer Tabelle mit Spalte „bei +N“ (was Verbessern bringt)
- Verbessern-Kasten zeigt nur Kampfkraft vorher → nachher und die Kosten
- Untertitel kürzer (Gegenstandsstufe steht schon auf dem Symbol)
- Kampfkraft-Zeile ragt nicht mehr aus dem Fenster

## 0.5.6 – Eigene Gebäude-Optik
- Holzfäller: Blockhütte aus Rundstämmen mit Moosdach, Steinkamin, gekreuzte Äxte am Giebel
- Farm: Scheune mit Mansarddach, Heuluke und Kreuztor; später Silo und Wetterhahn
- Schmiede: niedriges Steinhaus mit Pultdach, großem Kamin, glühender offener Esse und Hammerschild
- Taverne: zweistöckiges Gasthaus mit Fachwerk-Obergeschoss, Wirtshausschild, Fässern und Blumenkästen
- Alle wachsen weiterhin in 4 Aussehensstufen mit

## 0.5.5 – Legendäres zerlegen
- Automatisch zerlegen jetzt auch für Episch und Legendär (Verbesserungen bleiben immer erhalten)
- „Schlechtere zerlegen“ fragt mit Schalter „Auch legendäre Teile zerlegen“
- Volle Tasche verdrängt Legendäres nur, wenn Auto-Zerlegen für Legendär an ist
- Hinweis: Spezialeffekte (Kochtopf, Steinherz) zählen nicht zur Kampfkraft

## 0.5.4
- Verbessern erhöht jetzt auch alle Zusatzeigenschaften (+5 % je Stufe), nicht nur den Grundwert (+8 %). Jedes Verbessern bringt spürbar etwas, auch bei Amuletten
- Sehr kleine Änderungen werden mit einer Nachkommastelle mehr angezeigt

## 0.5.3
- Verbessern-Vorschau schlanker: nur noch „jetzt“ und „Zuwachs“; Heldenwerte untereinander statt zweispaltig

## 0.5.2 – Ausrüstung vergleichen & verbessern
- Detailfenster zeigt eine Vergleichstabelle: angelegt gegen dieses Teil, Wert für Wert mit ▲/▼
- Darunter die Auswirkung auf die Heldin / den Helden: Kampfkraft vorher → nachher und alle Werte, die sich ändern (grün/rot hinterlegt)
- Bei Rüstung, Helm und Amulett kann man oben zwischen „für Bruno“ und „für Wren“ umschalten; die Anlegen-Knöpfe zeigen den Unterschied in %
- Verbessern: Vorschau „+2 → +3“ mit steigenden Werten, neuer Kampfkraft und Kosten (benötigt / vorhanden). Das Fenster bleibt offen, man kann mehrmals hintereinander verbessern und sieht jede Veränderung aufleuchten
- Rucksack: Verbesserungen zeigen direkt „+4,2 %“ statt der Gegenstandsstufe

## 0.5.1 – Bedienung & Übersicht
- Neuer Umschalter für Helden (Held, Beute) mit Porträt, Stufe und gleitender Markierung; Wischen nach links/rechts wechselt die Heldin / den Helden
- Kampf-Tab neu sortiert: Gebiet und Stufe oben. Jede Stufe ist direkt antippbar, Wellen als Punkte, die Kampfkraft bis zum nächsten Versuch als Balken
- Gruppe kompakter: Porträt, Stufe und Lebensleiste in einer Zeile, Abklingzeiten füllen sich von links nach rechts; Lebensleiste wird bei wenig LP rot
- Tab-Leiste zeigt Zahlen statt Punkte (Skillpunkte, Verbesserungen, bezahlbare Gebäude) und einen Strich über dem aktiven Tab
- Jeder Tab merkt sich die Scroll-Position, erneutes Tippen scrollt nach oben
- Kopfzeile: je Held Name, Stufe und Erfahrungsbalken. Tipp darauf öffnet „Held“, Tipp auf Gold/Holz öffnet „Dorf“
- Dorf: kompakte Karten (Infotext auf Tipp), bezahlbare Gebäude leuchten, Lager zeigt Produktion pro Stunde und „voll in …“
- Beute: Pfeil in Heldenfarbe zeigt, wem ein Teil hilft; „Bestes anlegen (Anzahl)“; Rucksack-Zähler warnt kurz vor voll
- Fähigkeiten: deutlichere Stufen-Punkte, „3/5“, Knopf „+1“ mit kleiner Animation
- Fenster lassen sich durch Tippen daneben schließen (wenn es einen Schließen-Knopf gibt)

## 0.5.0 – Prototyp 4: Gruppe, Taverne & Goblin-Höhlen
- Neue Heldin: Bogenschützin Wren. Sie zieht ein, wenn die Taverne Stufe 2 erreicht (ab Stufe 6 im Flüsterwald)
- Gruppenkampf: Bruno hält die Gegner auf sich, Wren schießt aus der zweiten Reihe auf den schwächsten Gegner. Wer fällt, steht nach 10 s wieder auf; verloren ist erst, wenn alle liegen
- Wrens Fähigkeiten: Doppelschuss, Pfeilregen (trifft alle), Adlerauge (+Krit für die ganze Gruppe)
- Die Taverne ist ein echtes Gebäude (in der Dorfszene antippbar); ab Stufe 3 gibt jede Stufe +5 % Erfahrung
- Neues Gebiet Goblin-Höhlen mit Höhlen-Optik (Tropfsteine, Fackeln, Kristalle) und 4 neuen Gegnern: Goblin-Krieger, Höhlenfledermaus (greift die hintere Reihe an), Glibberschleim, Goblin-Schamane (heilt)
- Boss Brockenbauch, der Höhlentroll: legt regelmäßig Steinhaut an (70 % weniger Schaden für 4 s)
- Neues legendäres Teil „Brockenbauchs Steinherz“ (doppelt so schnell wieder aufstehen)
- Waffen gehören einer Heldin / einem Helden: Schwerter für Bruno, Bögen für Wren. Rüstung, Helm und Amulett passen allen
- Held- und Beute-Tab mit Umschalter zwischen den Helden; „Bestes anlegen“ rüstet die ganze Gruppe aus
- Kampf-Tab: Lebensleisten und Fähigkeiten beider Helden, Gebietswahl
- Dorfplatz bis Stufe 7; höhere Stufen brauchen Fortschritt in den Höhlen
- Debug: „Boss besiegt“ schaltet das nächste Gebiet frei
- Spielstand-Migration v3 → v4 (Bruno, Ausrüstung und Fortschritt werden übernommen)

## 0.4.1 – Prototyp 3: Ausrüstung & Beute
- Gegner lassen Waffen, Rüstungen, Helme und Amulette fallen (Elite öfter, Bosse immer 2 Teile)
- 5 Seltenheiten: Gewöhnlich, Ungewöhnlich, Selten, Episch, Legendär – mit 0–3 Zusatzeigenschaften (Angriff, Leben, Rüstung, Krit, Tempo, Gold, Erfahrung)
- Erstes legendäres Teil: „Grunzbarts Kochtopf“ (Glücksschutz: spätestens beim 8. Boss-Sieg)
- Neuer Tab „Beute“: angelegte Ausrüstung, Rucksack (30 Plätze), grüner Pfeil = macht Bruno stärker, „Bestes anlegen“ mit einem Tipp
- Zerlegen zu Sternenstaub, auch „alle Schlechteren zerlegen“ und Auto-Zerlegen nach Seltenheit (mit Schmiede)
- Schmiede verbessert angelegte Teile bis +10 (höchstens bis zur Schmiede-Stufe)
- Voller Rucksack: Ein besseres neues Teil verdrängt das schlechteste, Legendäres bleibt immer
- Beute-Effekte im Kampf (Beutel fliegt zu Bruno, „Selten!“/„Episch!“/„LEGENDÄR!“)
- „Willkommen zurück“ zeigt gefundene Ausrüstung und Sternenstaub
- Spielstand-Migration v2 → v3; Gegner wachsen etwas stärker, damit die Ausrüstung den Boss nicht überrollt

## 0.3.0 – Die Dorfszene
- Im Tab „Dorf“ zeigt der obere Bereich jetzt das gemalte Moosbrunn (der Kampf läuft im Hintergrund weiter)
- Gebäude verändern ihr Aussehen mit der Stufe: Ruine → Holzhütte (1–3) → Fachwerk (4–6) → Stein mit Fahne (7–10) → prächtig mit Goldkante (11+)
- Zubehör wächst mit: Holzstapel, Felder und Heuballen, Schmiedefeuer mit Rauch und Funken
- Dorfplatz: Brunnen → Blumenbeete → Pflaster → Springbrunnen → Wimpelkette; je Stufe kehrt ein Bewohner heim (Haus im Hintergrund)
- Bau-Animation mit Staubwolke, Sternen, federndem Gebäude und „Neues Aussehen!“
- In der Szene tippen: Holzblase sammelt ein, Gebäude springt zur passenden Karte; goldener Pfeil zeigt bezahlbare Upgrades

## 0.2.0 – Prototyp 2: Das Dorf Moosbrunn
- Neuer Tab „Dorf“ mit 4 Gebäuden: Dorfplatz, Holzfäller, Farm, Schmiede
- Neue Ressource Holz: Der Holzfäller produziert auch offline, ein Tipp auf „Einsammeln“ holt es ins Lager (Lager fasst 8 Std Produktion)
- Farm (+Leben) und Schmiede (+Angriff) ersetzen die Ausbildung; der Dorfplatz begrenzt die Gebäudestufen und gibt Goldbonus. Ausbauen kann man ihn nur mit Fortschritt im Kampf
- Spielstand-Migration v1 → v2: ausgegebenes Ausbildungs-Gold wird erstattet, Sicherung des alten Stands bleibt erhalten
- „Willkommen zurück“ zeigt das produzierte Holz, „Einsammeln“ holt es direkt ab
- Debug-Modus gibt beim Tippen Rückmeldung („noch 3× tippen“); „+Gold & Holz“
- Behoben: Willkommen-Fenster und Update-Hinweis lagen übereinander

## 0.1.3 – Vollbild-Korrektur, Teil 2
- Behoben: Tab-Leiste wurde unten abgeschnitten (auch das html-Element braucht die korrigierte Höhe)
- Behoben: leerer Hinweis-Kasten schimmerte oben unter der Kamera durch
- Statusleisten-Bereich oben jetzt als ruhiger, dunkler Streifen statt Farbverlauf

## 0.1.2 – Vollbild-Korrektur
- Behoben: Als Home-Bildschirm-App blieb unten ein leerer Streifen (iOS meldet die Höhe ohne Statusleiste)
- Tab-Leiste flacher, rückt näher an den Home-Balken

## 0.1.1 – Mehr Platz auf dem Bildschirm
- Kopfzeile (Gold, Heldenstufe) liegt jetzt direkt über der Kampfszene statt in einer eigenen Leiste
- Kampfszene richtet ihre Höhe nach dem wirklich sichtbaren Bereich (Safari-Adressleiste wird berücksichtigt)
- Tab-Leiste und Karten etwas kompakter
- Hinweis auf den Vollbild-Modus, wenn das Spiel im Safari-Browser statt als App läuft

## 0.1.0 – Prototyp 1: Kampf im Flüsterwald
- PWA-Grundgerüst: installierbar über „Zum Home-Bildschirm“, Vollbild, läuft komplett offline (Service Worker)
- Update-Hinweis, wenn eine neue Version bereitsteht
- Bruno, der Krieger, kämpft automatisch durch 10 Stufen im Flüsterwald (je 5 Wellen, Elite in Welle 5)
- Gegner: Goblin-Späher, Wildwolf, Pilzling, Verirrtes Skelett; Boss Grunzbart (ruft Goblins zur Hilfe)
- Gold, Erfahrung, Heldenstufen, 3 Fähigkeiten mit je 5 Rängen (Schildstoß, Wirbelhieb, Eiserner Wille)
- Ausbildung als Gold-Verwendung (Übergang bis zur Schmiede)
- Kein Game Over: Bei Niederlage eine Stufe zurück, automatischer neuer Versuch, sobald Bruno stärker ist
- Offline-Fortschritt (bis 8 Std) mit „Willkommen zurück“-Fenster; offline keine Boss-Versuche
- Automatisches Speichern, Export/Import als Text-Code
- Debug-Menü (5× auf Version tippen)
