# Was der Bühnenkonfigurator braucht

Der Konfigurator ist noch nicht gebaut. Diese Notiz hält fest, womit er rechnen kann und was fehlt. Alle Werte stehen
mit Quelle in den Artikeln unter `data/articles/buehne/`.

## Eingabe

System (Nivtec oder Bütec mit Serie), Breite, Tiefe, Bühnenhöhe, ebener oder unebener Boden, Treppen, Geländer.

## Rechenweg

| Schritt | Nivtec | Bütec |
|---|---|---|
| Platten | Raster 2 × 1 m, Rest mit kleineren Platten | ebenso |
| Füße | Prinzip 4-2-2-1: erste Platte 4, Platten der ersten Reihe je 2, der ersten Spalte je 2, alle übrigen 1. Bei `s` × `r` Platten sind das (`s` + 1) × (`r` + 1) Füße | keine Reduzierung in den Unterlagen gefunden (`legRule: null`): 4 je Platte rechnen, bis der Hersteller etwas anderes bestätigt |
| Klammern | keine, Verriegelung ist eingebaut | je angestellter Platte 2 an der Längsseite und 2 an der kurzen Seite |
| Beinklammern | keine | über 100 cm und bei Stufen: 2-fach am Rand, 4-fach innen, in etwa 1/3 der Höhe |
| Diagonalen | ab 80 cm, über 140 cm zusätzlich horizontal; Anordnung nach Aufbauanleitung 2023, S. 7–16 | über 100 cm, über 150 cm nach Statik |
| Fuß wählen | `stageHeight` oder `stageHeightMin`/`Max` | ebenso, Verkauf im Satz zu 4 (`packQty`) |

Probe für die Fußzahl aus dem Nivtec-Katalog: 12 × 8 m = 6 × 8 Platten → 7 × 9 = 63 Füße. 6 × 4 m = 3 × 4 Platten → 4 × 5 = 20 Füße.

Die Zuordnung „was passt woran“ kommt aus `mount.provides` und `mount.fits` (`leg-*`, `frame-*`, `tube-*`).

## Offen – beim Hersteller klären

- Traglast je Fuß, beide Hersteller. Ohne sie ist nur die Flächenlast der Platte belegt, nicht der Fuß.
- Flächenlast der Nivtec-Platten 75 cm breit sowie 100 × 100 und 50 × 50 cm: kein eigener Wert gefunden.
- Bütec, Aufbau ohne Aussteifung: Anleitung 100 cm, Datenblatt 120 cm. Eingetragen sind 100 cm.
- Ob die Nivtec-Fußreduzierung auch für andere Raster als 2 × 1 m gilt; die Aufbauanleitung nennt nur dieses.
- Bütec: Lage der Beinecke, Wandstärke der Beine, Fußzahl im Verbund, Gewichte mit Belag für Plus, Eco, Flexibel und Kompakt.
- Fußlängen beider Hersteller und Maße der Klammern; bis dahin sind diese Modelle „schematisch“.
- Noch nicht in der Library: Treppen, Geländer, Layher-Diagonalen und Riegel, Sonderformen (Dreieck, Viertelkreis).

## Hinweis für die Ausgabe

Das Ergebnis ist eine Stückliste, kein Standsicherheitsnachweis. Der Konfigurator soll Bauteile ohne belegte Traglast
sichtbar kennzeichnen und auf die Aufbauanleitung des Herstellers verweisen.
