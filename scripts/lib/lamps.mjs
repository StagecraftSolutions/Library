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

// ---------- Eigene Lampen: Moving Heads, Washer, Strobe, Blinder ----------
// Gezeichnet wird stehend: Y 0 = Standfläche, X aus Sicht der stehenden Lampe. pose() dreht das Gerät um die Strahlachse in die hängende Lage
const BASE = -80, tiles = Object.fromEntries(Object.entries(MATERIALS).map(([k, m]) => [k, m.tile]));
class Hung extends Solid {
  constructor(M) { super(M, tiles); this.hung = false; }
  tri(m, P, N, uv) { const h = this.hung; super.tri(m, h ? P.map(([x, y, z]) => [-x, BASE - y, z]) : P, h ? N.map(([x, y, z]) => [-x, -y, z]) : N, uv); }
  // Körper aus Querschnitten entlang z: abgekantetes Rechteck je [z, halbe Breite, halbe Höhe, Kante, Radius], Mitte bei (0, cy). Vorn und hinten geschlossen
  loft(m, cy, list, { caps = [1, 1], cx = 0 } = {}) {
    const ring = ([z, w, h, c, r]) => { const P = [[w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c], [-w + c, -h], [w - c, -h]], out = [];
      P.forEach((p, i) => { const a = P[(i + 7) % 8], b = P[(i + 1) % 8], d = (q, s) => { const l = Math.hypot(q[0] - s[0], q[1] - s[1]) || 1; return [(q[0] - s[0]) / l, (q[1] - s[1]) / l]; }, u = d(p, a), v = d(b, p), n0 = [u[1], -u[0]], n1 = [v[1], -v[0]], t = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]), k = r * Math.tan(t / 2), o = [p[0] - u[0] * k - n0[0] * r, p[1] - u[1] * k - n0[1] * r];
        for (let j = 0; j <= 4; j++) { const s = t * j / 4, n = [n0[0] * Math.cos(s) - n0[1] * Math.sin(s), n0[0] * Math.sin(s) + n0[1] * Math.cos(s)]; out.push({ p: [cx + o[0] + n[0] * r, cy + o[1] + n[1] * r, z], n, q: (o[0] + n[0] * r) * n[0] + (o[1] + n[1] * r) * n[1] }); } });
      return out; };
    const R = list.map(ring), N = (k, i) => { const a = R[Math.max(0, k - 1)][i], b = R[Math.min(R.length - 1, k + 1)][i], s = (b.q - a.q) / ((b.p[2] - a.p[2]) || 1); return [...R[k][i].n, -s]; }, n = R[0].length;
    for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad(m, [R[k][i].p, R[k][j].p, R[k + 1][j].p, R[k + 1][i].p], [N(k, i), N(k, j), N(k + 1, j), N(k + 1, i)]); }
    for (const [k, d] of [[0, -1], [R.length - 1, 1]]) if (caps[k ? 1 : 0]) for (let i = 1; i + 1 < n; i++) this.tri(m, [R[k][0].p, R[k][i].p, R[k][i + 1].p], [[0, 0, d], [0, 0, d], [0, 0, d]]);
  }
}
const both = f => { f(1); f(-1); }, span = (s, a, b) => s > 0 ? [a, b] : [-b, -a];
/** C-Klammer am Rohr bei x, darunter ein Omega-Bügel bis zur Montagefläche des Geräts. dir = Richtung des Bügels */
function clamp(S, x, dir) {
  S.hung = false;
  S.extrude('geraet', 'x', [[28, -28, 3], [36, -28, 3], [36, 12, 12], [16, 34.5, 14], [-16, 34.5, 14], [-36, 12, 12], [-36, -46, 6], [28, -46, 6], [28, -36, 2], [-27.5, -36, 2], [-27.5, 10, 14], [-12, 26, 12], [12, 26, 12], [28, 10, 12]], x - 17, x + 17, { e: 1.5 });
  S.lathe('chrom', 'y', [x, 0], [[5, -36], [5, -27], [9, -27], [9, -25.2], [0, -25.2]], 14); S.disc('schraube', 'y', [x, 0], 8, -46, -40, 6);
  const o = [[-66, BASE], [-38, BASE], [-26, -49.5], [26, -49.5], [38, BASE], [66, BASE], [66, BASE + 3.5], [40, BASE + 3.5], [28, -46], [-28, -46], [-40, BASE + 3.5], [-66, BASE + 3.5]];
  if (dir === 'x') S.extrude('geraet', 'z', o.map(([u, v]) => [x + u, v]), -17, 17); else S.extrude('geraet', 'x', o, x - 17, x + 17);
  for (const u of [-53.5, 53.5]) { const c = dir === 'x' ? [x + u, 0] : [x, u]; S.lathe('messing', 'y', c, [[11, BASE + 3.5], [11, BASE + 6], [8, BASE + 9], [0, BASE + 9]], 16); const b = dir === 'x' ? [x + u - 13, -2, x + u + 13, 2] : [x - 2, u - 13, x + 2, u + 13]; S.box('messing', b[0], BASE + 9, b[1], b[2], BASE + 17, b[3], 1); }
}
// Buchsen auf der Rückseite (Blick nach −z), kind: xlr | power
const port = (S, x, y, z, kind, m = 'geraet') => { const r = kind === 'xlr' ? 10 : 12; S.box('geraet', x - 13, y - 15, z - 1.5, x + 13, y + 15, z + 1, 1); S.lathe(m, 'z', [x, y], [[r - 2.4, z - 4.5], [r, z - 4.5], [r, z - 1]], 20); S.lathe('dunkel', 'z', [x, y], [[0, z - 2.2], [r - 2.4, z - 2.2]].reverse().map(([a, b]) => [a, b]), 20); S.lathe('dunkel', 'z', [x, y], [[r - 2.4, z - 1.5], [r - 2.4, z - 4.5]], 20);
  if (kind === 'xlr') for (let i = 0; i < 5; i++) { const w = (i * 60 - 30) * Math.PI / 180; S.disc('chrom', 'z', [x + 4.6 * Math.cos(w), y + 4.6 * Math.sin(w)], .9, z - 1, z - 3.6, 6); } else for (const w of [0, 2.1, 4.2]) S.disc('messing', 'z', [x + 5 * Math.cos(w), y + 5 * Math.sin(w)], 1.5, z - 1, z - 3.4, 8); };
