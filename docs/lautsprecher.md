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
| `stand35` | Stativrohr 35 mm (`m`) mit Hülse (`f`) |

`hang` am Flugrahmen nennt Anschlagpunkte. `mitte` ist das Loch nahe der Gehäusemitte, `hinten` das vorletzte. Welches
Loch nötig ist, rechnet die Software des Herstellers aus.

## Schwenkbügel VB-2X6

Zwei Einträge für denselben Bügel: auf dem Stativ und auf den Kopf gestellt mit C-Klammer. Das Teil ist dasselbe, für
Bestand und Preis zählt `dbtechnologies_vb_2x6`.
