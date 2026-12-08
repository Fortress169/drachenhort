# Styleguide: „Bilderbuch-Dorf“

Stand: Platzhalter-Phase. Die Grundregeln gelten aber schon jetzt, damit der spätere Feinschliff nahtlos passt.

## Formensprache
- Runde, weiche Formen; kaum spitze Ecken (außer Ohren, Hörner, Flammen)
- Dunkle Tinten-Kontur (`--ink`) 2–3 px um alles Wichtige
- Flache Füllungen, höchstens eine weiche Schattierung und ein kleines Glanzlicht
- Figuren im Chibi-Stil: großer Kopf (≈ ⅓ der Höhe), Punktaugen, rosige Wangen
- UI-Elemente: Karten mit 2 px Kontur, 16 px Radius, Schatten als harter Versatz nach unten (wie gedruckt)

## Farben
| Token | Hex | Einsatz |
|---|---|---|
| `--ink` | `#3B2A2F` | Konturen, Text |
| `--parchment` | `#FBF3E0` | Hintergrund unten, Modals |
| `--moss` | `#7FB069` | Natur, Leben, Positiv |
| `--honey` | `#F2C14E` | Gold, Haupt-Buttons, Highlights |
| `--sky` | `#8ECAE6` | Eis, Info, Abklingzeit |
| `--rose` | `#E07A5F` | Feuer, Schaden, Gegner-Leben, Gefahr |
| `--lavender` | `#B8A1D9` | Magie, Erfahrung, Episch |
| `--night` | `#2E3A59` | Rahmen (Kopf- und Tab-Leiste) |

Seltenheiten: Grau `#A7A39A` · Grün `#6BBF59` · Blau `#4F9DDE` · Lila `#A066D3` · Orange `#F39237`

## Schrift
- `ui-rounded` (auf dem iPhone: SF Pro Rounded), systemeigen, offline verfügbar
- Zahlen immer `tabular-nums`
- Schwebende Zahlen und Banner: 800er-Schnitt mit Tinten-Kontur

## Bewegung
- Federnde Übergänge (Überschwinger), 150–350 ms
- Gegner zerfallen zu goldenem Glitzerstaub, niemals Blut
- Jede Belohnung bekommt sichtbares Feedback (Zahl, Partikel, Puls)