const slitsZ = (S, m, x0, x1, y, z0, z1, n, h) => { const p = (x1 - x0) / n; for (let i = 0; i < n; i++) S.box(m, x0 + p * (i + .3), y - h, z0, x0 + p * (i + .7), y + h, z1); };

/** Fuß eines Moving Heads: abgekanteter Kasten, vorn Display, hinten Anschlüsse, seitlich Griffe, vier Füße */
function headBase(S, { w, d, y0, y1, full, foot = 14, ports, cut = 14 }) {
  const W = w / 2, D = d / 2, h = y1 - y0;
  S.extrude('geraet', 'x', [[-D + 12, y0, 3], [D - 12, y0, 3], [D, y0 + h * .3, 5], [D - 3, y1 - cut, 5], [D - 20, y1, 4], [-D + 20, y1, 4], [-D + 3, y1 - cut, 5], [-D, y0 + h * .3, 5]], -W, W, { e: 5 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) S.lathe('gummi', 'y', [x * (W - 24), z * (D - 30)], [[foot * .8, 0], [foot, 3], [foot, y0 + 2]], 20);
  if (full > w) both(s => { const X = full / 2, m = (y0 + y1) / 2, q = X - W > 34 ? 13 : 10, U = p => p.map(([x, z, r]) => [s * x, z, r]);
    S.extrude('geraet', 'y', U([[X - q, -D * .36, 3], [X, -D * .34, 5], [X, D * .34, 5], [X - q, D * .36, 3]]), m - 11, m + 9, { e: 3 });
    both(d => S.extrude('geraet', 'y', U([[W - 4, d * D * .74, 3], [W - 4, d * D * .5, 3], [X - q + 2, d * D * .3, 3], [X, d * D * .34, 4], [X - 6, d * D * .5, 6]]), m - 11, m + 9, { e: 3 })); });
  // Vorderseite: Feld mit Display und Tasten
  const zf = D - 1.5, m = y0 + h * .45; S.extrude('dunkel', 'z', rect(-W * .72, m - h * .27, W * .72, m + h * .25, 5), zf - 4, zf + .8, { e: [0, .6] }); S.box('griffschale', -W * .3, m - h * .17, zf, W * .02, m + h * .17, zf + 1.4, .4);
  for (const [a, b] of [[0, 9], [0, -9], [-13, 0], [13, 0], [0, 0]]) S.disc('silber', 'z', [W * .34 + a, m + b], 3, zf, zf + 1.5, 12, .4);
  const zr = -zf; S.extrude('dunkel', 'z', rect(-W * .86, m - h * .3, W * .86, m + h * .28, 5), zr - .8, zr + 4, { e: [.6, 0] }); for (const [x, k, mat, dy = 0] of ports) port(S, x, m + dy, zr - .8, k, mat);
}

function azor(a, M) {
  const S = new Hung(M); clamp(S, -70, 'z'); clamp(S, 70, 'z'); S.hung = true;
  const P = BASE - a.motion[1].origin[1], R = a.beam.lens.d / 2;
  headBase(S, { w: 293, d: 239, y0: 24, y1: 98, full: 372, ports: [[84, 'power'], [54, 'power'], [22, 'xlr'], [-6, 'xlr']] }); slitsZ(S, 'griffschale', -118, -62, 57, -120.6, -117, 9, 13);
  S.disc('dunkel', 'y', [0, 0], 78, 96, 104, 40);
  // Bügel: zwei abgekantete Arme mit Querstück
  M.part('drehung'); const half = [[183.5, 150, 6], [183.5, 440, 10], [176, 474, 8], [165, 481, 4], [138, 462, 8], [130, 440, 8], [130, 217, 10], [66, 150, 12]];
  S.extrude('geraet', 'z', [...half, ...half.toReversed().map(([x, ...r]) => [-x, ...r]), [-183.5, 150, 6], [-138, 103, 8], [138, 103, 8]].filter((p, i, l) => i === 0 || p[0] !== l[i - 1][0] || p[1] !== l[i - 1][1]), -59, 59, { e: 9 });
  both(s => { const [x0, x1] = span(s, 182, 185.5); S.extrude('griffschale', 'x', [[-34, 172, 6], [34, 172, 6], [26, 414, 6], [-26, 414, 6]], x0, x1, { e: 1 }); for (const y of [175, 408]) for (const z of [-1, 1]) S.disc('schraube', 'z', [s * 158, y], 4, z * 58, z * 60, 12, .6); });
  // Kopf: achteckig, nach vorn und hinten schmaler
  M.part('neigung'); S.loft('geraet', P, [[-187.5, 84, 80, 34, 6], [-183, 91, 87, 36, 8], [-150, 107, 101, 40, 10], [-90, 119, 108.5, 44, 12], [-20, 122.5, 110, 46, 12], [60, 119, 108.5, 44, 12], [120, 108, 103, 40, 11], [165, 95, 93, 37, 10], [200, 80, 78, 32, 8], [219, 74, 72, 30, 6], [222, 72, 70, 30, 5]], { caps: [1, 0] });
  S.extrude('geraet', 'z', [[72, -40, 5], [72, 40, 5], [42, 70, 5], [-42, 70, 5], [-72, 40, 5], [-72, -40, 5], [-42, -70, 5], [42, -70, 5]].map(([x, y, r]) => [x, P + y, r]), 214, 222, { holes: [circle(R + 3, 48, 0, P)] });
  S.lathe('dunkel', 'z', [0, P], [[R + 3, 222], [R + 1, 208], [R + 1, 170], [0, 170]], 48); S.lathe('linse', 'z', [0, P], [[R + 1, 209], [R * .7, 214], [R * .35, 217], [0, 218]], 48); S.lathe('chrom', 'z', [0, P], [[34, 178], [32, 184], [18, 189], [0, 190]], 32);
  both(s => { for (let i = 0; i < 13; i++) { const x = -66 + i * 11; S.extrude('geraet_rippe', 'x', [[-172, P + s * 92], [-86, P + s * 104], [-86, P + s * 114], [-150, P + s * 114], [-178, P + s * 99]].map(p => [...p, 1]), x - 2.2, x + 2.2); }
    for (let i = 0; i < 9; i++) S.box('dunkel', Math.min(s * 104, s * 119), P - 16, 78 + i * 6, Math.max(s * 104, s * 110.5), P + 16, 81 + i * 6);
    for (let i = 0; i < 15; i++) { const x = -56 + i * 8; S.box('geraet_rippe', x - 1.7, P + Math.min(s * 10, s * 52), -191, x + 1.7, P + Math.max(s * 10, s * 52), -186); }
    const [x0, x1] = span(s, 116, 132); S.disc('dunkel', 'x', [0, P], 34, s > 0 ? x0 : x1, s > 0 ? x1 : x0, 32); for (const [x, z] of [[62, 118], [70, -70]]) both(q => S.disc('dunkel', 'y', [q * x, z], 5, P + s * 90, P + s * (z > 0 ? 104 : 109.5), 12)); });
  return M;
}

function auro(a, M) {
  const S = new Hung(M); clamp(S, -58, 'z'); clamp(S, 58, 'z'); S.hung = true;
  const P = BASE - a.motion[1].origin[1], R = a.beam.lens.d / 2;
  headBase(S, { w: 226, d: 186, y0: 20, y1: 104, full: 282, foot: 12, cut: 18, ports: [[74, 'power', 'blau'], [-74, 'power', 'weiss'], [22, 'xlr', undefined, 12], [-14, 'xlr', undefined, 12]] });
  S.disc('silber', 'y', [0, 0], 38, 102, 112, 36);
  // Bügel: unten gerade mit Bogen, Arme oben rund
  M.part('drehung'); const arc = Array.from({ length: 13 }, (_, i) => { const w = Math.PI + (i + .5) / 13 * Math.PI; return [88 * Math.cos(w), 196 + 48 * Math.sin(w)]; });
  S.extrude('geraet', 'z', [[-133, 128, 4], [-116, 110, 4], [116, 110, 4], [133, 128, 4], [133, 206], [97, 206], ...arc.toReversed(), [-97, 206], [-133, 206]], -40, 40, { e: 4 });
  both(s => { const [x0, x1] = span(s, 97, 133), pill = [[-45, 126, 6], [45, 126, 6], ...Array.from({ length: 13 }, (_, i) => { const w = i / 12 * Math.PI; return [45 * Math.cos(w), P + 45 * Math.sin(w)]; })]; S.extrude('geraet', 'x', pill, x0, x1, { e: s > 0 ? [2, 9] : [9, 2] }); for (const y of [150, 270]) both(q => S.disc('schraube', 'z', [s * 104, y], 3.4, q * 44, q * 46, 10, .5)); });
  M.part('neigung');
  S.loft('geraet', P, [[-112, 58, 56, 20, 8], [-108, 66, 64, 24, 10], [-84, 80, 78, 30, 14], [-40, 92, 86, 38, 18], [10, 94, 88, 44, 22], [60, 90, 84, 44, 22], [110, 78, 75, 40, 20], [150, 67, 66, 36, 18], [168, 63, 63, 35, 18], [171, 61, 61, 34, 17]], { caps: [1, 0] });
  S.extrude('geraet', 'z', circle(61, 48, 0, P), 160, 171, { e: [0, 2], holes: [circle(R + 5, 48, 0, P)] });
  S.lathe('dunkel', 'z', [0, P], [[R + 5, 171], [R + 4, 160], [R + 1, 158], [R, 130], [0, 130]], 48); S.lathe('schwarzstahl', 'z', [0, P], [[R + 4, 164], [R, 164], [R, 154]], 48); S.lathe('linse', 'z', [0, P], [[R + 1, 146], [R * .7, 153], [R * .35, 157], [0, 158]], 48); S.lathe('chrom', 'z', [0, P], [[24, 136], [22, 141], [10, 145], [0, 146]], 28);
  both(s => { for (let i = 0; i < 9; i++) S.extrude('geraet_rippe', 'z', [[-58 + i * 1.5, P + s * 66], [58 - i * 1.5, P + s * 66], [48 - i, P + s * (77 + Math.min(10, i * 1.8))], [-48 + i, P + s * (77 + Math.min(10, i * 1.8))]], -96 + i * 7.5, -93 + i * 7.5);
    const [x0, x1] = span(s, 86, 100); S.disc('silber', 'x', [0, P], 24, s > 0 ? x0 : x1, s > 0 ? x1 : x0, 28); both(q => { S.disc('dunkel', 'y', [q * 50, -30], 4, P + s * 78, P + s * 86, 10); }); });
  for (let i = 0; i < 9; i++) S.box('geraet_rippe', -48, P - 40 + i * 9, -117, 48, P - 36 + i * 9, -110, 1);
  return M;
}

function aura(a, M) {
  const S = new Hung(M); clamp(S, -55, 'z'); clamp(S, 55, 'z'); S.hung = true;
  const P = BASE - a.motion[1].origin[1], R = a.beam.lens.d / 2, q = 113, c = 30;
  S.extrude('geraet', 'y', [[-q, -q + c, 6], [-q + c, -q, 6], [q - c, -q, 6], [q, -q + c, 6], [q, q - c, 6], [q - c, q, 6], [-q + c, q, 6], [-q, q - c, 6]], 4, 66, { e: [2, 4] }); S.lathe('geraet', 'y', [0, 0], [[108, 64], [104, 74], [94, 80], [0, 80]], 40);
  for (const x of [-1, 1]) for (const z of [-1, 1]) S.disc('gummi', 'y', [x * 76, z * 76], 11, 0, 6, 16); for (const x of [-30, 14, 46]) S.disc('schraube', 'z', [x, 34], 3.4, q - .5, q + .8, 10);
  S.extrude('dunkel', 'z', rect(-76, 14, 76, 56, 4), -q - .8, -q + 3); for (const [x, k, m] of [[56, 'power', 'blau'], [26, 'power', 'weiss'], [-8, 'xlr'], [-40, 'xlr']]) port(S, x, 35, -q - .8, k, m); S.disc('dunkel', 'y', [0, 0], 54, 78, 88, 32);
  // Bügel: massiver Querträger mit großem Bogen, Arme mit rundem Kopf
  M.part('drehung'); const arc = Array.from({ length: 17 }, (_, i) => { const w = Math.PI * (1.03 + i / 16 * .94); return [116 * Math.cos(w), P + 116 * Math.sin(w)]; });
  S.extrude('geraet', 'z', [[-148, 104, 4], [-128, 86, 4], [128, 86, 4], [148, 104, 4], [149, 226], [116, 226], ...arc.toReversed(), [-116, 226], [-149, 226]], -34, 34, { e: 4 });
  both(s => { const [x0, x1] = span(s, 113, 151); S.extrude('geraet', 'x', [[-36, 106, 8], [36, 106, 8], [38, 200], ...Array.from({ length: 13 }, (_, i) => { const w = -.35 + i / 12 * (Math.PI + .7); return [47 * Math.cos(w), P + 47 * Math.sin(w)]; }), [-38, 200]], x0, x1, { e: s > 0 ? [2, 8] : [8, 2] }); });
  // Kopf: runde Trommel, vorn die Aura-Scheibe mit 19 Linsen
  M.part('neigung');
  S.lathe('geraet', 'z', [0, P], [[0, -84], [58, -84], [74, -78], [88, -56], [97, -20], [103, 30], [107, 90], [108, 114], [106, 118], [R + 5, 118]], 56); S.lathe('dunkel', 'z', [0, P], [[R + 5, 118], [R + 2, 98]], 56);
  for (let i = 0; i < 20; i++) { const w = i / 20 * 2 * Math.PI, u = Math.cos(w), v = Math.sin(w), k = 2.4; S.extrude('geraet_rippe', 'z', [[u * 60 - v * k, P + v * 60 + u * k], [u * 84 - v * k, P + v * 84 + u * k], [u * 84 + v * k, P + v * 84 - u * k], [u * 60 + v * k, P + v * 60 - u * k]], -84, -58); }
  S.lathe('silber', 'z', [0, P], [[R + 2, 98], [0, 98]], 56); S.lathe('linse', 'z', [0, P], [[R + 2, 100], [0, 100]], 56); for (let r = 20; r < R; r += 7) S.lathe('linse', 'z', [0, P], [[r + 1.2, 100], [r, 101.2], [r - 1.2, 100]], 56);
  const L = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [40 * Math.cos(i * Math.PI / 3), 40 * Math.sin(i * Math.PI / 3)]), ...Array.from({ length: 12 }, (_, i) => [77 * Math.cos((i + .5) * Math.PI / 6), 77 * Math.sin((i + .5) * Math.PI / 6)])];
  for (const [x, y] of L) { S.lathe('dunkel', 'z', [x, P + y], [[18.6, 100], [18.6, 102], [17, 103]], 20); S.lathe('linse_led', 'z', [x, P + y], [[17.6, 101], [16.5, 106], [12.5, 110.5], [6.5, 113], [0, 114]], 20); }
  for (const w of [90, 210, 330]) S.disc('dunkel', 'z', [57 * Math.cos(w * Math.PI / 180), P + 57 * Math.sin(w * Math.PI / 180)], 4, 100, 103, 12);
  both(s => { const [x0, x1] = span(s, 96, 116); S.disc('dunkel', 'x', [0, P], 42, s > 0 ? x0 : x1, s > 0 ? x1 : x0, 32); });
  return M;
}

