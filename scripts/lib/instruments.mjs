// Backline: Gitarren, Bässe, Verstärker, Boxen, Schlagzeug, Mikrofone. Eigene Formen nach üblichen Maßen, keinem Modell nachgebaut, keine Logos.
// Gitarren: Mitte des Korpus, Hals nach x, Decke nach z. Einzelartikel stehen mit dem Hals nach oben, y 0 ist das untere Ende.
import { Pen, mix, smooth, turn } from './pen.mjs';

const BODY = {
  s: [[-228, 0], [-214, 92], [-150, 153], [-60, 138], [12, 112], [82, 132], [150, 160], [222, 152], [234, 126], [186, 92], [162, 52], [158, 0], [162, -54], [186, -104], [186, -138], [130, -158], [60, -134], [-4, -114], [-74, -142], [-152, -160], [-214, -98]],
  lp: [[-215, 0], [-205, 90], [-140, 160], [-50, 142], [20, 112], [90, 122], [150, 128], [186, 88], [178, 36], [172, 0], [150, -38], [122, -70], [140, -104], [176, -116], [166, -138], [108, -134], [24, -112], [-50, -142], [-140, -160], [-205, -90]],
  b: [[-235, 0], [-225, 95], [-160, 158], [-60, 140], [30, 112], [120, 138], [215, 165], [312, 158], [322, 130], [240, 96], [176, 54], [170, 0], [176, -56], [204, -108], [212, -142], [150, -162], [70, -132], [-10, -114], [-90, -146], [-165, -164], [-225, -100]],
  a: [[-250, 0], [-242, 110], [-180, 188], [-90, 190], [0, 140], [50, 124], [110, 136], [180, 142], [236, 96], [246, 0], [236, -96], [180, -142], [110, -136], [50, -124], [0, -140], [-90, -190], [-180, -188], [-242, -110]],
};
/** Gitarre oder Bass. nut = Sattel, bridge = Steg, strings = Zahl der Saiten, top = Decke, paint = Korpus */
function electric(P, { shape, bridge, nut, paint, guard, strings: n, wide = [43, 56], head = 'reihe', fret = 'palisander', frets = 22, pick = [-60, 10, 85], t = 44, body = paint, gold = 'chrom' }) {
  P.extrude(body, 'z', smooth(BODY[shape]), -t / 2, t / 2, { e: [7, 7], cap: paint });
  const f = t / 2 + 7, W = x => wide[1] + (wide[0] - wide[1]) * (x - 130) / (nut - 130), tip = (x, z) => [[130, -W(130) / 2], [x, -W(x) / 2], [x, W(x) / 2], [130, W(130) / 2]];
  P.extrude('ahorn', 'z', tip(nut, 0), f - 24, f, { e: [9, 0] }); P.extrude(fret, 'z', [[86, -28], [nut, -W(nut) / 2], [nut, W(nut) / 2], [86, 28]], f, f + 6, { e: [0, 1], steps: 1 });
  for (let k = 1; k <= frets; k++) { const x = nut - (nut - bridge) * (1 - 2 ** (-k / 12)); if (x > 92) P.box('silber', x - .8, -W(x) / 2, f + 6, x + .8, W(x) / 2, f + 7.2); if ([3, 5, 7, 9, 12, 15, 17].includes(k)) { const y = x + (nut - bridge) * (2 ** (-(k - 1) / 12) - 2 ** (-k / 12)) / 2; P.disc('perloid', 'z', [y, 0], 3.2, f + 5.9, f + 6.3, 10); } }
  P.box('perloid', nut, -W(nut) / 2, f - 2, nut + 4, W(nut) / 2, f + 8);
  const long = n * 27 + 20, H = head === 'reihe' ? [[nut, -22], [nut + 26, -36], [nut + long - 20, -20], [nut + long, 2], [nut + long - 14, 34], [nut + long * .6, 44], [nut + 34, 48], [nut, 22]] : [[nut, -22], [nut + 30, -44], [nut + 160, -52], [nut + 178, -24], [nut + 168, 0], [nut + 178, 24], [nut + 160, 52], [nut + 30, 44], [nut, 22]];
  P.extrude(head === 'reihe' ? 'ahorn' : 'lack_schwarz', 'z', smooth(H, 4), f - 18, f - 3, { e: [2, 2], steps: 1 });
  const pegs = Array.from({ length: n }, (_, i) => head === 'reihe' ? [nut + 30 + i * 27, 32 - i * (n > 4 ? 6 : 9) + 2, 1] : [nut + 45 + Math.floor(i < n / 2 ? i : n - 1 - i) * 42, i < n / 2 ? -28 : 28, i < n / 2 ? -1 : 1]), big = n === 4 ? 1.5 : 1;
  pegs.forEach(([x, y, s], i) => {
    P.disc(gold, 'z', [x, y], 4.5 * big, f - 4, f + 9, 10); P.rod(gold, [x, y, f - 22], [x, s * 62 * (head === 'reihe' ? 1 : .98), f - 22], 3); P.ball(gold, [x, s * 70, f - 22], [8 * big, 10 * big, 3.5], 8, 4);
    const u = (i - (n - 1) / 2) * (wide[0] - 8) / (n - 1), v = (i - (n - 1) / 2) * 52 / (n - 1), g = (n === 4 ? 1.1 : .55) + (n - i) * (n === 4 ? .22 : .12), z = f + 8.4;
    P.rod('silber', [bridge, -v, z + 2], [nut + 2, -u, z], g, 4); P.rod('silber', [nut + 2, -u, z], [x, y, f + 5], g, 4);
  });
  if (guard) P.extrude(guard, 'z', smooth(shape === 'b' ? [[-130, -80], [-60, -118], [10, -96], [80, -118], [150, -130], [150, -40], [158, 40], [150, 76], [60, 90], [0, 60], [-90, 20]] : [[-110, -128], [-50, -124], [10, -96], [80, -118], [140, -130], [140, -40], [148, 40], [158, 110], [90, 104], [20, 66], [-40, 40], [-60, -20]], 3), f - 7, f - 4.5, { e: [0, 1], steps: 1 });
  for (const x of pick) P.box(shape === 'lp' ? 'silber' : guard ? 'perloid' : 'dunkel', x - (shape === 'lp' ? 19 : 10), -41, f - 8, x + (shape === 'lp' ? 19 : 10), 41, f + 2, 3);
  P.box(gold, bridge - 24, -38, f - 8, bridge + 8, 38, f + 4, 2); for (let i = 0; i < n; i++) P.box('silber', bridge - 10, (i - (n - 1) / 2) * 52 / (n - 1) - 4, f + 3, bridge + 5, (i - (n - 1) / 2) * 52 / (n - 1) + 4, f + 8);
  for (const [x, y] of shape === 'lp' ? [[-120, -88], [-160, -66], [-96, -120], [-140, -108]] : [[-62, -88], [-98, -104], [-132, -118]]) { P.disc(shape === 'lp' ? 'messing' : 'perloid', 'z', [x, y], 11, f - 8, f + 9, 14, 2); }
  P.rod('dunkel', [-236, 0, 0], [-246, 0, 0], 6);
}
export const guitar = (o = {}) => P => electric(P, { shape: 's', bridge: -108, nut: 540, paint: 'lack_creme', guard: 'weiss', strings: 6, ...o });
export const single = (o = {}) => P => electric(P, { shape: 'lp', bridge: -98, nut: 530, paint: 'lack_sunburst', body: 'mahagoni', strings: 6, head: 'zwei', pick: [-62, 62], t: 52, ...o });
export const bass = (o = {}) => P => electric(P, { shape: 'b', bridge: -150, nut: 714, paint: 'lack_schwarz', guard: 'weiss', strings: 4, wide: [42, 62], frets: 20, pick: [-20, -84], ...o });
export const acoustic = () => P => {
  const t = 104, f = t / 2, nut = 595, bridge = -55, body = smooth(BODY.a);
  P.extrude('mahagoni', 'z', body, -f, f, { e: [6, 4], cap: 'fichte' }); P.disc('dunkel', 'z', [98, 0], 50, f - 1, f + .6, 32); P.lathe('palisander', 'z', [98, 0], [[61, f + .2], [60, f + 1], [51, f + 1], [50, f + .2]], 32);
  const W = x => 56 - 13 * (x - 130) / (nut - 130); P.extrude('mahagoni', 'z', [[240, -W(240) / 2], [nut, -W(nut) / 2], [nut, W(nut) / 2], [240, W(240) / 2]], f - 22, f + 1, { e: [9, 0] }); P.extrude('palisander', 'z', [[150, -28], [nut, -W(nut) / 2], [nut, W(nut) / 2], [150, 28]], f + 1, f + 7, { e: [0, 1], steps: 1 });
  for (let k = 1; k <= 20; k++) { const x = nut - (nut - bridge) * (1 - 2 ** (-k / 12)); if (x > 154) P.box('silber', x - .8, -W(x) / 2, f + 7, x + .8, W(x) / 2, f + 8.2); }
  P.extrude('mahagoni', 'z', smooth([[nut, -22], [nut + 24, -36], [nut + 160, -40], [nut + 178, 0], [nut + 160, 40], [nut + 24, 36], [nut, 22]], 4), f - 18, f - 2, { e: [2, 2], steps: 1 }); P.box('palisander', bridge - 18, -76, f - 1, bridge + 16, 76, f + 8, 3); P.box('weiss', bridge, -36, f + 7, bridge + 3, 36, f + 11); P.box('weiss', nut, -21, f, nut + 4, 21, f + 9);
  P.extrude('leder', 'z', smooth([[60, -46], [20, -54], [-20, -96], [20, -116], [70, -104], [110, -62]], 4), f - .5, f + 1.5, {});
  for (let i = 0; i < 6; i++) { const u = (i - 2.5) * 7, v = (i - 2.5) * 10.8, x = nut + 40 + (i < 3 ? i : 5 - i) * 42, s = i < 3 ? -1 : 1, g = 1.1 - i * .12; P.rod(i < 4 ? 'messing' : 'silber', [bridge + 1, -v, f + 12], [nut + 2, -u, f + 9.5], g, 4); P.rod('messing', [nut + 2, -u, f + 9.5], [x, s * 26, f + 5], g, 4); P.disc('chrom', 'z', [x, s * 26], 4.5, f - 3, f + 10, 10); P.rod('chrom', [x, s * 26, f - 24], [x, s * 52, f - 24], 3); P.ball('perloid', [x, s * 60, f - 24], [8, 10, 3.5], 8, 4); }
};
/** Gitarre hochkant, unteres Ende auf y 0 */
const upright = (draw, low) => (_, M) => { const P = new Pen(M); P.put([0, low, 0], turn('z', 90), () => draw(P)); return M; };
/** Gitarrenständer: Dreibein mit Auflage unten und Halsgabel oben. `seat` ist die Auflage, um `tilt` Grad nach hinten geneigt */
export const STAND = { seat: [0, 250, 95], tilt: 14 };
function guitarStand(_, M) {
  const P = new Pen(M), B = 'technik', top = [0, 760, -66];
  for (const w of [0, 130, 230]) { const a = w * Math.PI / 180, e = [Math.sin(a) * 250, 12, Math.cos(a) * 250]; P.tube(B, [[0, 250, 30], mix([0, 250, 30], e, .5), e], 10, { n: 8 }); P.ball('gummi', e, 14, 8, 5); }
  P.rod(B, [0, 210, 40], top, 11); P.rod(B, top, [0, 815, -50], 8); P.ball(B, [0, 250, 30], 24, 10, 6);
  for (const s of [-1, 1]) { P.tube(B, [[0, 236, 30], [s * 90, 232, 36], [s * 110, 236, 60], [s * 110, 232, 128], [s * 110, 262, 142]], 7, { n: 8 }); P.tube('gummi', [[s * 110, 236, 66], [s * 110, 232, 128], [s * 110, 262, 142]], 11, { n: 8 }); P.tube('gummi', [[0, 812, -50], [s * 40, 812, -46], [s * 44, 812, 6], [s * 36, 812, 12]], 7, { n: 8 }); }
  return M;
}

