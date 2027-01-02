# Verbindungspunkte: `dock`, `rails`, `clamps`

Traversen rasten an ihren Enden ein, Klammern und Haken sitzen auf den Gurtrohren. Damit Library, Vision und andere
Programme dieselben Punkte nutzen, stehen sie einmal im Artikel. Maße in mm, x nach rechts, y nach oben, z nach vorn.

```json
"dock":   [{ "id": "a", "system": "truss-hofkon-290-4", "origin": [1000,0,0], "axis": [1,0,0], "up": [0,1,0], "turns": 4 }],
"rails":  [{ "id": "gurt1", "system": "tube-50", "from": [-950,-120,-120], "to": [950,-120,-120] }],
"clamps": [{ "id": "a", "system": "tube-50", "origin": [0,0,0], "along": [0,0,1] }]
```

| Feld | Bedeutung |
|---|---|
| `system` | Schlüssel aus `data/meta/mount-systems.json`. Nur gleiche Systeme passen zusammen |
| `dock.origin`, `axis`, `up` | Mitte der Stoßfläche, Richtung aus dem Teil heraus, Drehlage. Zwei Punkte sitzen, wenn sie aufeinanderliegen und `axis` gegeneinander zeigt |
| `dock.turns` | Zahl gleichmäßig verteilter Drehlagen (Vierpunkt 4). 24 heißt rund: Die Verbindung bleibt auch verschränkt stufenlos drehbar |
| `dock.gender` | nur wenn festgelegt: `m` Konen, Zapfen, Rohr oder Schraube, `f` Hülse, Bohrung oder Innengewinde. `m` passt nicht an `m`. Zwischen zwei Traversenhülsen gehören Konusverbinder |
| `rails.from`, `to` | Rohr, auf dem eine Klammer an beliebiger Stelle sitzen darf. Die letzten 50 mm am Verbinder sind ausgenommen |
| `rails.id` | `gurt…` Gurt mit Streben, `frei…` Gurt einer Würfelecke ohne Strebe |
| `clamps.origin`, `along` | Mitte und Richtung des Rohrs, das die Klammer greift |
| `part` | Punkt fährt mit diesem beweglichen Teil mit (`id` aus [`motion`](bewegung.md)) |

Hat ein Teil zwei Klammern auf eigenen Gelenken, wie die Eckaussteifungen mit einem Half Coupler je Ende, darf es zwischen
zwei Rohre gespannt werden: Das Gelenk liegt quer zu Rohr und Aussteifung, deshalb müssen beide Gurtrohre in einer Ebene
liegen. Die Winkel der Gelenke ergeben sich aus der Lage. Schlingen: siehe [anschlagmittel.md](anschlagmittel.md).

## Zapfen, Rohre und Gewinde

| `system` | `m` | `f` | `origin` |
|---|---|---|---|
| `stand35` | Rohr 35 mm | Hülse, Lautsprecherflansch | Rohrende |
| `tv28` | TV-Zapfen 28 mm | Hülse 28 mm | Anschlag des Zapfens = Mund der Hülse |
| `tv16` | Mini-TV-Zapfen 16 mm (5/8″) | Aufnahme 16 mm | wie `tv28` |
| `thread-m10`, `thread-m12`, `thread-m20` | Schraube | Bohrung oder Innengewinde | Auflagefläche |
| `thread-38` | Gewinde 3/8″ am Mikrofonstativ | Mikrofonklemme | Ende des Gewindes |

Alle sind rund (`turns` 24) und passen nur `m` an `f`. Ein **Adapter** (Art `adapter`) ist ein normales Teil mit zwei
Andockpunkten: unten zum Stativ, oben zum Gerät, y 0 = unterer Anschluss. Haken und Schellen haben das Rohr in `clamps` und die Schraube in
`dock`. Ein Teil darf mehrere Punkte an derselben Stelle haben, etwa Hülse 28 mm und Zapfen 16 mm am Manfrotto 126BSU.
Dann ist nur einer davon belegt.
Klemmen und Drehachsen von Lampen: [klemmen.md](klemmen.md).

Welche Seite wohin passt, ist bei Adaptern aus Namen und Datenblatt abgeleitet. Vermutetes steht in `notes`.

## Ursprung

- Gerade: Mitte, Länge entlang x. Ecken, T- und X-Stücke, Würfelecken: Schnittpunkt der Traversenachsen.
- Bodenplatte, Spindelfuß, Unterlage: Mitte der Standfläche, y 0 ist der Boden.
- Teile mit Klammern: erste Klammer. Ausnahme Gabellift: Boden, die Klammern sitzen auf den Gabeln.
- Distanzstange: y 0 = Auflage am Gewinde M20.
- Lautsprecher und Halterungen: siehe [lautsprecher.md](lautsprecher.md).
- Geländer: Mitte unten, y 0 ist die Oberkante des Podests. Nivtec: Die Pfosten stehen im Abstand `length`, 75 mm ab Podestkante.
  Geländerbolzen und Adapter: Achse des Fußes, y 0 ebenso. Verbinder: Mitte zwischen den Pfosten. Treppe und Handlauf: y 0 ist der Boden, z 0 die Bühnenkante.

## Würfelecken

Vier Gurte haben keine angeschweißte Strebe. Im Modell sind es die senkrechten, sie heißen `frei1` bis `frei4`.
Dort greifen Eckaussteifungen und Planenträger. Beim Aufbau zählt also, wie der Würfel gedreht ist.

## Modelle

`scripts/lib/truss.mjs` baut Form und `rails` aus `dock`. `node scripts/stage-models.mjs --check` meldet, wenn etwas
nicht zusammenpasst. Farbflächen `alu` und `aluDark` sind pulverbeschichtet lieferbar (`specs.finish`), wer schwarze
Traversen zeigt, färbt diese beiden um. Konen und Bolzen (`zinc`, `steel`) bleiben hell.

## Belastung

`loadTable` am Einbausystem enthält die Tabelle des Herstellers mit Quelle. Sie gilt für die gerade Strecke unter den
dort genannten Bedingungen und ersetzt keinen Nachweis.

## Vorlagen

`data/templates/<id>.json` beschreibt einen ganzen Aufbau: `parts` mit `article`, `pos` (mm) und `rot` (Quaternion
x, y, z, w), dazu `open` für ausziehbare Teile zwischen zwei Punkten: `from` und `to` sind die Mitten der gegriffenen Rohre,
`length` ihr Abstand, `article` der passende Artikel (fehlt, wenn es keinen gibt). y 0 ist der Boden, z zeigt zum Publikum, die Mitte der Steher
liegt bei x 0, z 0. In der API: `templates.json`. Eine Vorlage zeigt die Anordnung und sagt nichts über die Standsicherheit.
