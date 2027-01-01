# Klemmen für Traversenrohre

Lampen hängen immer über eine Klemme an der Traverse. Ein Artikel beschreibt deshalb drei Dinge: wo die Klemme das Rohr greift
(`clamps`), wo die Lampe angeschraubt wird (`dock`) und wie sie aussieht. Formen: `scripts/lib/clamps.mjs`. Maße in mm.

## Drehachsen

| Achse | steht im Artikel als | was sich dreht |
|---|---|---|
| um das Gurtrohr | `clamps.origin` und `along` | Klemme mit allem, was daran hängt |
| um die Schraube oder den Zapfen | rundes `dock` (`turns` 24) | nur die Lampe, die Klemme bleibt stehen |
| durch den Bügel der Lampe | `motion` `neigung` | nur das Gehäuse |

Moving Heads mit zwei Klemmen drehen sich nicht um eine einzelne Schraube. Dafür dreht ihr Kopf über `drehung` und `neigung`.

## Lage

Ursprung ist die Rohrmitte, das Rohr läuft entlang x, die Auflage der Lampe liegt unten und `dock.axis` zeigt von der Klemme weg.

| Form | Funktion | Artikel | Anschluss |
|---|---|---|---|
| Half Coupler (Halbschelle) | `halfCoupler` | `globaltruss_5033_b`, `globaltruss_5034_b`, `globaltruss_812_b`, `halbschelle_m10`, `halbschelle_m12`, `halbschelle_tv28` | M10, M12, TV-Zapfen |
| mit Spannhebel | `halfCoupler({ lever })` | `quick_trigger_clamp` | M10 |
| selbstschließender Haken | `selflock` | `globaltruss_5030_b` | M10 |
| C-Haken | `cHook` | `c_haken_m10`, `c_haken_16` | M10, Zapfen 16 mm |
| Klemme mit Spindel (Super Clamp) | `superClamp` | `manfrotto_035` | Aufnahme 16 mm |

Zwischen Zapfen und Gewinde vermitteln Adapter: `spigot_16_m10` (16 mm auf M10), `spigot_16_16` (16 mm auf 16 mm) und
`spigot_16_m10_innen` (Mutter M10 auf Zapfen 16 mm, zum Beispiel für die ARRI 650 Plus am M10-Haken).

## Eingebaute Klemme der Lampen

Die Lampenmodelle bringen eine Klemme mit, damit eine Lampe auch ohne weiteres Zubehör an der Traverse hängt. Sie ist im GLB ein
eigener Knoten `klammer` und dreht sich nicht mit `drehung`. Hängt die Lampe mit ihrem `dock` an einer anderen Klemme, blendet das
Programm diesen Knoten aus und beachtet `clamps` der Lampe nicht.

## Was belegt ist

Breite und Lage der Schraube stammen bei Global Truss aus Datenblatt und Zeichnung. Alle übrigen Maße sind nach der üblichen
Bauform **angenommen**, auch beim Manfrotto 035. Das steht je Artikel in `media.model.note`. Zum Bohren, für Abstände auf den Millimeter und als Nachweis
der Tragfähigkeit taugen die Modelle nicht. Keine Herstellerdateien, keine Logos.
