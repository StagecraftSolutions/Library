// Menschen als Maßstab und fürs Bild: einzeln, mit Instrument und als Gruppen. Frei gezeichnet, keiner echten Person nachgebildet.
// Ursprung: Mitte zwischen den Füßen, y 0 ist der Boden, Blick nach vorn (z). Gruppen: Mitte der Fläche.
import { Pen, add, cross, dot, len, mix, on, random, sub, turn, unit } from './pen.mjs';
import { bass, guitar } from './instruments.mjs';

/** Zwei Glieder der Längen a und b von p nach q, das Gelenk zeigt nach `hint` */
function bend(p, q, a, b, hint) {
  const d = sub(q, p), l = Math.min(len(d), (a + b) * .998), u = unit(d), x = (a * a - b * b + l * l) / (2 * l), h = Math.sqrt(Math.max(0, a * a - x * x));
  return { knee: add(add(p, u, x), unit(add(hint, u, -dot(hint, u))), h), end: add(p, u, l) };
}
const MAN = { shoulder: 178, chest: [172, 118], waist: [142, 102], hip: [160, 112], k: 1, neck: 54 }, WOMAN = { shoulder: 156, chest: [146, 112], waist: [118, 90], hip: [162, 112], k: .94, neck: 45 };
/** Kopf von Kinn bis Scheitel: Höhe ab Kopfmitte, halbe Breite, halbe Tiefe, Versatz nach vorn */
const HEAD = [[-116, 1, 1, 34], [-112, 26, 26, 32], [-98, 44, 52, 22], [-70, 58, 76, 12], [-34, 68, 88, 5], [6, 73, 94, 0], [44, 74, 95, -3], [78, 64, 82, -6], [102, 42, 54, -8], [114, 14, 18, -9], [116, 1, 1, -9]];
const round = ([y, a, b, z], n, k = 1, lift = 0) => Array.from({ length: n }, (_, j) => { const w = j / n * 2 * Math.PI; return [a * k * Math.cos(w), y * (y > 0 ? k : 1) + lift, z + b * k * Math.sin(w)]; });
const section = y => { for (let i = 1; i < HEAD.length; i++) if (y <= HEAD[i][0]) { const a = HEAD[i - 1], b = HEAD[i], t = (y - a[0]) / (b[0] - a[0]); return mix(a, b, t); } return HEAD.at(-1); };

