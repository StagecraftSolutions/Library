// Lautsprecher dBTechnologies VIO, selbst gezeichnet: Hauptmaße und Lage der Teile nach den Maßzeichnungen, Farben,
// Lochblech und Beschriftung nach Produktfotos. Keine Herstellerdateien, keine Logos (Schriftzüge als Text).
// Maße in mm, x nach rechts, y nach oben, z nach vorn. Ursprung siehe docs/lautsprecher.md. Rückseiten: rx = von hinten gesehen nach rechts.
import { Solid } from './solid.mjs';

// Farben nach glTF linear. map/normal = Datei in data/textures, tile = mm je Kachel, mask = Löcher aus dem Bild ausschneiden
export const MATERIALS = {
  lack: { map: 'lack.jpg', normal: 'lack_n.jpg', rough: .6, tile: 46 }, schaum: { map: 'lack.jpg', color: [.1, .1, .105], rough: 1, tile: 28 },
  lack_schatten: { map: 'lack.jpg', normal: 'lack_n.jpg', color: [.22, .22, .23], rough: .9, tile: 46 },   // Innenseiten von Griffen, ersetzt den fehlenden Schattenwurf
  gitter: { map: 'gitter.png', rough: .5, mask: true }, blech: { color: [.026, .027, .029], rough: .5 }, dunkel: { color: [.004, .004, .0045], rough: .9 },
  kunststoff: { color: [.0145, .015, .016], rough: .5 }, griffschale: { color: [.0075, .0077, .0082], rough: .7 }, gummi: { color: [.009, .009, .0095], rough: .85 }, stoff: { map: 'stoff.jpg', rough: 1, tile: 26 }, rippen: { color: [.05, .051, .055], rough: .42, metal: .1 },
  schwarzstahl: { color: [.013, .0135, .0145], rough: .38, metal: .2 }, schraube: { color: [.02, .02, .022], rough: .3, metal: .2 }, chrom: { color: [.45, .46, .48], rough: .24, metal: .62 }, silber: { color: [.42, .43, .45], rough: .36, metal: .35 },
  klemme: { color: [.03, .031, .034], rough: .48, metal: .1 }, klemme_guss: { color: [.022, .023, .025], rough: .62 }, alu_klemme: { color: [.5, .52, .55], rough: .42, metal: .45 }, stahl: { color: [.46, .47, .49], rough: .3, metal: .6 },   // Klemmen und ihre Schrauben
  messing: { color: [.5, .36, .14], rough: .3, metal: .5 }, orange: { color: [.45, .13, .02], rough: .6 }, lampe: { color: [.095, .098, .104], rough: .5 }, lampe_blech: { color: [.07, .072, .077], rough: .55 }, linse: { color: [.62, .68, .7], rough: .12, alpha: .5 }, geraet: { color: [.028, .029, .031], rough: .5 }, geraet_rippe: { color: [.02, .0205, .022], rough: .5 }, linse_led: { color: [.5, .53, .56], rough: .1, metal: .25 }, led: { color: [.72, .7, .55], rough: .35 }, led_weiss: { color: [.85, .82, .62], rough: .35 }, blau: { color: [.03, .1, .5], rough: .4 },
  // durchsichtig gezeichnet, damit die Anschlüsse dahinter zu sehen sind
  stoff_klar: { map: 'stoff.jpg', rough: 1, tile: 26, alpha: .3 }, gummi_klar: { color: [.02, .02, .021], rough: .8, alpha: .35 },
  rot: { color: [.55, .02, .02], rough: .3 }, gruen: { color: [.04, .4, .12], rough: .3 }, gelb: { color: [.6, .42, .03], rough: .3 }, weiss: { color: [.7, .7, .7], rough: .5 },
  schild_dunkel: { map: 'schild_dunkel.png', rough: .45 }, schild_schiefer: { map: 'schild_schiefer.png', rough: .4 }, schild_silber: { map: 'schild_silber.png', rough: .35 },
  feld_x205: { map: 'feld_x205.png', rough: .55 }, feld_x206: { map: 'feld_x206.png', rough: .55 }, feld_s118r: { map: 'feld_s118r.png', rough: .55 }, feld_s118r_io: { map: 'feld_s118r_io.png', rough: .55 }, feld_l208_io: { map: 'feld_l208_io.png', rough: .55 }, feld_l208_netz: { map: 'feld_l208_netz.png', rough: .55 },
  // Menschen, Bäume, Instrumente und Gelände
  haut_hell: { color: [.66, .41, .29], rough: .6 }, haut_mittel: { color: [.5, .28, .17], rough: .6 }, haut_oliv: { color: [.56, .34, .21], rough: .6 }, haut_braun: { color: [.22, .1, .055], rough: .55 }, haut_tief: { color: [.095, .045, .028], rough: .5 }, haut_dunkel: { color: [.03, .018, .014], rough: .4 }, lippen: { color: [.36, .13, .1], rough: .5 },
  haar_braun: { color: [.06, .03, .016], rough: .8 }, haar_schwarz: { color: [.011, .01, .01], rough: .7 }, haar_blond: { color: [.42, .28, .12], rough: .8 }, haar_rot: { color: [.24, .07, .025], rough: .8 }, haar_grau: { color: [.3, .3, .3], rough: .85 },
  stoff_schwarz: { color: [.014, .014, .016], rough: .95 }, stoff_weiss: { color: [.68, .67, .64], rough: .95 }, stoff_rot: { color: [.36, .035, .03], rough: .95 }, stoff_blau: { color: [.03, .08, .26], rough: .95 }, stoff_gruen: { color: [.04, .15, .07], rough: .95 }, stoff_senf: { color: [.5, .28, .035], rough: .95 }, stoff_grau: { color: [.16, .165, .175], rough: .95 }, stoff_petrol: { color: [.02, .14, .17], rough: .95 }, stoff_sand: { color: [.34, .27, .18], rough: .95 },
  jeans: { color: [.075, .125, .22], rough: .95 }, jeans_dunkel: { color: [.018, .028, .055], rough: .95 }, sohle: { color: [.3, .3, .29], rough: .9 }, leder: { color: [.035, .018, .01], rough: .7 }, technik: { color: [.016, .017, .019], rough: .45 }, bildschirm: { color: [.1, .22, .38], rough: .2 },
  publikum: { map: 'publikum.png', rough: .9 }, container_blau: { color: [.035, .12, .2], rough: .55, metal: .1 }, container_rahmen: { color: [.028, .1, .17], rough: .5, metal: .1 }, schichtholz: { color: [.2, .12, .065], rough: .8 },
  rinde: { color: [.085, .06, .042], rough: 1 }, rinde_birke: { color: [.6, .58, .54], rough: .95 }, laub: { map: 'laub.png', color: [.62, .78, .42], rough: .95, mask: true }, laub_hell: { map: 'laub.png', color: [.95, 1, .5], rough: .95, mask: true }, laub_dunkel: { map: 'laub.png', color: [.42, .56, .3], rough: .95, mask: true }, nadeln: { map: 'nadeln.png', color: [.5, .72, .5], rough: 1, mask: true },
  lack_sunburst: { color: [.3, .055, .02], rough: .22 }, lack_creme: { color: [.68, .6, .42], rough: .22 }, lack_rot: { color: [.4, .012, .018], rough: .2 }, lack_schwarz: { color: [.008, .008, .009], rough: .15 }, perloid: { color: [.66, .66, .62], rough: .35 }, ahorn: { color: [.58, .35, .14], rough: .4 }, palisander: { color: [.055, .024, .013], rough: .55 }, fichte: { color: [.62, .38, .14], rough: .35 }, mahagoni: { color: [.15, .045, .02], rough: .35 },
  becken: { color: [.62, .43, .12], rough: .28, metal: .75 }, fell: { color: [.72, .72, .7], rough: .6 }, tolex: { map: 'lack.jpg', normal: 'lack_n.jpg', color: [.42, .42, .44], rough: .8, tile: 60 }, bespannung: { map: 'stoff.jpg', color: [1, .96, .86], rough: 1, tile: 40 }, messingblech: { color: [.5, .35, .12], rough: .35, metal: .5 }, kunstleder: { color: [.02, .02, .022], rough: .6 }, teppich: { color: [.035, .034, .038], rough: 1 },
  gummi_gelb: { color: [.72, .44, .01], rough: .7 }, riffelblech: { color: [.46, .47, .49], rough: .42, metal: .4 }, zeltplane: { color: [.74, .74, .72], rough: .85 },
};
export const start = M => new Solid(M, Object.fromEntries(Object.entries(MATERIALS).map(([k, m]) => [k, m.tile])));
export const mirror = p => [...p, ...p.toReversed().map(([u, v, ...r]) => [-u, v, ...r])];   // rechte Hälfte → ganzer Umriss
const STRIP = i => [0, i / 4 + .004, 1, (i + 1) / 4 - .004];

