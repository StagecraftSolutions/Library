// LED-Module und Flugrahmen der DMT Premiere Series. Ursprung: Mitte des Gehäuses, Bildfläche zeigt nach vorn (z).
// Außenmaße nach Artikel, alles Weitere (Rahmen, Griffe, Verschlüsse, Stecker) ist angenommen und vereinfacht.
// Das Material `bild` ist die Leuchtfläche. Vision zeichnet darauf das laufende Bild.
function module(a, M) {
  const { w, h, d } = a.dimensions, x = w / 2, y = h / 2, z = d / 2, f = 22, t = 14, rows = h / 500;
  for (let r = 0; r < rows; r++) for (const s of [-1, 1]) M.box('bild', Math.min(0, s * x) + .3, -y + r * 500 + .3, z - t, Math.max(0, s * x) - .3, -y + (r + 1) * 500 - .3, z);   // Kacheln 250 × 500 mm
  for (const s of [-1, 1]) { M.box('black', s > 0 ? x - f : -x, -y, -z, s > 0 ? x : -x + f, y, z - t); M.box('black', -x + f, s > 0 ? y - f : -y, -z, x - f, s > 0 ? y : -y + f, z - t); }
  for (let k = 1; k < rows; k++) M.box('black', -x + f, -y + k * 500 - f / 2, -z + 8, x - f, -y + k * 500 + f / 2, z - t);
  M.box('hole', -x + f, -y + f, z - t - 4, x - f, y - f, z - t);
  M.box('black', -70, -95, -z + 1, 70, 95, z - t - 4);   // Netzteil und Empfangskarte
  for (const s of [-1, 1]) { M.cyl('blue', 'z', [s * 42, -60], -z, -z + 1, 12, { n: 20 }); M.cyl('aluDark', 'z', [s * 42, 60], -z, -z + 1, 11, { n: 20 }); }
  for (const s of [-1, 1]) for (const v of [-1, 1]) { M.box('aluDark', s * x - (s > 0 ? f - 4 : -4), v * (y - 75) - 28, -z, s * x - (s > 0 ? 4 : -f + 4), v * (y - 75) + 28, -z + 6); }   // Schnellverschlüsse
  return M;
}
function flybar(a, M) {
  const { w, h, d } = a.dimensions, x = w / 2, y = h / 2, z = d / 2;
  M.box('black', -x, -y, -z, x, -y + 40, z); M.box('black', -x, y - 30, -18, x, y - .5, 18);
  const n = Math.round(w / 250); for (let i = 0; i <= n; i++) { const c = -x + 12 + (w - 24) * i / n; M.box('black', c - 12, -y + 40, -12, c + 12, y - 30, 12); }
  for (const k of a.dock.filter(k => k.system === 'thread-m12')) M.cyl('steel', 'y', [k.origin[0], k.origin[2]], y - .5, y, 15, { ri: 6.5, n: 20 });
  return M;
}
export const LEDWALL = { dmt_premiere_ps39_500x1000: module, dmt_premiere_ps39_500x500: module, dmt_premiere_flybar_1000: flybar, dmt_premiere_flybar_500: flybar };
