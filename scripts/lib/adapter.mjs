// Adapter, Zapfen, Haken, Schellen und Distanzstangen. Eigene, vereinfachte Formen nach den Hauptmaßen, keine Herstellerdateien und keine Logos.
// Maße in mm, y nach oben. Ursprung: docs/verbindungspunkte.md
const screw = (M, x, z, y0, y1, r) => { M.cyl('steel', 'y', [x, z], y0, y1, r); for (let y = y0 + 1.5; y < y1 - 1; y += 3) M.cyl('zinc', 'y', [x, z], y, y + 1, r + .15, { n: 18 }); };
// Zapfen mit Ringnut von a nach b (b = freies Ende)
const spigot = (M, a, b, r, m = 'steel') => {
  const d = Math.sign(b - a), n0 = a + d * Math.min(18, Math.abs(b - a) * .35), n1 = n0 + d * (r > 10 ? 12 : 6), tip = b - d * 2, c = (p, q, ...o) => M.cyl(m, 'y', [0, 0], Math.min(p, q), Math.max(p, q), ...o);
  c(a, n0, r); c(n0, n1, r - (r > 10 ? 2 : 1.4)); c(n1, tip, r); if (d > 0) M.cyl(m, 'y', [0, 0], tip, b, r, { r2: r - 2 }); else M.cyl(m, 'y', [0, 0], b, tip, r - 2, { r2: r });
};
const knob = (M, y, r, m = 'black') => { M.rod('steel', [0, y, r - 2], [0, y, r + 16], 4); M.rod(m, [0, y, r + 14], [0, y, r + 28], 11, 8); };
// Hülse für Rohr 35 mm: y 0 = Rohrende, der Boden reicht bis top
const sleeve = (M, low, top, m = 'black') => { M.cyl(m, 'y', [0, 0], low, 0, 21, { ri: 17.7, n: 36 }); M.cyl(m, 'y', [0, 0], 0, top, 21, { n: 36 }); knob(M, low + 24, 21); };
// Einfache C-Klammer am Schwenkbügel: Ursprung = Rohrmitte, Rohr entlang x, Auflage bei -45
export const cHook = M => {
  M.cyl('black', 'x', [0, 0], -22, 22, 33, { ri: 25.5, n: 32 }); M.box('black', -22, -45, -15, 22, -30, 15); M.box('black', -12, -14, 32, 12, 14, 48);
  M.cyl('steel', 'y', [0, 40], -44, 22, 5); M.cyl('steel', 'y', [0, 40], -44, -38, 9, { n: 6 });
};
// Körper entlang x: Umriss aus Vierecken zwischen zwei Linienzügen [z, y] gleicher Länge
const band = (M, m, A, B, X) => {
  const P = (x, [z, y]) => [x, y, z], n = A.length;
  for (let i = 0; i < n - 1; i++) { for (const x of [-X, X]) M.quad(m, P(x, A[i]), P(x, A[i + 1]), P(x, B[i + 1]), P(x, B[i])); for (const L of [A, B]) M.quad(m, P(-X, L[i]), P(X, L[i]), P(X, L[i + 1]), P(-X, L[i + 1])); }
  for (const i of [0, n - 1]) M.quad(m, P(-X, A[i]), P(X, A[i]), P(X, B[i]), P(-X, B[i]));
};
const arc = (r, a, b, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const w = (a + (b - a) * i / n) * Math.PI / 180; return [r * Math.cos(w), r * Math.sin(w)]; });
const wing = (M, y, s, m = 'steel') => { M.cyl(m, 'y', [0, 44], y, y + 12 * s, 9 * s); M.box(m, -26 * s, y + 3, 44 - 3.5 * s, 26 * s, y + 16 * s, 44 + 3.5 * s); };
// Selflock-Haken: Rücken hinten (-z), Bügel von oben über das Rohr, Klappe unter dem Rohr, Verschluss vorn, Auflage bei y
const selflock = (M, { w = 30, y, top, s = 1 }) => {
  const X = w / 2; band(M, 'black', arc(25.5, 60, 180), arc(37, 60, 180), X); M.box('black', -X, 19, 16, X, 29, 56);
  band(M, 'black', [[-25.5, 0], [-25.5, y + 14], [-12, y + 11]], [[-37, 0], [-37, y + 8], [-20, y]], X); M.box('black', -X, y, -21, X, y + 11, 26); M.box('black', -X, y + 10, 17, X, y + 20, 26);
  band(M, 'black', arc(25.5, 215, 325), arc(33, 215, 325), X - 7); M.cyl('black', 'x', [-20, 44], -X + 6, X - 6, 9); M.cyl('steel', 'x', [-20, -31], -X - 1, X + 1, 4.5); M.cyl('steel', 'x', [-20, 44], -X, X, 4);
  M.cyl('steel', 'y', [0, 44], -20, top, 6 * s); wing(M, 30, s, 'black');
};
// Halbschelle mit Klappbügel, Auflage bei y
const coupler = (M, { w = 50, y = -40.5, top = 55.5, lever } = {}) => {
  const X = w / 2; band(M, 'black', arc(25.3, 190, 350), arc(33, 190, 350), X); band(M, 'black', arc(25.3, 25, 180), arc(34, 25, 180), X); M.box('black', -X, y, -26, X, -29, 26); M.box('black', -X, 14, 28, X, 23, 63);
  for (const z of [-36, 38]) { M.cyl('black', 'x', [-10, z], -X, X, 9); M.cyl('steel', 'x', [-10, z], -X - .4, X + .4, 4.5); }
  M.cyl('steel', 'y', [0, 44], -10, top, 6); if (lever) { M.cyl('steel', 'y', [0, 44], 23, 34, 9); M.rod('steel', [0, 34, 44], [0, 30, 88], 7); M.ball('black', [0, 29, 92], 9, 12); } else wing(M, 24, .9);
};
const ring = (M, y, ri, d, m = 'steel') => { const R = ri + d, n = 24, at = i => [R * Math.cos(i / n * 2 * Math.PI), y + R * Math.sin(i / n * 2 * Math.PI), 0]; for (let i = 0; i < n; i++) M.rod(m, at(i), at(i + 1), d, 10); };
const rod = ({ bolt = 30, tube = 35 } = {}) => (a, M) => {   // Distanzstange: y 0 = Auflage am Gewinde M20
  const H = a.specs.minHeight, run = a.motion?.[0]; screw(M, 0, 0, -bolt, 0, 10); M.cyl('steel', 'y', [0, 0], 0, 6, 19, { n: 6 });
  if (!run) { M.cyl('black', 'y', [0, 0], 6, H, tube / 2, { n: 36 }); M.cyl('black', 'y', [0, 0], 6, 40, tube / 2 + 3, { n: 36 }); return M; }
  const top = H - 230; M.cyl('black', 'y', [0, 0], 6, top, 20, { ri: 17.8, n: 36 }); M.cyl('black', 'y', [0, 0], top - 66, top + 5, 26); M.rod('black', [0, top - 30, 20], [0, top - 30, 62], 6); M.rod('black', [-22, top - 30, 62], [22, top - 30, 62], 7); M.rod('steel', [20, top - 30, 0], [44, top - 30, 0], 5); M.ball('black', [48, top - 30, 0], 9, 12);
  M.part('hoehe'); M.cyl('black', 'y', [0, 0], 30, H, tube / 2, { n: 36 }); return M;
};
const mini = (thread, long) => (a, M) => { spigot(M, 0, -42, 8); M.cyl('steel', 'y', [0, 0], 0, 8, 12, { n: 6 }); screw(M, 0, 0, 8, 8 + long, thread / 2); return M; };
const double = (a, M) => { spigot(M, 0, -30, 8, 'zinc'); M.cyl('zinc', 'y', [0, 0], 0, 8, 10.5, { n: 6 }); spigot(M, 8, 38, 8, 'zinc'); for (const [y, r] of [[-30, 3.2], [38, 4.7]]) M.cyl('hole', 'y', [0, 0], y - .05, y + .05, r); return M; };
const base = (a, M) => { const R = a.dimensions.w / 2, h = a.dimensions.h; M.cyl('black', 'y', [0, 0], 0, 4, R - 4, { n: 64 }); M.cyl('black', 'y', [0, 0], 4, h * .6, R, { n: 64 }); M.cyl('black', 'y', [0, 0], h * .6, h, R, { r2: R - 12, n: 64 }); M.cyl('steel', 'y', [0, 0], h - .05, h, 17); M.cyl('hole', 'y', [0, 0], h - .1, h + .05, 10); return M; };

