# Scheinwerfer: Licht (`optics`) und DMX-Belegung (`dmx`)

Library, Vision und StageCraft lesen dieselben Angaben. Aus GDTF-Dateien füllt sie `scripts/lib/gdtf.mjs`, von Hand gehen sie genauso.
Bewegung steht wie überall in [`motion`](bewegung.md), Maße und Koordinaten wie dort: mm, x nach rechts, y nach oben, z nach vorn.

```json
"motion": [ { "id": "pan", … }, { "id": "tilt", "parent": "pan", … } ],
"optics": { "lm": 12000, "zoom": [6, 50], "edge": "hart", "pan": 270, "tilt": 130, "mix": true,
            "beams": [{ "origin": [0,-550,0], "axis": [0,-1,0], "radius": 80, "part": "tilt" }] },
"dmx": { "modes": [{ "name": "Standard", "footprint": 24, "channels": [ … ] }] }
```

## `optics`

Hat der Artikel ein [`beam`](scheinwerfer.md), stehen Linse, Winkel, Lichtstrom und Farbtemperatur nur dort und die Wege nur in `motion`.
`optics` nennt dann allein die Fähigkeiten. Ohne `beam` sind `lm`, `zoom`, `edge`, `pan`, `tilt` Pflicht. Diese und die Schalter heißen wie `Optics` in Vision (`src/core/light.ts`).

| Feld | Bedeutung |
|---|---|
| `lm` | Lichtstrom in Lumen, Summe aller Lichtaustritte |
| `beam`, `field` | Abstrahl- und Feldwinkel in Grad |
| `zoom` | kleinster und größter Abstrahlwinkel. Ohne Zoom zweimal `beam` |
| `edge` | `hart` abbildend (Spot, Profiler), `weich` (Wash, Stufenlinse) |
| `pan`, `tilt` | Weg in jede Richtung in Grad, also die Hälfte des Gesamtwegs. Genaue Grenzen stehen in `motion` |
| `kelvin`, `cct`, `cri` | Farbtemperatur, regelbarer Bereich, Farbwiedergabe |
| `mix`, `wheel`, `gobos`, `statics`, `prism`, `iris`, `frost`, `strobe`, `shaper`, `animation`, `tungsten` | vorhanden: Farbmischung, Farbrad, drehbare und feste Gobos, Prisma, Iris, Frost, Strobe, Blendenschieber, Animationsrad, Glühlicht |
| `beams` | Lichtaustritte: Mitte, Richtung, Radius und bewegliches Teil (`part` aus `motion`) |
| `wheels`, `emitters` | Räder mit Farbe oder Bild je Platz, Farben der LEDs |
| `cells` | einzeln steuerbare Leuchtflächen: `id`, `name`, Mitte `origin`, Größe `size` (Breite, Höhe), `part` aus `motion`. Ein DMX-Kanal nennt die `id` als `part` |
| `unset` | Felder, die nur dem Vorgabewert des Quellformats entsprechen. Nicht als Messwert verwenden |

## `dmx`

`channels` listet Kanäle eines Modus: `at` Adressen ab 1 (oberes Byte zuerst), `break` zweiter Adressbereich, `attr` GDTF-Attribut,
`part` gesteuerter Teil, `functions` mit `from`–`to` (0–255, bei 16 Bit das obere Byte), `phys` (z. B. Grad), `wheel` und `sets`
(Bereiche mit Namen, `slot` = Platz im Rad ab 1). `when` nennt den Kanal, der die Funktion umschaltet.

Bei selbst eingetragenen Belegungen (Artikel mit `beam`) prüft `scripts/build.mjs`, dass jede Adresse genau einmal vorkommt und Teile und Räder existieren.
`Pan` und `Tilt` zählen wie in GDTF von der Mitte aus: 0° leuchtet hängend senkrecht nach unten. `neigung` in `motion` ist dagegen
0° waagerecht und 90° nach unten. Fehlt `part`, gilt der Kanal für die ganze Lampe. Farben der Räder sind ungefähre Anzeigefarben.