function head(P, o, n) {
  P.skin(o.skin, (o.rough ? HEAD.filter((_, i) => i % 2 === 0) : HEAD).map(h => round(h, n)));
  if (!o.rough) {
    P.skin(o.skin, [[[-7, 20, 88], [7, 20, 88], [0, 22, 94]], [[-12, -18, 84], [12, -18, 84], [0, -14, 114]], [[-9, -27, 82], [9, -27, 82], [0, -27, 88]]]);
    for (const s of [-1, 1]) { P.ball(o.skin, [s * 74, -6, -6], [9, 30, 17], 8, 5); P.ball('haut_dunkel', [s * 29, 14, 80], [12, 4.5, 6], 8, 4); P.ball(o.brow, [s * 30, 31, 81], [17, 3.5, 7], 8, 4); }
    P.ball('lippen', [0, -56, 77], [21, 5, 9], 8, 4);
  }
  // Haar: Schale über dem Kopf, die Grenze liegt vorn hoch, über den Ohren und im Nacken tiefer
  const cap = o.hair === 'kappe', m = cap ? o.cap : o.tone, low = { kurz: [76, 4, -66], lang: [70, -40, -60], zopf: [66, 16, -50], kappe: [60, 38, 18] }[o.hair];
  if (low) {
    const rows = o.rough ? 3 : 7, K = o.rough ? 10 : 14, thick = o.hair === 'lang' ? 1.13 : o.hair === 'kurz' ? 1.075 : 1.07;
    P.skin(m, Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: K }, (_, j) => {
      const w = j / K * 2 * Math.PI, f = Math.sin(w), edge = f > 0 ? low[1] + (low[0] - low[1]) * (o.hair === 'kurz' ? Math.min(1, f * 1.5) ** 1.3 : f ** 1.6) : low[1] + (low[2] - low[1]) * (-f) ** .7, t = i / rows, y = edge + (115.9 - edge) * Math.sin(t * Math.PI / 2), h = section(y), g = thick + (i === 0 ? -.035 : 0);
      return [h[1] * g * Math.cos(w), y * (y > 0 ? 1.07 : 1), h[3] + h[2] * g * Math.sin(w)];
    })));
    if (o.hair === 'lang') P.tube(m, [[0, 20, -62], [0, -60, -78], [0, -140, -72], [0, -215, -66]], [[74, 44], [80, 42], [84, 32], [66, 14]], { n: 12 });
    if (o.hair === 'zopf') P.tube(m, [[0, 52, -92], [0, 40, -122], [0, -40, -128], [0, -150, -112]], [[20, 20], [30, 26], [26, 22], [8, 8]], { n: 8 });
    if (cap) P.skin(m, [-2, 0, 2].map(k => Array.from({ length: 12 }, (_, j) => { const w = j / 12 * 2 * Math.PI; return [(64 - Math.abs(k) * 2) * Math.cos(w), 58 + k * 3 - Math.max(0, Math.sin(w)) * 3, 84 + 62 * Math.sin(w)]; })));
  }
  if (o.beard) P.skin(o.tone, [-122, -104, -76, -50].map((y, i) => { const h = section(Math.max(y, -115)); return Array.from({ length: n }, (_, j) => { const w = j / n * 2 * Math.PI, f = Math.max(0, Math.sin(w) + .35); return [h[1] * (f ? 1.06 : .9) * Math.cos(w), y, h[3] + h[2] * (f ? 1.07 : .9) * Math.sin(w)]; }); }));
  if (o.ears) { P.tube('technik', [[-82, 0, 0], [-80, 70, -4], [-44, 124, -6], [0, 138, -6], [44, 124, -6], [80, 70, -4], [82, 0, 0]], 8, { n: 6, side: [0, 0, 1] }); for (const s of [-1, 1]) P.ball('technik', [s * 86, -4, -2], [18, 38, 32], 10, 6); }
}

/**
 * Ein Mensch. `hands`: Ziel der Handgelenke [links, rechts] aus Sicht der Figur gespiegelt (x < 0 zuerst), `feet` ebenso, `hip` Höhe der Hüfte,
 * `lean` Neigung des Rumpfs in Grad, `look` [links/rechts, rauf/runter], `palm` Richtung der Finger. Maße für 1,75 m, `tall` vergrößert
 */
