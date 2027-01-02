// Gelände: Bühnenabsperrung, Kabelbrücken, Faltpavillons. Eigene, vereinfachte Formen nach üblichen Maßen. Ursprung Mitte, y 0 ist der Boden.
import { Pen, mix, turn } from './pen.mjs';

/** Bühnenabsperrung: vorn (z) steht das Publikum auf der Bodenplatte, hinten Streben und Trittstufe. Die Front liegt bei z 0 */
export const BARRIER = { w: 1000, h: 1200, front: 700, back: 550 };
function barrier(_, M) {
  const P = new Pen(M), { w, h, front: F, back: B } = BARRIER, X = w / 2, m = 'alu_klemme';
  P.tube(m, [[-X + 4, h - 32, 0], [X - 4, h - 32, 0]], 32, { n: 18, caps: [0, 0] }); for (const s of [-1, 1]) { P.disc(m, 'x', [0, h - 32], 32, s * (X - 5), s * X, 18); P.box(m, s * (X - 27) - 25, 6, -28, s * (X - 27) + 25, h - 50, 22, 4); }
  for (const y of [70, 560]) P.box(m, -X + 52, y, -26, X - 52, y + 44, 14, 4);
  // Front aus Lochblech: Blech mit Reihen dunkler Löcher
  P.box('riffelblech', -X + 50, 90, 14, X - 50, h - 60, 18, 0); for (let y = 130; y < h - 90; y += 42) for (let x = -X + 90; x < X - 70; x += 42) P.quad('dunkel', [[x - 11, y - 11, 18.4], [x + 11, y - 11, 18.4], [x + 11, y + 11, 18.4], [x - 11, y + 11, 18.4]], [0, 0, 1]);
  // Bodenplatte mit Riffelung, vordere Kante angeschrägt
  P.extrude('riffelblech', 'x', [[-B, 0], [F, 0], [F, 5], [F - 60, 26], [-B, 26]], -X + 2, X - 2, {}); for (let z = 50; z < F - 90; z += 46) for (let x = -X + 40; x < X - 20; x += 46) { const s = ((x + X - 40) / 46 + (z - 50) / 46) % 2 ? 1 : -1; P.quad('alu_klemme', [[x - 12, 26.8, z - 12 * s], [x - 8, 26.8, z - 12 * s - 4], [x + 12, 26.8, z + 12 * s], [x + 8, 26.8, z + 12 * s + 4]], [0, 1, 0]); }
  for (const s of [-1, 1]) { P.rod(m, [s * (X - 27), h - 120, -26], [s * (X - 27), 36, -B + 50], 20, 12); P.rod(m, [s * (X - 27), 420, -26], [s * (X - 27), 420, -B + 180], 14, 10); }
  P.box('riffelblech', -X + 30, 424, -B + 120, X - 30, 440, -60, 3);   // Trittstufe für die Sicherheit
  return M;
}
/** Kabelbrücke: Kabel laufen entlang x. w Breite, h Höhe, n Kanäle, L Länge */
export const BRIDGE = { kabelbruecke_5: { L: 900, w: 500, h: 52, n: 5 }, kabelbruecke_3: { L: 900, w: 600, h: 75, n: 3 } };
const bridge = id => (_, M) => {
  const P = new Pen(M), { L, w, h, n } = BRIDGE[id], X = L / 2, Z = w / 2, lid = w * .27, slot = lid * 2 / n, wall = 9, low = 8;
  const top = (z, y) => [z, y], holes = Array.from({ length: n }, (_, i) => { const a = -lid + i * slot + wall / 2, b = a + slot - wall; return [[a, low, 3], [b, low, 3], [b, h - 11, 3], [a, h - 11, 3]]; });
  P.extrude('gummi', 'x', [top(-Z, 0), top(-Z, 5), top(-lid - 6, h - 3), top(-lid - 6, h - 6), top(lid + 6, h - 6), top(lid + 6, h - 3), top(Z, 5), top(Z, 0)], -X, X, { holes });
  P.extrude('gummi_gelb', 'x', [top(-lid - 4, h - 6), top(-lid - 4, h - 2), top(-lid, h), top(lid, h), top(lid + 4, h - 2), top(lid + 4, h - 6)], -X + 2, X - 2, {});
  for (let x = -X + 30; x < X - 10; x += 30) { for (const s of [-1, 1]) for (let z = lid + 26; z < Z - 30; z += 34) { const y = 5 + (h - 8) * (Z - z) / (Z - lid - 6); P.put([x, y, s * z], turn('x', s * Math.atan2(h - 8, Z - lid - 6) * 180 / Math.PI), () => P.box('gummi', -9, 0, -11, 9, 2.4, 11)); } for (const z of [-lid * .66, 0, lid * .66]) P.box('gummi_gelb', x - 3, h - .5, z - lid * .22, x + 3, h + 1.6, z + lid * .22); }
  for (const s of [-1, 1]) for (const z of [-Z + 60, Z - 60]) P.extrude('gummi', 'y', [[s > 0 ? X : -X, z - 22], [s > 0 ? X + 24 : -X + 24, z - 30], [s > 0 ? X + 24 : -X + 24, z + 30], [s > 0 ? X : -X, z + 22]], 0, 5, {});
  return M;
};
/** Faltpavillon: Beine, Scheren an jeder Seite, Mittelmast, Dach mit Volant */
export const TENT = { eave: 2150, peak: 3250, valance: 230 };
const tent = S => (_, M) => {
  const P = new Pen(M), X = S / 2, { eave: E, valance: V } = TENT, K = TENT.peak + (S - 3000) * .25, m = 'alu_klemme', c = X - 24, up = E + 20;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * c, z = sz * c; P.box(m, x - 20, 8, z - 20, x + 20, up, z + 20, 3); P.box(m, x - 16, 4, z - 16, x + 16, 300, z + 16, 2); P.box('silber', x - 55, 0, z - 55, x + 55, 6, z + 55); P.box('technik', x - 26, up - 50, z - 26, x + 26, up + 6, z + 26, 3); P.box('technik', x - 26, E - 480, z - 26, x + 26, E - 430, z + 26, 3);
  }
  // Scheren: je Seite zwei Kreuze, dazu zwei quer durch die Mitte bis zum Mast
  const cross2 = (a, b) => { const q = mix(a, b, .5), hi = E - 20, lo = E - 440, A = (p, y) => [p[0], y, p[2]]; for (const [s, t] of [[a, q], [q, b]]) { P.rod(m, A(s, hi), A(t, lo), 9, 6); P.rod(m, A(s, lo), A(t, hi), 9, 6); } };
  for (const s of [-1, 1]) { cross2([-c, 0, s * c], [c, 0, s * c]); cross2([s * c, 0, -c], [s * c, 0, c]); }
  cross2([0, 0, -c], [0, 0, c]); cross2([-c, 0, 0], [c, 0, 0]); P.rod(m, [0, E - 460, 0], [0, K - 40, 0], 18, 10); P.disc('technik', 'y', [0, 0], 60, K - 50, K - 24, 16);
  // Dach: vier Flächen, nach innen leicht durchhängend, innen und außen. Volant mit Bögen
  const n = 8, rim = (t, k) => [[-X + 2 * X * t, X], [X, X - 2 * X * t], [X - 2 * X * t, -X], [-X, -X + 2 * X * t]][k];
  for (let k = 0; k < 4; k++) {
    const at = (i, j) => { const [x, z] = rim(i / n, k), q = j / n, sag = 90 * Math.sin(Math.PI * q) * (1 - Math.abs(2 * i / n - 1)); return [x * (1 - q), up + 12 + (K - up) * q - sag, z * (1 - q)]; }, N = [[0, 1, 1.5], [1.5, 1, 0], [0, 1, -1.5], [-1.5, 1, 0]][k];
    const grid = Array.from({ length: n + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => at(i, j))); P.skin('zeltplane', grid.slice(0, -1), { open: true }); for (let i = 0; i < n; i++) P.tri('zeltplane', [grid[n - 1][i], grid[n - 1][i + 1], grid[n][0]], [N, N, N]);
    const out = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]][k], steps = 24; for (let i = 0; i < steps; i++) { const P2 = t => { const [x, z] = rim(t, k); return [x, z, V - 26 * Math.abs(Math.sin(t * Math.PI * 6))]; }, a = P2(i / steps), b = P2((i + 1) / steps); P.quad('zeltplane', [[a[0], up + 12 - a[2], a[1]], [b[0], up + 12 - b[2], b[1]], [b[0], up + 12, b[1]], [a[0], up + 12, a[1]]], out); }
  }
  return M;
};
export const SITE = { buehnenabsperrung_100: barrier, kabelbruecke_5: bridge('kabelbruecke_5'), kabelbruecke_3: bridge('kabelbruecke_3'), toolport_quicktent_3x3: tent(3000), toolport_quicktent_4x4: tent(4000) };