// Geschweifter Schäkel: Ursprung = Auflage im Bügel, der Bolzen liegt unten, Last auf seiner Oberseite bei -F. Buchstaben wie im Maßblatt
const shackle = ([A, B, C, D, E, F, G, I]) => (a, M) => {
  const r = A / 2, R = G / 2 + r, x1 = (E + D) / 2, y1 = -F - B / 2, n = 14, p = Array.from({ length: n + 1 }, (_, i) => { const w = (-25 + i / n * 230) * Math.PI / 180; return [R * Math.cos(w), -G / 2 + R * Math.sin(w), 0]; });
  for (let i = 0; i < n; i++) M.rod('zinc', p[i], p[i + 1], r, 16); for (const q of p) M.ball('zinc', q, r, 12); M.rod('zinc', p[0], [x1, y1 + C * .3, 0], r, 16); M.rod('zinc', p[n], [-x1, y1 + C * .3, 0], r, 16);
  for (const s of [-1, 1]) M.cyl('zinc', 'x', [y1, 0], s * x1 - D / 2, s * x1 + D / 2, C / 2 + .1, { n: 32 });
  const x0 = -E / 2 - D - 2; M.cyl('steel', 'x', [y1, 0], x0, x0 + I - B, B / 2, { n: 24 }); M.box('steel', x0 + I - B, y1 - B * .8, -B * .25, x0 + I, y1 + B * .8, B * .25); return M;
};