// ---------- Verstärker und Boxen: Ursprung Mitte unten, vorn z ----------
const knob = (P, x, y, z, r = 9) => { P.disc('technik', 'z', [x, y], r, z, z + 13, 14, 2); P.box('weiss', x - .8, y, z + 12.8, x + .8, y + r - 2, z + 13.4); };
function shell(P, w, h, d, { grille = 'bespannung', slant = 0, feet = 14, panel = 0, castor } = {}) {
  const f = castor ? 78 : feet, X = w / 2, Z = d / 2;
  const P2 = (m, y0, y1) => P.extrude(m, 'x', [[-Z, y0], [-Z, y1], [Z - 14 - slant, y1], ...(slant ? [[Z - 14, f + (h - f) * .5]] : []), [Z - 14, y0]], -X + 2, X - 2, { e: 3 });
  P2('tolex', f, h);
  const face = (m, x0, y0, x1, y1, z0, z1) => { const cut = slant && y1 > f + (h - f) * .5 ? f + (h - f) * .5 : null; for (const [a, b] of cut && y0 < cut ? [[y0, cut], [cut, y1]] : [[y0, y1]]) { const s = y => (slant && y > f + (h - f) * .5 ? (y - f - (h - f) * .5) / ((h - f) * .5) * slant : 0); const q = (x, y, z) => [x, y, z - s(y)]; P.quad(m, [q(x0, a, z1), q(x1, a, z1), q(x1, b, z1), q(x0, b, z1)], [0, s(b) ? .25 : 0, 1]); for (const [xa, xb, nn] of [[x0, x0, -1], [x1, x1, 1]]) P.quad(m, [q(xa, a, z0), q(xb, a, z1), q(xb, b, z1), q(xa, b, z0)], [nn, 0, 0]); for (const [y, nn] of [[a, -1], [b, 1]]) if (y === y0 || y === y1) P.quad(m, [q(x0, y, z0), q(x1, y, z0), q(x1, y, z1), q(x0, y, z1)], [0, nn, 0]); } };
  const rim = 24, hi = h - panel;
  face('tolex', -X + 1, f, -X + rim, h, Z - 16, Z); face('tolex', X - rim, f, X - 1, h, Z - 16, Z); face('tolex', -X + rim, f, X - rim, f + rim, Z - 16, Z); face('tolex', -X + rim, h - rim, X - rim, h, Z - 16, Z); if (panel) face('tolex', -X + rim, hi - 12, X - rim, hi, Z - 16, Z);
  face(grille, -X + rim, f + rim, X - rim, panel ? hi - 12 : h - rim, Z - 15, Z - 7);
  if (grille === 'bespannung') { const t = panel ? hi - 12 : h - rim, e = rim + 3; for (const [x0, y0, x1, y1] of [[-X + rim, f + rim, -X + e, t], [X - e, f + rim, X - rim, t], [-X + e, f + rim, X - e, f + e], [-X + e, t - 3, X - e, t]]) face('perloid', x0, y0, x1, y1, Z - 9, Z - 3); }   // Keder um die Bespannung
  for (const s of [-1, 1]) { for (const y of [f + 3, h - 3]) for (const z of [-Z + 3, Z - 3]) P.ball('technik', [s * (X - 3), y, z - (y > h / 2 && z > 0 ? slant : 0)], 13, 8, 5); if (castor) for (const z of [-Z + 60, Z - 60]) { P.disc('gummi', 'x', [z, 38], 38, s * (X - 60) - 13, s * (X - 60) + 13, 18, 3); P.box('silber', s * (X - 60) - 22, 40, z - 18, s * (X - 60) + 22, f, z + 18); } else for (const z of [-Z + 45, Z - 45]) P.disc('gummi', 'y', [s * (X - 45), z], 16, 0, feet + 1, 14); }
  return { X, Z, f };
}
const sideGrip = (P, X, y) => { for (const s of [-1, 1]) { P.box('technik', s * X - 2, y - 46, -80, s * X + 2, y + 46, 80, 1); P.rod('silber', [s * (X + 8), y + 8, -56], [s * (X + 8), y + 8, 56], 6); } };
const strapGrip = (P, h, w = 130) => P.tube('leder', [[-w, h + 2, 0], [-w * .8, h + 16, 0], [0, h + 22, 0], [w * .8, h + 16, 0], [w, h + 2, 0]], [[14, 4], [15, 5], [15, 7], [15, 5], [14, 4]], { n: 8, side: [0, 0, 1] });
const cab = (w, h, d, o) => (_, M) => { const P = new Pen(M), { X } = shell(P, w, h, d, o); sideGrip(P, X, h * .62); P.box('technik', -60, h * .3, -d / 2 - 1, 60, h * .3 + 80, -d / 2 + 2); P.disc('chrom', 'z', [0, h * .3 + 40], 8, -d / 2, -d / 2 - 5, 12); return M; };
const headAmp = (w, h, d, { plate = 'messingblech', knobs = 9 } = {}) => (_, M) => {
  const P = new Pen(M), { X, Z } = shell(P, w, h, d, { panel: 0, grille: 'tolex' }); P.box(plate, -X + 40, h * .2, Z - 8, X - 40, h * .52, Z + 1, 1); P.box('bespannung', -X + 40, h * .58, Z - 8, X - 40, h - 36, Z - 1);
  for (let i = 0; i < knobs; i++) knob(P, X * .62 - i * X * 1.1 / knobs, h * .36, Z + 1, 10); for (const x of [-X + 72, -X + 110]) P.box('rot', x - 9, h * .36 - 12, Z, x + 9, h * .36 + 12, Z + 6, 2); P.disc('chrom', 'z', [X - 66, h * .36], 8, Z, Z + 5, 12); strapGrip(P, h); return M;
};
const combo = (w, h, d, o = {}) => (_, M) => { const P = new Pen(M), { X, Z } = shell(P, w, h, d, { panel: 86, ...o }); P.box('silber', -X + 24, h - 84, Z - 12, X - 24, h - 24, Z - 4, 1); for (let i = 0; i < 9; i++) knob(P, -X * .55 + i * X * .16, h - 54, Z - 4); P.disc('chrom', 'z', [-X + 60, h - 54], 8, Z - 4, Z + 1, 12); P.disc('rot', 'z', [X - 60, h - 54], 7, Z - 4, Z + 4, 12, 2); strapGrip(P, h); return M; };