export function person(P, o) {
  const b = o.woman ? WOMAN : MAN, n = o.rough ? 8 : 14, k = (o.tall ?? 1750) / 1750, hip = o.hip ?? 905, both = [0, 1], s = i => i ? 1 : -1, thin = (line, r, keep) => o.rough ? [keep.map(i => line[i]), keep.map(i => r[i])] : [line, r];   // Figuren in Gruppen haben weniger Ecken
  P.put([0, 0, 0], null, () => {
    const base = [0, hip, o.back ?? 0], R = [turn('y', o.twist ?? 0), turn('x', o.lean ?? 2), turn('z', o.tip ?? 0)], frame = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => on(R[0], on(R[1], on(R[2], v)))), T = p => add(add(add(base, frame[0], p[0]), frame[1], p[1]), frame[2], p[2]);
    // Rumpf: Hose bis zur Taille, darüber das Oberteil
    const ell = (y, a, d, z = 0) => Array.from({ length: n }, (_, j) => { const w = j / n * 2 * Math.PI, c = Math.cos(w), q = Math.sin(w); return T([a * Math.sign(c) * Math.abs(c) ** .86, y, z + d * Math.sign(q) * Math.abs(q) ** .92]); });
    const [ha, hd] = b.hip, [wa, wd] = b.waist, [ca, cd] = b.chest;
    P.skin(o.legs, [ell(-112, 24, 60), ell(-92, ha * .66, hd * .84), ell(-30, ha, hd, -4), ell(40, ha * .97, hd * .97, -3), ell(110, wa * 1.08, wd * 1.08)]);
    const loose = o.loose ?? 1.05;
    P.skin(o.top, [ell(o.tuck ? 84 : 6, wa * 1.02, wd), ell(o.tuck ? 85 : 8, ha * (o.tuck ? .86 : 1.05), hd * (o.tuck ? .95 : 1.05), -2), ell(90, wa * 1.14 * loose, wd * 1.12 * loose), ell(190, wa * 1.08 * loose, wd * 1.1 * loose), ell(300, ca * .98 * loose, cd * loose, o.woman ? 12 : 4), ell(380, ca * 1.02 * loose, cd * .98 * loose, o.woman ? 12 : 4), ell(450, b.shoulder * .96, cd * .8), ell(500, b.shoulder * .74, cd * .66, -4), ell(530, b.shoulder * .46, cd * .56, -5), ell(542, b.neck * 1.35, b.neck * 1.2, -6), ell(552, b.neck * 1.02, b.neck, -4)]);
    P.tube(o.skin, [T([0, 520, -6]), T([0, 590, 6]), T([0, 640, 16])], [b.neck, b.neck * .92, b.neck * .95], { n: Math.max(8, n - 2), caps: [0, 0] });
    P.put(T([0, 708, 14]), [...R, turn('y', o.look?.[0] ?? 0), turn('x', o.look?.[1] ?? 0)], () => head(P, { brow: o.tone, ...o }, n), 1.05);
    // Arme
    for (const i of both) {
      const S = T([s(i) * (b.shoulder - 4), 470, -6]), yoke = T([s(i) * (b.shoulder - 76), 478, -6]), cap = T([s(i) * (b.shoulder - 22), 474, -6]), goal = o.hands?.[i] ?? [s(i) * (b.shoulder + 62), hip - 40, 60], { knee: e, end: w } = bend(S, goal, 288 * b.k, 258 * b.k, o.elbows?.[i] ?? [s(i) * .5, -.35, -1]), m = b.k * (o.woman ? .84 : 1), long = o.sleeve === 'lang';
      P.tube(long ? o.top : o.skin, ...thin([long ? S : mix(S, e, .4), mix(S, e, .5), mix(S, e, .9), e, mix(e, w, .25), mix(e, w, .7), w], [50, 47, 40, 39, 43, 33, 27].map(r => r * m * (long ? 1.16 : 1)), [0, 3, 6]), { n: n - 2, caps: o.rough ? [0, 0] : [1, 1] });
      P.tube(o.top, [yoke, cap, mix(S, e, .05), mix(S, e, .22), mix(S, e, long ? .4 : .62)], [46 * m, 53 * m, 58 * m, 59 * m, (long ? 54 : 58) * m], { n, caps: [0, 0] });
      const f = unit(o.palm?.[i] ?? mix(unit(sub(w, e)), [0, -1, .2], .35)), flat = unit(cross(f, unit(sub(S, w)))), side = len(flat) > .5 ? flat : [0, 0, 1];
      if (o.fist?.[i]) P.ball(o.skin, add(w, f, 48), [42 * m, 44 * m, 42 * m], n - 2, 6);
      else if (o.rough) P.tube(o.skin, [add(w, f, 10), add(w, f, 80), add(w, f, 150)], [[28, 20], [40, 15], [24, 10]], { n: 6, side: cross(f, side) });
      else { P.tube(o.skin, [add(w, f, -6), add(w, f, 40), add(w, f, 92), add(w, f, 150), add(w, f, 176)], [[26, 22], [41, 17], [42, 15], [34, 11], [20, 8]].map(r => r.map(x => x * m)), { n: n - 2, side: cross(f, side) }); const t = cross(f, side).map(v => -v * s(i)); P.tube(o.skin, [add(add(w, f, 22), t, 22 * m), add(add(w, f, 78), t, 56 * m)], [14 * m, 9 * m], { n: 6 }); }
    }
    // Beine und Schuhe
    for (const i of both) {
      const H = T([s(i) * 80, -38, 0]), foot = o.feet?.[i] ?? [s(i) * 105, 0, i ? 12 : -8], out = o.toes?.[i] ?? s(i) * 11, A = [foot[0], foot[1] + 88, foot[2]], { knee, end } = bend(H, A, 404, 396, o.knees?.[i] ?? [s(i) * .12, 0, 1]);
      P.tube(o.legs, ...thin([H, mix(H, knee, .35), mix(H, knee, .85), knee, mix(knee, end, .3), mix(knee, end, .75), add(end, [0, -24, 0])], (o.slim ? [90, 82, 58, 55, 55, 42, 40] : [91, 86, 66, 62, 62, 56, 58]).map(r => r * (o.woman ? .96 : 1)), [0, 3, 6]), { n: n - 2, caps: o.rough ? [0, 0] : [1, 0] });
      P.put(foot, [turn('y', out), turn('x', o.heel?.[i] ?? 0)], () => {
        const oval = (y, grow, top) => Array.from({ length: n }, (_, j) => { const w = j / n * 2 * Math.PI, z = 63 + 125 * Math.sin(w), a = (46 + (z > 40 ? 5 : 0)) * Math.cos(w); return [a * grow, y, 63 + (z - 63) * grow - (top ?? 0)]; });
        if (o.rough) { P.skin(o.shoes, [oval(0, 1), oval(40, .97), oval(74, .76, 20), oval(112, .36, 56)]); return; }
        P.skin('sohle', [oval(0, .98), oval(3, 1), oval(24, 1.01), oval(25, .9)]); P.skin(o.shoes, [oval(22, .97), oval(45, .95), oval(66, .8, 18), oval(88, .56, 44), oval(112, .45, 56), oval(114, .36, 56)]);
      });
    }
  }, 1);
  return k;
}
const scaled = (P, o, at = [0, 0, 0], deg = 0) => P.put(at, turn('y', deg), () => person(P, o), (o.tall ?? 1750) / 1750);