/** Cameo ZENIT W300 und W600 SMD: Sockel mit Seitenteilen, dazwischen der neigbare Kopf */
const zenit = o => (a, M) => {
  const S = new Hung(M); M.part('drehung'); clamp(S, 0, 'x'); S.hung = true;
  const P = BASE - a.motion[1].origin[1], { W, H, zf, zr, base, foot, X, K, D, fans } = o, w = W / 2, h = H / 2;
  // Sockel: vorn und hinten schräg, darüber die Seitenteile
  S.extrude('geraet', 'x', [[-D + 16, foot, 3], [D - 16, foot, 3], [D, foot + 22, 4], [D - 14, base, 6], [-D + 14, base, 6], [-D, foot + 22, 4]], -X + 7, X - 7, { e: 1 });
  both(s => { const [x0, x1] = span(s, X - 8, X), t = 27; S.extrude('geraet', 'x', [[-D + 16, foot, 3], [D - 16, foot, 3], [D + .5, foot + 22, 4], [t, P + 4], ...Array.from({ length: 9 }, (_, i) => { const v = (i + 1) / 10 * Math.PI; return [t * Math.cos(v), P + 4 + (t - 4) * Math.sin(v)]; }), [-t, P + 4], [-D - .5, foot + 22, 4]], x0, x1, { e: 2 });
    const [y0, y1] = span(s, X - .6, X + .5); S.extrude('dunkel', 'x', [[-4, foot + 46, 3.9], [4, foot + 46, 3.9], [4, P - 42, 3.9], [-4, P - 42, 3.9]], y0, y1);
    // Flügelschraube
    S.disc('chrom', 'x', [0, P], 7, s * (X - 2), s * (X + 5), 16); S.disc('geraet', 'x', [0, P], 9, s * (X + 5), s * K, 16, 1.5); const [k0, k1] = span(s, K - 15, K - 2); S.box('geraet', k0, P - 6, -28, k1, P + 6, 28, 4);
    const [h0, h1] = span(s, w - 4, X - 8); S.disc('geraet', 'x', [0, P], 24, s > 0 ? h0 : h1, s > 0 ? h1 : h0, 28);
    for (const z of [-1, 1]) S.box('gummi', s * (w - 14) - 17, 0, z * (D - 34) - 7, s * (w - 14) + 17, foot + 1, z * (D - 34) + 7, 2); });
  // Rückseite des Sockels: Display und vier Anschlüsse mit Klappen
  const zb = -D + 5; S.box('dunkel', -48, foot + 22, zb - 3, 48, foot + 66, zb + 12, 2); S.box('griffschale', -30, foot + 32, zb - 4, 30, foot + 56, zb, .6);
  for (const [x, k] of [[w - 42, 'power'], [w - 78, 'xlr'], [-w + 78, 'xlr'], [-w + 42, 'power']]) { S.box('geraet', x - 15, foot + 26, zb - 3, x + 15, foot + 62, zb + 12, 2); port(S, x, foot + 45, zb - 3, k); S.extrude('gummi', 'x', [[zb - 6, foot + 28], [zb - 3, foot + 28], [zb - 9, foot + 8], [zb - 12, foot + 8]], x - 3, x + 3); S.disc('gummi', 'z', [x, foot + 3], 12, zb - 7, zb - 14, 20, 2); }
  // Kabel zum Kopf
  for (const [x, z] of [[-w + 34, -20], [-w + 60, -20]]) S.lathe('gummi', 'y', [x, z], [[9, base - 1], [9, base + 5], [6, base + 7], [6, base + 14]], 16);
  M.part('neigung');
  const f = rect(-w, P - h, w, P + h, o.r); S.extrude('geraet', 'z', f, zf - 36, zf, { e: [2, 3], holes: [rect(-o.win[0], P - o.win[1], o.win[0], P + o.win[1], 10)] });
  S.loft('geraet', P, [[zr, w - 52, o.back, 10, 5], [zr + 4, w - 46, o.back + 6, 12, 6], [zf - 40, w - 22, h - 14, 14, 6], [zf - 33, w - 20, h - 12, 14, 6]], { caps: [1, 1] });
  for (let i = 0, n = Math.round((W - 80) / 7); i <= n; i++) both(s => { const x = -(W - 80) / 2 + i * (W - 80) / n; S.box('geraet_rippe', x - 1.4, P + Math.min(s * (h - 26), s * (h - 7)), zf - 52, x + 1.4, P + Math.max(s * (h - 26), s * (h - 7)), zf - 34); });
  for (const x of fans) { S.disc('dunkel', 'z', [x, P], o.fan, zr + 3, zr - .6, 36); for (let i = -4; i <= 4; i++) { const y = i * o.fan / 4.8, l = Math.sqrt(Math.max(0, o.fan ** 2 - y * y)); S.box('geraet', x - l, P + y - 1.6, zr - 2, x + l, P + y + 1.6, zr); } S.lathe('geraet', 'z', [x, P], [[o.fan, zr - 2.4], [o.fan + 2.5, zr - 2.4], [o.fan + 2.5, zr]], 36); }
  for (const x of [-w + 12, w - 12]) for (const y of [-h + 12, h - 12]) S.disc('schraube', 'z', [x, P + y], 3.4, zf - 36, zf - 37.5, 10);
  S.box('dunkel', -o.win[0] - 1, P - o.win[1] - 1, zf - 20, o.win[0] + 1, P + o.win[1] + 1, zf - 16); o.face(S, P, zf);
  return M;
};
const w300 = zenit({ W: 307.5, H: 150, r: 22, zf: 57.5, zr: -42.5, base: 92, foot: 8, X: 165, K: 189, D: 70, win: [139, 58], back: 50, fan: 43, fans: [-57, 57],
  face: (S, P, z) => { for (let i = -3; i <= 3; i++) for (let k = -1; k <= 1; k++) { const c = [i * 38, P + k * 38]; S.lathe('dunkel', 'z', c, [[18, z - 16], [17.4, z - 9], [16.4, z - 9]], 24); S.lathe('linse_led', 'z', c, [[16.6, z - 10], [15, z - 7], [8, z - 5.6], [0, z - 5.2]], 24); } } });