// ---------- Schlagzeug: gezeichnet aus Sicht des Hockers (Hocker bei z 0), dann um die halbe Tiefe verschoben ----------
/** Der Hocker steht so weit hinter der Mitte des Schlagzeugs */
export const SEAT = 400;
function drum(P, c, rot, r, h, paint, { lugs = 8, front } = {}) {
  P.put(c, rot, () => {
    P.lathe(paint, 'y', [0, 0], [[r, -h / 2 + 8], [r, h / 2 - 8]], 36); P.lathe('fell', 'y', [0, 0], [[r - 2, h / 2], [0, h / 2 + .5]], 36); P.lathe(front ?? 'fell', 'y', [0, 0], [[0, -h / 2 - .5], [r - 2, -h / 2]], 36);
    const wood = h > 300, hoop = wood ? 'ahorn' : 'chrom', w = wood ? 40 : 18; for (const s of [-1, 1]) { const y = s * (h / 2 - (wood ? 14 : 4)); P.lathe(hoop, 'y', [0, 0], [[r, y - w / 2], [r + 7, y - w / 2], [r + 7, y + w / 2], [r - 1, y + w / 2]], 36); P.lathe(hoop, 'y', [0, 0], [[r - 4, y + s * w / 2], [r - 4, s * (h / 2 - 2)]], 36); }
    for (let i = 0; i < lugs; i++) { const a = (i + .5) / lugs * 2 * Math.PI, x = Math.sin(a) * (r + 7), z = Math.cos(a) * (r + 7); P.rod('chrom', [x * 1.02, -h / 2 + 2, z * 1.02], [x * 1.02, h / 2 - 2, z * 1.02], 3, 6); P.put([x, 0, z], turn('y', a * 180 / Math.PI), () => P.box('chrom', -8, -Math.min(30, h * .25), -8, 8, Math.min(30, h * .25), 8, 2)); }
  });
}
const cymbal = (P, c, r, rot = turn('x', 10)) => P.put(c, rot, () => { P.lathe('becken', 'y', [0, 0], [[r, -14], [r * .7, -6], [r * .2, 2], [r * .17, 8], [r * .1, 17], [7, 19]], 40); P.lathe('becken', 'y', [0, 0], [[7, 17], [r * .1, 15], [r * .17, 6], [r * .2, 0], [r * .7, -8], [r, -14]], 40); P.disc('technik', 'y', [0, 0], 11, 18, 34, 10, 2); P.disc('technik', 'y', [0, 0], 16, -2, 12, 10); });
const tripod = (P, [x, , z], h, reach = 260, rot = 0) => { for (let k = 0; k < 3; k++) { const a = rot + k * 2 * Math.PI / 3, s = Math.sin(a), c = Math.cos(a); for (const u of [-7, 7]) P.rod('chrom', [x + s * 12 + c * u, h * .42, z + c * 12 - s * u], [x + s * reach + c * u, 20, z + c * reach - s * u], 5, 6); P.ball('gummi', [x + s * reach, 16, z + c * reach], [18, 16, 18], 8, 5); P.rod('chrom', [x, h * .16, z], [x + s * reach * .55, h * .42 * .45 + 10, z + c * reach * .55], 4, 6); } P.rod('chrom', [x, h * .12, z], [x, h * .55, z], 12); P.rod('chrom', [x, h * .5, z], [x, h, z], 9); P.disc('technik', 'y', [x, z], 17, h * .53, h * .57, 12); };
const boomStand = (P, foot, c) => { const h = c[1] * .78; tripod(P, foot, h, 280, .4); P.ball('chrom', [foot[0], h, foot[2]], 17, 8, 5); const a = [foot[0], h, foot[2]], d = c.map((v, i) => v - a[i]); P.rod('chrom', a.map((v, i) => v - d[i] * .45), c, 6.5); P.ball('technik', a.map((v, i) => v - d[i] * .45), 13, 8, 5); };
const pedal = (P, x, z, deg = 0) => P.put([x, 0, z], turn('y', deg), () => { P.box('technik', -42, 0, -140, 42, 8, 150, 2); P.put([0, 8, -130], turn('x', -14), () => P.box('silber', -38, 0, 0, 38, 9, 270, 3)); for (const s of [-1, 1]) P.rod('chrom', [s * 52, 0, 130], [s * 52, 190, 130], 8); P.rod('chrom', [-56, 178, 130], [56, 178, 130], 7); });
export const kit = ({ paint = 'lack_rot' } = {}) => (_, M) => {
  const P = new Pen(M); P.put([0, 0, -SEAT], null, () => {
    // Große Trommel 22″ mit Füßen und Maschine
    drum(P, [-70, 292, 790], turn('x', -90), 280, 430, paint, { lugs: 10, front: 'lack_schwarz' }); for (const s of [-1, 1]) { P.rod('chrom', [-70 + s * 240, 200, 880], [-70 + s * 345, 12, 960], 8); P.ball('gummi', [-70 + s * 345, 12, 960], 13, 8, 5); }
    pedal(P, -70, 430); P.rod('chrom', [-70, 178, 560], [-70, 320, 556], 4); P.ball('fell', [-70, 325, 562], [24, 24, 30], 10, 6);
    // Hängetoms 10″ und 12″, Standtom 16″, kleine Trommel 14″
    P.rod('chrom', [-70, 560, 780], [-70, 800, 780], 14); for (const [x, r, h] of [[90, 127, 190], [-235, 152, 210]]) { drum(P, [x, 815, 745], [turn('z', x > 0 ? 5 : -5), turn('x', -20)], r, h, paint, { lugs: 6 }); P.rod('chrom', [-70, 770, 780], [x + (x > 0 ? -r - 6 : r + 6), 800, 755], 10); }
    drum(P, [-520, 400, 430], null, 203, 400, paint); for (let k = 0; k < 3; k++) { const a = k * 2 * Math.PI / 3 + .5; P.rod('chrom', [-520 + Math.sin(a) * 220, 18, 430 + Math.cos(a) * 220], [-520 + Math.sin(a) * 220, 480, 430 + Math.cos(a) * 220], 6); P.ball('gummi', [-520 + Math.sin(a) * 220, 15, 430 + Math.cos(a) * 220], 15, 8, 5); }
    drum(P, [170, 630, 530], turn('x', -4), 178, 140, 'silber', { lugs: 10 }); tripod(P, [170, 0, 530], 530, 210, 1); for (let k = 0; k < 3; k++) { const a = k * 2 * Math.PI / 3 + .3; P.tube('chrom', [[170, 520, 530], [170 + Math.sin(a) * 170, 552, 530 + Math.cos(a) * 170], [170 + Math.sin(a) * 186, 580, 530 + Math.cos(a) * 186]], 6, { n: 6 }); }
    // Hi-Hat, Crash links und rechts, Ride
    tripod(P, [520, 0, 590], 880, 230, .9); pedal(P, 500, 430, -10); P.rod('chrom', [520, 800, 590], [520, 1010, 590], 4); cymbal(P, [520, 880, 590], 178, turn('x', 0)); P.put([520, 862, 590], turn('x', 180), () => cymbal(P, [0, 0, 0], 178, turn('x', 0)));
    boomStand(P, [620, 0, 980], [400, 1190, 820]); cymbal(P, [400, 1190, 820], 203, turn('x', 14)); boomStand(P, [-560, 0, 960], [-380, 1230, 850]); cymbal(P, [-380, 1230, 850], 229, turn('x', 14)); boomStand(P, [-880, 0, 700], [-640, 960, 690]); cymbal(P, [-640, 960, 690], 254, [turn('x', 12), turn('z', -8)]);
    // Hocker
    P.disc('kunstleder', 'y', [0, 0], 175, 440, 520, 32, 22); tripod(P, [0, 0, 0], 440, 230, .6);
  }); return M;
};
const carpet = (w, d) => (_, M) => { const P = new Pen(M); P.box('teppich', -w / 2, 0, -d / 2, w / 2, 7, d / 2, 2); return M; };

