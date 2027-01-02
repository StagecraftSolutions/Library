// Gelände: Bühnenabsperrung, Kabelbrücken, Faltpavillons, Seecontainer. Eigene, vereinfachte Formen nach üblichen Maßen. Ursprung Mitte, y 0 ist der Boden.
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
/** Seecontainer nach ISO 668, Länge entlang x, Türen bei +x. Ursprung: Mitte der Grundfläche */
export const CONTAINER = { seecontainer_10: 2991, seecontainer_20: 6058, seecontainer_40: 12192 }, BOX = { w: 2438, h: 2591 };
const container = id => (_, M) => {
  const P = new Pen(M), X = CONTAINER[id] / 2, Z = BOX.w / 2, H = BOX.h, c = 'container_blau', f = 'container_rahmen', [cl, ch, cw] = [178, 118, 162];
  // Eckbeschläge nach ISO 1161 mit ihren Löchern, dazwischen Pfosten und Längsträger
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * X, z = sz * Z, o = (v, s, a) => [Math.min(v, v - s * a), Math.max(v, v - s * a)];
    for (const y of [0, H - ch]) { const [x0, x1] = o(x, sx, cl), [z0, z1] = o(z, sz, cw); P.box(f, x0, y, z0, x1, y + ch, z1, 5); const e = .6; P.quad('dunkel', [[x - sx * 60, y + 30, z + sz * e], [x - sx * 130, y + 30, z + sz * e], [x - sx * 130, y + 88, z + sz * e], [x - sx * 60, y + 88, z + sz * e]], [0, 0, sz]); P.quad('dunkel', [[x + sx * e, y + 30, z - sz * 50], [x + sx * e, y + 30, z - sz * 112], [x + sx * e, y + 88, z - sz * 112], [x + sx * e, y + 88, z - sz * 50]], [sx, 0, 0]); }
    { const [x0, x1] = o(x - sx * 6, sx, 120), [z0, z1] = o(z - sz * 4, sz, 130); P.box(f, x0, ch - 4, z0, x1, H - ch + 4, z1, 6); }
  }
  for (const s of [-1, 1]) { const z0 = s > 0 ? Z - 70 : -Z + 8, z1 = z0 + 62; P.box(f, -X + cl, 20, z0, X - cl, 170, z1, 4); P.box(f, -X + cl, H - 80, z0, X - cl, H - 14, z1, 4); const x0 = s > 0 ? X - 70 : -X + 8; P.box(f, x0, 20, -Z + cw, x0 + 62, 170, Z - cw, 4); P.box(f, x0, H - 120, -Z + cw, x0 + 62, H - 10, Z - cw, 4); }
  // Trapezblech: Wände, Stirnseite und Dach. wave: Umriss entlang u, außen bei v
  const wave = (from, to, out, depth, pitch) => { const n = Math.round((to - from) / pitch), p = (to - from) / n, a = []; for (let i = 0; i < n; i++) { const u = from + i * p; a.push([u, out], [u + p * .26, out], [u + p * .5, out - depth], [u + p * .76, out - depth]); } a.push([to, out]); return a; };
  const sheet = (line, y0, y1, at, n) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < .1) continue; P.quad(c, [at(a, y0), at(b, y0), at(b, y1), at(a, y1)], n(a, b)); } };
  for (const s of [-1, 1]) sheet(wave(-X + 120, X - 120, Z - 12, 36, 278), 165, H - 76, ([u, v], y) => [u, y, s * v], (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / d, 0, s * (b[0] - a[0]) / d]; });
  sheet(wave(-Z + 130, Z - 130, X - 14, 45, 250), 165, H - 116, ([u, v], y) => [-v, y, u], (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[0] - a[0]) / d, 0, -(b[1] - a[1]) / d]; });
  sheet(wave(-X + 60, X - 60, H - 8, 20, 209), -Z + 60, Z - 60, ([u, v], z) => [u, v, z], (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d, 0]; });
  P.box('schichtholz', -X + 60, 140, -Z + 70, X - 60, 168, Z - 70);
  for (const s of CONTAINER[id] === 6058 ? [-1, 1] : []) for (const z of [-1, 1]) P.quad('dunkel', [[s * 1025 - 180, 28, z * (Z - 7.4)], [s * 1025 + 180, 28, z * (Z - 7.4)], [s * 1025 + 180, 143, z * (Z - 7.4)], [s * 1025 - 180, 143, z * (Z - 7.4)]], [0, 0, z]);   // Staplertaschen
  // Türen: zwei Flügel mit Sicken, Dichtung, je zwei Verschlussstangen mit Griff und Scharniere
  for (const s of [-1, 1]) {
    const a = s * 12, b = s * (Z - 134), z0 = Math.min(a, b), z1 = Math.max(a, b); P.box('gummi', X - 62, 172, z0 - 8, X - 46, H - 122, z1 + 8); P.box(c, X - 60, 184, z0, X - 34, H - 134, z1, 4);
    for (let k = 0; k < 5; k++) { const y = 260 + k * 420; P.box(f, X - 36, y, z0 + 40, X - 26, y + 250, z1 - 40, 3); }
    for (const t of [.26, .72]) { const z = a + (b - a) * t; P.rod('silber', [X - 12, 130, z], [X - 12, H - 70, z], 15, 10); for (const y of [215, 900, 1650, H - 190]) P.box('silber', X - 34, y, z - 38, X + 2, y + 46, z + 38, 3); for (const y of [126, H - 104]) P.box('silber', X - 26, y, z - 30, X + 2, y + 32, z + 30, 3); P.box('silber', X - 8, 1085, Math.min(z, z + s * -260), X + 2, 1115, Math.max(z, z + s * -260), 3); }
    for (const y of [330, 950, 1560, 2160]) P.box(f, X - 34, y, Math.min(b - s * 60, b + s * 30), X - 2, y + 90, Math.max(b - s * 60, b + s * 30), 4);
  }
  return M;
};
export const SITE = { buehnenabsperrung_100: barrier, kabelbruecke_5: bridge('kabelbruecke_5'), kabelbruecke_3: bridge('kabelbruecke_3'), toolport_quicktent_3x3: tent(3000), toolport_quicktent_4x4: tent(4000), ...Object.fromEntries(Object.keys(CONTAINER).map(id => [id, container(id)])) };