const w600 = zenit({ W: 400, H: 190, r: 26, zf: 46.5, zr: -61.5, base: 88, foot: 8, X: 211, K: 234.6, D: 80, win: [182, 77.5], back: 57, fan: 45, fans: [-99, 0, 99],
  face: (S, P, z) => { for (let i = 0; i < 36; i++) for (let k = 0; k < 14; k++) { const x = -175 + i * 10, y = P - 70.5 + k * 10.85, r = 2.6, c = z - 15.6; S.quad('led', [[x - r, y - r, c], [x + r, y - r, c], [x + r, y + r, c], [x - r, y + r, c]], [0, 0, 1]); } } });

function strobe(a, M) {
  const S = new Hung(M), P = a.motion[1].origin[1], top = P + 130; M.part('drehung');
  S.extrude('geraet', 'x', [[28, -28, 3], [36, -28, 3], [36, 12, 12], [16, 34.5, 14], [-16, 34.5, 14], [-36, 12, 12], [-36, -46, 6], [28, -46, 6], [28, -36, 2], [-27.5, -36, 2], [-27.5, 10, 14], [-12, 26, 12], [12, 26, 12], [28, 10, 12]], -17, 17, { e: 1.5 }); S.disc('schraube', 'y', [0, 0], 8, -46, -40, 6); S.disc('chrom', 'y', [0, 0], 6, top, -46, 14); S.disc('schraube', 'y', [0, 0], 9, top - 3, top - 10, 6);
  // Bügel aus Flachstahl, unten breiter für den Drehpunkt
  const X = 170.5, t = 3, r = 14; S.extrude('geraet', 'z', [[-X, P - 22], [-X, top, r], [X, top, r], [X, P - 22], [X - t, P - 22], [X - t, top - t, r - t], [-X + t, top - t, r - t], [-X + t, P - 22]], -20, 20);
  for (const x of [-52, 52]) { S.lathe('messing', 'y', [x, 0], [[0, top - 14], [9, top - 14], [9, top - 5], [13, top - 3], [13, top - t]], 16); S.box('messing', x - 20, top - t - 2, -9, x + 20, top - t, 9, .6); }
  both(s => { S.disc('geraet', 'x', [0, P], 9, s * X, s * (X + 8), 18); const [x0, x1] = span(s, X + 7, 190); S.extrude('geraet', 'x', [[-13, P - 30, 6], [7, P - 32, 6], [7, P - 8, 6], [13, P + 30, 6], [-7, P + 32, 6], [-7, P + 8, 6]], x0, x1, { e: 3 }); S.disc('dunkel', 'x', [0, P], 14, s * 164, s * (X - t), 24); });
  // Gehäuse: vorderer Rahmen, hinterer Teil abgesetzt
  M.part('neigung'); const b = (x, y, r) => rect(-x, P - y, x, P + y, r), z = 46;
  S.extrude('geraet', 'z', b(165, 46.5, 9), -4, z, { e: [1, 3], holes: [b(150, 31, 4)] }); S.extrude('geraet', 'z', b(163, 44.5, 7), -50, -4, { e: [4, 0] }); S.box('dunkel', -151, P - 32, z - 14, 151, P + 32, z - 10);
  for (let i = 0; i < 40; i++) for (let k = -3; k <= 3; k++) { const x = -141.2 + i * 7.24, y = P + k * 7.7, q = k ? 2.4 : 1.7, c = z - 9.6; S.quad(k ? 'led' : 'led_weiss', [[x - q, y - q, c], [x + q, y - q, c], [x + q, y + q, c], [x - q, y + q, c]], [0, 0, 1]); }
  for (const x of [-140, 0, 140]) both(s => S.disc('schraube', 'y', [x, z - 12], 2.4, P + s * 46, P + s * 47, 10));
  for (const x of [-118, -84, 60, 118]) both(s => S.box('geraet_rippe', x - 5, P + Math.min(s * 40, s * 46.4), -46, x + 5, P + Math.max(s * 40, s * 46.4), -8, 1));
  S.box('dunkel', -34, P - 16, -51, 34, P + 26, -48, 1); S.box('griffschale', -20, P + 2, -52, 14, P + 20, -50, .5); for (const x of [-18, -6, 6, 18]) S.disc('silber', 'z', [x, P - 8], 3.4, -50, -52, 12);
  for (const [x, k] of [[134, 'power'], [98, 'power'], [-98, 'xlr'], [-134, 'xlr']]) { port(S, x, P + 8, -50, k); S.disc('gummi', 'z', [x, P + 8], 13, -54, -61, 20, 2); }
  return M;
}