// Lochblech vor schwarzem Schaumstoff. pitch = Lochteilung, free = Felder ohne Löcher (Schilder). Jede Lochspalte ist ein Streifen
export function grille(S, { x0, x1, y0, y1, z, depth, pitch: p, edge = 4, free = [], r = 2 }) {
  const c = p * .866, n = Math.floor((x1 - x0 - 2 * edge) / c), rows = Math.floor((y1 - y0 - 2 * edge) / p), sx = (x0 + x1 - n * c) / 2, sy = (y0 + y1 - rows * p) / 2, F = [0, 0, 1];
  const flat = (a, b, u, v) => u - a > .01 && v - b > .01 && S.quad('blech', [[a, b, z], [u, b, z], [u, v, z], [a, v, z]], F);
  S.extrude('blech', 'z', [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z - depth, z, { e: [0, r], caps: [0, 0] });
  flat(x0 + r, y0 + r, sx, y1 - r); flat(sx + n * c, y0 + r, x1 - r, y1 - r);
  for (let k = 0; k < n; k++) {
    const a = sx + k * c, b = a + c, off = k % 2 ? p / 2 : 0, m = rows - (k % 2), hole = Array.from({ length: m }, (_, i) => { const u = sy + off + i * p; return !free.some(f => b > f[0] && a < f[2] && u + p > f[1] && u < f[3]); });
    let y = y0 + r;
    for (let i = 0; i < m;) { if (!hole[i]) { i++; continue; } let j = i; while (j < m && hole[j]) j++; const u = sy + off + i * p, v = sy + off + j * p; flat(a, y, b, u); S.quad('gitter', [[a, u, z], [b, u, z], [b, v, z], [a, v, z]], F, [[0, j - i], [1, j - i], [1, 0], [0, 0]]); y = v; i = j; }
    flat(a, y, b, y1 - r);
  }
  S.quad('schaum', [[x0 + 1, y0 + 1, z - 4], [x1 - 1, y0 + 1, z - 4], [x1 - 1, y1 - 1, z - 4], [x0 + 1, y1 - 1, z - 4]], F);
}
function plate(S, mat, strip, x0, y0, x1, y1, z, front) {   // Schild mit Rahmen, vorderste Fläche = front
  S.extrude('kunststoff', 'z', [[x0 - 3, y0 - 3, 3], [x1 + 3, y0 - 3, 3], [x1 + 3, y1 + 3, 3], [x0 - 3, y1 + 3, 3]], z - 1, front - .4, { e: [0, .8], steps: 2 }); S.decal(mat, 1, x0, y0, x1, y1, front, STRIP(strip));
}
// Senkschraube mit Innensechskant oder Kreuz; dir = Blickrichtung entlang der Achse
export function screw(S, axis, c, t, dir, r, m = 'schraube') { S.disc(m, axis, c, r, t - dir * .5, t + dir * .8, 16, .5); S.disc('dunkel', axis, c, r * .42, t + dir * .8, t + dir * .85, 6); }

// ---------- Teile der Anschlussfelder, Rückseite bei z, rx von hinten gesehen ----------
export const back = (S, z) => {
  const P = (rx, y) => [-rx, y], D = (m, rx, y, r, h, n = 20, e = 0, from = 0) => S.disc(m, 'z', P(rx, y), r, z - from, z - h, n, e), B = (m, rx0, y0, rx1, y1, h, e = 0, from = 0) => S.box(m, -rx1, y0, z - h, -rx0, y1, z - from, e);
  const ring = (m, rx, y, ro, ri, h) => { S.lathe(m, 'z', P(rx, y), [[ri, z - h], [ro - .6, z - h], [ro, z - h + .6], [ro, z]].map(([r, t]) => [r, t]), 24); S.lathe(m, 'z', P(rx, y), [[ri, z], [ri, z - h]], 24); };
  // Teile im Maß eines D-Steckers, gezeichnet mit der Entriegelung oben; side dreht alles um 90°, die Entriegelung zeigt dann nach rechts
  const local = (rx, y, side) => {
    const f = ([a, b, r = 0]) => side ? [-(rx + b), y - a, r] : [-(rx + a), y + b, r], poly = (m, p, h, e = 0, from = 0) => S.extrude(m, 'z', p.map(f), z - h, z - from, { e: [e, 0], caps: [1, 0], steps: 2 });
    return { poly, box: (m, a0, b0, a1, b1, h) => poly(m, [[a0, b0], [a1, b0], [a1, b1], [a0, b1]], h), dot: (m, c, r, h, e = 0) => S.disc(m, 'z', f(c), r, z - 1, z - h, 12, e),
      turn: (m, p, deg, h) => { const w = deg * Math.PI / 180; poly(m, p.map(([a, b]) => [a * Math.cos(w) + b * Math.sin(w), b * Math.cos(w) - a * Math.sin(w)]), h); },
      latch: () => { poly('silber', [[-5.4, 11, 2.4], [5.4, 11, 2.4], [5.4, 16.4, 2.4], [-5.4, 16.4, 2.4]], 3.4, .7); poly('silber', [[-3, 9], [3, 9], [4, 11.6], [-4, 11.6]], 2.8); },
      screws: () => { for (const c of [[-9.5, 9.5], [9.5, -9.5]]) screw(S, 'z', f(c), z, -1, 2.6); } };
  };
  return {
    D, B, ring, screws: (list, r = 3) => list.forEach(([rx, y]) => screw(S, 'z', P(rx, y), z, -1, r)),
    led: (m, rx, y) => { D('dunkel', rx, y, 1.9, .3, 14); D(m, rx, y, 1.5, 1, 14, .6); },
    ether: (rx, y, side) => { const L = local(rx, y, side); D('schwarzstahl', rx, y, 12.6, .8, 28); ring('schwarzstahl', rx, y, 11.6, 9, 2.4); D('dunkel', rx, y, 9.1, .9); L.poly('kunststoff', [[-7, 6.4, 1], [7, 6.4, 1], [7, -6.4, 1], [-7, -6.4, 1]], 1.5); L.box('dunkel', -5.9, -1.6, 5.9, 5, 1.6); L.box('dunkel', -3.6, -3.4, 3.6, -1.6, 1.6); L.box('dunkel', -2, -4.8, 2, -3.4, 1.6);
      for (let i = 0; i < 8; i++) L.box('chrom', -3.7 + i * 1, 3, -3.3 + i * 1, 4.8, 1.7); for (const u of [-1, 1]) L.box('silber', u * 6.6 - .5, -1.4, u * 6.6 + .5, 1.8, 1.8); L.latch(); L.screws(); },
    xlrF: (rx, y, side) => { const L = local(rx, y, side); D('schwarzstahl', rx, y, 12.6, .8, 28); ring('schwarzstahl', rx, y, 11.6, 8.6, 2.4); D('kunststoff', rx, y, 8.7, 1.6); for (const c of [[-3.6, 1.6], [3.6, 1.6], [0, -4]]) L.dot('dunkel', c, 1.5, 1.7); L.latch(); L.screws(); },
    xlrM: (rx, y, side) => { const L = local(rx, y, side); D('schwarzstahl', rx, y, 12.6, .8, 28); ring('schwarzstahl', rx, y, 11.6, 9.4, 2.4); D('dunkel', rx, y, 9.5, .9); for (const c of [[-3.6, 1.6], [3.6, 1.6], [0, -4]]) L.dot('messing', c, 1.25, 2.2, .4); L.box('schwarzstahl', -1.4, 8, 1.4, 9.6, 2.3); L.screws(); },
    // powerCON nach Foto: Eingang mit drei Messern im offenen Schacht, Ausgang größer mit Mittelzapfen und drei Stegen. s = Seite der Schrauben
    powerIn: (rx, y, s, r = 12) => { const L = local(rx, y, 0), k = r / 12; ring('schwarzstahl', rx, y, r, 8.7 * k, 3.4); D('dunkel', rx, y, 8.8 * k, .8, 28); for (const w of [0, 90, 180, 270]) L.turn('dunkel', [[-1.5, 8.6 * k], [1.5, 8.6 * k], [1.5, 10.2 * k], [-1.5, 10.2 * k]], w, 3.45); L.turn('silber', [[-2.6, 8.4 * k], [2.6, 8.4 * k], [2.6, 9.2 * k], [-2.6, 9.2 * k]], 0, 3.6);
      ring('kunststoff', rx, y, 7.6 * k, 6.6 * k, 1.6); for (const w of [-60, 60, 180]) L.turn('silber', [[-1.9, 4.7 * k], [1.9, 4.7 * k], [1.9, 5.7 * k], [-1.9, 5.7 * k]], w, 2.6); D('kunststoff', rx, y, 1.3, 1.6, 12); if (s) for (const v of [-1, 1]) screw(S, 'z', P(rx + s * 10, y + v * 12), z, -1, 2.6); },
    powerOut: (rx, y, s, r = 14.4) => { const L = local(rx, y, 0), k = r / 14.4; ring('schwarzstahl', rx, y, r, 11 * k, 3.6); D('dunkel', rx, y, 11.1 * k, .8, 28); for (const w of [0, 180]) L.turn('dunkel', [[-2, 10.8 * k], [2, 10.8 * k], [2, 12.4 * k], [-2, 12.4 * k]], w, 3.65); L.turn('silber', [[-3, 10.6 * k], [3, 10.6 * k], [3, 11.4 * k], [-3, 11.4 * k]], 0, 3.8); for (const w of [-90, 90]) L.turn('orange', [[-2.2, 8.9 * k], [2.2, 8.9 * k], [2.2, 9.7 * k], [-2.2, 9.7 * k]], w, 1.6);
      ring('kunststoff', rx, y, 7.9 * k, 6.3 * k, 3.4); ring('kunststoff', rx, y, 2.9 * k, 1.7 * k, 3.4); for (const w of [0, 120, 240]) L.turn('kunststoff', [[-.55, 2.6 * k], [.55, 2.6 * k], [.55, 6.5 * k], [-.55, 6.5 * k]], w, 3.2); if (s) for (const v of [-1, 1]) screw(S, 'z', P(rx + s * 12, y + v * 12), z, -1, 2.6); },
    knob: (rx, y, r = 4) => { D('silber', rx, y, r, 2.4, 20, .5); B('dunkel', rx - r * .8, y - .5, rx + r * .8, y + .5, 2.5); }, fuse: (rx, y, r = 7) => { D('kunststoff', rx, y, r, 3, 24, .8); D('gummi', rx, y, r * .72, 4.6, 24, .6); B('dunkel', rx - r * .5, y - .7, rx + r * .5, y + .7, 4.7); },
    button: (rx, y) => { B('dunkel', rx - 5.7, y - 3.1, rx + 5.7, y + 3.1, .5); B('griffschale', rx - 5.1, y - 2.5, rx + 5.1, y + 2.5, 3, .4); },
    miniUsb: (rx, y) => { B('silber', rx - 4.2, y - 2.6, rx + 4.2, y + 2.6, .8); B('dunkel', rx - 3.4, y - 1.8, rx + 3.4, y + 1.8, .9); B('kunststoff', rx - 2.4, y - .5, rx + 2.4, y + .5, 1); },
    usb: (rx, y, m) => { B('silber', rx - 6, y - 6, rx + 6, y + 6, .8); B(m, rx - 4.6, y - 4.6, rx + 4.6, y + 4.6, 1.2); B('dunkel', rx - 2.4, y - 2.6, rx + 2.4, y + 2, 1.3); },
  };
};
export const countersunk = (S, axis, c, t, dir, r) => { S.disc('schraube', axis, c, r, t - dir * .5, t + dir * .5, 24, .3); S.disc('kunststoff', axis, c, r * .72, t + dir * .5, t + dir * .7, 20, .1); S.disc('dunkel', axis, c, r * .3, t + dir * .7, t + dir * .75, 6); };
// Gewinde in der Mitte einer Platte
export const thread = (S, c, y, dir, r) => { const p = [[r + 2, y - dir * .2], [r + 2, y], [r, y]]; S.lathe('silber', 'y', c, dir > 0 ? p : p.reverse(), 24); const q = [[r, y], [r, y - dir * 6], [0, y - dir * 6]]; S.lathe('dunkel', 'y', c, dir > 0 ? q : q.reverse(), 24); };

// powerCON TRUE1 Ein- und Ausgang im Gummirahmen, Gummikappen durchsichtig. up: Rahmen steht hochkant, Kappen hängen links; sonst liegend, Kappen unten
function mains(S, B, z, cx, cy, up, h) {
  const f = (a, b, r = 0) => up ? [-(cx + b), cy - a, r] : [-(cx + a), cy + b, r], rect = (a, b, r) => [f(-a, -b, r), f(a, -b, r), f(a, b, r), f(-a, b, r)], at = a => { const [x, y] = f(a, -.5); return [-x, y]; };
  S.extrude('gummi', 'z', rect(35.4, 23.2, 9), z - h, z, { e: [Math.min(2, h / 2), 0], caps: [1, 0], holes: [rect(30, 18.5, 6)] }); B.powerIn(...at(-15), 0); B.powerOut(...at(14.6), 0);
  for (const a of [-15, 14.6]) { const p = [f(a - 8, -22.5), f(a + 8, -22.5), f(a + 8, -10.5)]; for (let i = 0; i <= 16; i++) { const w = (-40 + 260 * i / 16) * Math.PI / 180; p.push(f(a + 13.4 * Math.cos(w), -.5 + 13.4 * Math.sin(w))); } p.push(f(a - 8, -10.5)); S.extrude('gummi_klar', 'z', p, z - h - 1.5, z - h, { caps: [1, 0] }); }
}
// ---------- VIO X205: 150 × 485 × 240 ----------
function x205(a, M) {
  const S = start(M), { h, d } = a.dimensions, D = d / 2, top = [[75, D, 4], [75, 105], [55.5, -D, 5]];
  for (const [y0, y1, dir] of [[0, 12, -1], [h - 12, h, 1]]) {
    const e = dir > 0 ? [0, 3.5] : [3.5, 0], y = dir > 0 ? h : 0, rim = [], teeth = [], C = [0, 1], arc = (r, w0, w1, n, f) => { for (let i = 0; i <= n; i++) { const w = w0 + (w1 - w0) * i / n; f.push([C[0] + r * Math.sin(w), C[1] - r * Math.cos(w)]); } }, w0 = Math.PI - Math.acos(31 / 56);
    arc(56, -w0, w0, 48, rim); for (let i = 0; i <= 160; i++) { const w = -w0 + 2 * w0 * i / 160, r = 53.6 - 2.4 * (i % 5 < 2 ? 1 : 0); teeth.push([C[0] + r * Math.sin(w) * .98, C[1] - r * Math.cos(w) * .98]); }
    S.extrude('lack', 'y', mirror(top), y0, y1, { e, holes: [rim] });   // Mulde mit Rastplatte
    S.extrude('dunkel', 'y', rim, y - dir * 5, y - dir * 4.4, { caps: dir > 0 ? [0, 1] : [1, 0] }); S.extrude('kunststoff', 'y', teeth, Math.min(y - dir * 4.4, y - dir * 1), Math.max(y - dir * 4.4, y - dir * 1));
    thread(S, C, y - dir * .8, dir, 5); for (const [x, z] of [[-41, 1], [41, 1], [0, -40]]) countersunk(S, 'y', [x, z], y - dir * 1, dir, 5.5); for (const x of [-47.5, 47.5]) screw(S, 'y', [x, D - 11], y - dir * .85, dir, 4);
    const r0 = dir > 0 ? h - 43 : 10, r1 = dir > 0 ? h - 10 : 43; S.extrude('lack', 'y', mirror([[56.6, -94], [54.9, -D + .4, 5]]), r0, r1, { e: dir > 0 ? [4, 0] : [0, 4], caps: dir > 0 ? [1, 0] : [0, 1] });
  }
  S.extrude('lack', 'y', mirror([[74.6, 104], [57.6, -95], [51.4, -110]]), 11, h - 11);
  for (const s of [-1, 1]) for (const y of [26, h - 26]) countersunk(S, 'x', [-2, y], s * 66.1, s, 8.6);
  grille(S, { x0: -74, x1: 74, y0: 13.5, y1: h - 13.5, z: D - 1.6, depth: 15, pitch: 8.2, free: [[-29, 44, 29, 67]] }); plate(S, 'schild_dunkel', 0, -26, 47.5, 26, 63.5, D - 1.6, D);
  const z = -111.4; S.box('blech', -51, 46, z + .1, 51, 440, -109, 0); S.decal('feld_x205', -1, -51, 46, 51, 440, z);
  const R = back(S, z); R.screws([-46.5, 46.5].flatMap(x => [435, 339, 243, 147, 51].map(y => [x, y])).concat([[0, 435], [0, 51]]), 3.8); R.screws([-38, 38].flatMap(x => [268, 188, 118].map(y => [x, y])).concat([[-35, 310], [35, 310]]), 3.2);
  R.ether(-24, 412, 1); R.ether(-24, 387, 1); R.xlrF(23, 412, 1); R.xlrM(23, 387, 1); R.led('gruen', -31.5, 369.7); R.led('gelb', -31.5, 364.7); R.led('gelb', -31.5, 352.7); ['rot', 'gruen', 'gelb', 'gruen'].forEach((m, i) => R.led(m, 22, 368 - i * 5));
  R.usb(-31, 324.5, 'dunkel'); R.knob(28, 341); R.knob(28, 322); R.fuse(-31, 86); R.powerIn(-4, 75, -1); R.powerOut(24, 75, 1);
  return M;
}
// ---------- VIO X206: 210 × 650 × 270 ----------
function x206(a, M) {
  const S = start(M), { w, h, d } = a.dimensions, D = d / 2, X = w / 2, V = v => v - D, half = z => z > 120 ? X : 71 + (X - 71) * (z + D) / (120 + D);
  const cap = [[X, D, 5], [X, 120], [half(-D), -D, 6]], notch = mirror([[X, D, 5], [X, 120], [100.5, V(225)], [86.5, V(213)], [75.5, V(131)], [half(V(117)), V(116)], [half(-D), -D, 6]]);
  const grip = [[-61, V(70), 10], [61, V(70), 10], [55, V(25), 9], [-55, V(25), 9]], steel = mirror([[84, V(261), 9], [94, V(251), 6], [91, V(228), 3], [79.5, V(219), 2], [67.5, V(128), 2], [76, V(115), 3], [72, V(82), 8], [62, V(74), 6]]);
  for (const dir of [-1, 1]) {
    const y = dir > 0 ? h : 0, at = v => y - dir * v, seg = (m, poly, v0, v1, o) => S.extrude(m, 'y', poly, Math.min(at(v0), at(v1)), Math.max(at(v0), at(v1)), o), e = r => dir > 0 ? [0, r] : [r, 0];
    seg('lack', mirror(cap), 18, 12, { holes: [grip] }); seg('lack', notch, 12, .5, { e: e(4), holes: [grip] });
    seg('kunststoff', steel, 1.4, .3, { e: e(.4) }); thread(S, [0, 9], at(.25), dir, 5);   // Stahlplatte mit M10 und Rastlöchern
    for (let i = 0; i < 18; i++) { const t = (i + .5) / 18 * 2 * Math.PI; S.disc('dunkel', 'y', [35 * Math.sin(t), 9 + 35 * Math.cos(t)], 3.7, at(.3), at(.24), 14); }
    for (const [x, v, r] of [[54, 138, 8], [50, 215, 6], [0, 85, 6]]) for (const s of x ? [-1, 1] : [1]) countersunk(S, 'y', [s * x, V(v)], at(.75), dir, r); for (const [x, v] of [[81, 250], [59, 86]]) for (const s of [-1, 1]) { S.disc('dunkel', 'y', [s * x, V(v)], 4.4, at(.3), at(.24), 18); } for (const s of [-1, 1]) screw(S, 'y', [s * 55, V(253)], at(.85), dir, 4);
    // Griff hinten: Wangen mit Schräge, dahinter die Griffmulde
    const cheek = [[-64, at(17)], [-D, at(17)], [-D, at(54), 5], [-108, at(84), 6], [-64, at(84)]];
    for (const s of [-1, 1]) { const side = (x, z) => s * (x > 65 ? half(z) - .2 : 57); S.extrude('lack', 'x', cheek, 57, 71, { warp: ([x, yy, z]) => [side(x, z), yy, z] }); S.extrude('lack_schatten', 'x', cheek.map(([z, y], i) => [z + (i ? 1.5 : 0) * (i < 3 ? 1 : 0), y]), 0, .3, { warp: ([x, yy, z]) => [s * (56.8 - x), yy, z], caps: [1, 1] }); }
    S.quad('lack_schatten', [[-60, at(17), V(70)], [60, at(17), V(70)], [60, at(86), V(70)], [-60, at(86), V(70)]], [0, 0, -1]); S.quad('lack_schatten', [[-60, at(80), V(71)], [60, at(80), V(71)], [60, at(88), -108], [-60, at(88), -108]], [0, dir, -.2]);
  }
  S.extrude('lack', 'y', mirror([[X - .4, 121], [half(-64) - .2, -64]]), 17, h - 17); S.extrude('lack', 'y', mirror([[half(-63) - .2, -63], [half(-100) - .2, -100], [half(-108) - 1.5, -108]]), 84, h - 84);
  const zc = -104; S.quad('lack', [[-70, 88, -108.1], [70, 88, -108.1], [70, h - 88, -108.1], [-70, h - 88, -108.1]], [0, 0, -1]); for (const y of [103, h - 103]) { S.disc('schraube', 'z', [0, y], 6.4, -108, -108.8, 20, .3); S.disc('dunkel', 'z', [0, y], 4, -108.8, -108.9, 16); }
  const nx = (x, z) => half(z) - .2 + x;   // Seiten: links (von vorn) Gummi mit Rippen, rechts Mulden dafür
  for (const y0 of [49, h - 69]) for (const [z0, z1] of [[-107, -28], [22, 101]]) {
    const on = (s, x) => ([, yy, z]) => [s * nx(x, z), yy, z], R = (m, za, ya, zb, yb, x, s, r = 0) => S.extrude(m, 'x', [[za, ya, r], [zb, ya, r], [zb, yb, r], [za, yb, r]], 0, 1, { warp: ([t, yy, z]) => [s * nx(t * x, z), yy, z], caps: [0, 1] });
    R('gummi', z0, y0, z1, y0 + 20, 2.6, -1, 3); for (const g of [0, 1]) for (let i = 0; i < 4; i++) R('dunkel', z0 + 14.5 + g * 32 + i * 4.8, y0 + 4, z0 + 17.5 + g * 32 + i * 4.8, y0 + 16, 2.7, -1);
    for (const f of [.095, .5, .905]) { const z = z0 + (z1 - z0) * f, x = -nx(1.8, z); screw(S, 'x', [z, y0 + 10], x, -1, 4); }
    R('dunkel', z0 + 1, y0 + .6, z1 - 1, y0 + 19.4, .25, 1, 3); R('lack', z0 + 2.4, y0 + .9, z1 - 1.2, y0 + 17.2, .4, 1, 2.6);   // Mulde: Schattenkante oben und vorn
  }
  for (const s of [-1, 1]) for (const y of [38, h - 38]) countersunk(S, 'x', [-2, y], s * nx(.2, -2), s, 9);
  grille(S, { x0: -X + .8, x1: X - .8, y0: 19.5, y1: h - 19.5, z: D - 1.6, depth: 15, pitch: 9.2, edge: 5, free: [[-33, 45, 33, 71]] }); plate(S, 'schild_dunkel', 0, -30.5, 49.5, 30.5, 66.5, D - 1.6, D);
  for (const s of [-1, 1]) S.box('silber', s > 0 ? X - 1.4 : -X + .2, 311, 119, s > 0 ? X - .2 : -X + 1.4, 341, 129);   // Sichtfenster der Hornstellung
  const z = -109.6; S.box('blech', -70, 115, z + .1, 70, 535, -107); S.decal('feld_x206', -1, -70, 115, 70, 535, z);
  const B = back(S, z); B.screws([-65, 65].flatMap(x => [531, 426, 326, 226, 121].map(y => [x, y])).concat([[0, 531], [0, 121]]), 2.8); B.screws([[-48, 430], [48, 430], [31, 492], [48, 505], [24, 160]], 2.8);
  B.ether(-41, 502, 0); B.ether(-16, 502, 0); B.xlrF(-41, 466, 0); B.xlrM(-16, 466, 0); B.led('gruen', 1, 494); B.led('gelb', 6, 494); B.led('gelb', 18, 494); ['rot', 'gruen', 'gelb', 'gruen'].forEach((m, i) => B.led(m, 41, 478 - i * 5)); B.usb(46, 494.5, 'weiss'); B.knob(24, 468);
  for (const x of [-41, -16]) { B.B('dunkel', x - 5, 443, x + 5, 448, .5); B.B('silber', x - 3, 443.6, x + .5, 447.4, 1.6, .3); }
  B.powerIn(-40, 147, -1); B.powerOut(-12, 147, 1); B.fuse(24, 141);
  S.box('gummi', -54, 187, -112.5, 53, 405, z + .2);   // Kühlkörper: elf gewölbte Rippen
  const arc = []; for (let i = 0; i <= 12; i++) { const y = 187 + 218 * i / 12; arc.push([-114 - 7.6 * Math.sin(Math.PI * i / 12), y]); }
  for (let i = 0; i < 11; i++) { const x = -53 + i * 10.3; S.extrude('rippen', 'x', [[-112, 187], [-112, 405], ...arc.toReversed()], x, x + 3.2); } for (const y of [221, 253, 312, 366]) S.box('kunststoff', -14, y - 11, -115.5, 14, y + 11, -112);
  for (const x of [-50, 50]) for (const y of [200, 296, 391]) screw(S, 'z', [x, y], -113, -1, 4.4);
  return M;
}
// ---------- VIO L208: 600 × 260 × 390, Ursprung = Mitte ----------
function l208(a, M) {
  const S = start(M), { w, h, d } = a.dimensions, X = w / 2, H = h / 2, D = d / 2, top = z => 127 - 27 * (163 - z) / 304, IN = 273;
  const pocket = [[-38, 24, 13], [-38, -26, 13], [68, -34, 13], [68, 33, 13]], slot = [[-177, 63, 8], [-143, 68, 8], [-143, -61, 8], [-168, -50, 12], [-177, -34, 10]];
  const side = [[-D, top(-D), 9], [163, 127, 5], [163, 86, 9], [D - 1, 86, 6], [D - 1, -86, 6], [163, -86, 9], [163, -127, 5], [-137, -101, 5], [-141, -84, 8], [-172, -73, 24], [-D, -42, 26]];
  for (const s of [-1, 1]) {
    S.extrude('lack', 'x', side, s > 0 ? IN : -X + .6, s > 0 ? X - .6 : -IN, { e: s > 0 ? [0, 4.5] : [4.5, 0], holes: [pocket, slot] }); S.quad('dunkel', [[s * (IN + .3), -40, -42], [s * (IN + .3), -40, 72], [s * (IN + .3), 40, 72], [s * (IN + .3), 40, -42]], [s, 0, 0]);
    for (const y of [-72, 72]) countersunk(S, 'x', [174, y], s * (X - .8), s, 5); for (const y of [-66, 66]) screw(S, 'z', [s * 248, y], -135.6, -1, 3.4, 'silber');
  }
  S.extrude('lack', 'x', [[-134, top(-134)], [163, 127, 4], [182, 126.6, 3], [182, -126.6, 3], [163, -127, 4], [-134, -101.4]], -IN, IN);
  S.extrude('lack', 'y', [[-285, -124], [-285, -D + .6], [-136, -D + .6, 6], [-82, -141, 14], [82, -141, 14], [136, -D + .6, 6], [285, -D + .6], [285, -124]], 84, 100, { e: [2.5, 4], warp: ([x, y, z]) => [x, y + top(Math.min(z, -133)) - 100, z] });   // Dach über der Rückseite
  S.box('kunststoff', -268, -92, -135.4, 268, 86, -133); for (const s of [-1, 1]) S.box('dunkel', Math.min(s * 230, s * 268), -76, -136, Math.max(s * 230, s * 268), 80, -135);
  // Verstärkerfeld hinter den Regenklappen: Netz links, Signal rechts (von hinten), Lage nach Handbuch und Maßzeichnung
  const z = -135.8, B = back(S, z); S.box('blech', -210, -80, z + .1, 210, 64, -135); S.decal('feld_l208_io', -1, 88, -80, 210, 64, z); S.decal('feld_l208_netz', -1, -210, -80, -133, 64, z);
  B.B('dunkel', -133, -63, 87, 45, .3); for (let i = 0; i < 12; i++) B.B('rippen', -133, -62 + i * 9.5, 87, -59 + i * 9.5, 3); B.screws([-202.5, -101, 100.4, 200.8].flatMap(x => [[x, 55], [x, -71.5]]).concat([[200.8, -8.7]]), 3.6);
  B.xlrF(136.4, 24.7, 1); B.xlrM(136.4, -.5, 1); B.ether(170.7, 24.7, 1); B.ether(170.7, -.7, 1); ['rot', 'gruen', 'gelb', 'gruen'].forEach((m, i) => B.led(m, 104.6, 34.8 - i * 5.1)); B.led('gelb', 160.5, -17.7); B.led('gruen', 160.5, -22.9); B.led('gruen', 160.5, -34.8);
  for (const [x, y] of [[104.6, -.5], [104.6, -49.5], [130.7, -49.5]]) B.knob(x, y, 4.2); B.miniUsb(150, -51.2); B.screws([[113, 41.5], [164.5, 41.5], [89.5, 21.2], [190, 21.2], [90, -9], [89.5, -39.2], [190, -39.2], [113, -59.4], [164.5, -59.4]], 2.6);
  B.fuse(-167, 21.5, 6.5); mains(S, B, z, -178.2, -27.3, true, 4);
  // Stoffklappen über den Anschlüssen, leicht faltig
  const cloth = (x0, x1, y0, y1, z, amp, k) => { const n = 22, m = 16, f = (i, j) => { const u = i / n, v = j / m, b = Math.min(1, 6 * Math.min(u, 1 - u)); return [x0 + (x1 - x0) * u, y1 + (y0 - y1) * v, z - amp * b * (v * .9 + .25) * (1 + .3 * Math.sin(u * 9 + k + v * 2.4) + .22 * Math.sin(u * 4 - v * 6 + k * 2))]; };
    const nrm = (i, j) => { const A = f(Math.min(n, i + 1), j), B = f(Math.max(0, i - 1), j), C = f(i, Math.min(m, j + 1)), E = f(i, Math.max(0, j - 1)), p = A.map((v, q) => v - B[q]), r = C.map((v, q) => v - E[q]), o = [p[1] * r[2] - p[2] * r[1], p[2] * r[0] - p[0] * r[2], p[0] * r[1] - p[1] * r[0]]; return o[2] < 0 ? o : o.map(v => -v); };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) S.quad(i % (n - 1) && j % (m - 1) ? 'stoff_klar' : 'stoff', [f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)], [nrm(i, j), nrm(i + 1, j), nrm(i + 1, j + 1), nrm(i, j + 1)]);
    for (const [i0, i1] of [[0, 1], [n, n - 1]]) for (let j = 0; j < m; j++) { const p = f(i0, j), q = f(i0, j + 1); S.quad('stoff_klar', [p, q, [q[0], q[1], -135], [p[0], p[1], -135]], [i0 ? 1 : -1, 0, 0]); } for (let i = 0; i < n; i++) { const p = f(i, m), q = f(i + 1, m); S.quad('stoff_klar', [p, q, [q[0], q[1], -135], [p[0], p[1], -135]], [0, -1, 0]); } };
  cloth(-52, 52, -62, 82, -139.5, 1.5, 1); for (const s of [-1, 1]) cloth(Math.min(s * 50, s * 221), Math.max(s * 50, s * 221), -98, 83, -141, 9, s * 2 + 3); S.box('gummi', -48, -90, -141.5, 48, -64, -135, 1);
  // Rigging hinten: zwei Bleche mit Lochreihen für die Winkel, Steckbolzen
  const rig = [[-130, 99.5], [-160, 97, 3], [-187, 93, 6], [-187, 16, 4], [-181, -6, 6], [-188, -44, 6], [-190, -92, 9], [-172, -99, 6], [-130, -101]], HOLES = [...[82, 70, 57.5, 45, 33].map(y => [-177, y]), ...[85, 73, 61, 48.5, 36, 24].map(y => [-162, y]), [-186.5 + 4, -73]];
  for (const s of [-1, 1]) S.extrude('schwarzstahl', 'x', rig, s > 0 ? 5 : -10, s > 0 ? 10 : -5, { holes: HOLES.map(([z, y]) => Array.from({ length: 10 }, (_, i) => [z + 4.4 * Math.cos(i * .2 * Math.PI), y + 4.4 * Math.sin(i * .2 * Math.PI)])) });
  const pin = (c, x0, s) => S.lathe('chrom', 'x', c, (p => s > 0 ? p : p.map(([r, t]) => [r, -t]).toReversed())([[0, x0], [4.3, x0], [4.3, x0 + 24], [6.5, x0 + 24], [6.5, x0 + 26], [4, x0 + 29], [7.5, x0 + 34], [7.5, x0 + 35.5], [3.4, x0 + 38.5], [2.6, x0 + 39.4], [0, x0 + 39.4]]), 18);
  pin([-166, 88], -13, 1); pin([-165, 0], -13, -1); pin([-181, -73], -13, 1); S.box('schwarzstahl', -33, 98, -141, 33, 102.8, -112, 1); for (const x of [-24, 24]) S.disc('dunkel', 'y', [x, -126], 3, 102.8, 102.9, 14);
  // Rigging vorn: Schienen neben dem Gitter, Klammern, Steckbolzen in den Ecken
  for (const s of [-1, 1]) {
    const x = (p, q) => s > 0 ? [p, q] : [-q, -p], B = (m, p, y0, z0, q, y1, z1, e) => { const [u, v] = x(p, q); S.box(m, u, y0, z0, v, y1, z1, e); };
    B('schwarzstahl', 257.5, -122, 178, 272.5, 122, 188, 1); for (const t of [-1, 1]) { const y = (p, q) => t > 0 ? [p, q] : [-q, -p], C = (m, p, y0, z0, q, y1, z1, e) => { const [u, v] = y(y0, y1); B(m, p, u, z0, q, v, z1, e); };
      C('schwarzstahl', 259, 88, 166, 263.5, H, D, 1); C('schwarzstahl', 267, 88, 166, 271.5, H, D, 1); C('schwarzstahl', 258, 36, 182, 272, 66, 192.5, 1.4); C('gummi', 258.5, 26, 182, 271.5, 32, 191, 1); C('silber', 263.7, 92, 181, 266.8, 112, 189);
      S.lathe('chrom', 'x', [180, t * 113.5], (p => s > 0 ? p : p.map(([r, q]) => [r, -q]).toReversed())([[0, 252], [5, 252], [5, 276], [8.5, 276.5], [8.5, 279], [4.6, 283], [9, 289], [9, 291], [4, 296], [3, X], [0, X]]), 20); }
  }
  grille(S, { x0: -256, x1: 256, y0: -125.6, y1: 125.6, z: D - 3.4, depth: 11, pitch: 9.6, edge: 3, free: [[-249, -20, -151, 26], [151, -20, 249, 26]] });
  for (const [k, x0] of [[0, -243], [1, 157]]) { S.extrude('blech', 'z', [[x0 - 5, -13.5, 5], [x0 + 91, -13.5, 5], [x0 + 91, 20.5, 5], [x0 - 5, 20.5, 5]], D - 4, D - 1.2, { e: [0, 2] }); plate(S, 'schild_schiefer', k, x0 + 2, -7.5, x0 + 84, 14.5, D - 2, D); }
  S.box('schwarzstahl', -4, 60, -181, 4, H, -160);   // Arm des Elements darüber, er steckt zwischen den Blechen
  M.part('winkel'); M.box('black', -4, -H, -181, 4, -96, -160);   // eigener Arm zum Element darunter
  return M;
}
// ---------- VIO S118R: 720 × 520 × 695 ----------
function s118r(a, M) {
  const S = start(M), { w, h, d } = a.dimensions, X = w / 2, D = d / 2, IN = 296, mid = h / 2, G = 5, F = D - 20, R = -D + 24, rect = (x, y0, y1, r = 0) => [[-x, y0, r], [x, y0, r], [x, y1, r], [-x, y1, r]];
  // Gehäuse in vier Teilen: Rückwand mit Schacht, Mitte, Seiten mit Griffausschnitten, Frontrahmen
  S.extrude('lack', 'z', [[-X, G, 4.5], [X, G, 4.5], [X, h - G], [-X, h - G]], -D, R, { holes: [rect(97, 11, h - G - 4, 1)], caps: [1, 0] }); S.box('lack', -IN, G, R, IN, h - G, F);
  const frame = s => [[s * 140 - 57, mid + 118, 24], [s * 140 + 57, mid + 118, 24], [s * 140 + 81, mid - 10, 5], [s * 140 + 81, mid - 41, 5], [s * 140 + 62, mid - 118, 24], [s * 140 - 62, mid - 118, 24], [s * 140 - 81, mid - 41, 5], [s * 140 - 81, mid - 10, 5]];
  for (const s of [-1, 1]) {
    const x = (p, q) => s > 0 ? [p, q] : [-q, -p]; S.extrude('lack', 'x', [[R, G], [F, G], [F, h - G], [R, h - G]], ...x(IN, X), { holes: [frame(-1), frame(1)], caps: s > 0 ? [0, 1] : [1, 0] });
    for (const k of [-1, 1]) {
      const c = k * 140, up = [[c - 43, mid + 102, 13], [c + 43, mid + 102, 13], [c + 57, mid - 5, 3], [c - 57, mid - 5, 3]], low = [[c - 57, mid - 46, 3], [c + 57, mid - 46, 3], [c + 46, mid - 102, 13], [c - 46, mid - 102, 13]];
      S.extrude('kunststoff', 'x', frame(k), ...x(X - 14, X - 1), { e: s > 0 ? [0, 2] : [2, 0], holes: [up, low], caps: s > 0 ? [0, 1] : [1, 0] });
      const P = (z, y, t) => [s * t, mid + y, c + z];   // Griffschale: läuft nach innen zu
      for (const [y0, y1, w0, w1] of [[102, -5, 43, 57], [-46, -102, 57, 46]]) { const deep = X - 60, q = [[-w0, y0], [w0, y0], [w1, y1], [-w1, y1]], z = q.map(([u, v]) => [u * .72, v + (y0 > 50 ? (v > 0 ? -22 : 0) : (v < -60 ? 16 : 0))]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, my = (q[i][1] + q[j][1]) / 2 - (y0 + y1) / 2, mz = (q[i][0] + q[j][0]) / 2; S.quad('griffschale', [P(...q[i], X - 13), P(...q[j], X - 13), P(...z[j], deep), P(...z[i], deep)], [s * .5, -Math.sign(Math.round(my)) * (Math.abs(my) > 20 ? 1 : 0), -Math.sign(Math.round(mz)) * (Math.abs(mz) > 20 ? 1 : 0)]); } S.quad('gummi', z.map(p => P(...p, deep)), [s, 0, 0]); }
      const [b0, b1] = x(X - 12, X - .2); S.box('kunststoff', b0, mid - 41, c - 70, b1, mid - 9, c + 70, 2.5); const u = s > 0 ? -1 : 1, q = [[-52, -36], [52, -36], [52, -14], [-52, -14]]; S.quad('schild_silber', q.map(([z, y]) => [s * (X - .05), mid + y, c + z * u]), [s, 0, 0], [[0, .745], [1, .745], [1, .505], [0, .505]]);
      for (const [z, y] of [[-30, 110], [30, 110], [-58, 50], [58, 50], [-74, -25], [74, -25], [-32, -110], [32, -110]]) screw(S, 'x', [c + z, mid + y], s * (X - 1), s, 3.6);
    }
  }
  S.extrude('lack', 'z', [[-X, G, 4.5], [X, G, 4.5], [X, h - G], [-X, h - G]], F, D, { e: [0, 1.6], holes: [rect(X - 18, G + 4, h - G - 4)], caps: [0, 1], steps: 2 });
  // Deckel mit zwei Führungsnuten, unten die passenden Kufen; Stahlplatte M20 und Stapelmulden
  const groove = [[-X, D, 3], [-X, -D, 3], [-137, -D], [-137, D - 42], [-66, D - 42], [-66, -D], [66, -D], [66, D - 42], [137, D - 42], [137, -D], [X, -D, 3], [X, D, 3]], disc = (x, z, r) => Array.from({ length: 40 }, (_, i) => [x + r * Math.cos(i * Math.PI / 20), z + r * Math.sin(i * Math.PI / 20)]);
  const cups = [-1, 1].flatMap(s => [-1, 1].map(t => [[s * 289, t * 145], [s * 337, t * 145], [s * 337, t * 243], [s * 289, t * 243]])), feet = [[292, -298, 26], [-292, -298, 26]];
  S.extrude('lack', 'y', groove, h - G, h, { holes: [disc(0, -30, 62), ...feet.map(f => disc(...f)), ...cups], caps: [0, 1] }); for (const s of [-1, 1]) S.box('lack', Math.min(s * 68, s * 135), 0, -D + 6, Math.max(s * 68, s * 135), G + 1, D - 46, 1.5);
  S.disc('silber', 'y', [0, -30], 61, h - G, h - 1, 48, .6); thread(S, [0, -30], h - .8, 1, 10); for (const [x, z] of [[-30, -60], [30, -60], [-30, 0], [30, 0]]) screw(S, 'y', [x, z], h - 1, 1, 4.5); for (const [x, z] of feet) { S.disc('silber', 'y', [x, z], 25.4, h - G, h - 1, 32, .5); S.disc('dunkel', 'y', [x, z], 4.5, h - 1, h - .95, 14); }
  grille(S, { x0: -X + 18.6, x1: X - 18.6, y0: G + 4.5, y1: h - G - 4.5, z: D - 2.6, depth: 14, pitch: 9.2, edge: 3, free: [[-338, mid - 27, -244, mid + 19], [244, mid - 27, 338, mid + 19]] });
  for (const [k, x0] of [[0, -332], [1, 248]]) { S.extrude('blech', 'z', [[x0 - 5, mid - 20.5, 5], [x0 + 89, mid - 20.5, 5], [x0 + 89, mid + 12.5, 5], [x0 - 5, mid + 12.5, 5]], D - 3, D - 1, { e: [0, 1.6] }); plate(S, 'schild_silber', k, x0 + 1, mid - 15, x0 + 83, mid + 7, D - 2, D); }
  // Rückseite: Rollenbretter-Gewinde, Schrauben, Verstärkerschacht mit Kühlkörper und Regenklappe
  for (const s of [-1, 1]) { for (const x of [241, 321]) for (const y of [h - 39, h - 99.5, 102, 41]) { S.disc('schwarzstahl', 'z', [s * x, y], 5.4, -D, -D - .02, 18); S.disc('dunkel', 'z', [s * x, y], 3.8, -D - .02, -D - .04, 14); } for (const y of [h - 69, 71]) countersunk(S, 'z', [s * 281, y], -D + .75, -1, 8.4); }
  const z = R - .4; S.box('dunkel', -97, 10, R - .1, 97, h - 8, R + 4); S.decal('feld_s118r', -1, -95, 12, 95, 412, z); const B = back(S, z);
  const shift = 62, top = 351, bot = 85, x0 = -72, x1 = 56; S.box('gummi', -x1, bot, z - 3, -x0, top, z);   // Rippen laufen schräg, senkrecht, schräg
  for (let i = -6; i < 19; i++) { const x = x0 + i * 10.4, L = [[x - shift, top], [x, top - 72], [x, bot + 78], [x + shift, bot]], C = [];
    for (let k = 0; k < 3; k++) { let [p, q] = [L[k], L[k + 1]]; const cut = (p, q, v) => { const t = (v - p[0]) / (q[0] - p[0]); return [v, p[1] + (q[1] - p[1]) * t]; }; if (Math.max(p[0], q[0]) < x0 + 2 || Math.min(p[0], q[0]) > x1 - 2) continue; if (p[0] < x0 + 2) p = cut(p, q, x0 + 2); if (q[0] > x1 - 2) q = cut(p, q, x1 - 2); if (!C.length) C.push(p); C.push(q); }
    if (C.length < 2) continue; const W = 2.1; S.extrude('rippen', 'z', [...C.map(([u, v]) => [-(u - W), v]), ...C.toReversed().map(([u, v]) => [-(u + W), v])], z - 16, z - 2.5, { caps: [1, 0] }); }
  for (const x of [-68, 52]) for (const y of [338, 257, 177, 97]) screw(S, 'z', [-x, y], z - 3, -1, 4); B.screws([[-88, 257], [88, 257], [-88, 138], [88, 138], [-88, 23], [1, 23], [1, 43], [88, 23]], 3);
  for (let i = 0; i < 15; i++) for (const [y0, y1] of [[64.6, 81], [44.6, 61.8], [27.5, 41.8]]) B.B('dunkel', -81 + i * 5, y0, -78.6 + i * 5, y1, .4); B.fuse(3, 71, 6.2);
  // Netz: powerCON Ein- und Ausgang im Gummirahmen, Gummikappen durchsichtig
  mains(S, B, z, 50, 42.6, false, 6); B.D('weiss', 48.5, 57, 1.8, .6, 14);
  // Anschlussfeld hinter der Regenklappe, Lage nach dem Bedienfeld im Handbuch
  S.decal('feld_s118r_io', -1, -95, 356, 95, 508, z); S.extrude('kunststoff', 'z', [[86.3, 452.4, 2], [86.3, 507, 2], [-20.5, 507, 2], [-20.5, 452.4, 2]], z - .2, z, { caps: [0, 0] });
  B.ether(-37.9, 479.3, 0); B.ether(-11.3, 479.3, 0); B.xlrF(36.3, 480.9, 0); B.xlrM(67.8, 479.9, 0); B.led('gruen', -71.1, 469.8); B.led('gelb', -64.7, 469.8); B.led('gelb', -58.4, 469.8);
  B.knob(-66.5, 433, 4.6); B.knob(-44.1, 433, 4.6); B.knob(67.8, 418.2, 4.6); B.knob(67.8, 388.1, 4.6); B.button(-15.5, 434.4); B.button(33, 434.4); B.button(67.8, 445.5); B.button(-15.7, 405.7); B.led('gelb', 21.7, 434.4); B.led('gelb', -15.5, 413.2); B.usb(-66.5, 408, 'dunkel');
  ['rot', 'gruen', 'gelb', 'gruen'].forEach((m, i) => B.led(m, 21.7, 405.8 - i * 6.24)); B.screws([[-81.6, 480.6], [11.4, 480], [-55.4, 424.5], [57.6, 445.5], [38.9, 362.3]], 3);
  // Regenklappe oben, durchsichtig
  S.extrude('stoff_klar', 'x', [[R, h - 12], [-D + 3, h - 12, 3], [-D, 360, 3], [-D + 7, 356], [R, 360]], -90, 90, { caps: [0, 0] });
  for (const [x0, x1] of [[-94, -90], [90, 94]]) S.extrude('stoff', 'x', [[R, h - 12], [-D + 3, h - 12, 3], [-D, 360, 3], [-D + 7, 356], [R, 360]], x0, x1); S.box('stoff', -90, 357, -D + .6, 90, 366, -D + 4); 
  return M;
}
export const SPEAKERS = { dbtechnologies_vio_x205: x205, dbtechnologies_vio_x206: x206, dbtechnologies_vio_l208: l208, dbtechnologies_vio_s118r: s118r };