const SKIN = ['haut_hell', 'haut_mittel', 'haut_oliv', 'haut_braun', 'haut_tief'], HAIR = ['haar_braun', 'haar_schwarz', 'haar_blond', 'haar_rot', 'haar_grau'], TOPS = ['stoff_schwarz', 'stoff_weiss', 'stoff_rot', 'stoff_blau', 'stoff_gruen', 'stoff_senf', 'stoff_grau', 'stoff_petrol'], LEGS = ['jeans', 'jeans_dunkel', 'stoff_schwarz', 'stoff_sand'];
const A = { mann: { skin: 'haut_hell', tone: 'haar_braun', hair: 'kurz', top: 'stoff_petrol', legs: 'jeans_dunkel', shoes: 'stoff_weiss', tall: 1800 }, frau: { woman: true, skin: 'haut_oliv', tone: 'haar_schwarz', hair: 'lang', top: 'stoff_senf', legs: 'jeans', slim: true, shoes: 'stoff_weiss', tall: 1680 } };
const crew = { top: 'stoff_schwarz', legs: 'stoff_schwarz', shoes: 'stoff_schwarz' };

/** Haltungen im Publikum, `t` ist Zufall von 0 bis 1 */
const CROWD = [
  t => ({ hands: [[-250, 1930 + t * 90, 120], [250, 1950 - t * 60, 140]], palm: [[-.1, 1, .1], [.1, 1, .1]], elbows: [[-1, 0, .3], [1, 0, .3]], look: [0, -14] }),
  t => ({ hands: [[-245, 880, 60], [215, 1960 + t * 60, 180]], palm: [[0, -1, .2], [0, 1, .15]], fist: [0, t > .5], elbows: [[-.5, -.3, -1], [1, 0, .3]], look: [6, -12] }),
  t => ({ hands: [[-75, 1330 + t * 60, 330], [75, 1330 + t * 60, 330]], palm: [[.25, .9, .2], [-.25, .9, .2]], elbows: [[-1, -.6, 0], [1, -.6, 0]], look: [0, -10] }),
  t => ({ phone: true, hands: [[-70, 1610, 380], [70, 1610, 380]], palm: [[.3, .9, .1], [-.3, .9, .1]], elbows: [[-.8, -1, 0], [.8, -1, 0]], look: [0, -8] }),
  t => ({ hands: [[-240, 880, 50], [235, 885, 70]], look: [t * 30 - 15, -6] }),
  t => ({ hands: [[-130, 1180, 210], [150, 1120, 190]], palm: [[1, .1, .2], [-1, .2, .1]], elbows: [[-1, -.6, -.2], [1, -.6, -.2]], look: [t * 20 - 10, -4] }),
];
const pick = (r, l) => l[Math.floor(r() * l.length)];
function someone(r, pose) { const woman = r() > .5, tone = pick(r, HAIR); return { woman, skin: pick(r, SKIN), tone, hair: woman ? pick(r, ['lang', 'lang', 'zopf', 'kurz']) : pick(r, ['kurz', 'kurz', 'kurz', 'kurz', 'kurz', 'kappe', 'kappe', 'keins']), cap: pick(r, TOPS), top: pick(r, TOPS), legs: pick(r, LEGS), slim: woman, shoes: pick(r, ['stoff_weiss', 'stoff_schwarz', 'stoff_rot']), sleeve: r() > .75 ? 'lang' : '', beard: !woman && r() > .7, tall: Math.round((woman ? 1670 : 1790) + (r() - .5) * 170), rough: true, lean: 1 + r() * 4, ...pose }; }
const phone = (P, o) => { if (o.phone) P.put([0, 0, 0], null, () => { P.box('technik', -78, 1660, 400, 78, 1742, 409, 3); P.box('bildschirm', -72, 1665, 398.4, 72, 1737, 400, 0); }, o.tall / 1750); };
/** Publikum mit Blick nach vorn, versetzt in Reihen auf einer Fläche w × d */
const crowd = (seed, rows, w, d) => (_, M) => {
  const P = new Pen(M), r = random(seed), deep = d / rows.length;
  rows.forEach((n, i) => { for (let k = 0; k < n; k++) { const o = someone(r, pick(r, CROWD)(r())), x = -w / 2 + (k + .5 + (i % 2 ? .18 : -.18) + (r() - .5) * .22) * w / n, z = d / 2 - (i + .5 + (r() - .5) * .25) * deep, deg = (r() - .5) * 24; P.put([x, 0, z], turn('y', deg), () => { scaled(P, o); phone(P, o); }); } });
  return M;
};
/** Farben im dichten Publikum, ein Feld je Farbe in data/textures/publikum.png */
export const SWATCH = [...SKIN, ...HAIR, ...TOPS, ...LEGS.filter(m => !TOPS.includes(m)), 'bildschirm'];
/** Zeichnet alles mit dem einen Material `publikum`, die Farbe kommt aus der Farbtafel */
class Dye extends Pen { tri(m, P, N) { const u = (SWATCH.indexOf(m) + .5) / SWATCH.length; super.tri('publikum', P, N, [[u, .5], [u, .5], [u, .5]]); } }
/** Mensch aus rund 100 Dreiecken für die Menge: gleiche Haltungen wie im Publikum, aber ohne Gesicht, Hände und Schuhe */
function far(P, o) {
  const b = o.woman ? WOMAN : MAN, arm = (S, goal, e) => bend(S, goal, 288 * b.k, 320 * b.k, e), oval = (y, a, d, z = 0) => Array.from({ length: 5 }, (_, j) => { const w = (j + .25) / 5 * 2 * Math.PI; return [a * Math.cos(w), y, z + d * Math.sin(w)]; });
  P.put([0, 0, 0], null, () => {
    for (const s of [-1, 1]) P.tube(o.legs, [[s * 78, 880, 0], [s * 104, 0, 20]], [88, 58], { n: 3, caps: [0, 0] });
    P.skin(o.top, [oval(850, b.hip[0] * 1.06, b.hip[1] * 1.08), oval(1120, b.waist[0] * 1.16, b.waist[1] * 1.15), oval(1340, b.chest[0] * 1.06, b.chest[1], 8), oval(1425, b.neck, b.neck)]);
    P.skin(o.skin, [oval(1420, b.neck, b.neck), oval(1590, 74, 90, 16), oval(1738, 10, 12, 2)]);
    if (o.hair !== 'keins') { const low = o.hair === 'lang' ? 1400 : 1560; P.skin(o.hair === 'kappe' ? o.cap : o.tone, [oval(low, 74, 62, -32), oval(1665, 84, 96, -6), oval(1752, 12, 15, -4)]); }
    for (const i of [0, 1]) { const s = i ? 1 : -1, S = [s * (b.shoulder - 6), 1375, -6], { knee, end } = arm(S, o.hands[i], o.elbows?.[i] ?? [s * .5, -.35, -1]); P.tube(o.sleeve === 'lang' ? o.top : o.skin, [S, knee, end], [56 * b.k, 42 * b.k, 32 * b.k], { n: 3, caps: [0, 0] }); }
  }, 1.01);
}
/** Dichte Menge, `n` Personen je Reihe: für viele Blöcke hintereinander, ein Material und wenige Dreiecke */
const mass = (seed, n, rows, w, d) => (_, M) => {
  const P = new Dye(M), r = random(seed), deep = d / rows;
  for (let i = 0; i < rows; i++) for (let k = 0; k < n; k++) { const o = someone(r, pick(r, CROWD)(r())), x = -w / 2 + (k + .5 + (i % 2 ? .2 : -.2) + (r() - .5) * .2) * w / n, z = d / 2 - (i + .5 + (r() - .5) * .3) * deep; P.put([x, 0, z], turn('y', (r() - .5) * 26), () => far(P, o), o.tall / 1750); if (o.phone) P.put([x, 0, z], null, () => P.quad('bildschirm', [[-70, 1660, 400], [70, 1660, 400], [70, 1740, 400], [-70, 1740, 400]], [0, 0, -1]), o.tall / 1750); }
  return M;
};
/** Leute im Gespräch, im Kreis */
const circle = (seed, n, rad) => (_, M) => {
  const P = new Pen(M), r = random(seed), talk = [CROWD[4], CROWD[5], t => ({ hands: [[-240, 880, 50], [170, 1230, 300]], palm: [[0, -1, .2], [-.2, .3, 1]], elbows: [[-.5, -.3, -1], [.6, -1, -.2]] })];
  for (let k = 0; k < n; k++) { const w = k / n * 2 * Math.PI + (r() - .5) * .3, o = { ...someone(r, { ...talk[k % 3](r()), look: [(r() - .5) * 40, 2] }), rough: false }; scaled(P, o, [Math.sin(w) * rad, 0, Math.cos(w) * rad], w * 180 / Math.PI + 180 + (r() - .5) * 24); }
  return M;
};
const one = (o, extra) => (_, M) => { const P = new Pen(M); scaled(P, o); if (extra) P.put([0, 0, 0], null, () => extra(P), (o.tall ?? 1750) / 1750); return M; };
/** Instrument am Gurt: `at` Mitte des Korpus, Hals nach links aus Sicht des Publikums rechts */
const AXES = [turn('y', -8), turn('x', -8)], grip = (at, deg, x) => { const v = [...AXES, turn('z', deg)].reduceRight((p, r) => on(r, p), [x, 0, 8]); return sub(add(at, v), [12, 42, -6]); };   // Handgelenk unter dem Hals, die Faust umgreift ihn
const strapped = (P, draw, at, deg) => P.put(at, [...AXES, turn('z', deg)], () => draw(P));
const strap = (P, from, to) => P.tube('leder', [from, [52, 1310, 134], [84, 1405, 84], [90, 1446, -2], [72, 1385, -106], [-90, 1180, -128], to], [[26, 2], [26, 2], [26, 2], [26, 2], [26, 2], [26, 2], [26, 2]].map(x => [x[0], 2.5]), { n: 6, side: [1, .2, 0] });