function uno(a, M) {
  const S = new Hung(M); M.part('drehung'); clamp(S, 0, 'x'); S.hung = true;
  const P = BASE - a.motion[1].origin[1], R = a.beam.lens.d / 2;
  S.extrude('geraet', 'x', [[-56, 2, 5], [56, 2, 5], [56, 105, 7], [-56, 105, 7]], -90, 90, { e: 1 });
  both(s => { // Seitenbleche, oben nach innen gekröpft
    const A = [[95, 0], [95, 108], [76, 138], [76, P + 18], [73, P + 18], [73, 137], [92, 107], [92, 0]]; S.extrude('geraet', 'z', A.map(([x, y]) => [s * x, y]), -15, 15);
    const [x0, x1] = span(s, 90.5, 95); S.extrude('geraet', 'x', [[-57.5, 0, 3], [57.5, 0, 3], [57.5, 88, 3], [16, 108, 3], [-16, 108, 3], [-57.5, 88, 3]], x0, x1);
    S.disc('chrom', 'x', [0, P], 5, s * 62, s * 82, 14); S.disc('dunkel', 'x', [0, P], 13, s * 58, s * 73, 20); S.disc('geraet', 'x', [0, P], 13, s * 82, s * 100, 24, 3); for (let i = 0; i < 6; i++) { const w = i / 6 * 2 * Math.PI; S.disc('geraet', 'x', [15 * Math.cos(w), P + 15 * Math.sin(w)], 5, s * 84, s * 98, 12, 2); } });
  S.lathe('silber', 'y', [62, -10], [[7, 105], [7, 116], [5, 118]], 14); S.lathe('gummi', 'y', [62, -10], [[4, 116], [4, 134]], 12); S.disc('geraet', 'y', [-62, -10], 7, 105, 113, 14);
  S.extrude('dunkel', 'z', rect(-86, 8, 86, 98, 4), -57, -54); S.box('griffschale', -16, 62, -58, 16, 80, -56, .5); for (const x of [-27, -9, 9, 27]) S.disc('silber', 'z', [x, 36], 4, -57, -58.4, 14);
  for (const [x, y, k] of [[66, 74, 'xlr'], [66, 34, 'power'], [-66, 74, 'xlr'], [-66, 34, 'power']]) port(S, x, y, -57, k);
  // Kopf: runder Ring, hinten Kühlrippen
  M.part('neigung');
  S.lathe('geraet', 'z', [0, P], [[46, -42], [50, -38], [52, -10], [58, 8], [62, 24], [61, 40], [58, 48], [R + 3, 48]], 48); S.lathe('dunkel', 'z', [0, P], [[R + 3, 48], [R + 1, 30], [R + 1, 20]], 48); S.lathe('griffschale', 'z', [0, P], [[0, -46], [44, -46], [46, -42]], 40);
  for (let i = 0; i < 28; i++) { const w = i / 28 * 2 * Math.PI, u = Math.cos(w), v = Math.sin(w), k = 1.5; S.extrude('geraet_rippe', 'z', [[u * 44 - v * k, P + v * 44 + u * k], [u * 60 - v * k, P + v * 60 + u * k], [u * 60 + v * k, P + v * 60 - u * k], [u * 44 + v * k, P + v * 44 - u * k]], -40, 8); }
  for (const r of [0, 8, 16, 24]) for (let i = 0, n = Math.max(1, Math.round(r / 8 * 6)); i < n; i++) { const w = i / n * 2 * Math.PI; S.disc('dunkel', 'z', [r * Math.cos(w), P + r * Math.sin(w)], 2.4, -45, -46.4, 10); }
  // Spiegel, LEDs, Linse mit Rillen und Drahtgitter
  S.lathe('silber', 'z', [0, P], [[R + 1, 34], [R * .75, 14], [24, 2], [0, 2]], 40); S.box('led_weiss', -13, P - 13, 2, 13, P + 13, 4); S.box('gelb', 15, P - 6, 2, 24, P + 6, 4);
  const prof = [[R + 1, 36]]; for (let r = R - 3; r > 4; r -= 6) prof.push([r + 1.5, 38], [r - 1.5, 36.6]); prof.push([0, 38]); S.lathe('linse', 'z', [0, P], prof, 40);
  for (let i = -5; i <= 5; i++) { const l = Math.sqrt((R + 2) ** 2 - (i * 9.4) ** 2); S.box('dunkel', i * 9.4 - .5, P - l, 42, i * 9.4 + .5, P + l, 43); S.box('dunkel', -l, P + i * 9.4 - .5, 42.4, l, P + i * 9.4 + .5, 43.4); }
  return M;
}

export const LAMPS = {
  arri_650_plus: fresnel, cameo_azor_s2: azor, cameo_auro_spot_z300: auro, martin_mac_aura: aura, cameo_zenit_w300: w300, cameo_zenit_w600_smd: w600,
  eurolite_led_ip_pix_strobe_mk2: strobe, fos_blinder_uno_pro: uno,
};
