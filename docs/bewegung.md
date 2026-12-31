# Bewegliche Teile (`motion`)

Schubladen fahren aus, Teleskopfüße werden länger, Stative und Magic Arms haben mehrere Gelenke. Damit Library,
Rackmanufaktur und Vision dieselbe Bewegung zeigen, steht sie einmal im Artikel: welcher Teil sich bewegt, wo die Achse
verläuft und wie weit er kommt.

```json
"motion": [
  { "id": "kasten", "name": "Auszug", "type": "slide", "origin": [0,0,0], "axis": [0,0,1], "min": 0, "max": 367 }
]
```

| Feld | Bedeutung |
|---|---|
| `id` | Name des bewegten Knotens im glTF-Modell |
| `name` | Beschriftung des Reglers |
| `type` | `slide` schieben (mm), `hinge` drehen (Grad), `ball` Kugelgelenk (Grad), `flex` Schwanenhals |
| `parent` | Gelenk, an dem dieses hängt. Ohne `parent` hängt es am festen Teil |
| `origin` | Punkt `[x, y, z]` in mm, durch den die Achse läuft |
| `axis` | Richtung der Achse, Länge 1. Drehsinn: Rechte-Hand-Regel |
| `min`, `max` | Grenzen. `0` ist die Lage, in der das 3D-Modell gezeichnet ist |
| `step` | Raster, wenn es nur feste Stufen gibt (z. B. Lochraster 50 mm) |
| `drive` | Gelenke mit gleichem Namen fahren gemeinsam: Teleskope mit mehreren Auszügen, Gabellifte. Nur `slide` mit `min` 0 |
| `zero` | angezeigter Wert in der gezeichneten Lage, z. B. Höhe 900 mm. Der Regler zeigt dann echte Höhen statt des Wegs |
| `label` | Bezeichnung der Rasten, wenn sie nummeriert sind: `Loch` ergibt Loch 1 bei `min`, Loch 2 einen `step` weiter |
| `length`, `minRadius` | nur `flex`: freie Länge und kleinster Biegeradius in mm |
| `note` | woher der Weg stammt oder was angenommen ist |

## Koordinaten

- x nach rechts, y nach oben, z nach vorn, Maße in mm.
- Eigene Modelldatei: Ursprung wie im Modell (glTF selbst rechnet in Metern).
- Einbauteile ohne Datei (Schubladen): x = 0 Rackmitte, y = 0 Unterkante, z = 0 Ebene der Rackschiene.
- `origin` und `axis` gelten immer für die gezeichnete Lage (alle Gelenke auf 0), auch bei Gelenken mit `parent`.

## Im 3D-Modell

Jeder bewegte Teil ist ein eigener Knoten mit dem Namen aus `id`. Der Knoten trägt dieselben Angaben in `extras.motion`,
damit das Modell auch ohne die Library verständlich bleibt. Der Artikel ist die Quelle:
`node scripts/stage-models.mjs` schreibt sie ins Modell, `--check` meldet Abweichungen.

## Ketten: Stative, Magic Arms, Schwanenhälse

Mehrere Gelenke hängen über `parent` aneinander. Stellung eines Teils = Stellung des Elternteils × eigenes Gelenk.

- **Mikrofonstativ:** `slide` Höhe → `hinge` Drehung → `hinge` Neigung des Schwenkarms → `slide` Länge des Schwenkarms.
- **Magic Arm:** `ball` unten → `hinge` Mitte → `ball` oben. Bei `ball` ist `axis` die Mittelachse und `max` der größte Winkel dazu.
- **Schwanenhals:** ein `flex`; `axis` zeigt am Fuß in Richtung des Halses.

### Stellung von `ball` und `flex`

Beide haben zwei Werte: `[Winkel, Richtung]` in Grad.

- **Richtung 0°** zeigt senkrecht zu `axis` nach rechts (+x). Liegt `axis` selbst fast auf x (Anteil ab 0,9), gilt +y.
  Positive Richtung dreht nach der Rechte-Hand-Regel um `axis`.
- **`ball`:** Der Teil kippt um den Winkel aus `axis` in die Richtung. Rechnung: erst kippen um `axis` × Richtung 0°,
  dann um `axis` drehen. Der Teil dreht sich dabei mit.
- **`flex`:** Der Hals biegt sich ab `origin` über `length` zu einem gleichmäßigen Kreisbogen, der Winkel ist die
  Neigung am Ende. Radius = `length` / Winkel (Bogenmaß), er darf `minRadius` nicht unterschreiten. Was hinter `length`
  kommt, geht gerade weiter. Der Hals verdreht sich nicht in sich.

### Gemeinsamer Antrieb (`drive`)

Ein Regler fährt alle Gelenke mit demselben `drive`. Sein Weg ist die Summe der `max`, sein Name und `zero` stehen am
ersten Gelenk. Bei Weg `w` steht jedes Gelenk auf `w × max / Summe`. Echte Stative und Lifte fahren ihre Profile oft
nacheinander aus; die Höhe oben stimmt, die Stöße dazwischen sind vereinfacht.

### Klammern auf Gelenken

Die Eckaussteifungen haben je Ende ein `hinge` zwischen Rohr und Half Coupler. `zero` 45 heißt: gezeichnet sind 45° zwischen
Gurtrohr und Aussteifung.

## Stand

Alle vier Arten haben in der Library Regler, `ball` und `flex` je einen für Winkel und Richtung. Die Library biegt einen
Schwanenhals bis höchstens 180° in einem Bogen, S-Formen gehen noch nicht.

Gefüllt sind die Schubladen, die Teleskopfüße von Nivtec und Bütec (Rohrlängen und Überlappung angenommen, der Weg folgt
aus den angegebenen Bühnenhöhen), Mikrofon-, Boxen- und Lichtstative von K&M und Manfrotto, der Gabellift VMB TL-A300, der
Magic Arm 244N und drei Schwanenhälse. Dort stammen Höhen und Längen vom Hersteller; Winkelgrenzen, Biegeradius, die
unterste Gabelhöhe und die Lage der Gelenke am Magic Arm sind angenommen und in `note` vermerkt.

Was an einem bewegten Teil hängt, regelt das Konzept in [hebezeuge.md](hebezeuge.md).
