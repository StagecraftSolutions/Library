// Bäume: Stamm und Äste als Schläuche, Laub als Flächen mit Blättern (data/textures/laub.png, erzeugt von scripts/textures/laub.mjs). y 0 ist der Boden.
import { Pen, add, cross, mix, random, unit } from './pen.mjs';

/** Fläche mit Blättern um c, in der Ebene von a und b. Normalen zeigen aus der Krone, so wirkt sie rund */
const card = (P, m, c, a, b, n) => P.quad(m, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add(add(c, a, i), b, j)), [n, n, n, n], [[0, 1], [1, 1], [1, 0], [0, 0]]);
/** Laubbaum: Höhe H, Kronenbreite W, Beginn der Krone low, Zahl der Büschel n */
export const leafy = ({ H, W, low, trunk, n, seed, leaf = 'laub', shade = 'laub_dunkel', bark = 'rinde', size = 620, droop = 0, slim = 1 }) => (_, M) => {
  const P = new Pen(M), r = random(seed), R = W / 2, mid = [0, (low + H) / 2, 0], tall = (H - low) / 2, top = [(r() - .5) * W * .08, H * .84, (r() - .5) * W * .08], stem = [[0, -20, 0], [0, H * .02, 0], [W * .01, low * .55, 0], [-W * .012, low * 1.05, W * .01], mix([0, low * 1.05, 0], top, .5), top];
  P.tube(bark, stem, [1.5, 1.12, .9, .76, .42, .08].map(k => trunk * k), { n: 12, caps: [0, 1] });
  const limbs = [], K = Math.round(9 + H / 1500);
  for (let k = 0; k < K; k++) {
    const t = k / (K - 1), a = k * 2.4 + r() * .5, y = low * .9 + (H * .74 - low * .9) * t, reach = R * (.82 - .42 * t) * (.8 + r() * .3), rise = tall * (.3 + .25 * r()) * slim, from = [0, y, 0], end = [Math.sin(a) * reach, y + rise - droop * reach, Math.cos(a) * reach], m = add(mix(from, end, .5), [0, rise * .18, 0]), w = trunk * (.42 - .24 * t);
    P.tube(bark, [from, m, end], [w, w * .6, w * .16], { n: 7, caps: [0, 1] }); limbs.push(m, end);
    for (const s of [-1, 1]) { const b = a + s * (.5 + r() * .35), q = add(m, [Math.sin(b) * reach * .42, rise * .3, Math.cos(b) * reach * .42]); P.tube(bark, [m, q], [w * .42, w * .12], { n: 5, caps: [0, 1] }); limbs.push(q); }
  }
  // Beulen machen den Umriss der Krone unregelmäßig
  const lumps = Array.from({ length: 16 }, () => unit([r() - .5, r() - .42, r() - .5])), shape = d => .8 + .24 * Math.max(...lumps.map(l => Math.max(0, d[0] * l[0] + d[1] * l[1] + d[2] * l[2]) ** 10));
  for (let k = 0; k < n; k++) {
    const y = 1 - 2 * (k + .5) / n, q = Math.sqrt(1 - y * y), a = k * 2.39996, d = [q * Math.sin(a), y, q * Math.cos(a)], deep = k % 4 === 0 ? .45 + r() * .3 : .82 + r() * .18, g = shape(d) * deep, egg = y < 0 ? 1 - .18 * y * y : 1 - .12 * y;
    const c = [mid[0] + d[0] * R * g * egg, mid[1] + d[1] * tall * g, mid[2] + d[2] * R * g * egg], out = unit([d[0], d[1] * .9 + .25, d[2]]), m = deep < .8 || y < -.35 ? shade : leaf;
    for (let i = 0; i < 2; i++) { const t = unit([r() - .5, r() - .5, r() - .5]), u = unit(cross(mix(out, t, i ? .75 : .4), [r() - .5, 1, r() - .5])), v = droop && i ? [0, 1, 0] : unit(cross(u, mix(out, t, i ? .8 : .35))), s = size * (.75 + r() * .5); card(P, m, c, u.map(x => x * s), v.map(x => x * s * (droop && i ? 1.3 : 1)), out); }
  }
  return M;
};
/** Nadelbaum: Kränze aus hängenden Zweigen, unten breit, oben spitz */
export const conifer = ({ H, W, low, trunk, seed }) => (_, M) => {
  const P = new Pen(M), r = random(seed), rings = Math.round(13 + H / 900); P.tube('rinde', [[0, -20, 0], [0, H * .3, 0], [0, H * .97, 0]], [trunk, trunk * .7, 12], { n: 10, caps: [0, 1] });
  for (let k = 0; k < rings; k++) {
    const t = k / (rings - 1), y = low + (H * .97 - low) * t ** .92, reach = (W / 2) * (1 - t) ** .85 + 130, n = Math.round(6 + 5 * (1 - t));
    for (let i = 0; i < n; i++) {
      const a = (i + (k % 2) / 2 + (r() - .5) * .35) / n * 2 * Math.PI, l = reach * (.86 + r() * .22), d = [Math.sin(a), 0, Math.cos(a)], side = [d[2], 0, -d[0]], drop = .1 + .26 * (1 - t), a0 = [0, y + 60, 0], m = add([0, y + 40 - l * drop * .25, 0], d, l * .5), e = add([0, y - l * drop, 0], d, l), w = l * .36 + 60, out = unit([d[0], .75, d[2]]);
      for (const roll of [0, .9]) { const s = [side[0] * Math.cos(roll), Math.sin(roll) * (i % 2 ? 1 : -1), side[2] * Math.cos(roll)], row = [a0, m, e]; for (let j = 0; j < 2; j++) P.quad('nadeln', [add(row[j], s, -w / 2), add(row[j], s, w / 2), add(row[j + 1], s, w / 2), add(row[j + 1], s, -w / 2)], [out, out, out, out], [[j / 2, 0], [j / 2, 1], [(j + 1) / 2, 1], [(j + 1) / 2, 0]]); }
    }
  }
  for (const s of [[90, 0, 0], [0, 0, 90]]) P.quad('nadeln', [add([0, H * .93, 0], s, -1), add([0, H * .93, 0], s, 1), add([0, H, 0], s, 1), add([0, H, 0], s, -1)], [0, .6, 1], [[.4, 0], [.4, 1], [1, 1], [1, 0]]);
  return M;
};
export const TREES = {
  laubbaum_6: leafy({ H: 6000, W: 4200, low: 1900, trunk: 75, n: 300, seed: 3, size: 430 }), laubbaum_10: leafy({ H: 10000, W: 7400, low: 2600, trunk: 170, n: 520, seed: 8, size: 620 }), laubbaum_16: leafy({ H: 16000, W: 12000, low: 3600, trunk: 330, n: 850, seed: 14, size: 860 }),
  birke_12: leafy({ H: 12000, W: 5600, low: 3000, trunk: 120, n: 430, seed: 20, size: 560, leaf: 'laub_hell', shade: 'laub', bark: 'rinde_birke', droop: .25, slim: 1.3 }), fichte_8: conifer({ H: 8000, W: 3600, low: 1150, trunk: 110, seed: 2 }), fichte_16: conifer({ H: 16000, W: 6200, low: 2400, trunk: 220, seed: 9 }),
};
