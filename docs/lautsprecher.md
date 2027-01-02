# Lautsprecher und Halterungen

Halterungen baut `scripts/lib/audio.mjs`, die Lautsprecher `scripts/lib/speakers.mjs`. Dateien und Fotos der Hersteller
liegen nicht im Repo: Ihre Nutzungsbedingungen erlauben keine Weitergabe. Logos werden nicht gezeichnet, Schriftzüge stehen als Text.

## Aufbau der Lautsprecher

- **Maße:** Außenmaße aus dem Artikel, `stage-models.mjs` prüft sie auf 0,5 mm. Lage von Griffen, Schrauben, Schildern und
  Anschlüssen nach Maßzeichnung. Beim S118R sind Deckel und Rückseite aus Produktfotos abgelesen.
- **Form:** `scripts/lib/solid.mjs` zieht Umrisse mit runden Kanten und Löchern aus und schreibt Normalen und Texturlage dazu.
- **Texturen:** `scripts/textures/speakers.html` zeichnet Strukturlack, Lochblech, Schilder und Anschlussfelder.
  `node scripts/textures/make.mjs` schreibt sie mit Chrome nach `data/textures/`, danach `node scripts/stage-models.mjs`.
  Die Bilder stecken in den GLB-Dateien, die Seite braucht `data/textures/` nicht.
- **Material:** Farbe, Glanz und Kachelgröße stehen in `MATERIALS` (`speakers.mjs`), Farbwerte linear wie in glTF.
- **Lochblech:** Jede Lochspalte ist ein Streifen mit gekachelter Lochzelle, Teilung 8,2 mm (X205), 9,2 mm (X206, S118R) und
  9,6 mm (L208), aus Fotos gemessen. Aus der Ferne wird die Fläche geschlossen dunkel, statt zu flimmern oder zu verschwinden.
- **Anschlüsse:** Bausteine `ether`, `xlrF`, `xlrM`, `powerIn`, `powerOut` in `back()`. Entriegelungen zeigen beim X206 nach oben, beim X205
  nach rechts, beides nach Foto und Zeichnung. Bei L208 und S118R stammen Art und Lage aus den Bedienfeldern im Handbuch (Rev. 1.2): L208 von hinten
  links Netz, rechts Signal (Entriegelung rechts), S118R oben Signal (Entriegelung oben), unten Netz. Netz ist dort powerCON TRUE1.
  Den Maßstab der Handbuchbilder liefern Schachtmaß und Gummirahmen, Lage auf etwa 2 mm genau.
- **Regenklappen und Gummikappen:** durchsichtig (`alpha` in `MATERIALS`, glTF `BLEND`), damit man die Anschlüsse dahinter sieht.
- **Nicht gezeichnet:** Seriennummern, Prüfzeichen, Herstelleranschrift, Sicherungsseile der Bolzen, Teile hinter dem Schaumstoff.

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
| `rig-dbaudio-ksl` | KSL8 und KSL12 untereinander und mit dem Flugrahmen Z5721 |
| `stand35` | Stativrohr 35 mm (`m`) mit Hülse (`f`) |
| `thread-m10` | dasselbe Gewinde M10 am Topteil (`f`) mit Adapter oder TV-Zapfen (`m`) |
| `thread-m20` | Subwoofer oder Bodenplatte (`f`) mit Distanzstange (`m`) |

`hang` am Flugrahmen nennt Anschlagpunkte. `mitte` ist der Bogen des silbernen Lastbügels im gewählten Loch, voreingestellt nahe der Gehäusemitte.
`loch_1` und `loch_26` sind die Löcher für zwei Motoren. Für den zweiten gibt es den Lastbügel als eigenen Artikel, der erste gehört zum Flugrahmen.
Welches Loch nötig ist, rechnet die Software des Herstellers aus.

## Schwenkbügel VB-2X6

Drei Einträge für denselben Bügel: auf dem Stativ, auf den Kopf gestellt mit C-Klammer und nur der Bügel mit Bohrung M10
für Haken, TV-Zapfen oder Adapter. Das Teil ist dasselbe, für Bestand und Preis zählt `dbtechnologies_vb_2x6`.

Zwei Achsen, beide ganz drehbar (−180 bis 180): `schwenken` senkrecht durch die M10-Bohrung, daran `neigung` waagerecht
durch die seitlichen Bohrungen. Beide bleiben beweglich, wenn die Teile verschränkt sind.

## Stativadapter SA-VIOX205

`neigung` kennt nur zwei Stellungen: gerade und 10° schräg (`step` 10). Um die Hochachse dreht der Adapter auf dem Stativrohr,
das steht als `turns` 24 am Andockpunkt `rohr` und braucht kein eigenes Gelenk.

