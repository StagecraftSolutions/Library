# Fotorealistische Ansichten und 3D-Modelle

## Ansatz

Es gibt je Gerät **eine Beschreibung**, aus der alles erzeugt wird. Es werden keine Fotos und keine 3D-Dateien gespeichert.

1. `data/views/<id>.json` beschreibt Vorder- und Rückseite als Elemente in mm (Lage und Größe nach Herstellerzeichnung
   oder Foto). Mit `"real": 1` zeichnet die Rackmanufaktur die Elemente plastisch (Metall, Schatten, Schrauben).
2. `data/meta/models3d.json` beschreibt je Elementtyp den Körper aus einfachen Teilen (Zylinder, Quader, Ring, Torus,
   Kontaktbild). Die Rackmanufaktur erzeugt daraus die Geometrie und setzt sie an die Stellen aus der Ansicht.
   `connectors` ordnet Einbausteckern in Steckerfeldern dieselben Modelle zu.
3. Das Gehäuse ist ein Quader aus Breite, Höhe und Einbautiefe; die Ansicht liegt als Textur darauf.

Regeln: Die Ansicht hat Vorrang (Maße dort ändern, nicht in den Modellen). Schriftzüge werden als Text gesetzt, nicht als
Logo-Grafik. Formen nach perspektivischen Produktfotos; die Tiefen der Körper sind derzeit geschätzt.
Elemente und Felder: siehe [data-format.md](data-format.md).

Bei einem neuen Gerät: Ansicht mit `"real": 1` anlegen, Rackohren und Module als `plate`, Schrauben als `screw`.
Fehlt ein Stecker, ein Modell in `models3d.json` ergänzen (und für die 2D-Darstellung `realGlyph` in der Rackmanufaktur,
danach `node scripts/sync-renderer.mjs`).

## Umbauplan für die vorhandenen Geräte

Stand 30.12.2026: 255 Rackmanufaktur-Geräte. 26 sind fertig, 105 haben eine alte Ansicht, 124 haben noch keine.
Es ist keine Neuberechnung nötig: 3D entsteht beim Laden aus den Daten.

| Schritt | Umfang | Wie |
|---|---|---|
| 1. `"real": 1` setzen | 105 Geräte | Skript. 2D und 3D wirken sofort für XLR, etherCON, BNC, Klinke, Kaltgeräte, Regler, Lüfter. |
| 2. Fehlende Körper | RJ45, powerCON, Schuko, Combo, speakON, HDMI, USB, RCA, DIN, DC, D-Sub, SFP, CEE | einmal je Typ in `models3d.json`, teils auch `realGlyph` |
| 3. Rackohren, Blech, Schrauben ergänzen | 105 Ansichten | Skript, danach jede Ansicht mit Screenshot prüfen, Ausreißer von Hand |
| 4. Ansichten neu zeichnen | 124 Geräte ohne Ansicht | je Gerät nach Datenblatt und Fotos, in Gruppen nach Hersteller |

Schritte 1 bis 3 sind der schnelle Teil, Schritt 4 ist Zeichenarbeit je Gerät.
Von den 58 Einbausteckern haben 16 schon ein Modell; die übrigen kommen mit Schritt 2 oder behalten ihre vereinfachten Körper.
