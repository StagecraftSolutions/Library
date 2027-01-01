// Klemmen für Traversenrohre: Half Coupler, Selflock-Haken, C-Haken, Klemme mit Spindel. Eigene Formen nach Maß, keine Herstellerdateien und keine Logos.
// Beschreibung: docs/klemmen.md. Maße in mm, Rohr entlang x durch den Ursprung, y nach oben, Auflage der Lampe unten bei `seat`.
import { Solid } from './solid.mjs';
import { MATERIALS } from './speakers.mjs';

const tiles = Object.fromEntries(Object.entries(MATERIALS).map(([k, m]) => [k, m.tile])), RAD = Math.PI / 180, TUBE = 25.4;
/** Zeichnet in ein Mesh, auf Wunsch gedreht und verschoben: `at` = Rohrmitte, `turn` bildet eine Richtung ab */
export class Clamped extends Solid {
  constructor(M, { at = [0, 0, 0], turn = p => p } = {}) { const x = M.x; super(M, tiles); if (x) M.x = x; this.at = at; this.turn = turn; }
  extrude(m, axis, poly, t0, t1, o = {}) { super.extrude(m, axis, poly, t0, t1, { steps: 2, ...o }); }
  tri(m, P, N, uv) { super.tri(m, P.map(p => this.turn(p).map((v, k) => v + this.at[k])), N.map(this.turn), uv); }
}
/** Punkte [z, y] auf einem Kreis, Winkel in Grad: 0 vorn, 90 oben */
const arc = (r, a, b, z = 0, y = 0) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) / 15)); return Array.from({ length: n + 1 }, (_, i) => { const w = (a + (b - a) * i / n) * RAD; return [z + r * Math.cos(w), y + r * Math.sin(w)]; }); };
/** Gewinde: Außendurchmesser 2r, von t0 nach t1 entlang der Achse, mit Fase am Ende t1 */
export function thread(S, axis, c, t0, t1, r, m = 'stahl') {
  const d = Math.sign(t1 - t0), L = Math.abs(t1 - t0), p = 2.5, n = Math.max(1, Math.round((L - 2) / p)), q = (L - 2) / n, out = [[r, t0]];
  for (let i = 0; i < n; i++) out.push([r - .9, t0 + d * (i + .5) * q], [r, t0 + d * (i + 1) * q]);
  out.push([r - 1.6, t1], [0, t1]); S.lathe(m, axis, c, d < 0 ? out.reverse() : out, 14);
}
const hex = (S, axis, c, w, t0, t1, m = 'stahl') => S.extrude(m, axis, Array.from({ length: 6 }, (_, i) => [c[0] + w / Math.sqrt(3) * Math.cos(i * 60 * RAD), c[1] + w / Math.sqrt(3) * Math.sin(i * 60 * RAD)]), Math.min(t0, t1), Math.max(t0, t1), { e: .8, steps: 2 });
/** Flügelmutter, Auflage bei y, Achse senkrecht durch (x 0, z) */
function wingNut(S, y, z, s = 1, m = 'stahl') {
  S.disc('stahl', 'y', [0, z], 10.5 * s, y, y + 1.8, 20); S.lathe(m, 'y', [0, z], [[8.6 * s, y + 1.8], [7.2 * s, y + 14 * s], [5.4 * s, y + 15 * s]], 18);
  for (const k of [-1, 1]) S.extrude(m, 'z', [[k * 5 * s, y + 3, 1], [k * 14 * s, y + 5, 4], [k * 27 * s, y + 15 * s, 5], [k * 25 * s, y + 24 * s, 5], [k * 17 * s, y + 21 * s, 5], [k * 5 * s, y + 12 * s, 2]], z - 2.4 * s, z + 2.4 * s, { e: 1.4, steps: 2 });
}
/** Schraube zur Lampe: Gewinde unter der Auflage, mit `nut` samt Scheibe und Mutter unter einem Bügel dieser Dicke */
export function stud(S, seat, d, length, nut) { thread(S, 'y', [0, 0], seat + .5, seat - length, d / 2); if (nut) { S.disc('stahl', 'y', [0, 0], d * 1.05, seat - nut, seat - nut - 2, 22); hex(S, 'y', [0, 0], d * 1.7, seat - nut - 2, seat - nut - 2 - d * .8); } }