// ---------- Mikrofone: Ursprung = Gewinde der Klemme, das Mikrofon kippt um `neigung` und zeigt gezeichnet nach x ----------
const clip = (P, r) => { P.disc('technik', 'y', [0, 0], 9, 0, 22, 14, 2); P.box('technik', -7, 18, -8, 7, 38, 8, 2); };
const mic = (r, draw) => (_, M) => { const P = new Pen(M); clip(P, r); M.part('neigung'); P.disc('technik', 'z', [0, 34], 10, -11, 11, 14, 2); P.put([0, 38 + r, 0], turn('z', -90), () => { P.lathe('technik', 'y', [0, 0], [[r + .5, -22], [r + 4, -22], [r + 4, 26], [r + .5, 26]], 20); draw(P); }); return M; };
const barrel = (P, m, list) => P.lathe(m, 'y', [0, 0], list, 24);
const plug = (P, y) => { barrel(P, 'silber', [[0, y - 52], [9, y - 50], [9.5, y]]); P.tube('gummi', [[0, y - 50, 0], [0, y - 110, 0]], 3, { n: 6 }); };
const MIC = {
  mikrofon_gesang: mic(14, P => { barrel(P, 'geraet', [[11.5, -95], [12.5, -93], [18, 58], [21, 66]]); barrel(P, 'silber', [[22, 66], [25.5, 70], [25.5, 76], [24, 78]]); P.ball('stahl', [0, 92, 0], [25, 27, 25], 20, 12); barrel(P, 'silber', [[25.8, 88], [26.6, 90], [26.6, 94], [25.8, 96]]); plug(P, -95); }),
  mikrofon_instrument: mic(13, P => { barrel(P, 'geraet', [[11.5, -80], [12, -78], [16, 30], [16, 50]]); barrel(P, 'technik', [[16, 50], [15, 52], [15, 76], [13, 79], [0, 79]]); barrel(P, 'silber', [[15.3, 54], [15.8, 55], [15.8, 58], [15.3, 59]]); plug(P, -80); }),
  mikrofon_kleinmembran: mic(11, P => { barrel(P, 'geraet', [[10, -70], [10.5, -69], [10.5, 62], [10, 63]]); barrel(P, 'silber', [[10, 63], [9.5, 64], [9.5, 82], [8, 84], [0, 84]]); plug(P, -70); }),
  mikrofon_bassdrum: mic(14, P => { barrel(P, 'geraet', [[11, -70], [12, -68], [13, 8], [28, 24], [30, 60]]); barrel(P, 'stahl', [[30, 60], [31, 64], [29, 84], [20, 92], [0, 94]]); plug(P, -70); }),
};
export const BACKLINE = {
  e_gitarre_s: upright(guitar(), 247), e_gitarre_single: upright(single(), 247), e_bass: upright(bass(), 247), akustikgitarre: upright(acoustic(), 251), gitarrenstaender: guitarStand,
  gitarrenbox_4x12: cab(760, 830, 365, { castor: true }), gitarrenbox_4x12_schraeg: cab(760, 755, 365, { slant: 85 }), gitarren_topteil: headAmp(740, 280, 270), gitarrencombo_2x12: combo(670, 510, 265), bassbox_8x10: cab(660, 1240, 405, { castor: true, grille: 'stoff' }), bass_topteil: headAmp(610, 235, 330, { plate: 'silber', knobs: 8 }),
  schlagzeug_5teilig: kit(), schlagzeugteppich_200x200: carpet(2000, 2000), ...MIC,
};
