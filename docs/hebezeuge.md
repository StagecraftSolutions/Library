# Konzept: Motoren und angehängte Objekte

Stand: Konzept freigegeben. In der Library gebaut sind Kettenzüge mit `hang` und `strands`, alles andere folgt (siehe Reihenfolge).
Gilt für Library (Daten) und Vision (Plan). Ergänzt [bewegung.md](bewegung.md) und
die Verbindungspunkte (`dock`, `rails`, `clamps`).

**Ziel:** Ein Motor hängt an einem Punkt, eine Traverse hängt am Motor, Lampen hängen an der Traverse. Fährt der Motor,
fährt alles darunter mit. Dieselbe Regel gilt für Gabellifte und Kurbelstative.

## Grundregel

> Ein Punkt kann auf einem beweglichen Teil sitzen (`part`). Was an diesem Punkt sitzt, fährt mit.

Drei Arten von Verbindung reichen:

| Verbindung | Beispiel | Verhalten |
|---|---|---|
| fest (`dock`, `clamps`) | Traverse an Traverse, Lampe am Rohr | Lage und Drehung kommen vom Träger |
| aufgelegt (`clamps` mit `part`) | Traverse auf Gabeln | wie fest, lässt sich in der Auflage verschieben |
| hängend (`hang`, neu) | Motor am Dach, Traverse am Haken | nur die Position kommt vom Träger. Die Kette bleibt senkrecht |

## In der Library

Elementtyp `hoist` (Kettenzug) in der Kategorie `rigging/hebezeuge`. Gezeichnet ist jeder Zug als **Kletterzug**, wie in den
Maßblättern der Hersteller: Der Haken der Kette hängt oben am Festpunkt, der Körper fährt mit der Last.

```json
"motion":  [{ "id": "koerper", "name": "Abstand Haken bis Öse", "type": "slide", "origin": [0,0,0], "axis": [0,-1,0], "min": 0, "max": 17620, "zero": 380 }],
"hang":    [{ "id": "haken", "role": "up", "origin": [0,0,0] },
            { "id": "oese", "role": "down", "part": "koerper", "origin": [0,-380,0] }],
"strands": [{ "id": "kette", "kind": "chain", "d": 4, "pitch": 12, "length": 18000,
              "from": { "origin": [0,-186,0] }, "to": { "part": "koerper", "origin": [0,-226,0] } }]
```

- **Ursprung:** Auflagepunkt im oberen Haken. Alle Punkte gelten für die gezeichnete Lage, wie bei `motion`.
- **`hang`:** Aufhängepunkte. `up` = daran wird das Teil aufgehängt, `down` = daran hängt die Last. Mit `part` fährt der Punkt
  mit. `along` (freiwillig) ist die Richtung des Bügels, Bolzens oder Rings an der Auflage: Zwei Glieder greifen nur quer ineinander.
  Liegen sie gleich, das nächste Glied um 90° drehen oder einen O-Ring dazwischen hängen. Schlingen haben kein `along`, sie sind weich.
  Auch Traversen und Lautsprecher mit Flugrahmen sollen `up` bekommen. Schlingen: [anschlagmittel.md](anschlagmittel.md).
- **`strands`:** Kette zwischen zwei Punkten, `d` Drahtstärke, `pitch` Teilung, `length` ganze Länge. Sie steht nicht in der
  GLB-Datei. Wer das Modell zeigt, zeichnet Glieder von `from` nach `to` in der aktuellen Länge, jedes zweite um 90° gedreht.
- **Körper oben (Stationärzug):** dasselbe Gerät um 180° gedreht, im Plan eine Einstellung (`flip`), kein zweiter Artikel.
- **Handkettenzug:** Der Körper bleibt oben, der Lasthaken fährt (`part: lasthaken`). Die Bedienkette besteht aus zwei weiteren
  `strands` und ist vereinfacht so lang wie der Hakenabstand.
- **ChainMaster:** „Ultra“ im Namen ist die leichte Ausführung mit Direktsteuerung, ohne Zusatz die mit Schützsteuerung im Gehäuse.
- `loadKg` und `hoistClass` sind sicherheitsrelevant und nur mit Quelle zulässig.
- `weightKg` ist das Gewicht mit Kette, `bodyKg` ohne, `chainGM` das der Kette je Meter.
- Gabellift: je Gabel ein Eintrag in `clamps` für das Gurtrohr und mittig ein Flugpunkt in `hang`, beides mit `part` `auflage`. Die Auflage lässt sich auf der Gabel nach vorn und hinten schieben, davon hängt die Traglast ab (`loads.curve` nach `reach`).
  Stative: `dock` mit `part` am obersten Auszug.

