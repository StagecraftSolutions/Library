// Halterungen für Lautsprecher, die Lautsprecher selbst stehen in speakers.mjs. Eigene, vereinfachte Formen nach den Hauptmaßen, keine Herstellerdateien und keine Logos.
// Maße in mm, x nach rechts, y nach oben, z nach vorn (Abstrahlrichtung). Ursprung siehe docs/lautsprecher.md.
import { SPEAKERS } from './speakers.mjs';
import { DBAUDIO } from './dbaudio.mjs';
import { cHook, loadBow, LOADBOW } from './adapter.mjs';

const swap = ([a, b, c], along) => along === 'y' ? [a, c, b] : along === 'x' ? [c, b, a] : [a, b, c];
// Körper mit Grundriss poly, ausgezogen von t0 bis t1. along y: Punkte [x, z], along x: Punkte [z, y], along z: Punkte [x, y]
function prism(M, m, along, poly, t0, t1) {
  const P = (i, t) => swap([...poly[i % poly.length], t], along);
  for (let i = 0; i < poly.length; i++) M.quad(m, P(i, t0), P(i + 1, t0), P(i + 1, t1), P(i, t1));
  for (const t of [t0, t1]) for (let i = 1; i < poly.length - 1; i++) M.tri(m, P(0, t), P(i, t), P(i + 1, t));
}
// ---------- Halterungen ----------
// SA-VIOX205: Hülse für Stativrohr 35 mm, y 0 = Rohrende. Schraube M10 auf dem um 10° geneigten Arm. Teil neigung = Schraube, mit ihr kippt der Lautsprecher
function sa205(a, M) {
  const w = 10 * Math.PI / 180, c = Math.cos(w), s = Math.sin(w), z0 = 64.4, L = 52.6 / c, A = (u, v) => [z0 + u * c - (5 - v) * s, 5 - u * s - (5 - v) * c], X = 27;
  M.cyl('black', 'y', [0, 0], -100, 0, 20, { ri: 17.7, n: 32 }); M.box('black', -X, 0, -25, X, 5, z0);
  prism(M, 'black', 'x', [A(0, 5), A(L, 5), A(L, 0), A(0, 0)], -X, X);
  const P = v => { const q = A(22.8, v); return [0, q[1], q[0]]; };
  M.cyl('steel', 'z', [0, -85], -30, -19, 6, { n: 6 }); M.cyl('steel', 'z', [0, -85], -38, -28, 3); M.cyl('black', 'z', [0, -85], -45, -34, 7); M.box('black', -14, -88, -45, 14, -82, -36);
  M.part('neigung'); M.rod('steel', P(-4), P(15), 5); M.rod('black', P(-26), P(-6), 9); M.rod('black', P(-37), P(-26), 20, 6);
  return M;
}
// VB-2X6: äußerer Bügel dreht um die M10-Bohrung (schwenken), innerer Bügel kippt um die Rosetten (neigung). Gezeichnet mit der Aufnahme unten, up = -1 stellt alles auf den Kopf
function bracket(M, up, y0) {
  const Y = v => y0 + up * v, box = (m, x0, v0, z0, x1, v1, z1) => M.box(m, x0, Math.min(Y(v0), Y(v1)), z0, x1, Math.max(Y(v0), Y(v1)), z1), pivot = 374, W = 125.5;
  M.cyl('steel', 'y', [0, 0], Math.min(Y(4), Y(14)), Math.max(Y(4), Y(14)), 10, { n: 6 });
  M.part('schwenken');
  box('black', -W, 0, -30, W, 4, 30);
  for (const s of [-1, 1]) {
    const x = (p, q) => s < 0 ? [-q, -p] : [p, q], [o0, o1] = x(W - 4, W);
    box('black', o0, 4, -30, o1, pivot, 30); M.cyl('black', 'x', [Y(pivot), 0], o0, o1, 30, { n: 32 });
    M.cyl('steel', 'x', [Y(pivot), 0], ...x(107.5, 121.5), 24, { n: 28 }); M.cyl('black', 'x', [Y(pivot), 0], ...x(W, 143), 9); M.cyl('black', 'x', [Y(pivot), 0], ...x(142, 152.8), 22, { n: 3 });
  }
  M.part('neigung');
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
  bracket(M, 1, 2); return M;
}
function vbHung(a, M) {   // Ursprung = Mitte des Traversenrohrs
  cHook(M); bracket(M, -1, -45); return M;
}
// Nur der Bügel: Ursprung = Unterseite an der M10-Bohrung
const vbBare = (a, M) => { bracket(M, 1, 0); return M; };
// DRK-208: y 0 = Oberkante des obersten Lautsprechers, x 0 / z 0 = seine Mitte
export const DRK = { front: 160, holes: Array.from({ length: 26 }, (_, i) => 125 - i * 22), y: 48 };
function drk(a, M) {
  const { front: F, holes, y: h } = DRK;
  M.box('black', -256, 1.5, F - 10.5, 256, 71.5, F + 10.5);
  for (const s of [-1, 1]) {
    const x = (p, q) => s < 0 ? [-q, -p] : [p, q], [b0, b1] = x(255.5, 275.5); M.box('black', b0, 0, F - 25, b1, 73, F + 25);
    
    for (const z of [F - 10.6, F + 10.5]) M.cyl('hole', 'z', [s * 219, h], z, z + .1, 7.5, { n: 16 });
    const [p0, p1] = x(2.5, 9.5); M.box('black', p0, 1.5, F + 25 - 646, p1, 71.5, F - 10);   // Ausleger: zwei Bleche mit Schlitz
    for (const z of holes) M.cyl('hole', 'x', [h, z], ...x(9.5, 9.6), 7.5, { n: 16 });
  }
  M.box('black', -2.5, 1.5, F + 25 - 646, 2.5, 71.5, F - 415); M.box('black', -2.5, 1.5, F - 325, 2.5, 71.5, F - 10);
  M.cyl('steel', 'x', [17, F - 401], -14, 26, 6); M.cyl('steel', 'x', [17, F - 401], 20, 38, 10);
  M.part('winkel'); for (const s of [-1, 1]) for (const [p, q, r] of [[275.5, 294, 6], [290, 302, 11]]) M.cyl('steel', 'x', [15, F], ...(s < 0 ? [-q, -p] : [p, q]), r);   // Steckbolzen vorn, daran hängt das erste Element
  M.part('flugpunkt'); M.cyl('steel', 'x', [h, a.motion[0].origin[2]], -12, 12, 7.5);   // Bolzen im gewählten Loch
  M.part('lastbuegel'); loadBow(M, h + LOADBOW.h, a.motion[0].origin[2]);   // Lastbügel im gewählten Loch, pendelt um seinen Bolzen
  return M;
}
export const AUDIO = {
  ...SPEAKERS, ...DBAUDIO,
  dbtechnologies_sa_viox205: sa205, dbtechnologies_vb_2x6: vb, dbtechnologies_vb_2x6_haengend: vbHung, dbtechnologies_vb_2x6_buegel: vbBare, dbtechnologies_drk_208: drk,
};
