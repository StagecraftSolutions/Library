// Lautsprecher und ihre Halterungen. Eigene, vereinfachte Formen nach den Hauptmaßen, keine Herstellerdateien und keine Logos.
// Maße in mm, x nach rechts, y nach oben, z nach vorn (Abstrahlrichtung). Ursprung siehe docs/lautsprecher.md.
const swap = ([a, b, c], along) => along === 'y' ? [a, c, b] : along === 'x' ? [c, b, a] : [a, b, c];
// Körper mit Grundriss poly, ausgezogen von t0 bis t1. along y: Punkte [x, z], along x: Punkte [z, y], along z: Punkte [x, y]
function prism(M, m, along, poly, t0, t1) {
  const P = (i, t) => swap([...poly[i % poly.length], t], along);
  for (let i = 0; i < poly.length; i++) M.quad(m, P(i, t0), P(i + 1, t0), P(i + 1, t1), P(i, t1));
  for (const t of [t0, t1]) for (let i = 1; i < poly.length - 1; i++) M.tri(m, P(0, t), P(i, t), P(i + 1, t));
}
// Topteil mit trapezförmigem Grundriss: vorn w, hinten back breit, m10 = Lage des Gewindes ab Mitte, disc = Radius der Rastplatte
function top(a, M, { back, cap, m10, disc, side, rear, slots }) {
  const { w, h, d } = a.dimensions, D = d / 2, half = (z, o = 0) => back / 2 + (w - back) / 2 * (z + D) / d - o, trap = (z0, z1, o = 0) => [[-half(z0, o), z0], [half(z0, o), z0], [half(z1, o), z1], [-half(z1, o), z1]];
  prism(M, 'black', 'y', trap(-D, D), .6, cap); prism(M, 'black', 'y', trap(-D, D), h - cap, h - .6);
  prism(M, 'black', 'y', trap(-D + 9, D - 14, 1.5), cap, h - cap);
  prism(M, 'hole', 'y', trap(D - 14, D - 3, 1), cap + 1, h - cap - 1);   // Frontgitter
  for (const [y0, y1] of [[cap, rear], [h - rear, h - cap]]) prism(M, 'black', 'y', trap(-D, -D + 10, 8), y0, y1);
  M.box('hole', -back / 2 + 9, rear + 4, -D + 7, back / 2 - 9, h - rear - 4, -D + 9.5);   // Verstärkerplatte
  for (const x of [-back * .2, back * .2]) { for (const y of [h - rear - 34, h - rear - 60]) M.cyl('aluDark', 'z', [x, y], -D + 5, -D + 7.5, 10, { n: 18 }); M.cyl('aluDark', 'z', [x, rear + 34], -D + 5, -D + 7.5, 11, { n: 18 }); }
  for (const [y0, y1] of [[0, .7], [h - .7, h]]) { M.cyl('hole', 'y', [0, m10], y0 + .1, y1 - .1, disc, { n: 36 }); M.cyl('steel', 'y', [0, m10], y0, y1, 6, { n: 18 }); }
  for (const s of [-1, 1]) for (const y of [side, h - side]) {
    const x = half(0, 1.5); M.cyl('steel', 'x', [y, 0], Math.min(s * (x - 4), s * (x + .8)), Math.max(s * (x - 4), s * (x + .8)), 7, { n: 18 });
    for (const [z0, z1] of slots) { const y0 = y < h / 2 ? y + 14 : y - 32, Q = (z, yy) => [s * (half(z, 1.5) + .4), yy, z]; M.quad('hole', Q(z0, y0), Q(z1, y0), Q(z1, y0 + 18), Q(z0, y0 + 18)); }
  }
  return M;
}
function l208(a, M) {
  const { w, h, d } = a.dimensions, X = w / 2, H = h / 2, D = d / 2, Y = z => 88 + 30 * (z + D) / (d - 20);
  const body = (z0, z1, x0, x1, m = 'black') => prism(M, m, 'x', [[z0, -Y(z0)], [z1, -Y(z1)], [z1, Y(z1)], [z0, Y(z0)]], x0, x1);
  body(-134, D - 14, -X + 8, X - 8);
  for (const s of [-1, 1]) {   // Kammern neben der Verstärkerplatte, zur Mitte hin schräg
    const o = [[s * (X - 8), -D], [s * 134, -D], [s * 79, -134], [s * (X - 8), -134]], P = (i, t) => [o[i][0], t * Y(o[i][1]), o[i][1]];
    for (let i = 0; i < 4; i++) M.quad('black', P(i, -1), P((i + 1) % 4, -1), P((i + 1) % 4, 1), P(i, 1));
    for (const t of [-1, 1]) M.quad('black', P(0, t), P(1, t), P(2, t), P(3, t));
    body(-D + 4, D - 24, s < 0 ? -X + 1 : X - 8, s < 0 ? -X + 8 : X - 1);   // Seitenteile mit Griff und Rigging
    M.box('hole', s < 0 ? -X : X - .6, -58, -D + 24, s < 0 ? -X + .6 : X, 58, -D + 62);
    for (const t of [-1, 1]) { M.box('black', s < 0 ? -X : X - 26, t < 0 ? -H : H - 34, D - 60, s < 0 ? -X + 26 : X, t < 0 ? -H + 34 : H, D - 16); M.cyl('steel', 'x', [t * (H - 15), D - 35], s < 0 ? -X : X - 34, s < 0 ? -X + 34 : X, 6, { n: 16 }); }
  }
  M.box('hole', -78, -72, -136, 78, 72, -133.5); for (const x of [-50, 50]) for (const y of [-40, 40]) M.cyl('aluDark', 'z', [x, y], -139, -135, 11, { n: 18 });
  for (const x of [-9, 9]) M.box('steel', x - 2.5, -H, -188, x + 2.5, H, -140);   // hinterer Rigging-Strang für die Winkel
  for (let i = 0; i < 6; i++) for (const k of [0, 1]) M.cyl('hole', 'x', [Y(-160) - 22 - i * 19 - k * 9, -178 + k * 23], -11.7, 11.7, 5, { n: 12 });
  M.box('black', -X + 4, -H + 6, D - 16, X - 4, H - 6, D - 12); M.box('hole', -X + 7, -H + 9, D - 12, X - 7, H - 9, D);   // Frontgitter
  return M;
}
function s118(a, M) {
  const { w, h, d } = a.dimensions, X = w / 2, D = d / 2, n = 34;
  M.box('black', -X + 1, n, -D + 12, X - 1, h - n, D - 16); M.box('black', -X + n, 2, -D + 12, X - n, h - 2, D - 16);
  for (const x of [-X, X - n]) for (const y of [0, h - n]) for (const z of [-D + 12, D - 60]) M.box('black', x + 2, y, z, x + n - 2, y + n, z + 44);
  M.box('hole', -X + 3, n, D - 16, X - 3, h - n, D); M.box('hole', -X + n, 5, D - 16, X - n, h - 5, D);   // Frontgitter
  M.box('hole', -190, 90, -D + 2, 190, h - 90, -D + 12); for (const x of [-120, -60, 60, 120]) M.cyl('aluDark', 'z', [x, h - 150], -D, -D + 2, 12, { n: 18 });
  for (const s of [-1, 1]) for (const z of [-150, 150]) { const x = s < 0 ? -X : X - .8; M.box('hole', x, 150, z - 78, x + .8, 270, z + 78); M.box('hole', x, 305, z - 70, x + .8, 385, z + 70); }   // je zwei Griffe
  return M;
}

