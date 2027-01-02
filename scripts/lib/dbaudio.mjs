// KSL-System und Subwoofer von d&b audiotechnik, selbst gezeichnet: Hauptmaße und Lage der Teile aus den Maßzeichnungen in den Handbüchern abgemessen,
// Farben nach Produktfotos. Keine Herstellerdateien, keine Logos. Maße in mm, x nach rechts, y nach oben, z nach vorn. Ursprung siehe docs/lautsprecher.md.
import { start, mirror, grille, screw, back, countersunk, thread } from './speakers.mjs';

const pair = s => (p, q) => s > 0 ? [p, q] : [-q, -p];   // Spanne auf der rechten (s = 1) oder linken Seite
// Lochblech auf einer Seitenwand bei x = s·X. span(z) → [unten, oben] oder null
function sideGrille(S, s, X, z0, z1, span, p) {
  const c = p * .866, n = Math.floor((z1 - z0) / c);
  for (let k = 0; k < n; k++) {
    const a = z0 + k * c, b = a + c, l = span((a + b) / 2); if (!l) continue;
    const m = Math.floor((l[1] - l[0]) / p), y = (l[0] + l[1] - m * p) / 2 + (k % 2 ? p / 2 : 0), e = y + (m - k % 2) * p;
    S.quad('gitter', [[s * X, y, a], [s * X, y, b], [s * X, e, b], [s * X, e, a]], [s, 0, 0], [[0, m], [1, m], [1, 0], [0, 0]]);
  }
}
// Griffschale in der Seitenwand: Rahmen, dunkle Mulde, Steg. bar 'z' liegt waagerecht, 'y' senkrecht
function grip(S, s, X, [z0, y0, z1, y1], bar, at) {
  const P = pair(s), [a, b] = P(X - 2, X), [u, v] = P(X - 1.6, X - .4), box = (m, za, ya, zb, yb, t0, t1, e = 0) => { const [i, j] = P(t0, t1); S.box(m, i, ya, za, j, yb, zb, e); };
  S.extrude('kunststoff', 'x', [[z0, y0, 7], [z1, y0, 7], [z1, y1, 7], [z0, y1, 7]], a, b, { holes: [[[z0 + 12, y0 + 12, 12], [z1 - 12, y0 + 12, 12], [z1 - 12, y1 - 12, 12], [z0 + 12, y1 - 12, 12]]] });
  box('dunkel', z0 + 10, y0 + 10, z1 - 10, y1 - 10, X - 1.9, X - 1.6);
  if (bar === 'z') box('griffschale', z0 + 4, at - 14, z1 - 4, at + 14, X - 1.5, X - .3, .5); else box('griffschale', at - 14, y0 + 4, at + 14, y1 - 4, X - 1.5, X - .3, .5);
  for (const z of [z0 + 8, z1 - 8]) for (const y of [y0 + 8, y1 - 8]) screw(S, 'x', [z, y], s * (X - .9), s, 3.2);
}
// Lautsprecherbuchse NLT4, von hinten gesehen
function nlt4(B, rx, y) { B.D('schwarzstahl', rx, y, 15.5, 1, 32); B.ring('schwarzstahl', rx, y, 14, 11, 3.4); B.D('dunkel', rx, y, 11.1, 1.1); B.ring('kunststoff', rx, y, 7.4, 4.6, 2.8); B.screws([[rx - 12, y + 13.5], [rx + 12, y + 13.5], [rx - 12, y - 13.5], [rx + 12, y - 13.5]], 2); }
// Lenkrolle hinten am Gehäuse: Platte bei z, Rad reicht bis end
function wheel(S, x, y, z, end, r) {
  S.box('schwarzstahl', x - 46, y - 40, z - 5, x + 46, y + 40, z, 1); for (const a of [-36, 36]) for (const b of [-30, 30]) screw(S, 'z', [x + a, y + b], z - 5.4, -1, 5);
  for (const k of [-1, 1]) S.box('schwarzstahl', k > 0 ? x + 19 : x - 23, y - 24, end + r - 12, k > 0 ? x + 23 : x - 19, y + 24, z - 4, 1);
  S.disc('gummi', 'x', [end + r, y], r, x - 17, x + 17, 32, 3); S.disc('kunststoff', 'x', [end + r, y], r * .62, x - 18, x - 17, 24); S.disc('kunststoff', 'x', [end + r, y], r * .62, x + 17, x + 18, 24); S.disc('schraube', 'x', [end + r, y], 7, x - 25, x + 25, 12);
}
// Rigging vorn: Schiene neben dem Gitter, Steckbolzen oben und unten. y0/y1 = Unter- und Oberkante
function frontRig(S, X, y0, y1, D, w) {
  for (const s of [-1, 1]) {
    const P = pair(s), B = (m, p, a, za, q, b, zb, e = 0) => { const [u, v] = P(p, q); S.box(m, u, a, za, v, b, zb, e); };
    B('schwarzstahl', X - w, y0 + 2, D - 44, X - .6, y1 - 2, D - 6, 2);
    for (const [a, b] of [[y0, y0 + 34], [y1 - 62, y1]]) { B('schwarzstahl', X - w * .78, a, D - 36, X - w * .6, b, D, 1); B('schwarzstahl', X - w * .4, a, D - 36, X - w * .22, b, D, 1); }
    for (const y of [y0 + 17, y1 - 11, y1 - 42]) { const [u, v] = P(X - w * .9, X - .1); S.disc('chrom', 'x', [D - 16.7, y], 5, u, v, 18); }
    for (const y of [(y0 + y1) / 2, y0 + 17]) { const [u, v] = P(X - 2.4, X); S.disc('silber', 'x', [D - 16.7, y], 8, u, v, 20, .6); }
  }
}
// Strang hinten: zwei Bleche mit Lochreihen, drei Steckbolzen, farbiges Winkelschild
function rearRig(S, z, zb, y0, y1, label) {
  S.box('schwarzstahl', -54, y0, z - 4, 54, y1, z, 1); const H = y1 - y0;
  for (const s of [-1, 1]) {
    const [a, b] = pair(s)(10, 21); S.box('schwarzstahl', a, y0 + 1, zb, b, y1 - 1, z - 3, 1.5);
    const [u, v] = pair(s)(21, 21.4); for (const [k, m] of [[0, 'dunkel'], [1, label]]) S.box(m, u, k ? y0 + .1 * H : y0 + .54 * H, zb + 6, v, k ? y0 + .46 * H : y0 + .92 * H, zb + 40);
    for (let i = 0; i < 11; i++) for (const k of [0, 1]) S.disc('silber', 'x', [zb + (i % 2 ? 14 : 30), y0 + H * (k ? .13 : .57) + i * H * .03], 4, s > 0 ? 21.4 : -21.6, s > 0 ? 21.6 : -21.4, 12);
  }
  for (const [y, s] of [[y1 - 16, 1], [y1 - 34, -1], [y0 + .59 * H, 1]]) { const [u, v] = pair(s)(-30, 30), [p, q] = pair(s)(30, 46); S.disc('chrom', 'x', [zb + 22, y], 5, u, v, 16); S.disc('schwarzstahl', 'x', [zb + 22, y], 8, p, q, 18, 1.5); }
  for (const x of [-40, 40]) for (const y of [y0 + 34, y1 - 34]) screw(S, 'z', [x, y], z - 4.4, -1, 8);
}

