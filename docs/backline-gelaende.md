# Backline, Mikrofone, Gelände, Menschen und Bäume

Damit eine Planung aussieht wie die Veranstaltung, gibt es neben der Technik auch Band, Publikum und Umgebung. Alle Formen
sind eigene Modelle nach üblichen Maßen. Sie bilden kein Produkt und keine echte Person nach und tragen keine Logos.

| Bereich | Elementtyp | Inhalt |
|---|---|---|
| `backline/gitarren`, `verstaerker`, `schlagzeug` | `instrument` | Gitarren, Bässe, Ständer, Boxen, Topteile, Combo, Schlagzeug, Teppich |
| `audio/mikrofone` | `microphone` | Gesang, Instrument, Kleinmembran, Bassdrum, jeweils mit Klemme |
| `gelaende/absperrung`, `kabelbruecken`, `zelte` | `site` | Bühnenabsperrung 1 m, Kabelbrücken, TOOLPORT Quicktent 3 × 3 und 4 × 4 m |
| `umgebung/menschen`, `gruppen`, `baeume` | `scenery` | Personen, Gruppen und Publikum, Laub- und Nadelbäume |

`scenery` ist kein Mietartikel: Die Artikel haben kein Gewichtsfeld, Vision zählt sie nicht in der Materialliste.

## Ursprung und Richtung

- Alles steht auf y 0, z zeigt nach vorn. Menschen schauen nach z, Gruppen haben die Mitte ihrer Fläche als Ursprung.
- Gitarren stehen hochkant, y 0 ist das untere Ende.
- Mikrofon: Ursprung ist das Gewinde der Klemme (`thread-38`). Es kippt mit `neigung`.
- Bühnenabsperrung: Die Front liegt bei z 0, das Publikum steht vorn auf der Bodenplatte.
- Kabelbrücke: Die Kabel laufen entlang x.
- Die Person am Schlagzeug (`mensch_schlagzeug`) gehört 400 mm hinter die Mitte von `schlagzeug_5teilig`.

## Verbindungen

Mikrofon auf Mikrofonstativ (`thread-38`), Gitarre in Ständer (`guitar-stand`), Topteil auf Box (`amp-top`).
Absperrungen und Kabelbrücken reihen sich an den Seiten (`absperrung`, `kabelbruecke-5`, `kabelbruecke-3`).

## Was angenommen ist

Alle Maße, soweit nicht im Namen genannt. Das gilt auch für die Höhen der Quicktents. Alle Artikel stehen deshalb auf
`status.unchecked`. Gewichte, Beschwerung und Windgrenze der Zelte, Druck auf die Absperrung und Radlast der
Kabelbrücken sind unbekannt (`null`) und gehören aus dem Datenblatt ergänzt.

## Modelle

`scripts/lib/people.mjs`, `trees.mjs`, `instruments.mjs` und `site.mjs` zeichnen die Formen, `pen.mjs` enthält die Werkzeuge
dafür. Geschrieben werden sie mit `node scripts/stage-models.mjs`. Die Blätter stammen aus `scripts/textures/laub.mjs`.
Figuren in Gruppen haben weniger Ecken als einzelne, damit viele davon flüssig bleiben.