/**
 * Half Coupler aus Strangpressprofil: Schale mit ebener Auflage, Klappbügel an einem Bolzen hinten, vorn die schwenkbare Augenschraube mit Flügelmutter.
 * `lever`: Spannhebel statt Flügelmutter. `wide`: Scharnier und Schraube um so viel weiter außen
 */
export function halfCoupler(S, { w = 50, seat = -40.5, m = 'klemme', lever, top = 54, wide = 0 } = {}) {
  const X = w / 2, hz = -37 - wide, hy = 1, bz = 43 + wide, by = -11, f = X * .48;
  // Schale: innen das Rohr, unten eben, an den Flanken eine Kehle
  S.extrude(m, 'x', [...arc(TUBE, 352, 188), [-34, -4.5, 1], [-37, -12, 4], [-29, -23, 8], [-24, seat + 5, 4], [-22, seat, 1.5], [22, seat, 1.5], [24, seat + 5, 4], [30, -24, 6], [35, -18, 3], [35, -4, 2]], -X, X, { e: 1.2 });
  // Scharnier hinten: außen zwei Ösen der Schale, innen die des Bügels
  for (const s of [-1, 1]) { S.extrude(m, 'x', [...arc(8.5, 20, 200, hz, hy), [-41, -12, 4], [-30, -18, 3], [-28, -4, 2]], Math.min(s * (f + .6), s * X), Math.max(s * (f + .6), s * X), { e: 1.2 }); S.disc('stahl', 'x', [hz, hy], 5.6, s * X, s * (X + 2.4), 16, 1); }
  S.disc('stahl', 'x', [hz, hy], 3.8, -X, X, 14); S.disc('dunkel', 'x', [hz, hy], 2, X + 2.4, X + 2.5, 6);
  // Klappbügel mit Rippe auf dem Rücken, vorn eine Gabel für die Schraube
  S.extrude(m, 'x', [...arc(TUBE, 10, 166), ...arc(8.5, 250, 110, hz, hy), ...arc(34, 152, 42), [35, 21, 3], [31, 7, 2]], -f, f, { e: 1.2 });
  S.extrude(m, 'x', [...arc(TUBE, 10, 158), [-31.5, 12, 2], ...arc(33, 150, 44), [34, 19, 2], [30, 7, 2]], -X, X, { e: 1.2 });
  for (const s of [-1, 1]) S.extrude(m, 'y', [[24, s * 7, 1], [bz + 9, s * 7, 3], [bz + 9, s * (X - 3), 5], [bz - 2, s * X, 4], [24, s * X, 1]].map(([z, x, r]) => [x, z, r]), 8, 20, { e: 1.5 });
  // Augenschraube in zwei Ösen der Schale
  for (const s of [-1, 1]) { S.extrude(m, 'x', [...arc(9, -110, 90, bz, by), [33, -2, 2], [27, -12, 2], [30, -22, 4]], Math.min(s * 7.5, s * X), Math.max(s * 7.5, s * X), { e: 1.2 }); S.disc('stahl', 'x', [bz, by], 5.4, s * X, s * (X + 2), 16, 1); }
  S.disc('stahl', 'x', [bz, by], 8.5, -6.5, 6.5, 20, 1); S.disc('stahl', 'y', [0, bz], 5, by, 9, 14); thread(S, 'y', [0, bz], 9, top, 5);
  if (!lever) wingNut(S, 20, bz, .95, 'stahl');
  else {   // Spannhebel: Exzenter auf einem Querbolzen, der Griff liegt über dem Bügel nach hinten an
    S.disc('stahl', 'y', [0, bz], 10, 20, 22, 20); S.disc('klemme', 'x', [bz, 31], 9.5, -12, 12, 22, 1.5); S.disc('stahl', 'x', [bz, 31], 4, -14, 14, 12);
    S.extrude('klemme', 'x', [[bz - 2, 22, 2], [bz + 8, 26, 4], [bz + 9, 36, 4], [bz - 12, 46, 8], [-6, 50, 10], [-27, 41, 3], [-29, 36, 2], [-7, 42, 8], [bz - 16, 38, 6]], -9, 9, { e: 2 });
  }
  return S;
}

