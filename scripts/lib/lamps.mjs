// Scheinwerfer: eigene, vereinfachte Formen, keine Herstellerdateien und keine Logos. Beschreibung: docs/scheinwerfer.md
// Maße in mm, x nach rechts, y nach oben. Ursprung = Mitte des Rohrs, an dem die Klammer sitzt. Gezeichnet leuchtet die Lampe waagerecht nach vorn (z).
import { Solid } from './solid.mjs';
import { MATERIALS } from './speakers.mjs';

const circle = (r, n = 48, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * 2 * Math.PI), cy + r * Math.sin(i / n * 2 * Math.PI)]);
const rect = (x0, y0, x1, y1, r = 0) => [[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]];

/** Stufenlinse mit Halogenlampe, Bügel, C-Klammer und vier Torblenden. Lage von Linse, Drehpunkt und Blenden steht im Artikel (beam, motion) */
function fresnel(a, M) {
  const S = new Solid(M, Object.fromEntries(Object.entries(MATERIALS).map(([k, m]) => [k, m.tile])));
  const joint = id => a.motion.find(j => j.id === id), P = joint('neigung').origin[1], { lens, doors } = a.beam, R = lens.d / 2, zl = lens.origin[2];
  const at = p => p.map(([x, y, ...r]) => [x, y + P, ...r]), knob = (x0, x1, y, z, r) => { S.disc('kunststoff', 'x', [z, y], r, x0, x1, 20, 2); for (let i = 0; i < 6; i++) { const w = i / 6 * 2 * Math.PI; S.disc('kunststoff', 'x', [z + r * .86 * Math.cos(w), y + r * .86 * Math.sin(w)], r * .28, x0, x1, 10, 1.5); } };

  // C-Klammer am Rohr, Zapfen zum Bügel
  S.extrude('lampe_blech', 'x', [[28, -28, 3], [36, -28, 3], [36, 12, 12], [16, 34.5, 14], [-16, 34.5, 14], [-36, 12, 12], [-36, -46, 6], [28, -46, 6], [28, -36, 2], [-27.5, -36, 2], [-27.5, 10, 14], [-12, 26, 12], [12, 26, 12], [28, 10, 12]], -17, 17, { e: 1.5 });
  S.lathe('chrom', 'y', [0, 0], [[5, -36], [5, -27], [9, -27], [9, -25.2], [0, -25.2]], 18); S.lathe('chrom', 'y', [0, 0], [[0, -62], [7, -62], [7, -46]], 18);

  // Hülse für den 16-mm-Zapfen, Bügel
  M.part('drehung'); const X = 88, t = 4, top = -112;
  S.box('silber', -13, top + 14, -13, 13, -62, 13, 3); S.box('silber', -21, top - t - 3, -15, 21, top + 16, 15, 4); S.disc('silber', 'x', [0, -80], 9, 12, 22, 18); knob(20, 38, -80, 0, 11);
const half = [[X + t / 2, P - 14], [X + t / 2, P + 62], ...Array.from({ length: 7 }, (_, i) => { const u = i / 6 * 1.2; return [X + t / 2 - 40 * (1 - Math.cos(u / 2.6)) , P + 62 + 40 * Math.sin(u / 2.6)]; }).slice(1), ...Array.from({ length: 13 }, (_, i) => { const u = .46 + i / 12 * (Math.PI / 2 - .46), r = 32; return [58 + r * Math.cos(u) - 7, top - t / 2 - r + r * Math.sin(u)]; })];
  const line = [...half, ...half.slice().reverse().map(([x, y]) => [-x, y])], side = d => line.map(([x, y], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x + (b[1] - a[1]) / l * d, y - (b[0] - a[0]) / l * d]; });
  S.extrude('lampe_blech', 'z', [...side(t / 2), ...side(-t / 2).reverse()], -13, 13);

  // Gehäuse: runder Kopf mit kantigem Fuß. Vorn und hinten Gusskappen, dazwischen Strangprofil
  M.part('neigung'); const zf = zl + 7, zm = zl - 23, zr = -73, zb = -98, foot = 116;
  const body = (r, w, y) => { const a = Math.acos(w / r), n = 40; return [...Array.from({ length: n + 1 }, (_, i) => { const u = -a + i / n * (Math.PI + 2 * a); return [r * Math.cos(u), r * Math.sin(u)]; }), [-w - 3, -y, 4], [w + 3, -y, 4]]; };
  S.extrude('lampe', 'z', at(body(75, 50, foot - 3)), zr - 1, zm + 1);
  S.extrude('lampe', 'z', at(body(79, 53, foot)), zm, zf, { e: 2, holes: [at(circle(R + 9))] });
  S.extrude('lampe', 'z', at(body(79, 53, foot)), zb, zr, { e: [2.5, 1] });
  S.extrude('lampe', 'z', at([[-26, 72], [26, 72], [11, 97, 5], [-11, 97, 5]]), zb + 1, zb + 9, { e: 1, holes: [at(circle(5, 18, 0, 86))] });
  // Kühlrippen und Luftschlitze am Strangprofil
  for (let i = 0; i < 15; i++) { const u = (-12 + i * 204 / 14) * Math.PI / 180, x = 75 * Math.cos(u), y = 75 * Math.sin(u), q = 1.3, d = 3; if (Math.abs(y) > 20 || y < 0) S.extrude('lampe', 'z', at([[x * .98 + q * Math.sin(u), y * .98 - q * Math.cos(u)], [x + d * Math.cos(u) + q * Math.sin(u), y + d * Math.sin(u) - q * Math.cos(u)], [x + d * Math.cos(u) - q * Math.sin(u), y + d * Math.sin(u) + q * Math.cos(u)], [x * .98 - q * Math.sin(u), y * .98 + q * Math.cos(u)]]), zr, zm); }
  for (const s of [-1, 1]) for (const [z0, z1] of [[zr + 10, -22], [-14, zm - 8]]) S.box('dunkel', Math.min(s * 52, s * 56), P + 53, z0, Math.max(s * 52, s * 56), P + 60, z1, 1);
  // Drehpunkt mit Feststellern
  for (const s of [-1, 1]) { const x = (p, q) => s < 0 ? [-q, -p] : [p, q], [x0, x1] = x(70, X); S.box('silber', x0, P - 20, -18, x1, P + 17, 24, 2); S.disc('chrom', 'x', [0, P], 6, ...x(X + t, X + t + 8), 16); if (s > 0) { S.disc('kunststoff', 'x', [0, P], 9, X + t + 2, X + t + 16, 18); S.box('kunststoff', X + t + 12, P - 21, -9, X + t + 26, P + 21, 9, 5); } else S.disc('schraube', 'x', [0, P], 8, -X - t - 7, -X - t, 6); }
  // Heller Innenring, Schutzgitter, Linse mit Stufen, dahinter der Spiegel
  S.extrude('silber', 'z', at(circle(R + 11)), zf - 3, zf - .6, { holes: [at(circle(R + 5))] }); S.lathe('dunkel', 'z', [0, P], [[R + 9, zl - 22], [R + 9, zf - 3], [R + 5, zf - 3], [R + 1, zl - 5], [R + 1, zl - 22]], 48);
  const cell = 21, wire = (x0, y0, x1, y1) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * .55, ny = (x1 - x0) / l * .55; S.extrude('silber', 'z', at([[x0 + nx, y0 + ny], [x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny]]), zf - 4, zf - 2.9); };
  for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) { const cx = cell * 1.5 * i, cy = cell * Math.sqrt(3) * (k + (i & 1) / 2), v = j => [cx + cell * Math.cos(j * Math.PI / 3), cy + cell * Math.sin(j * Math.PI / 3)]; for (const j of [0, 1, 2]) { let [a0, b0] = [v(j), v(j + 1)], lim = R + 6; if (Math.hypot(...a0) > lim) [a0, b0] = [b0, a0]; if (Math.hypot(...a0) > lim) continue; const len = Math.hypot(...b0); if (len > lim) { let lo = 0, hi = 1; for (let q = 0; q < 20; q++) { const m = (lo + hi) / 2; Math.hypot(a0[0] + (b0[0] - a0[0]) * m, a0[1] + (b0[1] - a0[1]) * m) > lim ? hi = m : lo = m; } b0 = [a0[0] + (b0[0] - a0[0]) * lo, a0[1] + (b0[1] - a0[1]) * lo]; if (lo < .02) continue; } wire(...a0, ...b0); } }
  S.lathe('silber', 'z', [0, P], [[0, zl - 34], [18, zl - 32], [R - 12, zl - 19], [R + 1, zl - 9]], 40);
  const rings = 9, prof = [[R + 1, zl - 5]]; for (let i = 0; i < rings; i++) { const r0 = (R - 1) * Math.sqrt(1 - i / rings), r1 = (R - 1) * Math.sqrt(1 - (i + 1) / rings); prof.push([r0, zl - 5], [r1, zl - 5 + (i === rings - 1 ? 6 : 4.5)]); } S.lathe('linse', 'z', [0, P], prof, 48);
  S.box('dunkel', -38, P - 95, zf - 1, 38, P - 90, zf + .3); for (const x of [-38, 0, 38]) S.disc('schraube', 'z', [x, P - 105], 4, zf - 1, zf + 1.2, 12);
  // Rückseite: Querrippen, Drehknopf für den Zoom, Kabel
  for (let i = 0; i < 5; i++) { const y = 58 - i * 19, w = Math.sqrt(73 ** 2 - (Math.abs(y) + 4) ** 2) - 4; S.box('dunkel', -w, P + y - 3.6, zb - .4, w, P + y + 3.6, zb + 1); S.box('lampe', -w, P + y - 6.4, zb - 2.6, w, P + y - 3.4, zb + 1, 1); }
  S.disc('kunststoff', 'z', [0, P - 82], 16, zb - 10, zb, 28, 3); S.box('kunststoff', -4, P - 95, zb - 18, 4, P - 69, zb - 8, 2); for (const x of [-42, 0, 42]) S.disc('schraube', 'z', [x, P - 108], 3.6, zb - 1, zb + 1, 12);
  S.lathe('gummi', 'z', [-42, P - 32], [[0, zb - 54], [4.2, zb - 54], [4.2, zb - 26], [8, zb - 22], [9, zb]], 16);
  // Haltewinkel für Farbrahmen und Torblenden
  const D = doors.offset, F = Math.min(...doors.leaves.map(l => joint(l.part).origin[2])) - 5;
  for (const w of [0, 1, 2, 3]) { const p = (u, v) => [[u, v], [-v, u], [-u, -v], [v, -u]][w], b = (u0, v0, z0, u1, v1, z1) => { const [x0, y0] = p(u0, v0), [x1, y1] = p(u1, v1); S.box('lampe_blech', Math.min(x0, x1), P + Math.min(y0, y1), z0, Math.max(x0, x1), P + Math.max(y0, y1), z1); }; b(-16, D - 13, zm + 4, 16, D - 3, zf + 1); b(-16, D - 5, zl + 4, 16, D - 3, F + 5); b(-16, D - 13, F + 3.4, 16, D - 3, F + 5); }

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