## In Vision

Der Plan bekommt zwei neue Listen. Alte Pläne bleiben lesbar.

```json
"links":  [{ "id": "l1", "from": ["motor1", "oese"], "to": ["traverse1", "gurt1", 1200], "via": "schlaufe" }],
"groups": [{ "id": "g1", "name": "Front-Truss", "hoists": ["motor1", "motor2"], "height": 6000, "marks": { "Einhängen": 1200, "Show": 6000 } }]
```

- **Links** halten fest, was woran hängt. Heute errechnet Vision Verbindungen nur aus der Lage; beim Fahren reicht das
  nicht mehr. `to` nennt Teil, Rohr und Abstand vom Rohranfang. Ein Teil am Gebäude hat `from: ["raum", [x, y, z]]`.
- **Last** ist alles, was fest miteinander verbunden ist, wie heute beim Doppelklick. Sie bewegt sich als ein Körper.
- **Motorgruppe** ist die Bedieneinheit: ein Höhenregler, benannte Höhen, alle Motoren gleich weit. Gemessen wird die
  Unterkante der Last über dem Boden.
- **Verschachtelt:** An einer Traverse am Motor darf ein weiterer Motor hängen. Kreise lehnt Vision ab.

### Ablauf für die Person

1. Traverse auswählen, „Motoren setzen“. Vision schlägt zwei Punkte vor, verschiebbar am Rohr.
2. Der obere Punkt liegt senkrecht darüber: am Dach, an einer anderen Traverse oder frei im Raum mit Höhe.
3. Am Höhenregler ziehen. Traverse, Lampen und Kabel fahren mit, die Kette ändert ihre Länge.
4. Zu kurze Kette, zu wenig Platz bis zum Haken oder Anstoßen am Dach wird rot gezeigt.

### Schräg fahren

| Motoren an einer Last | Verhalten |
|---|---|
| 1 | Last hängt am Punkt, Drehung bleibt wie gezeichnet, Hinweis auf fehlende zweite Aufhängung |
| 2 | verschiedene Höhen ergeben eine schräge Traverse |
| 3 und mehr | nur gleich weit fahren oder auf einer gemeinsamen Ebene. Sonst Hinweis, keine Simulation |

Ein Pendeln oder Durchbiegen wird nicht gerechnet.

### Lasten

Vision zeigt je Gruppe das Gesamtgewicht aus den Artikeln und bei zwei Motoren die Aufteilung nach Hebelgesetz. Ab drei
Motoren ist die Aufteilung statisch unbestimmt, dort steht nur die Summe. Fehlt ein Gewicht, steht „unvollständig“ statt
einer Zahl. Das ist eine Planungshilfe und **kein Standsicherheitsnachweis**, dynamische Zuschläge fehlen.

### Material und Live

- Je Motor kommen Kettenzug, Anschlagmittel und ein Steuerkanal in die Materialliste. Vision schlägt eine Steuerung mit
  genug Kanälen vor (Library hat bisher die Botex CHC-8 mit 8 Kanälen).
- Die Höhe einer Gruppe ist ein einzelner Wert. Die Live-Ansicht (#29) kann ihn später überblenden oder von außen bekommen.
  Vision **zeigt** Bewegungen nur, es steuert keine echten Motoren.

## Reihenfolge

1. Library: `hoist`, `hang`, `strands` und die ersten Kettenzüge und die Aufnahmen an Gabellift
   und Stativen (gebaut). Danach `up`-Punkte an Traversen.
2. Vision: Bewegung aus der Library übernehmen, Regler je Teil. Gabellift trägt eine Traverse.
3. Vision: `links` und Motorgruppen mit Höhenregler, Kette, Warnungen.
4. Vision: Gewicht je Gruppe, Material, benannte Höhen.
5. Später: schräg fahren, verschachtelte Motoren, Live-Ansicht, Austausch über MVR.

## Offen

- Andere Kettenlängen als 18 m: eigene Artikel oder Varianten?
- Kleinster Hakenabstand: steht in keinem der Datenblätter, 380 mm sind aus dem Maßblatt geschätzt.
