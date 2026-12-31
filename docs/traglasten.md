# Traglasten: `loads`

Jedes Teil, das etwas trägt, nennt seine größte Last je Anschluss. Vision summiert, was an diesem Anschluss hängt oder darauf
steht, und kann warnen. Die Werte stammen vom Hersteller, die Quelle steht in `sources` (`for`: `loads`). Sie ersetzen keinen
Nachweis: Wind, Schrägzug, Schwingungen und Sicherungsseile sind nicht enthalten.

```json
"loads": [
  { "at": ["gabel_links", "gabel_rechts", "flugpunkt"], "use": "any", "kg": 300, "minKg": 25,
    "curve": { "by": "reach", "origin": [0,0,100], "axis": [0,0,1], "points": [[500,300],[550,272]] } }
]
```

| Feld | Bedeutung |
|---|---|
| `at` | ids aus `dock`, `clamps` oder `hang`. Die Last gilt für die **Summe** an allen genannten Punkten |
| `use` | `top` Last steht oben drauf, `hang` Last hängt darunter (Haltekraft), `any` beides. Eine andere Richtung ist nicht belegt |
| `kg` | größte Last. `null` heißt offen: Es ist kein Wert bekannt, nicht dass das Teil beliebig viel trägt |
| `overPeopleKg` | kleinere Last über Personen (BGV C1), wenn der Hersteller sie nennt |
| `minKg` | Mindestlast |
| `curve` | Last nach Höhe (`height`) oder Ausladung (`reach`) |
| `note` | Bedingungen |

## Kurve lesen

Abstand = Lage des Lastschwerpunkts entlang `axis` ab `origin`, im Artikel gemessen. Bei `height` zählt stattdessen die Höhe des
Anschlusses in der aktuellen Stellung. `points` sind Paare `[mm, kg]`, zwischen ihnen nennt der Hersteller nichts:

- **Überlast:** mehr als `kg` oder mehr als der letzte erreichte Punkt.
- **Nicht belegt:** erlaubt nach dem letzten erreichten Punkt, aber mehr als der nächste. Nicht dazwischen rechnen.
- Bei `reach` ist alles hinter dem letzten Punkt nicht zulässig.

Beispiel Manfrotto 126BSU: `kg` 40, Punkt `[3330, 3]`. Ein Lautsprecher mit 17 kg ist bei vollem Auszug Überlast, darunter nicht belegt.

## Kette der Lasten

Jeder Anschluss trägt alles, was dahinter kommt, samt Eigengewicht (`weightKg`) der Teile dazwischen. In einer Kette zählt das
schwächste Teil. Fehlt ein Gewicht oder eine Traglast, ist das Ergebnis offen und nicht „in Ordnung“.

## Wo die Werte sonst stehen

- `specs.loadKg` ist die Zahl für Listen. Sie muss zu `loads` passen, die Prüfung meldet Abweichungen.
- Schlingen: `hitches[].loadKg` je Anschlagart ([anschlagmittel.md](anschlagmittel.md)).
- Traversen: `loadTable` am Einbausystem ([verbindungspunkte.md](verbindungspunkte.md)). `keys` benennt die Spalten für Programme:
  `span` Spannweite in m, `udl` Gleichlast in kg/m, `p1` bis `p4` Last **je Punkt** in kg bei 1 bis 4 gleichmäßig verteilten Einzellasten
  (Mitte, 1/3-, 1/4-, 1/5-Punkte), `…Deflection` Durchbiegung in `deflectionUnit`.
- Schäkel: Last in Längsrichtung zwischen Bügel und Bolzen.
- Pflicht ist `loads` bei `stand`, `adapter`, `speaker_mount` und `hoist`, sobald sie Verbindungspunkte haben.
