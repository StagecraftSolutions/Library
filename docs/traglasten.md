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
| `held` | gilt, sobald das Teil selbst an so vielen Punkten hängt (ab 2). Dann ersetzt der Eintrag den ohne `held` |
| `overPeopleKg` | kleinere Last über Personen (BGV C1), wenn der Hersteller sie nennt |
| `minKg` | Mindestlast |
| `curve` | Last nach Höhe (`height`), Ausladung (`reach`) oder Stellung eines Gelenks (`joint`) |
| `note` | Bedingungen |

## Kurve lesen

Abstand = Lage des Lastschwerpunkts entlang `axis` ab `origin`, im Artikel gemessen. Bei `height` zählt stattdessen die Höhe des
Anschlusses in der aktuellen Stellung. `points` sind Paare `[mm, kg]`, zwischen ihnen nennt der Hersteller nichts:
Bei Stativen liegt der Anschluss etwas tiefer als die Höhe im Datenblatt (Einstecktiefe). `origin` gleicht das aus, zum Beispiel
`[0,-42,0]`, sonst gilt der Wert für den vollen Auszug nie.

- **Überlast:** mehr als `kg` oder mehr als der letzte erreichte Punkt.
- **Nicht belegt:** erlaubt nach dem letzten erreichten Punkt, aber mehr als der nächste. Nicht dazwischen rechnen.
- Bei `reach` ist alles hinter dem letzten Punkt nicht zulässig.

Beispiel Manfrotto 126BSU: `kg` 40, Punkt `[3330, 3]`. Ein Lautsprecher mit 17 kg ist bei vollem Auszug Überlast, darunter nicht belegt.

## Last je Stellung (`joint`)

`"curve": { "by": "joint", "joint": "flugpunkt", "points": [[101,430],[321,680],[475,450],[585,260]] }`

`points` sind Paare `[bis, kg]`, aufsteigend. „bis“ ist die Stellung des Gelenks samt `zero`, also wie am Regler angezeigt. Es gilt der
erste Punkt, dessen „bis“ nicht überschritten ist. Die Last darf dabei auch wieder steigen. Beispiel Flugrahmen DRK-208: Loch 1 bis 4
430 kg, 5 bis 14 680 kg, 15 bis 21 450 kg, 22 bis 26 260 kg. Das gilt für einen Lastbügel. Mit zweien sind es 260 kg, als eigener
Eintrag mit `held` 2.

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

## Noch offen

- **Traglast unbekannt:** VB-2X6, SA-VIOX205, Adapter M12 auf 35 mm, Global Truss 472, SLSTV28M10, Gravity-Adapter, K&M 19683, 26700 und 26736,
  Manfrotto 013, Mini-TV-Zapfen, Half Coupler mit TV-Zapfen, Ringöse M12. Alle stehen mit `kg` `null` in den Artikeln.
- **Gewicht unbekannt:** `offen` in der Library zeigt es je Artikel, vor allem VB-2X6, Haken, Schellen, Zapfen, Steelflex 1 m, O-Ring A16 und der
  Lastbügel zum DRK-208.
- **Schwerpunkt** der Lautsprecher VIO L208, X205 und X206: steht nicht in den Handbüchern, deshalb gibt es noch kein Feld.
- **Fangseile:** eigene Artikel mit Länge, zulässigem Gerätegewicht und Fallweg. Das ist keine Dauerlast und gehört nicht in `loads`.
  Dazu eigene Sicherungspunkte an Geräten, damit ein Fangseil nicht am Tragpunkt landet.
- **Traversen:** Werte für Ecken, Kragarme und Stützen, ein Andockpunkt je Gurt für den Halbkonus 5034-B.
- **Schrägzug:** Abminderung bei Schlingen und Schäkeln für beliebige Winkel.