/** Selflock-Haken: aus einem Stück, hängt schon vor dem Verschließen sicher. Die Klappe unter dem Rohr schwenkt an einem Bolzen hinten, vorn zieht die Schraube sie an */
export function selflock(S, { w = 30, seat = -81, top = 60, s = 1, m = 'klemme' } = {}) {
  const X = w / 2, bz = 44, by = -20, hz = -31, hy = -22, in2 = X - 7;
  S.extrude(m, 'x', [...arc(TUBE, 52, 184), [-25.5, seat + 24, 9], [-15, seat + 11, 4], [15, seat + 11, 3], [18, seat + 21, 2], [27, seat + 21, 2], [28, seat, 2], [-20, seat, 9], [-38, seat + 15, 12], [-39, -8, 20], ...arc(38, 176, 62), [30, 31, 4], [bz + 12, 30, 4], [bz + 12, 18, 3], [24, 17, 3]], -X, X, { e: 1.6 });
  S.extrude(m, 'x', [...arc(25.6, 216, 322), [bz - 4, by + 8, 2], ...arc(9, 60, -110, bz, by), ...arc(34, 318, 232), ...arc(8.5, 280, 100, hz, hy)], -in2, in2, { e: 1.4 });
  for (const [z, y] of [[hz, hy], [bz, by]]) { S.disc('stahl', 'x', [z, y], 3.8, -in2 - 1.5, in2 + 1.5, 14); for (const k of [-1, 1]) S.disc('stahl', 'x', [z, y], 6, k * (z < 0 ? X : in2), k * ((z < 0 ? X : in2) + 2), 16, 1); }
  thread(S, 'y', [0, bz], by + 8, top, 5 * s); wingNut(S, 30, bz, s, m); return S;
}

/** C-Haken: über das Rohr gehängt, vorn offen. Die Knebelschraube drückt schräg von unten gegen das Rohr */
export function cHook(S, { w = 32, seat = -58, m = 'klemme', knob = true } = {}) {
  const X = w / 2, a = -40 * RAD, P = r => [r * Math.cos(a), r * Math.sin(a)], on = (r, t) => { const [z, y] = P(r); return [t, y, z]; };
  S.extrude(m, 'x', [...arc(TUBE, 60, 205), [-20, -34, 8], [-8, seat + 12, 6], [20, seat + 12, 8], [24, -38, 4], [27, -20, 3], [38, -24, 4], [43, -42, 6], [36, seat, 4], [-20, seat, 4], [-37, seat + 20, 12], ...arc(36, 200, 66), [13, 31, 3]], -X, X, { e: 1.8 });
  // Spindel entlang der Schräge: eigene Drehkörper um die gedrehte Achse
  const spin = new Clamped(S.M, { at: S.at, turn: ([x, y, z]) => S.turn([x, y * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - y * Math.sin(a)]) });
  spin.disc('stahl', 'z', [0, 0], 8.5, 24.4, 28, 20, .8); spin.disc('stahl', 'z', [0, 0], 4, 28, 34, 12); thread(spin, 'z', [0, 0], 33, knob ? 66 : 58, 5);
  if (knob) { spin.disc('stahl', 'z', [0, 0], 8, 62, 74, 18, 1.5); spin.disc('stahl', 'x', [68, 0], 3.6, -27, 27, 14, 1.5); } else hex(spin, 'z', [0, 0], 16, 52, 60);
  return S;
}

/**
 * Klemme mit Spindel für Rohre 13 bis 55 mm: feste Backe hinten, die über das Rohr greift, vorn eine geführte Gegenbacke.
 * Unten die Sechskantaufnahme für den 16-mm-Zapfen mit Sicherungsstift. Gezeichnet auf 50 mm gespannt
 */
