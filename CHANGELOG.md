# Changelog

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