// ---------- KSL8 und KSL12: 1000 × 330 × 597, Ursprung = Mitte ----------
function ksl(label) {
  return (a, M) => {
    const S = start(M), { w, h, d } = a.dimensions, X = w / 2, H = h / 2, D = d / 2, F = 257, R = -272, top = z => H - Math.max(0, F - z) * Math.tan(5 * Math.PI / 180), W = 485;
    // Gehäuse: Grundriss mit Nische hinten, oben und unten je 5° geneigt
    S.extrude('lack', 'y', mirror([[W, F], [W, R, 8], [188, R, 6], [152, -207, 8]]), -1, 1, { warp: ([x, y, z]) => [x, y * top(z), z] });
    S.box('lack', -W, -H, F - .5, W, H, D - 8, 0);
    for (const s of [-1, 1]) {
      // Seitenwand mit Gitter des 8″-Tieftöners und Griff
      const P = pair(s), wall = [[R, -top(R), 6], [F, -H, 2], [D - 30, -H], [D - 30, H], [F, H, 2], [R, top(R), 6]], [x0, x1] = P(W - 1, X - 4); S.extrude('lack', 'x', wall, x0, x1, { e: s > 0 ? [0, 4] : [4, 0] });
      const panel = [[-251, -112, 5], [-16, -133, 5], [22, -97, 5], [73, -97, 3], [73, 97, 3], [22, 97, 5], [-16, 133, 5], [-251, 112, 5]], [p0, p1] = P(X - 4.5, X - 1); S.extrude('blech', 'x', panel, p0, p1, { e: s > 0 ? [0, 1] : [1, 0] });
      sideGrille(S, s, X - .9, -243, 66, z => { const y = z < -16 ? 112 + (z + 251) * 21 / 235 : z < 22 ? 133 - (z + 16) * 36 / 38 : 97; return [-y + 9, y - 9]; }, 8);
      for (const [z, y] of [[-245, 104], [-245, 0], [-245, -104], [-133, 115], [-133, -115], [-20, 125], [-20, -125], [66, 90], [66, 0], [66, -90]]) screw(S, 'x', [z, y], s * (X - .9), s, 3.6);
      grip(S, s, X, [74, -97, 233, 97], 'z', -20);
      // Griff hinten: sechseckige Mulde mit dreiarmigem Steg, Lage nach Maßzeichnung
      const hex = [[213, 0], [250, 92, 8], [440, 92, 8], [474, 80, 6], [474, 40, 6], [448, 0], [474, -40, 6], [474, -80, 6], [440, -92, 8], [250, -92, 8]].map(([x, y, r = 0]) => [s * x, y, r]), cut = [[226, 0], [256, 82, 8], [436, 82, 8], [464, 72, 6], [464, 42, 6], [438, 0], [464, -42, 6], [464, -72, 6], [436, -82, 8], [256, -82, 8]].map(([x, y, r = 0]) => [s * x, y, r]);
      S.extrude('kunststoff', 'z', hex, -D + 8, R + .5, { e: [2, 0], holes: [cut] }); S.extrude('dunkel', 'z', cut, R - 1, R - .4);
      const bar = (x, y, u, v, t) => { const l = Math.hypot(u - x, v - y), nx = -(v - y) / l * t, ny = (u - x) / l * t; S.extrude('griffschale', 'z', [[x + nx, y + ny], [u + nx, v + ny], [u - nx, v - ny], [x - nx, y - ny]].map(([p, q]) => [s * p, q]), -D, -D + 14, { e: [2, 0] }); };
      bar(190, 0, 385, 0, 14); bar(374, -6, 430, 88, 13); bar(374, 6, 430, -88, 13); for (const [x, y] of [[214, 0], [422, 82], [422, -82]]) screw(S, 'z', [s * x, y], -D + 1, -1, 5);
    }
    // Anschlussfeld links neben dem Rigging (von hinten): zwei NLT4
    const z = -211, B = back(S, z); S.extrude('schwarzstahl', 'z', [[86, -94, 8], [154, -94, 8], [154, 92, 8], [86, 92, 8]], z, -206.5, { e: [1, 0] }); nlt4(B, -120, 59); nlt4(B, -120, -58); B.screws([[-144, 82], [-96, 82], [-144, 5], [-96, 5], [-144, -84], [-96, -84]], 4);
    rearRig(S, -207, -271, -118, 118, label);
    for (const y of [-1, 1]) S.box('griffschale', -143, y > 0 ? 125.6 : -134, -222, 143, y > 0 ? 134 : -125.6, -200, 1);   // Kufen an den Kanten der Nische
    frontRig(S, X, -H, H, D - 1, 48);
    grille(S, { x0: -X + 50, x1: X - 50, y0: -H + 1, y1: H - 1, z: D, depth: 10, pitch: 7.5, edge: 4 });
    M.part('winkel'); M.box('black', -8, -H, -264, 8, -104, -234);   // Splay Link zum Element darunter
    return M;
  };
}
// ---------- SL-SUB und SL-GSUB: 1300 × 585 × 1100 mit Rollen, Ursprung = Mitte der Standfläche ----------
function slSub(flown) {
  return (a, M) => {
    const S = start(M), { w, h, d } = a.dimensions, X = w / 2, D = d / 2, R = D - 975, lo = 5;
    S.extrude('lack', 'y', mirror([[X - 3, D - 9, 3], [X - 3, R, 8], [329, R, 4], [329, R + 51]]), lo, h, { e: [4, 4] });
    for (const x of [-498, 498]) { S.extrude('kunststoff', 'y', [[x - 26, -336, 8], [x + 26, -336, 8], [x + 26, 462, 8], [x - 26, 462, 8]], 0, lo + 1, { e: [2, 0] }); S.extrude('dunkel', 'y', [[x - 28, -340, 8], [x + 28, -340, 8], [x + 28, 466, 8], [x - 28, 466, 8]], h, h + .3); }
    for (const s of [-1, 1]) { for (const g of [[-333, 191, -165, 394], [259, 191, 430, 394]]) grip(S, s, X, g, 'z', 272); for (const g of [[-47, 358, 155, 526], [-47, 58, 155, 226]]) grip(S, s, X, g, 'y', 22); }
    for (const x of [-500, 500]) for (const y of [63, 448]) wheel(S, x, y, R, -D, 50);
    // Rückseite: Gitter des hinteren Tieftöners in der Nische, NLT4 links
    S.box('blech', -326, 20, R + 46, 326, h - 15, R + 52); sideRear(S, R + 45.8, -318, 318, 28, h - 23);
    const B = back(S, R - 4); S.extrude('schwarzstahl', 'z', [[453, 193, 8], [541, 193, 8], [541, 394, 8], [453, 394, 8]], R - 4, R + 1, { e: [1, 0] }); nlt4(B, -497, 294); B.screws([[-531, 384], [-463, 384], [-531, 203], [-463, 203]], 4);
    if (flown) { rearRig(S, R + 47, R - 1, 14, h - 8, 'blau'); frontRig(S, X, lo, h, D - 1, 56); }
    else for (const s of [-1, 1]) { const [u, v] = pair(s)(X - 56, X - 3); S.box('lack', u, lo + 1, D - 12, v, h - 1, D - 4, 2); }
    grille(S, { x0: -X + 58, x1: X - 58, y0: lo + 2, y1: h - 2, z: D, depth: 10, pitch: 9, edge: 5 });
    return M;
  };
}
// Lochblech nach hinten, Streifen wie vorn
function sideRear(S, z, x0, x1, y0, y1, p = 9) {
  const c = p * .866, n = Math.floor((x1 - x0) / c), m = Math.floor((y1 - y0) / p);
  for (let k = 0; k < n; k++) { const a = x0 + k * c, y = y0 + (k % 2 ? p / 2 : 0), e = y + (m - k % 2) * p; S.quad('gitter', [[a, y, z], [a + c, y, z], [a + c, e, z], [a, e, z]], [0, 0, -1], [[0, m], [1, m], [1, 0], [0, 0]]); }
}
// ---------- V-GSUB: 700 × 606 × 830 mit Rollen ----------
function vGsub(a, M) {
  const S = start(M), { w, h, d } = a.dimensions, X = w / 2, D = d / 2, R = D - 728, lo = 5;
  S.extrude('lack', 'y', mirror([[X - 2, D - 9, 3], [X - 2, R, 8], [118, R, 5], [85, R + 64, 5]]), lo, h - 1.5, { e: [4, 4] });
  for (const x of [-289, 289]) { S.extrude('kunststoff', 'y', [[x - 21, -248, 7], [x + 21, -248, 7], [x + 21, 312, 7], [x - 21, 312, 7]], 0, lo + 1, { e: [2, 0] }); S.extrude('dunkel', 'y', [[x - 23, -252, 7], [x + 23, -252, 7], [x + 23, 316, 7], [x - 23, 316, 7]], h - 1.5, h - 1.1); }
  S.extrude('kunststoff', 'y', [[-97, 375, 12], [97, 375, 12], [60, -95, 8], [-60, -95, 8]].map(([x, z, r]) => [x * 1.55, z, r]), h - 1.5, h - .4); thread(S, [0, 177], h - .3, 1, 10); for (const t of [45, 135, 225, 315]) screw(S, 'y', [38 * Math.sin(t * Math.PI / 180), 177 + 38 * Math.cos(t * Math.PI / 180)], h - .8, 1, 5); S.box('kunststoff', -26, h - 1.5, 385, 26, h, D - 12);
  for (const s of [-1, 1]) {
    grip(S, s, X, [-251, 391, -38, 560], 'y', -145); grip(S, s, X, [131, 219, 342, 385], 'y', 236);
    if (s < 0) { const [u, v] = pair(s)(X - 2.5, X - .6); S.extrude('kunststoff', 'x', [[-225, 24, 8], [128, 24, 8], [128, 354, 8], [-225, 354, 8]], u, v); for (const z of [-216, -106, 10, 119]) for (const y of [33, 345]) screw(S, 'x', [z, y], s * (X - .9), s, 3.6); for (const y of [136, 242]) for (const z of [-216, 119]) screw(S, 'x', [z, y], s * (X - .9), s, 3.6); }
  }
  for (const x of [-272, 272]) for (const y of [64, 528]) wheel(S, x, y, R, -D, 43);
  const B = back(S, R - 3); for (const s of [1, -1]) S.extrude('schwarzstahl', 'z', [[174, 383, 6], [290, 383, 6], [290, 459, 6], [174, 459, 6]].map(([x, y, r]) => [s * x, y, r]), R - 3, R + 1, { e: [1, 0] });
  nlt4(B, -256, 421); nlt4(B, -207, 421); B.screws([-1, 1].flatMap(s => [180, 284].flatMap(x => [390, 452].map(y => [s * x, y]))), 3);
  S.disc('dunkel', 'z', [172, 266], 52, R, R - .6, 32); for (const r of [50, 36, 22]) S.lathe('schwarzstahl', 'z', [172, 266], [[r - 2, R - 3], [r, R - 3]], 32); S.box('schwarzstahl', 170, 214, R - 3.4, 174, 318, R - 2.4); S.box('schwarzstahl', 120, 264, R - 3.4, 224, 268, R - 2.4);   // Schutzgitter am Gehäuseausschnitt
  S.box('griffschale', -124, 165, R - 2, -62, 376, R + .5, 1); for (let i = 0; i < 9; i++) S.box('dunkel', -108, 178 + i * 21.5, R - 2.3, -78, 192 + i * 21.5, R - 1.9);
  grille(S, { x0: -X, x1: X, y0: lo + 4, y1: h - 6, z: D, depth: 12, pitch: 9, edge: 6 });
  return M;
}
// ---------- Z5721: Flugrahmen mit Lochschiene. y 0 = Oberkante des obersten Tops, z 0 = seine Mitte ----------
export const KSL_FRAME = { pick: 253, load: y => y, holes: Array.from({ length: 26 }, (_, i) => 304 - i * 40), y: 153.6 };
function frame(a, M) {
  const { holes, y: h } = KSL_FRAME, F = 298.5;
  M.box('black', -462, 0, F - 100, 462, 85, F - 92); M.box('black', -462, 0, F - 8, 462, 85, F); M.box('black', -462, 77, F - 92, 462, 85, F - 8); M.box('black', -462, 0, F - 92, 462, 6, F - 8);
  for (const s of [-1, 1]) {
    const [u, v] = pair(s)(455, 475); M.box('black', u, 0, F - 100, v, 88, F); M.cyl('hole', 'x', [14, 281.8], ...(s > 0 ? [475, 475.1] : [-475.1, -475]), 6, { n: 18 });
    for (const y of [5, 72]) M.rod('black', [s * 450, y + 3, F - 90], [s * 45, y + 3, -222], 12); const P = (t, y) => [s * (450 - 405 * t), y, F - 90 - 430.5 * t]; for (let i = 0; i < 9; i++) M.rod('black', P(i / 9, i % 2 ? 72 : 8), P((i + 1) / 9, i % 2 ? 8 : 72), 5, 8);
    for (const z of [253, -250]) { const [p, q] = pair(s)(11, 21); M.box('black', p, 74, z - 20, q, 118, z + 20); }
    const [m, n] = pair(s)(28, 40); M.box('black', m, 2, -225, n, 74, F - 90);
    M.cyl('steel', 'z', [s * 95, 90], -160, -110, 11); M.rod('steel', [s * 95, 88, -135], [s * 165, 90, -135], 10);   // Sicherungspunkt
  }
  M.box('black', -45, 2, -275, 45, 74, -222); for (const z of [253, -250]) M.cyl('steel', 'x', [98.6, z], -34, 48, 8);
  // Lochschiene, Standardstellung nach hinten
  M.box('black', -10, 78.6, -726, 10, 188.6, 334); for (const s of [-1, 1]) { const [u, v] = pair(s)(10, 40); M.box('black', u, 121, -690, v, 129, 298); for (const z of holes) M.cyl('hole', 'x', [h, z], ...(s > 0 ? [10, 10.1] : [-10.1, -10]), 12.5, { n: 20 }); }
  // Schäkel 4,75 t im gewählten Loch
  const z = a.motion[0].origin[2]; M.part('flugpunkt'); M.cyl('steel', 'x', [h, z], -38, 44, 11); M.part('schaekel');
  for (const s of [-1, 1]) { M.cyl('steel', 'x', [h, z], ...pair(s)(15.5, 34.5), 21); M.rod('steel', [s * 25, h + 12, z], [s * 35, h + 48, z], 9.5); }
  const A = Array.from({ length: 13 }, (_, i) => [35 * Math.cos(i * 15 * Math.PI / 180), h + 48 + 37.5 * Math.sin(i * 15 * Math.PI / 180), z]); for (let i = 0; i < 12; i++) M.rod('steel', A[i], A[i + 1], 9.5); for (const p of A) M.ball('steel', p, 9.5, 12);
  return M;
}
// ---------- Z5724: Kompressionsrahmen Z5725 mit Schäkel. y 0 = Unterkante des untersten Tops, z 0 = seine Mitte ----------
function press(a, M) {
  const F = 298, y0 = -61, y1 = -15, Y = (y0 + y1) / 2;
  M.box('black', -480, y0, F - 46, 480, y0 + 5, F - 2); M.box('black', -480, y1 - 5, F - 46, 480, y1, F - 2); M.box('black', -480, y0, F - 7, 480, y1, F - 2);
  for (const s of [-1, 1]) {
    const box = (p, q, ya, za, yb, zb) => { const [u, v] = pair(s)(p, q); M.box('black', u, ya, za, v, yb, zb); };
    box(480, 500, y0, F - 50, y1, F); box(484, 496, y1, F - 30, 24, F - 4); M.cyl('steel', 'x', [17, 281.8], ...pair(s)(462, 500), 5);
    // Schräge Streben zur Mitte, oben und unten je ein Gurt, dazwischen das Fachwerk
    const P = (t, y) => [s * (480 - 415 * t), y, F - 40 - 375 * t]; for (const y of [y0 + 8, y1 - 8]) M.rod('black', P(0, y), P(1, y), 8); for (let i = 0; i < 10; i++) M.rod('black', P(i / 10, i % 2 ? y1 - 8 : y0 + 8), P((i + 1) / 10, i % 2 ? y0 + 8 : y1 - 8), 4, 8);
    const Q = (t, y) => [s * (28 + 232 * t), y, 75 + 185 * t]; for (const y of [y0 + 8, y1 - 8]) M.rod('black', Q(0, y), Q(1, y), 7);
    box(13, 23, y0, -262, y1, F - 7); box(13, 23, -70, -364, y1, -262); box(13, 23, y1, -364, 48, -310);   // Mittelträger und Aufnahme des Schäkels
    { const [u, v] = pair(s)(13, 23); M.cyl('black', 'x', [-80, -243], u, v, 35, { n: 28 }); M.box('black', u, -80, -278, v, y0 + 2, -208); }   // Aufnahme des Splay Links
  }
  M.box('black', -65, y0, -130, 65, y0 + 5, -90); M.box('black', -65, y1 - 5, -130, 65, y1, -90); for (const y of [-72, -98]) M.cyl('steel', 'x', [y, -243], -40, 40, 6);
  const z = -336, h = 25; M.cyl('steel', 'x', [h, z], -48, 48, 11); for (const s of [-1, 1]) { M.cyl('steel', 'x', [h, z], ...pair(s)(25, 42), 21); M.rod('steel', [s * 33, h + 10, z], [s * 36, h + 56, z], 9.5); }
  const A = Array.from({ length: 13 }, (_, i) => [36 * Math.cos(i * 15 * Math.PI / 180), h + 56 + 36.5 * Math.sin(i * 15 * Math.PI / 180), z]); for (let i = 0; i < 12; i++) M.rod('steel', A[i], A[i + 1], 9.5); for (const p of A) M.ball('steel', p, 9.5, 12);
  return M;
}
export const DBAUDIO = { dbaudio_ksl8: ksl('blau'), dbaudio_ksl12: ksl('silber'), dbaudio_sl_sub: slSub(true), dbaudio_sl_gsub: slSub(false), dbaudio_v_gsub: vGsub, dbaudio_z5721: frame, dbaudio_z5724: press };