// Langer gerader Schäkel als Lastbügel des DRK-208: Ursprung = Auflage innen im Bogen, Lochmitte bei -59. Auch im Flugrahmen verwendet
export const LOADBOW = { h: 59 };
export const loadBow = (M, y0 = 0, z = 0) => {
  const r = 6, X = 18.5, yc = y0 - (X - r), yb = y0 - LOADBOW.h, p = Array.from({ length: 13 }, (_, i) => [X * Math.cos(i * 15 * Math.PI / 180), yc + X * Math.sin(i * 15 * Math.PI / 180), z]);
  for (let i = 0; i < 12; i++) M.rod('zinc', p[i], p[i + 1], r, 16); for (const q of p) M.ball('zinc', q, r, 12);
  for (const s of [-1, 1]) { M.rod('zinc', [s * X, yc, z], [s * X, yb + 10, z], r, 16); M.cyl('zinc', 'x', [yb, z], s * X - r, s * X + r, 13.5, { n: 32 }); }
  M.cyl('steel', 'x', [yb, z], -X - r - 2, X + r + 6, 7, { n: 24 }); M.cyl('steel', 'x', [yb, z], X + r, X + r + 6, 11, { n: 6 });
};
// Ovaler Ring in der x-y-Ebene: Ursprung = Auflage oben innen, die Last hängt unten innen
const oval = (d, L, W, m) => (a, M) => {
  const r = d / 2, R = W / 2 + r, s = L / 2 - W / 2, c = -L / 2, n = 12, p = [];
  for (const [t, a0] of [[1, 0], [-1, 180]]) for (let i = 0; i <= n; i++) { const w = (a0 + i * 180 / n) * Math.PI / 180; p.push([R * Math.cos(w), c + t * s + R * Math.sin(w), 0]); }
  p.forEach((q, i) => { M.rod(m, q, p[(i + 1) % p.length], r, 16); M.ball(m, q, r, 12); }); return M;
};