export function superClamp(S, { w = 38, seat = -72, m = 'klemme_guss' } = {}) {
  const X = w / 2, y0 = -1;
  S.extrude(m, 'x', [...arc(TUBE, 66, 158), [-21.5, -13.5, 2], [-15, -30, 5], [44, -30, 2], [45, -15, 3], [46, 15, 5], [57, 15, 5], [60, -12, 4], [60, -44, 8], [44, -56, 8], [18, -58, 3], [-20, -58, 5], [-36, -46, 12], [-40, -22, 12], [-39, 8, 8], ...arc(38, 158, 74)], -X, X, { e: 2.6 });
  for (const k of [-1, 1]) S.extrude('dunkel', 'x', [[-10, -36, 3], [38, -36, 3], [38, -50, 4], [-8, -52, 5]], k * X - .25, k * X + .25);   // vertiefte Flanken
  // Gegenbacke mit V, läuft auf dem Boden der Klemme
  S.extrude(m, 'x', [[22, -29.6, 1], [38, -29.6, 1], [39, -12, 4], [39, 12, 5], [30, 20, 4], [20.5, 17, 1.5], [26, 0, 2], [20.5, -17, 1.5]], -X + 2, X - 2, { e: 1.6 });
  for (let i = -3; i <= 3; i++) if (i) S.box('dunkel', -X + 3, i * 4.3 - .5, 25.4 - Math.abs(i * 4.3) * .33, X - 3, i * 4.3 + .5, 25.9 - Math.abs(i * 4.3) * .33);
  // Spindel mit Knebelhebel
  S.disc('stahl', 'z', [0, y0], 8, 39, 42, 20, .6); thread(S, 'z', [0, y0], 42, 88, 6.5); S.lathe(m, 'z', [0, y0], [[13, 59.5], [13, 62], [10, 64], [6, 64]], 24);
  S.extrude(m, 'z', [...arc(12, 60, 300).map(([a, b]) => [a, b + y0]), [30, y0 - 6.5, 12], [66, y0 - 8, 7], [66, y0 + 8, 7], [30, y0 + 6.5, 12]], 84, 95, { e: 3.5 }); S.disc('stahl', 'z', [0, y0], 5, 94, 96.5, 16, 1);
  // Aufnahme: Sechskant außen, Bohrung 16 mm, seitlich der Federstift und die Feststellschraube
  const h = Array.from({ length: 6 }, (_, i) => [17.5 * Math.cos((i * 60 + 30) * RAD), 17.5 * Math.sin((i * 60 + 30) * RAD), 2]), bore = Array.from({ length: 24 }, (_, i) => [8.2 * Math.cos(i * 15 * RAD), 8.2 * Math.sin(i * 15 * RAD)]);
  S.extrude(m, 'y', h, seat, -56, { e: [1.5, 0], holes: [bore] }); S.disc('dunkel', 'y', [0, 0], 8.3, -57.5, -58.5, 20);
  S.disc('stahl', 'z', [0, -65], 3.6, 14, 23, 14); S.disc(m, 'z', [0, -65], 8, 23, 33, 20, 2); for (let i = 0; i < 8; i++) S.disc(m, 'z', [8 * Math.cos(i * 45 * RAD), -65 + 8 * Math.sin(i * 45 * RAD)], 1.6, 24, 32, 8, 1);
  S.disc('stahl', 'x', [0, -65], 2.6, 14, 21, 12); S.disc('stahl', 'x', [0, -65], 5.5, 21, 24, 16, .8); return S;
}

/** Zwei Half Coupler Rücken an Rücken auf einem Drehbolzen. a, b: Klammern aus dem Artikel, b liegt `gap` über a und greift ein Rohr quer dazu */
export function swivel(M, gap, m, [width, height]) {
  const back = -gap / 2 + .8, A = new Clamped(M, { turn: ([x, y, z]) => [z, -y, x] }), B = new Clamped(M, { at: [0, gap, 0] });
  for (const S of [A, B]) halfCoupler(S, { seat: back, m, top: (height - gap) / 2, wide: (width - 98.5) / 2 });
  const S = new Clamped(M); S.disc('stahl', 'y', [0, 0], 16, gap / 2 - 1.4, gap / 2 + 1.4, 28); S.disc('stahl', 'y', [0, 0], 7, gap / 2 - 12, gap / 2 + 12, 16); return M;
}