export const PEOPLE = {
  mensch_mann: one({ ...A.mann }), mensch_frau: one({ ...A.frau }),
  mensch_kind: one({ ...A.frau, woman: false, hair: 'kurz', tone: 'haar_blond', skin: 'haut_hell', top: 'stoff_rot', legs: 'jeans', tall: 1250 }),
  mensch_sitzend: one({ ...A.frau, hair: 'zopf', top: 'stoff_blau', hip: 560, back: -60, lean: -2, feet: [[-115, 0, 400], [115, 0, 380]], hands: [[-120, 660, 250], [120, 660, 250]], palm: [[0, -.35, 1], [0, -.35, 1]], elbows: [[-1, -.2, -.6], [1, -.2, -.6]] }),
  mensch_gesang: one({ ...A.frau, top: 'stoff_rot', legs: 'stoff_schwarz', shoes: 'stoff_schwarz', hands: [[-62, 1452, 240], [250, 1150, 260]], palm: [[.75, .6, -.1], [.5, .1, 1]], fist: [1, 0], elbows: [[-1, -.9, 0], [1, -.5, -.3]], look: [0, -4], feet: [[-130, 0, 70], [130, 0, -60]] }, P => { P.tube('technik', [[-28, 1390, 270], [-27, 1475, 238], [-25, 1530, 212]], [11, 14, 22], { n: 10 }); P.ball('silber', [-24, 1550, 203], [26, 28, 26], 12, 8); }),
  mensch_gitarre: one({ ...A.mann, top: 'stoff_schwarz', legs: 'jeans_dunkel', shoes: 'stoff_schwarz', tone: 'haar_schwarz', beard: true, hands: [[-190, 1105, 232], grip([-120, 1060, 172], 21, 400)], palm: [[.9, -.5, .15], [.25, .9, -.1]], fist: [0, 1], elbows: [[-1, .1, -.5], [.5, -1, -.1]], look: [10, 12], feet: [[-170, 0, 30], [170, 0, -40]], toes: [-22, 24] }, P => { strapped(P, guitar(), [-120, 1060, 172], 21); strap(P, [20, 1190, 166], [-320, 990, 110]); }),
  mensch_bass: one({ ...A.frau, hair: 'zopf', tone: 'haar_rot', skin: 'haut_hell', top: 'stoff_grau', legs: 'stoff_schwarz', shoes: 'stoff_rot', tall: 1720, hands: [[-170, 1090, 232], grip([-110, 1040, 172], 23, 430)], palm: [[.9, -.5, .15], [.25, .9, -.1]], fist: [0, 1], elbows: [[-1, .1, -.5], [.5, -1, -.1]], look: [-8, 8], feet: [[-160, 0, -30], [160, 0, 40]] }, P => { strapped(P, bass({ paint: 'lack_rot' }), [-110, 1040, 172], 23); strap(P, [60, 1200, 166], [-330, 950, 110]); }),
  mensch_schlagzeug: one({ ...A.mann, skin: 'haut_braun', tone: 'haar_schwarz', hair: 'kurz', top: 'stoff_weiss', hip: 585, back: -40, lean: 5, feet: [[-110, 0, 400], [390, 0, 400]], toes: [-4, 12], knees: [[-.5, .5, 1], [.6, .5, 1]], hands: [[-130, 900, 330], [290, 800, 330]], palm: [[.1, .1, 1], [-.35, -.1, 1]], fist: [1, 1], elbows: [[-1, -.5, -.4], [1, -.5, -.4]], look: [0, 6] }, P => { for (const [a, b] of [[[-122, 905, 310], [-150, 985, 700]], [[310, 812, 300], [170, 715, 640]]]) { P.tube('ahorn', [a, mix(a, b, .8), b], [7.5, 6.5, 3.5], { n: 6 }); P.ball('ahorn', b, [5, 5, 7], 6, 4); } }),
  mensch_technik: one({ ...A.mann, ...crew, hair: 'kappe', cap: 'stoff_schwarz', skin: 'haut_mittel', ears: true, sleeve: '', legs: 'stoff_sand', hands: [[-150, 1120, 290], [150, 1120, 290]], palm: [[.3, .25, .9], [-.3, .25, .9]], elbows: [[-.6, -1, -.3], [.6, -1, -.3]], look: [0, 14] }, P => P.put([0, 1205, 372], turn('x', -52), () => { P.box('technik', -125, -6, -88, 125, 6, 88, 4); P.box('bildschirm', -113, 5.5, -77, 113, 6.6, 77, 0); })),
  gruppe_gespraech_5: circle(5, 5, 620),
  publikum_10: crowd(21, [4, 3, 3], 2400, 2000), publikum_25: crowd(7, [5, 5, 5, 5, 5], 3400, 3400), publikum_50: crowd(99, [10, 10, 10, 10, 10], 6800, 3400), publikum_100: mass(404, 10, 10, 6800, 4900),
};