export const ADAPTER = {
  dbtechnologies_drk_208_lastbuegel: (a, M) => { loadBow(M); return M; }, stairville_o_ring_a16: oval(16, 110, 60, 'black'),
  greenpin_g4161_1000: shackle([10, 11, 23, 10, 17, 37, 26, 54]), greenpin_g4161_2000: shackle([13.5, 16, 34, 13, 22, 51, 32, 73]), greenpin_g4161_3250: shackle([16, 19, 40, 16, 27, 64, 43, 89]),
  adamhall_sls36tv28: (a, M) => { spigot(M, 0, -80, 14, 'zinc'); M.cyl('zinc', 'y', [0, 0], 0, 10, 22.5, { n: 40 }); M.cyl('zinc', 'y', [0, 0], 10, 107, 17.5, { n: 36 }); M.cyl('zinc', 'y', [0, 0], 107, 110, 17.5, { r2: 15, n: 36 }); return M; },
  gravity_sf36m10m: (a, M) => { sleeve(M, -72, 10); screw(M, 0, 0, 10, 28, 5); return M; },
  gravity_sf3616m: (a, M) => { sleeve(M, -84, 14); spigot(M, 14, 56, 8); return M; },
  gravity_sf36t28f: (a, M) => { M.cyl('black', 'y', [0, 0], -62, 0, 21, { ri: 17.7, n: 36 }); M.cyl('black', 'y', [0, 0], 0, 4, 21, { n: 36 }); M.cyl('black', 'y', [0, 0], 4, 38, 21, { ri: 14.4, n: 36 }); knob(M, -38, 21); knob(M, 21, 21); return M; },
  dbtechnologies_m12_35: (a, M) => { sleeve(M, -80, 8); screw(M, 0, 0, 8, 28, 6); return M; },
  adamhall_slstv28m10: (a, M) => { spigot(M, 15, -100, 14, 'zinc'); M.cyl('hole', 'y', [0, 0], 14.95, 15, 5); return M; },
  globaltruss_472: (a, M) => { spigot(M, 15, -95, 14, 'zinc'); M.cyl('steel', 'y', [0, 0], 15, 17.5, 12); screw(M, 0, 0, 17.5, 37.5, 5); return M; },
  spigot_16_m10: mini(10, 20), spigot_16_m12: mini(12, 25), manfrotto_013: double, spigot_16_16: double,
  manfrotto_035: (a, M) => {   // Rohr entlang x im Ursprung, oben die feste Backe, vorn die Spindel mit Knebel
    M.box('black', -19, -58, -40, 19, -28, 22); M.box('black', -19, -30, -40, 19, 34, -26); M.box('black', -19, 25.5, -40, 19, 36, 14); M.box('black', -15, -20, 26, 15, 18, 36);
    M.rod('steel', [0, -1, 36], [0, -1, 78], 6); M.rod('steel', [-34, -1, 74], [34, -1, 74], 4.5); for (const s of [-1, 1]) M.ball('black', [s * 34, -1, 74], 7, 12); M.box('black', -10, -40, 20, 10, -18, 34);
    M.cyl('black', 'y', [0, 0], -72, -58, 15, { ri: 8.3, n: 6 }); M.rod('steel', [0, -65, 13], [0, -65, 24], 4); M.rod('black', [0, -65, 24], [0, -65, 34], 8, 8); return M;
  },
  globaltruss_5030_b: (a, M) => { selflock(M, { y: -81, top: 60 }); screw(M, 0, 0, -100, -81, 5); return M; },
  globaltruss_812_b: (a, M) => { selflock(M, { y: -62, top: 52, s: .7 }); screw(M, 0, 0, -81, -62, 5); return M; },
  quick_trigger_clamp: (a, M) => { coupler(M, { top: 34, lever: true }); screw(M, 0, 0, -65.5, -40.5, 5); return M; },
  globaltruss_5034_b: (a, M) => { coupler(M, { top: 52.5 }); M.cyl('steel', 'y', [0, 0], -55, -40.5, 20); M.cyl('steel', 'y', [0, 0], -81.5, -55, 13, { r2: 20 }); M.rod('steel', [-28, -64, 0], [28, -64, 0], 5.5); return M; },
  globaltruss_5033_b: (a, M) => { coupler(M); M.cyl('steel', 'y', [0, 0], -48, -40.5, 11); ring(M, -65.5, 12, 4); return M; },
  halbschelle_tv28: (a, M) => { coupler(M); M.cyl('steel', 'y', [0, 0], -46, -40.5, 20); spigot(M, -46, -131, 14); return M; },
  ringoese_m12: (a, M) => { ring(M, -26, 15, 5.75); M.cyl('zinc', 'y', [0, 0], -7, 0, 15); screw(M, 0, 0, 0, 40, 6); M.cyl('zinc', 'y', [0, 0], 14, 16.5, 12); M.cyl('zinc', 'y', [0, 0], 16.5, 26.5, 10.5, { n: 6 }); return M; },
  km_19683: (a, M) => { const h = a.dimensions.h; screw(M, 0, 0, -20, 0, 10); M.cyl('zinc', 'y', [0, 0], 0, h - 22, 17.5, { n: 36 }); M.cyl('zinc', 'y', [0, 0], h - 22, h - 20, 17.5, { r2: 16, n: 36 }); return M; },
  km_21334: rod(), km_21337: rod(), km_26736: rod(), km_26700: base,
};