## Line-Array L208 am Flugrahmen DRK-208

Aufnahme an drei Punkten wie im Handbuch (Rev. 1.1, S. 36 bis 38): vorn zwei Bolzen, um die das nächste Element kippt, hinten der Bügel mit den
Winkeln 0 bis 10° in Schritten von 1°. In den Daten der L208 ist das die Bewegung `winkel` um die vordere Bolzenachse, der Verbindungspunkt `unten`
hängt daran. Der Flugrahmen hat drei Bewegungen: `flugpunkt` ist das Loch im Raster von 22 mm (`label` Loch, 1 vorn, 26 hinten), daran `lastbuegel`, der um
seinen Bolzen im Loch pendelt. Drehpunkt des Arrays ist also das Loch, nicht der Haken.
`winkel` der Winkel zum ersten Element, 0 bis 4° (S. 46). Welche Neigung sich ergibt, rechnet Vision aus dem Schwerpunkt. Die Traglast hängt vom Loch
ab ([traglasten.md](traglasten.md)), an zwei Motoren (`loch_1` und `loch_26`) sind es 260 kg. Was ein Aufbau wirklich tragen darf, prüft der
dBTechnologies Composer.

## d&b KSL am Flugrahmen Z5721, SL-SUB und V-GSUB

Modelle in `scripts/lib/dbaudio.mjs`: eigene, vereinfachte Formen nach den Maßzeichnungen, ohne Logo. CAD- und GLL-Dateien von d&b wurden nicht benutzt.

- **Aufnahme** nach Rigging manual GSL/KSL 1.16: vorn zwei Gelenke, hinten der Winkel 0 bis 10° in Schritten von 1° (`winkel` an KSL8 und KSL12). Zwischen Rahmen
  und erstem Element gilt immer 0°, deshalb hat der Rahmen keinen eigenen Winkel.
- **Loch:** Lochschiene Z5723 mit 26 Löchern im Abstand 40 mm, aus der Maßzeichnung abgemessen. Die beiden Schäkel gehören zum Set.
- **Traglast:** 1500 kg samt Rigging, nach Abzug des Sets (60 kg) also 1440 kg in `loads`. Höchstens 24 Tops. Alle Winkel sind nur bis 10 Tops (685 kg Gesamtgewicht)
  frei, alles andere muss d&b ArrayCalc prüfen. `specs.planner` nennt dieses Programm, Vision zeigt es im Editor.
- **Angenommen:** Höhe der Gelenkachse an der Gehäusekante, Schwerpunkt in der Gehäusemitte, `sound.height` 330 mm und 10° senkrecht je Element.
- **Kompression:** Das Set Z5724 (41 kg) ist ein eigener Artikel, `form` Kompressionsrahmen. Der Rahmen Z5725 dockt unter dem untersten Top an. `specs.pressKg` nennt die höchste Kompressionskraft
  (1000 kg), daran erkennt Vision ihn. Kette, Hebelzug und Kettensack sind nicht im Modell. Kraft und Lage des Kettenglieds rechnet nur ArrayCalc.
- **SL-SUB, SL-GSUB:** stehen auf dem Boden. Geflogen hängt der SL-SUB am GSL-Rahmen, der fehlt noch in der Library. Abstand nebeneinander mindestens 60 cm (`specs.spacing`).
- **V-GSUB:** nur stehend, Gewinde M20 für eine Distanzstange.

Quellen: Datenblätter und Handbücher auf dbaudio.com, je Wert unter `sources` am Artikel.

## Abstrahlung: `sound`

```json
"sound": { "coverage": [100,10], "crossover": 1000, "range": [75,20000], "height": 240,
  "coupling": [[6,"A"],[8,"B"],[null,"F"]], "compensation": [[10,"2"],[20,"3"],[null,"8"]], "assumed": ["height"] }
```

| Feld | Bedeutung |
|---|---|
| `coverage` | Öffnungswinkel waagerecht × senkrecht bei −6 dB. Beim Line-Array gilt er für ein einzelnes Element |
| `rotatable` | Horn drehbar, dann tauschen die beiden Winkel |
| `crossover`, `range` | Trennfrequenz und Übertragungsbereich (−6 dB) in Hz |
| `height` | nur Line-Array: Höhe der abstrahlenden Linie eines Elements. Bei der L208 angenommen: Eine 240 mm hohe Linie öffnet bei 10 kHz auf die 10° aus dem Datenblatt |
| `coupling` | Schalter „Speaker Coupling“: `[bis Zahl der Elemente, Stellung]` |
| `compensation` | Schalter „High Frequency Compensation“: `[bis Entfernung in m, Stellung]` |

Der höchste Pegel steht in `specs.splMax`. Gemessene Richtdaten (GLL, CLF) sind nicht enthalten.
