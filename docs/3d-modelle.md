# Fotorealistische Ansichten und 3D-Modelle

## Ansatz

Es gibt je Gerät **eine Beschreibung**, aus der alles erzeugt wird. Für Geräte werden keine Fotos und keine 3D-Dateien
gespeichert. (Ausnahme: Bühnenteile, siehe [data-format.md](data-format.md#bühnenteile).)

1. `data/views/<id>.json` beschreibt Vorder- und Rückseite als Elemente in mm (Lage und Größe nach Herstellerzeichnung
   oder Foto). Mit `"real": 1` zeichnet die Rackmanufaktur die Elemente plastisch (Metall, Schatten, Schrauben).
2. `data/meta/models3d.json` beschreibt je Elementtyp den Körper aus einfachen Teilen (Zylinder, Quader, Ring, Torus,
   Kontaktbild). Die Rackmanufaktur erzeugt daraus die Geometrie und setzt sie an die Stellen aus der Ansicht.
   `connectors` ordnet Einbausteckern in Steckerfeldern dieselben Modelle zu.
3. Das Gehäuse ist ein Quader aus Breite, Höhe und Einbautiefe; die Ansicht liegt als Textur darauf.

Die Katalogseite zeigt jeden Artikel mit Daten in 3D (Feld `model3d` der API):

| `model3d` | Quelle |
|---|---|
| `file` | eigene Datei in `media.model` (`public/assets/model3d.js`). glTF mit Texturen zeigt sie mit Normalen, Bildern und Glanz, siehe [lautsprecher.md](lautsprecher.md) |
| `view` | Ansicht und Einbautiefe wie oben (`public/assets/device3d.js`) |
| `connector` | Einbaustecker aus `body3d`, eingesetzt in ein Stück Blech |
| `case` | ProCase-Case aus `rackmanufaktur.extra.body` (`public/assets/caseview.js`), siehe [Cases](#cases) |
| `part` | Blenden, Wannen, Schubladen, Inlays, Handsender, Kapseln und Taschensender aus `parts.json` (`public/assets/parts3d.js`); `part3d` nennt Art und Schlüssel |
| `box` | nur Hüllkörper aus den Außenmaßen |

`public/assets/rack3d.js` und `public/assets/parts3d.js` sind 3D-Code der Rackmanufaktur, übernommen mit `node scripts/sync-renderer.mjs <Pfad zur
Rackmanufaktur>` – dort ändern, nicht hier. three.js liegt in `public/assets/vendor/` (MIT, gleiche Fassung wie dort) und
wird erst beim Öffnen einer 3D-Ansicht geladen.

Alle Ansichten teilen sich den Regler „Licht“ (`public/assets/light3d.js`): Er hellt Raum und Körper auf, der Wert bleibt im
Browser gespeichert. Neue Ansichten nehmen `Light3D.control()`, `ambient`/`direct` und `on()`, statt eigene Werte zu setzen.

Regeln: Die Ansicht hat Vorrang (Maße dort ändern, nicht in den Modellen). Schriftzüge werden als Text gesetzt, nicht als
Logo-Grafik. Formen nach perspektivischen Produktfotos; die Tiefen der Körper sind derzeit geschätzt.
Elemente und Felder: siehe [data-format.md](data-format.md).

Bei einem neuen Gerät: Ansicht mit `"real": 1` anlegen, Rackohren und Module als `plate`, Schrauben als `screw`.
Fehlt ein Stecker, ein Modell in `models3d.json` ergänzen (und für die 2D-Darstellung `realGlyph` in der Rackmanufaktur,
danach `node scripts/sync-renderer.mjs`).

### Einbau der Stecker

An Geräten sind Stecker und Buchsen **von hinten eingebaut** (Marcel, 30.12.2026). Das ist der Normalfall für jede
Ansicht mit `"real": 1`: kein aufliegender Flansch, nur Ausschnitt und zwei Schrauben, in 3D fast bündig. Wo der
Flansch vorn aufliegt (Steckerfelder und Blenden, z. B. camtec), bekommt das Element `"fm": true`.

### Bausteine für die Ansichten

- `plate` mit `"c"`: `anth` (dunkelgrau metallic), `slate` (blaugrau), `silver`; ohne `c` schwarz. 3D-Gehäuse in derselben Farbe.
- `slot` Langloch im Rackwinkel, `bar` mit `"c": "chrome"` verchromter Griff.
- `mesh` Wabenblech (`w`, `h`, Lochabstand `p`) statt vieler einzelner Punkte.
- `phx` Schraubklemmleiste (`w`, `h`, Pole `n`), `mp` mit `"pins": 8` für 8-polige Lautsprecher-Multipins.
- `txt` mit `"f": "s"` für schräge Modell-Schriftzüge.
- `brand` (`v`: `square`, `triangle`, `u`; Höhe `s`) ist ein neutraler Platzhalter am Ort des Markenzeichens. Echte Logos
  kommen nicht ins Repository.

## Cases

Die ProCase-Cases (Pro Rackmodul 560/715, QSD-Rack 2.0 600/800) haben ein eigenes 3D-Modell aus Code: Block
`CASE3D` in der Rackmanufaktur (`case3d`), hierher übernommen nach `public/assets/case3d.js`
(`node scripts/sync-renderer.mjs`). Die Maße stehen im Artikel unter `rackmanufaktur.extra.body` (mm):
`style` (`qsd`/`rackmodul`), `w`, `d`, `pad` (Überstand je über und unter der 19″-Öffnung), `front` (Vorderkante bis
Frontschiene), `castor`/`wheel` (Rollenhöhe und Raddurchmesser) bzw. `dolly` (Rollenbrett, nur 560 mm: 1355RB2).
Gezeichnet nach den Produktfotos von procaseshop.de (30.12.2026); Wandstärken, Beschläge und Griffpositionen sind
geschätzt. Thon-Cases zeigt der Konfigurator weiter als durchsichtige Hülle.

## Umbauplan für die vorhandenen Geräte

Es ist keine Neuberechnung nötig: 3D entsteht beim Laden aus den Daten. Von 255 Rackmanufaktur-Geräten sind:

- **143 fertig** (Stand 30.12.2026): die 26 dLive-/camtec-Geräte, 12 aus dem ersten täglichen Lauf und 105 ältere Ansichten, die per Skript auf
  `"real": 1` umgestellt wurden (mit Blech, Schrauben und Körpern für RJ45, powerCON, speakON, Combo, CEE, Schuko,
  HDMI, USB und weitere). Vier silberne Geräte bekamen kein dunkles Blech.
- **112 offen**: Geräte ohne Ansicht. Eine tägliche Aufgabe zeichnet je 12 davon, zuerst die aus dem eigenen Bestand.

Alle Steckertypen (auch Han, PowerLock, CEE, Multipin) und Sicherungsautomaten haben einen 3D-Körper. Nur das leere Loch (`open`) bleibt ohne.

### Ablauf eines täglichen Laufs

Je Lauf 12 Geräte: etwa 8 vorhandene Artikel verbessern (Platzhalter, fehlende Ansicht, fehlende Angaben) und etwa 4
neue anlegen. Vorrang haben in der Veranstaltungsbranche typische 19-Zoll-Geräte, Bühnenteile und Zubehör nur nebenbei.
Vor neuen Artikeln prüfen, was auf `main` schon da ist.

1. Je Gerät Front und Rückseite nach Datenblatt, Handbuch oder Produktfotos zeichnen (`"real": 1`, `mm`, keine
   Herstellerbilder oder Logos ins Repository). Lässt sich nichts Belastbares finden, das Gerät unten mit Grund
   eintragen, statt zu raten.
2. `node scripts/build.mjs --format && node scripts/build.mjs --check`, die Ansichten **neben der Vorlage** prüfen und
   in einer zweiten Runde nacharbeiten: Blechfarbe, Langlöcher, Griffe, Lochbleche, Beschriftungen, Displayinhalt,
   Status-LEDs, Steckerform und Einbau von hinten.
3. Eine Vorschau mit Name, neu oder verbessert, Vorlage neben Zeichnung (vorn und hinten) zum Bestätigen vorlegen.
4. Nur Bestätigtes auf `main` bringen (Rackmanufaktur zuerst, falls sie sich ändert). `release` braucht ein eigenes Ja.

### Ohne belastbare Vorlage zurückgestellt

(noch keine)

## Blenden, Wannen, Schubladen

Die Rackmanufaktur zeichnet Rackblenden, Lüftungs- und Bürstenblenden, Rackwannen und Schubladen als eigene Körper aus
Code (`w3Parts`). Schubladen fahren per Klick aus. Maße innen stehen in `data/meta/rackmanufaktur-drawers.json` (`inner`,
[B, H, T] in mm je Höhe; nur die Höhe der 4-HE-Schublade von Adam Hall ist geschätzt, der Hersteller nennt dort die Außenhöhe).
`body` `u`: Gehäuse als umgedrehtes U, unten und hinten offen, die Wanne hängt frei in Kugelauszügen. `travel` ist der Auszugsweg
je Höhe, `front` der Griff (`latch` Falle mit Schloss, `lip` Griffkante). Ab `travel` = Innentiefe fährt eine Mittelschiene den
halben Weg mit. Im 3D-Code hat jede bewegte Gruppe `userData.travel`; bei Auszug `v` steht sie auf `v × travel / größtes travel`.

Schubladen für die Thomann-Inlays (405 × 375 mm) brauchen mindestens 373 mm Innentiefe. In die Adam Hall ERGO (358 mm) passen sie nicht.

Ein **Inlay** ist ein Artikel mit `rackmanufaktur.key` = `inlay:<id>` und der Form unter `rackmanufaktur.extra.inlay`
(mm, Ursprung hinten links, y nach vorn): `w`, `d`, `h`; `pockets` mit Tiefe `d` und entweder Rechteck `r` [x, y, b, t]
(`rr` Eckradius) oder Vieleck `p`; `gear` mit dem Inhalt (`t` = `handheld`, `bodypack`, `battery`; Mitte `x`/`y`, Drehung
`a` in Grad, Länge `len`). Die drei Thomann-Inlays sind nach den Maßzeichnungen auf den Produktseiten nachgebaut
(30.12.2026), die Konturen vereinfacht.

## Handsender, Kapseln, Taschensender

`data/articles/funk/handsender`, `kapseln`, `taschensender`: Maße und Bedienfeld unter `rackmanufaktur.extra.handheld`, `capsule`, `bodypack`. Höhen zählen ab Fuß, bei Kapseln ab der Trennstelle. Daraus baut die Rack-Manufaktur die 3D-Modelle. Vorbelegung eines Inlays: `inlay.mic` und `inlay.pack`.
