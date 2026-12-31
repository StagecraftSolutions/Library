# Lautsprecher und Halterungen

Modelle baut `scripts/lib/audio.mjs` aus den Hauptmaßen und der Lage der Befestigungspunkte. Dateien der Hersteller
liegen nicht im Repo: Ihre Nutzungsbedingungen erlauben keine Weitergabe. Logos werden nicht gezeichnet.

## Ursprung

x nach rechts, y nach oben, z nach vorn in Abstrahlrichtung.

| Teil | Ursprung |
|---|---|
| Topteil, Subwoofer | Mitte der Standfläche |
| Line-Array-Element | Mitte des Gehäuses |
| Halterung mit Stativhülse | Achse des Rohrs, y 0 = Rohrende |
| Halterung mit Klammer | Mitte des Traversenrohrs |
| Flugrahmen | Mitte des obersten Elements, y 0 = seine Oberkante |

## Verbindung

| `system` | Verbindet |
|---|---|
| `m10-vio-x205`, `m10-vio-x206` | Gewinde M10 oben und unten am Topteil mit Bügel oder Stativadapter |
| `rig-vio-l208` | Elemente der VIO L208 untereinander und mit dem Flugrahmen DRK-208 |
| `stand35` | Stativrohr 35 mm (`m`) mit Hülse (`f`) |

`hang` am Flugrahmen nennt Anschlagpunkte. `mitte` ist das Loch nahe der Gehäusemitte, `hinten` das vorletzte. Welches
Loch nötig ist, rechnet die Software des Herstellers aus.

## Schwenkbügel VB-2X6

Zwei Einträge für denselben Bügel: auf dem Stativ und auf den Kopf gestellt mit C-Klammer. Das Teil ist dasselbe, für
Bestand und Preis zählt `dbtechnologies_vb_2x6`.