// ---------- Halterungen ----------
// SA-VIOX205: Hülse für Stativrohr 35 mm, y 0 = Rohrende. Schraube M10 auf dem um 10° geneigten Arm
function sa205(a, M) {
  const w = 10 * Math.PI / 180, c = Math.cos(w), s = Math.sin(w), z0 = 64.4, L = 52.6 / c, A = (u, v) => [z0 + u * c - (5 - v) * s, 5 - u * s - (5 - v) * c], X = 27;
  M.cyl('black', 'y', [0, 0], -100, 0, 20, { ri: 17.7, n: 32 }); M.box('black', -X, 0, -25, X, 5, z0);
  prism(M, 'black', 'x', [A(0, 5), A(L, 5), A(L, 0), A(0, 0)], -X, X);
  const P = v => { const q = A(22.8, v); return [0, q[1], q[0]]; };
  M.rod('steel', P(-4), P(15), 5); M.rod('black', P(-26), P(-6), 9); M.rod('black', P(-37), P(-26), 20, 6);
  M.cyl('steel', 'z', [0, -85], -30, -19, 6, { n: 6 }); M.cyl('steel', 'z', [0, -85], -38, -28, 3); M.cyl('black', 'z', [0, -85], -45, -34, 7); M.box('black', -14, -88, -45, 14, -82, -36);
  return M;
}
// VB-2X6: äußerer Bügel fest, innerer Bügel schwenkt um die Rosetten. Gezeichnet mit der Aufnahme unten, up = -1 stellt alles auf den Kopf
function bracket(M, up, y0, motion) {
  const Y = v => y0 + up * v, box = (m, x0, v0, z0, x1, v1, z1) => M.box(m, x0, Math.min(Y(v0), Y(v1)), z0, x1, Math.max(Y(v0), Y(v1)), z1), pivot = 374, W = 125.5;
  box('black', -W, 0, -30, W, 4, 30);
  for (const s of [-1, 1]) {
    const x = (p, q) => s < 0 ? [-q, -p] : [p, q], [o0, o1] = x(W - 4, W);
    box('black', o0, 4, -30, o1, pivot, 30); M.cyl('black', 'x', [Y(pivot), 0], o0, o1, 30, { n: 32 });
    M.cyl('steel', 'x', [Y(pivot), 0], ...x(107.5, 121.5), 24, { n: 28 }); M.cyl('black', 'x', [Y(pivot), 0], ...x(W, 143), 9); M.cyl('black', 'x', [Y(pivot), 0], ...x(142, 152.8), 22, { n: 3 });
  }
  M.cyl('steel', 'y', [0, 0], Math.min(Y(4), Y(14)), Math.max(Y(4), Y(14)), 10, { n: 6 });
  M.part(motion.id);
  box('black', -107.5, 46, -19, 107.5, 50, 41);
  for (const s of [-1, 1]) {
    const [i0, i1] = s < 0 ? [-107.5, -104.5] : [104.5, 107.5]; M.cyl('black', 'x', [Y(pivot), 0], i0, i1, 30, { n: 32 });
    const P = (x, v, z) => [x, Y(v), z], q = [[50, -19], [50, 41], [pivot, 30], [pivot, -30]];
    for (let k = 0; k < 4; k++) { const [v, z] = q[k], [v2, z2] = q[(k + 1) % 4]; M.quad('black', P(i0, v, z), P(i0, v2, z2), P(i1, v2, z2), P(i1, v, z)); } for (const x of [i0, i1]) M.quad('black', ...q.map(([v, z]) => P(x, v, z)));
  }
  M.cyl('steel', 'y', [0, 11], Math.min(Y(34), Y(64)), Math.max(Y(34), Y(64)), 5); M.cyl('black', 'y', [0, 11], Math.min(Y(32), Y(46)), Math.max(Y(32), Y(46)), 9); M.cyl('black', 'y', [0, 11], Math.min(Y(21), Y(32)), Math.max(Y(21), Y(32)), 20, { n: 3 });
}
function vb(a, M) {   // y 0 = Ende des Stativrohrs
  M.cyl('black', 'y', [0, 0], -80, 0, 20, { ri: 17.7, n: 32 }); M.cyl('black', 'y', [0, 0], 0, 2, 18.5);
  M.cyl('steel', 'z', [0, -50], 19, 34, 5); M.cyl('steel', 'z', [0, -50], 20, 27, 7, { n: 6 }); M.cyl('black', 'z', [0, -50], 34, 49.5, 7); M.box('black', -13, -53, 38, 13, -47, 49);
  bracket(M, 1, 2, a.motion[0]); return M;
}
function vbHung(a, M) {   // Ursprung = Mitte des Traversenrohrs
  M.cyl('black', 'x', [0, 0], -22, 22, 33, { ri: 25.5, n: 32 }); M.box('black', -22, -45, -15, 22, -30, 15); M.box('black', -12, -14, 32, 12, 14, 48); M.cyl('steel', 'y', [0, 40], -44, 22, 5); M.cyl('steel', 'y', [0, 40], -44, -38, 9, { n: 6 });
  bracket(M, -1, -45, a.motion[0]); return M;
}
// DRK-208: y 0 = Oberkante des obersten Lautsprechers, x 0 / z 0 = seine Mitte
export const DRK = { front: 160, holes: Array.from({ length: 26 }, (_, i) => 125 - i * 22), y: 48 };
function drk(a, M) {
  const { front: F, holes, y: h } = DRK;
  M.box('black', -256, 1.5, F - 10.5, 256, 71.5, F + 10.5);
  for (const s of [-1, 1]) {
    const x = (p, q) => s < 0 ? [-q, -p] : [p, q], [b0, b1] = x(255.5, 275.5); M.box('black', b0, 0, F - 25, b1, 73, F + 25);
    M.cyl('steel', 'x', [15, F], ...x(275.5, 294), 6); M.cyl('steel', 'x', [15, F], ...x(290, 302), 11);
    for (const z of [F - 10.6, F + 10.5]) M.cyl('hole', 'z', [s * 219, h], z, z + .1, 7.5, { n: 16 });
    const [p0, p1] = x(2.5, 9.5); M.box('black', p0, 1.5, F + 25 - 646, p1, 71.5, F - 10);   // Ausleger: zwei Bleche mit Schlitz
    for (const z of holes) M.cyl('hole', 'x', [h, z], ...x(9.5, 9.6), 7.5, { n: 16 });
  }
  M.box('black', -2.5, 1.5, F + 25 - 646, 2.5, 71.5, F - 415); M.box('black', -2.5, 1.5, F - 325, 2.5, 71.5, F - 10);
  M.cyl('steel', 'x', [17, F - 401], -14, 26, 6); M.cyl('steel', 'x', [17, F - 401], 20, 38, 10);
  return M;
}
export const AUDIO = {
  dbtechnologies_vio_x205: (a, M) => top(a, M, { back: 111, cap: 12, m10: 1, disc: 54, side: 26, rear: 43, slots: [] }),
  dbtechnologies_vio_x206: (a, M) => top(a, M, { back: 145, cap: 18, m10: 9, disc: 38, side: 36, rear: 88, slots: [[-103, -22], [27, 107]] }),
  dbtechnologies_vio_l208: l208, dbtechnologies_vio_s118r: s118,
  dbtechnologies_sa_viox205: sa205, dbtechnologies_vb_2x6: vb, dbtechnologies_vb_2x6_haengend: vbHung, dbtechnologies_drk_208: drk,
};
