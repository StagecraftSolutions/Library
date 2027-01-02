# Gerüst (Layher Allround)

Modulgerüst aus Spindeln, Stielen, Riegeln, Diagonalen, Belägen, Gitterträgern und Ballast. Artikel in
`data/articles/buehne/geruest/`, Elementtyp `scaffold`. Vision setzt daraus Türme, Regieplätze und Delay-Tower zusammen.

Alle Verbindungspunkte, Rohre und Krallen entstehen aus `specs` in `scripts/lib/scaffold.mjs`. `stage-models.mjs` prüft,
ob `dock`, `rails` und `clamps` im Artikel dazu passen, und nennt sonst den richtigen Stand. Ein neues Maß braucht also
nur die Werte in `specs`.

## Aufbau von unten nach oben

| Bauform | Ursprung (y 0) | Anschluss |
|---|---|---|
| Fußspindel | Boden | Mutter `allround-spindel` (m), beweglich (`motion`) |
| Anfangsstück | Auflage auf der Mutter | Rosette bei 60 mm, Stiel bei 160 mm |
| Stiel | unteres Rohrende | Rosetten bei 400, 900, 1.400 mm …, oben Rohrverbinder |
| O-Riegel, U-Riegel, Gitterträger | Mitte, Höhe der Rosette | Keilköpfe `allround-rosette` (m), Gitterträger auch 500 mm tiefer |
| Diagonale | Feldmitte, halbe Höhe | `allround-diagonale` (m), liegt 42 mm vor der Stielachse |
| Horizontaldiagonale | Feldmitte | über Eck in den großen Löchern, nur quadratische Felder |
| Belag, Durchstieg | Höhe der Auflage im U-Profil | Krallen (`clamps`) auf `allround-auflage`, verschiebbar |
| Bordbrett | Unterkante knapp über dem Belag | an zwei Stielen (`tube-50`) |
| Ballastkörper | Unterkante | liegt auf `allround-auflage`, trägt oben den nächsten |

Mit Anfangsstück liegen alle Rosetten eines Aufbaus im Raster von 500 mm. Feldlängen sind Achsmaße von Stiel zu Stiel.
Jede Rosette hat vier kleine Löcher im rechten Winkel (`r1o`, `r1v`, `r1w`, `r1h` für rechts, vorn, links, hinten) und
vier große unter 45° (`r1ov` …). O-Riegel, Stiele und die Gurte der Gitterträger sind Rohre Ø 48,3 mm (`tube-50`): Haken,
Halbschellen und Schlingen für Traversen passen daran.

## Lasten

- `pointKn`, `udlKnM`: zulässige Einzellast in Feldmitte und Gleichlast laut Hersteller (Technische Broschüre, S. 24–26),
  `loadKg` ist die Einzellast in kg, abgerundet. Sie gilt für das einzelne Teil, nicht für das Gerüst.
- `loadClass`: Lastklasse des Belags. `compressionKn`, `tensionKn`: Kräfte der Diagonalen.
- `loadKg: null` heißt offen: Stiele und Spindeln hängen von Knicklänge, Auszug und Wind ab, Gitterträger O 4,14 m nur mit
  ausgesteiftem Obergurt.
- Nichts davon ersetzt einen Standsicherheitsnachweis. Für PA-Türme gibt es beim Hersteller ein Prüfbuch (DIN EN 13814).

## Angenommen

Form der Keilköpfe und U-Profile, Höhe der Auflage über der Rosette (20 mm), Belagdicke, Lage der Diagonalenköpfe,
Länge des Rohrverbinders, Klappe im Durchstieg, Sitz des Stiels im Anfangsstück (aus den Längen der Anfangsstiele abgeleitet).
Maße, Gewichte und Artikelnummern stehen im Katalog Allround 04.2026, die Modelle sind eigene, vereinfachte Formen.
