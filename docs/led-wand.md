# LED-Wände (`screen`)

Module für LED-Wände haben den Elementtyp `led_panel`. Ihre Leuchtfläche steht in `screen`, damit Vision ein Bild darauf zeigen kann. Maße in mm.

```json
"screen": { "origin": [0,0,32.5], "size": [500,1000], "px": [128,256] }
```

| Feld | Bedeutung |
|---|---|
| `origin` | Mitte der Bildfläche, sie zeigt nach vorn (z) |
| `size` | Breite und Höhe der Bildfläche |
| `px` | Bildpunkte in Breite und Höhe |

- Im 3D-Modell trägt die Leuchtfläche das Material `bild`.
- Ursprung ist die Mitte des Gehäuses. Ein Modul 1000 × 500 mm ist hochkant gezeichnet.
- Verbindungspunkte (`dock`) oben, unten und seitlich alle 500 mm, so passen kurze und lange Module nebeneinander.
- Der Flybar hängt mit Half Couplern (M12) am Gurtrohr. Lage und Gewinde dieser Punkte sind angenommen.

## DMT Premiere Series PS3.9 Blue Line

Gewicht, Leistung, das Maß des Moduls 500 × 500 mm und die Maße der Flybars sind eigene Angaben, noch nicht mit dem Datenblatt verglichen (`status.unchecked`).
Gerechnet: Auflösung aus Modulmaß und Pixelabstand. Offen (`null`): Helligkeit, Anschlüsse, Traglast des Flybars und damit die zulässige Zahl der Module untereinander.

Modelle: `scripts/lib/ledwall.mjs`, geschrieben von `node scripts/stage-models.mjs`.
