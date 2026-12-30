# GDTF-Share-Daten in der Library (Testzweig)

Zeigt Geräte aus [GDTF-Share](https://gdtf-share.com/) im Katalog unter Licht › Scheinwerfer: Suche, Filter, 3D-Ansicht, technische Daten,
DMX-Belegung und Herkunft. Läuft **nur lokal** mit dem eigenen GDTF-Share-Konto.

## Starten

```bash
node scripts/build.mjs && node scripts/gdtf-server.mjs
```

Dann <http://localhost:8754/?cat=licht/scheinwerfer> öffnen und das Konto eintragen. Benötigt nur Node.js ≥ 20. Anderer Port: `PORT=…`.

## Regeln

- **Keine GDTF-Dateien und keine Daten daraus ins Repository** und nicht auf die öffentliche Seite: Die
  Nutzungsbedingungen von GDTF-Share erlauben kommerzielle Nutzung nur mit Lizenz.
- Dateien bleiben unverändert. Jede Anzeige nennt, ob sie vom Hersteller oder von einem Nutzer stammt (Feld `uploader`), und
  „Powered by GDTF“. Das dazu verlangte GDTF-Logo fehlt noch.
- Zwischenspeicher: Liste nach 2 Stunden neu, nichts älter als 24 Stunden (Vorgaben der
  [API-Beschreibung](https://github.com/mvrdevelopment/tools/blob/main/GDTF_Share_API/GDTF%20Share%20API.md)).

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/gdtf-server.mjs` | liefert `public/` aus, meldet sich bei GDTF-Share an, holt Liste und Dateien. Nur `127.0.0.1`, keine fremden Webseiten |
| `public/assets/gdtf.js` | liest die `.gdtf`-Datei im Browser und zeigt sie an. Ohne den Dienst bleibt die Seite unverändert |
| `public/assets/model3d.js` | vorhandene 3D-Ansicht, nimmt jetzt auch fertig zusammengesetzte Teile |

Zugangsdaten: `~/.config/stagecraft/gdtf-share.json`, unverschlüsselt, nur für den eigenen Benutzer lesbar (0600).
Zwischenspeicher: `~/.cache/stagecraft/gdtf-share/`. „Konto entfernen“ löscht beides.

## Einordnung im Katalog

Die Geräte liegen nur im Browser als Artikel im Katalog, nicht in `data/articles/`, nicht in der API und nicht im JSON-/CSV-Export.
Die Liste von GDTF-Share nennt keine Geräteart. Deshalb stehen alle unter Scheinwerfer, auch Nebelmaschinen, Laser und Ähnliches.
Je Gerät erscheint nur die neueste Revision. Herstellernamen übernehmen die Schreibweise der Library.

## 3D-Ansicht

Die Teile werden nach dem Geometriebaum des DMX-Modus zusammengesetzt (GLB, sonst 3DS) und auf die Maße im `Model`-Eintrag
gebracht. Ohne lesbares Modell steht ein Quader oder Zylinder; die Seite nennt die Anzahl. Texturen und Farben aus 3DS fehlen.

Ein Library-Artikel verweist auf GDTF-Daten, wenn Hersteller und Name übereinstimmen.
