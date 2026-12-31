# Konzept: Motoren und angehängte Objekte

Stand: Vorschlag, noch nicht gebaut. Gilt für Library (Daten) und Vision (Plan). Ergänzt [bewegung.md](bewegung.md) und
die Verbindungspunkte (`dock`, `rails`, `clamps`) aus dem Zweig `feat/traversen`.

**Ziel:** Ein Motor hängt an einem Punkt, eine Traverse hängt am Motor, Lampen hängen an der Traverse. Fährt der Motor,
fährt alles darunter mit. Dieselbe Regel gilt für Gabellifte und Kurbelstative.

## Grundregel

> Ein Punkt kann auf einem beweglichen Teil sitzen (`part`). Was an diesem Punkt sitzt, fährt mit.

Drei Arten von Verbindung reichen:

| Verbindung | Beispiel | Verhalten |
|---|---|---|
| fest (`dock`, `clamps`) | Traverse an Traverse, Lampe am Rohr | Lage und Drehung kommen vom Träger |
| aufgelegt (`rest`, neu) | Traverse auf Gabeln, Lautsprecher auf Stativ | wie fest, lässt sich in der Auflage verschieben |
| hängend (`hang`, neu) | Motor am Dach, Traverse am Haken | nur die Position kommt vom Träger. Die Kette bleibt senkrecht |

## In der Library

Neuer Elementtyp `hoist` (Hebezeug) in einer neuen Kategorie `rigging/hebezeuge`: Kettenzug, Handkettenzug, später
Seilwinde.

```json
"kind": "hoist",
"specs": { "loadKg": 500, "class": "D8+", "speedMMin": 4, "liftM": 18, "minGap": 450, "chainKgM": 1.0, "power": "CEE 16 A 4-polig" },
"motion": [{ "id": "haken", "name": "Hub", "type": "slide", "origin": [0,0,0], "axis": [0,-1,0], "min": 0, "max": 17550, "zero": 450 }],
"hang": [
  { "id": "oben",  "role": "up",   "origin": [0,0,0] },
  { "id": "unten", "role": "down", "origin": [0,-450,0], "part": "haken" }
],
"strand": [{ "from": "koerper", "to": "haken", "kind": "chain", "d": 5 }]
```

Die Zahlen sind Platzhalter, kein echtes Gerät.

- `hang`: Aufhängepunkte. `up` = daran wird das Teil aufgehängt, `down` = daran hängt die Last. Auch Traversen, Lautsprecher
  mit Flugrahmen und Schlaufen bekommen `up`.
- `strand`: Kette oder Seil zwischen zwei Teilen. Die Datei enthält kein Kettenmodell, die Ansicht zeichnet sie in der
  aktuellen Länge.
- **Körper unten oder oben:** Bei Veranstaltungen klettert der Motor meist mit der Last, der Haken der Kette hängt am Dach.
  Das ist dasselbe Gerät um 180° gedreht und damit eine Einstellung im Plan (`flip`), kein zweiter Artikel.
- `loadKg`, `class` und `chainKgM` sind sicherheitsrelevant und nur mit Quelle zulässig.
- Gabellift und Kurbelstativ brauchen nur `rest` oder `dock` mit `part`. Bewegung und Regler haben sie schon.

## In Vision

Der Plan bekommt zwei neue Listen. Alte Pläne bleiben lesbar.

```json
"links":  [{ "id": "l1", "from": ["motor1", "unten"], "to": ["traverse1", "gurt1", 1200], "via": "schlaufe" }],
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

1. Library: `hoist`, `hang`, `rest`, `strand`, dazu ein erster echter Kettenzug und die Punkte an Traversen, Gabellift und Stativen.
2. Vision: Bewegung aus der Library übernehmen, Regler je Teil. Gabellift trägt eine Traverse.
3. Vision: `links` und Motorgruppen mit Höhenregler, Kette, Warnungen.
4. Vision: Gewicht je Gruppe, Material, benannte Höhen.
5. Später: schräg fahren, verschachtelte Motoren, Live-Ansicht, Austausch über MVR.

## Offen

- Welche Kettenzüge sind im Bestand (Hersteller, Traglast, Hub, Klasse)?
- Hängen die Motoren normalerweise mit dem Körper unten an der Last oder oben?
