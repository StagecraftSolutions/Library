# GDTF-Share-Daten in der Library (Testzweig)

Reiht alle Geräte aus [GDTF-Share](https://gdtf-share.com/) als Library-Artikel unter Licht › Scheinwerfer ein: Maße, Gewicht,
3D-Modell mit Schwenken und Neigen, Licht, DMX-Belegung, Anschlüsse und Herkunft. Läuft **nur lokal** mit dem eigenen GDTF-Share-Konto.

## Starten

```bash
node scripts/build.mjs && node scripts/gdtf-server.mjs
```

Dann <http://localhost:8754/?cat=licht/scheinwerfer> öffnen und das Konto eintragen. Benötigt nur Node.js ≥ 20. Anderer Port: `PORT=…`.

Ohne weiteres Zutun zeigt der Katalog Name, Hersteller und DMX-Kanäle aus der Geräteliste; ein geöffnetes Gerät wird sofort vollständig
eingelesen. „Alle Geräte einlesen“ holt nacheinander jede Datei. Der Durchgang läuft, solange der Dienst läuft, und macht nach einer
Unterbrechung dort weiter. Nach drei Verbindungsfehlern hintereinander hält er an.

## Regeln

- **Keine GDTF-Dateien und keine Daten daraus ins Repository** und nicht auf die öffentliche Seite: Die
  Nutzungsbedingungen von GDTF-Share erlauben kommerzielle Nutzung nur mit Lizenz.
- Die Dateien selbst bleiben unverändert. Jede Anzeige nennt, ob sie vom Hersteller oder von einem Nutzer stammt (Feld `uploader`), und
  „Powered by GDTF“. Das dazu verlangte GDTF-Logo fehlt noch.
- Zwischenspeicher: Liste nach 2 Stunden neu, Dateien und 3D-Modelle nie älter als 24 Stunden (Vorgaben der
  [API-Beschreibung](https://github.com/mvrdevelopment/tools/blob/main/GDTF_Share_API/GDTF%20Share%20API.md)).
- **Offen:** Die umgerechneten Artikel bleiben länger liegen, sonst müssten täglich alle Dateien neu geladen werden. Sie erscheinen nur,
  wenn eine höchstens 24 Stunden alte Liste dieselbe Revision nennt; entfallene Geräte werden gelöscht. Ob GDTF-Share das so
  akzeptiert, gehört zur Lizenzanfrage.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/lib/gdtf.mjs` | rechnet eine `.gdtf`-Datei in einen Library-Artikel und ein GLB um |
| `scripts/gdtf-server.mjs` | liefert `public/` aus, holt Liste und Dateien, reiht die Geräte in die lokale API ein. Nur `127.0.0.1` |
| `public/assets/gdtf.js` | Konto, Einlesen, Abschnitt Herkunft (Licht und DMX-Belegung zeigt `light.js`). Ohne den Dienst bleibt die Seite unverändert |

Zugangsdaten: `~/.config/stagecraft/gdtf-share.json`, unverschlüsselt, nur für den eigenen Benutzer lesbar (0600).
Ablage: `~/.cache/stagecraft/gdtf-share/`. „Konto entfernen“ löscht beides.

## Lokale API

`http://localhost:8754/api/v1/` ist die normale Library-API, ergänzt um die GDTF-Geräte. Andere Programme auf demselben Rechner dürfen
sie lesen, zum Beispiel Vision mit `?library=http://localhost:8754/api/v1/`.

| Adresse | Inhalt |
|---|---|
| `articles.json` | alle Artikel; GDTF-Geräte haben `gdtf`. `gdtf.pending`: noch nicht eingelesen |
| `articles/gdtf-<rid>.json` | vollständiger Artikel mit Kanaltabelle, Rädern und Lichtaustritten |
| `media/gdtf-<rid>.glb` | 3D-Modell, die beweglichen Knoten heißen wie in `motion` |
| `media/gdtf-<rid>/<name>.png` | Vorschaubild oder Gobo |

`beam` beschreibt [scheinwerfer.md](scheinwerfer.md), `optics` und `dmx` [licht.md](licht.md), `motion` [bewegung.md](bewegung.md).

## Umrechnung

- Das Modell folgt dem Geometriebaum des ersten DMX-Modus (GLB, sonst 3DS) und den Maßen im `Model`-Eintrag. Haben andere Modi eine
  andere Bauform, fehlt diese. Ohne lesbares Netz steht ein Quader oder Zylinder, die Seite nennt die Anzahl. Texturen fehlen.
- Lampen mit einem Kopf stehen im selben Format wie die eigenen: `beam`, Gelenke `drehung` und `neigung`, Ursprung in der Rohrmitte,
  gezeichnet waagerecht nach vorn. Die Grundplatte liegt 80 mm unter der Rohrmitte (angenommen). Ein Bügel ohne DMX zählt als von Hand gekippt.
- Mehrere Köpfe, Lampen ohne Kipppunkt und Rundumlicht bleiben bei `optics.beams` mit `pan` und `tilt`: Ursprung ist dann wie in GDTF
  die Mitte der Grundplatte, Tilt 0 zeigt nach unten.
- Klammern, Schutzart und Preis nennt GDTF nicht, diese Felder bleiben leer.
- `lm` und Leistung addieren die Lichtaustritte ohne solche mit dem Vorgabewert (10.000 lm, 1000 W), sofern andere Werte da sind. Viele Dateien enthalten nur die Vorgabewerte des Formats, sie stehen in `optics.unset`.

## Einordnung im Katalog

Die Liste von GDTF-Share nennt keine Geräteart. Deshalb stehen alle unter Scheinwerfer, auch Nebelmaschinen, Laser und Ähnliches.
Je Gerät erscheint nur die neueste Revision. Herstellernamen übernehmen die Schreibweise der Library.
Ein Library-Artikel verweist auf GDTF-Daten, wenn Hersteller und Name übereinstimmen.
