// Scheinwerfer: eigene, vereinfachte Formen, keine Herstellerdateien und keine Logos. Beschreibung: docs/scheinwerfer.md
// Maße in mm, x nach rechts, y nach oben. Ursprung = Mitte des Rohrs, an dem die Klammer sitzt. Gezeichnet leuchtet die Lampe waagerecht nach vorn (z).
import { Solid } from './solid.mjs';
import { MATERIALS } from './speakers.mjs';

const circle = (r, n = 48, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * 2 * Math.PI), cy + r * Math.sin(i / n * 2 * Math.PI)]);
const rect = (x0, y0, x1, y1, r = 0) => [[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]];

/** Stufenlinse mit Halogenlampe, Bügel, C-Klammer und vier Torblenden. Lage von Linse, Drehpunkt und Blenden steht im Artikel (beam, motion) */
function fresnel(a, M) {
  const S = new Solid(M, Object.fromEntries(Object.entries(MATERIALS).map(([k, m]) => [k, m.tile])));
  const joint = id => a.motion.find(j => j.id === id), P = joint('neigung').origin[1], { lens, doors } = a.beam, R = lens.d / 2, zl = lens.origin[2], W = 88, H = 98, B = 112;
  const at = p => p.map(([x, y, ...r]) => [x, y + P, ...r]), knob = (x0, x1, y, z, r) => { S.disc('kunststoff', 'x', [z, y], r, x0, x1, 20, 2); for (let i = 0; i < 6; i++) { const w = i / 6 * 2 * Math.PI; S.disc('kunststoff', 'x', [z + r * .86 * Math.cos(w), y + r * .86 * Math.sin(w)], r * .28, x0, x1, 10, 1.5); } };

  // C-Klammer am Rohr, Zapfen zum Bügel
  S.extrude('lampe_blech', 'x', [[28, -28, 3], [36, -28, 3], [36, 12, 12], [16, 34.5, 14], [-16, 34.5, 14], [-36, 12, 12], [-36, -46, 6], [28, -46, 6], [28, -36, 2], [-27.5, -36, 2], [-27.5, 10, 14], [-12, 26, 12], [12, 26, 12], [28, 10, 12]], -17, 17, { e: 1.5 });
  S.lathe('chrom', 'y', [0, 0], [[5, -36], [5, -27], [9, -27], [9, -25.2], [0, -25.2]], 18); S.lathe('chrom', 'y', [0, 0], [[0, -62], [7, -62], [7, -46]], 18);

  // Bügel
  M.part('drehung'); const X = W + 12, top = -62, t = 5;
  S.extrude('lampe_blech', 'z', [[-X - t, P - 18, 3], [-X, P - 18, 1], [-X, top - t, 10], [X, top - t, 10], [X, P - 18, 1], [X + t, P - 18, 3], [X + t, top, 15], [-X - t, top, 15]], -16, 16, { e: 1 });
  S.lathe('chrom', 'y', [0, 0], [[13, top - t - 9], [13, top - t]], 6); S.lathe('lampe_blech', 'y', [0, 0], [[15, top], [15, top + 5], [8, top + 5]], 24);

  // Gehäuse
  M.part('neigung'); const zb = -118, zf = zl - 10;
  S.extrude('lampe', 'z', at([[-W, -H + 16, 20], [-W + 26, -H, 14], [W - 26, -H, 14], [W, -H + 16, 20], [W, H - 26, 26], [W - 34, H, 18], [-W + 34, H, 18], [-W, H - 26, 26]]), zb, zf, { e: 4 });
  for (let i = -4; i <= 4; i++) S.box('lampe', i * 11.5 - 1.4, P + H - 2, zb + 18, i * 11.5 + 1.4, P + H + 10, zf - 14, 1);   // Kühlrippen oben, dazwischen Luftschlitze
  for (let i = -4; i < 4; i++) S.box('dunkel', i * 11.5 + 2.4, P + H - 1, zb + 24, i * 11.5 + 9.1, P + H + .4, zf - 20);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const y = P - 66 + i * 14.5; if (Math.abs(y - P) > 24) S.box('lampe', Math.min(s * (W - 1), s * (W + 5)), y - 1.4, zb + 14, Math.max(s * (W - 1), s * (W + 5)), y + 1.4, zf - 12, 1); }
  // Drehpunkt mit Feststellern
  for (const s of [-1, 1]) { const x = (p, q) => s < 0 ? [-q, -p] : [p, q]; S.disc('lampe_blech', 'x', [0, P], 21, ...x(W - 1, X), 28); S.disc('chrom', 'x', [0, P], 6, ...x(X + t, X + t + 12), 16); if (s > 0) knob(X + t + 4, X + t + 26, P, 0, 21); else S.disc('schraube', 'x', [0, P], 11, -X - t, -X - t - 9, 6); }
  // Frontrahmen, Linse mit Stufen, dahinter der Spiegel
  S.extrude('lampe', 'z', at(rect(-B + 18, -B + 18, B - 18, B - 18, 16)), zf - 2, zl + 6, { e: 2.5, holes: [at(circle(R + 1.5))] });
  S.lathe('silber', 'z', [0, P], [[0, zl - 34], [18, zl - 32], [R - 12, zl - 19], [R + 1, zl - 9]], 40);
  const rings = 9, prof = [[R + 1, zl - 5]]; for (let i = 0; i < rings; i++) { const r0 = (R - 1) * Math.sqrt(1 - i / rings), r1 = (R - 1) * Math.sqrt(1 - (i + 1) / rings); prof.push([r0, zl - 5], [r1, zl - 5 + (i === rings - 1 ? 6 : 4.5)]); } S.lathe('linse', 'z', [0, P], prof, 48);
  // Rückseite: Drehknopf für den Zoom, Schalter, Kabel, Griff
  S.extrude('lampe', 'z', at(rect(-W + 22, -H + 22, W - 22, H - 34, 10)), zb - 4, zb + 2, { e: [2, 0] });
  S.disc('kunststoff', 'z', [0, P - 46], 20, zb - 4, zb - 24, 28, 3); S.box('silber', -1.2, P - 44, zb - 24.6, 1.2, P - 30, zb - 23.6);
  S.box('dunkel', 30, P - 58, zb - 10, 48, P - 34, zb - 3, 1.5); S.lathe('gummi', 'z', [-44, P - 48], [[0, zb - 62], [4.2, zb - 62], [4.2, zb - 26], [9, zb - 22], [9, zb - 4]], 16);
  for (const s of [-1, 1]) S.box('kunststoff', s * 42 - 5, P + 38, zb - 30, s * 42 + 5, P + 50, zb - 2, 2); S.box('kunststoff', -47, P + 36, zb - 38, 47, P + 52, zb - 26, 5);
  // Haltewinkel für Farbrahmen und Torblenden
  const D = doors.offset, F = Math.min(...doors.leaves.map(l => joint(l.part).origin[2])) - 5;
  for (const w of [0, 1, 2, 3]) { const p = (u, v) => [[u, v], [-v, u], [-u, -v], [v, -u]][w], b = (u0, v0, z0, u1, v1, z1) => { const [x0, y0] = p(u0, v0), [x1, y1] = p(u1, v1); S.box('lampe_blech', Math.min(x0, x1), P + Math.min(y0, y1), z0, Math.max(x0, x1), P + Math.max(y0, y1), z1); }; b(-16, D - 5, zl + 4, 16, D - 3, F + 5); b(-16, D - 13, F + 3.4, 16, D - 3, F + 5); }

  // Torblenden: drehbarer Rahmen, daran vier Flügel
  M.part(doors.part);
  S.extrude('lampe_blech', 'z', at(rect(-D + 6, -D + 6, D - 6, D - 6, 12)), F, F + 2.4, { holes: [at(circle(R + 9))] });
  for (const { part, length: L } of doors.leaves) {
    const j = joint(part), [ox, oy, oz] = j.origin, u = [Math.sign(Math.round(ox)), Math.sign(Math.round(oy - P))], side = [u[1], -u[0]], big = !!u[1];   // u zeigt von der Linse zum Scharnier
    M.part(doors.part); const w = big ? D - 14 : D - 26, pt = (s, q, z) => [ox + side[0] * s + u[0] * q, oy + side[1] * s + u[1] * q, z];
    for (const s of [-1, 1]) { const c = pt(s * (w - 10), 0, 0), x = [c[0] - 5, c[0] + 5], y = [c[1] - 5, c[1] + 5]; S.box('lampe_blech', x[0], y[0], F + 2, x[1], y[1], oz + 3, .8); }
    M.part(part);
    // Flügel in der gezeichneten Öffnung: 0° zu, 90° in Strahlrichtung
    const f = j.zero * Math.PI / 180, c = Math.cos(f), s = Math.sin(f), Q = (x, l, n) => pt(x, -l * c + n * s, oz + l * s + n * c), wide = big ? w + 26 : w - 16, th = .8;
    const dir = (x, l, n) => [side[0] * x + u[0] * (-l * c + n * s), side[1] * x + u[1] * (-l * c + n * s), l * s + n * c];
    const out = [[-w, 3], [w, 3], [wide, L - 8], [wide - 8, L], [-wide + 8, L], [-wide, L - 8]];
    for (const d of [-1, 1]) for (let i = 1; i < out.length - 1; i++) S.tri('lampe_blech', [out[0], out[i], out[i + 1]].map(([x, l]) => Q(x, l, d * th)), [dir(0, 0, d), dir(0, 0, d), dir(0, 0, d)]);
    out.forEach((A, i) => { const E = out[(i + 1) % out.length]; S.quad('lampe_blech', [Q(...A, -th), Q(...E, -th), Q(...E, th), Q(...A, th)], dir(E[1] - A[1], A[0] - E[0], 0)); });
    const axis = big ? 'x' : 'y', mid = big ? ox : oy; S.lathe('lampe_blech', axis, big ? [oz, oy] : [ox, oz], [[0, mid - w], [2.8, mid - w], [2.8, mid + w], [0, mid + w]], 12);
  }
  return M;
}
export const LAMPS = { arri_650_plus: fresnel };
