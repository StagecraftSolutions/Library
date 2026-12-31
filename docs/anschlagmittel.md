# Anschlagmittel: Schlingen mit mehreren Anschlagarten (`hitches`)

Eine Rundschlinge ist biegsam: Dieselbe Schlinge liegt je nach Anschlagart anders, und die Last hängt verschieden hoch.
Ein Schieberegler wie bei Stativen passt dafür nicht, denn zwischen den Anschlagarten gibt es keine Zwischenstellung.
Elementtyp `sling`, Kategorie `rigging/anschlagmittel`.

```json
"hitches": [
  { "id": "durch", "name": "Durch die Traverse, über zwei Gurte", "loadKg": 1400,
    "clamps": [{ "id": "a", "system": "tube-50", "origin": [0,0,0], "along": [1,0,0] }, { "id": "b", "system": "tube-50", "origin": [0,0,240], "along": [1,0,0] }],
    "hang":   [{ "id": "last", "role": "down", "origin": [0,-280,120] }] }
]
```

| Feld | Bedeutung |
|---|---|
| `id`, `name` | Name des Knotens im 3D-Modell (`extras.hitch`) und Beschriftung. Sichtbar ist immer nur ein Knoten |
| `loadKg` | Traglast in dieser Anschlagart. Nur mit Quelle `hitches.loadKg` |
| `clamps` | Rohre, um die die Schlinge liegt |
| `hang` | `down` = Lastpunkt (Innenseite der Schlaufe), `up` = Haken, an dem die Schlinge gerade hängt |

- Die erste Anschlagart ist die Voreinstellung. `clamps` und `hang` des Artikels wiederholen sie, damit Programme ohne
  Kenntnis von `hitches` weiter funktionieren.
- **Ursprung:** Mitte des ersten gegriffenen Rohrs, bei „gerade“ der Haken.
- **Höhe:** `scripts/lib/sling.mjs` rechnet sie aus der Nutzlänge und dem Weg um die Rohre. Nutzlänge ist der Abstand der
  Auflagen bei gerader Schlinge, der Umfang ist das Doppelte. `node scripts/stage-models.mjs --check` prüft die Werte.
- „Durch die Traverse“ passt an die zwei oberen oder die zwei unteren Gurte. Oben ist die höchste Aufhängung: Die Stränge
  laufen durch die Traverse, die Last hängt knapp unter ihr.
- Reibung, Kanten, dynamische Lasten und die Traverse selbst sind nicht berücksichtigt. Die Traglasten ersetzen keinen Nachweis.
