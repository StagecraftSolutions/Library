# Scheinwerfer (`beam`)

Damit Vision und andere Programme das Licht einer Lampe richtig zeigen, steht ihr Lichtaustritt im Artikel. Maße in mm, Winkel in
Grad, immer in der gezeichneten Lage: hängend, waagerecht nach vorn (z) leuchtend. Ursprung ist die Mitte des Rohrs an der Klammer.

```json
"beam": {
  "part": "neigung",
  "lens": { "origin": [0,-252,60], "axis": [0,0,1], "d": 112 },
  "edge": "soft", "angle": [12,52], "lumens": [4580,8060], "kelvin": 3200, "source": "halogen",
  "doors": { "part": "torblenden", "offset": 90, "leaves": [{ "side": "oben", "part": "blende_oben", "length": 103 }] },
  "assumed": ["doors"]
}
```

| Feld | Bedeutung |
|---|---|
| `part` | bewegliches Teil (`id` aus [`motion`](bewegung.md)), mit dem die Linse mitfährt |
| `lens` | Mitte und Durchmesser der Linse, `axis` zeigt in Lichtrichtung |
| `edge` | `soft` weicher Rand (Stufenlinse, Wash), `hard` scharf abbildend (Spot) |
| `angle` | kleinster und größter Öffnungswinkel. Ohne Zoom steht zweimal derselbe Wert |
| `lumens`, `kelvin` | Lichtstrom aus der Linse und Farbtemperatur bei voller Leistung. Ändert der Zoom den Lichtstrom: zwei Werte, beim kleinsten und beim größten Winkel |
| `source` | `halogen`, `led`, `discharge`. Halogenlicht wird beim Dimmen wärmer |
| `doors` | Torblenden: `part` drehbarer Rahmen, `offset` Abstand der Scharniere von der Strahlmitte, je Flügel `side`, `part` und `length` |
| `assumed` | Felder ohne Beleg |

- **Gelenke:** `drehung` um die Hochachse, daran `neigung` (0° waagerecht, 90° nach unten). Vision erwartet diese beiden Namen.
- **Torblenden:** Der angezeigte Winkel ist 0° geschlossen, 90° parallel zum Strahl. Links und rechts gelten in Lichtrichtung gesehen.
- **Wie weit ein Flügel das Licht begrenzt**, folgt aus Linse, `offset`, `length` und Winkel. Es wird nicht eingetragen.

## Modelle

`scripts/lib/lamps.mjs` baut die Form, `node scripts/stage-models.mjs` schreibt sie. Es gelten die Regeln der
[Lautsprecher](lautsprecher.md): keine Herstellerdateien, keine Logos.

Die **ARRI 650 Plus** ist nach Produktfotos gezeichnet. Außenmaße, Gewicht, Linse, Winkel und Farbtemperatur stehen auf der
[Produktseite](https://www.arri.com/en/lighting/daylight-tungsten/tungsten/arri-junior/arri-650-plus), die Neigung in der Anleitung.
Der Lichtstrom folgt aus den Messdaten (LDT, 2011): Lampe 16.250 lm, Wirkungsgrad 28,2 % bei Spot und 49,6 % bei Flood.
Länge der Torblenden und C-Klammer sind angenommen.
