// Körper mit runden Kanten, Normalen und Texturlage für Modelle, die echt aussehen sollen (Lautsprecher). Maße in mm.
// Schreibt in ein Mesh aus stage-models.mjs: Dreiecke nach M.p, dazu Normalen und Texturlage nach M.x, je Material und beweglichem Teil.
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const AXIS = { x: (u, v, t) => [t, v, u], y: (u, v, t) => [u, t, v], z: (u, v, t) => [u, v, t] };   // Fläche [u, v], ausgezogen entlang der Achse
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

// Umriss mit Radien [[u, v, r]] → Punkte mit Normale nach außen. Scharfe Ecken stehen doppelt darin, einmal je Kante
function outline(poly, min, hole) {
  const P = area(poly) < 0 ? [...poly].reverse() : poly, n = P.length, out = [], s = hole ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const [u, v, r0 = 0] = P[i], a = P[(i + n - 1) % n], b = P[(i + 1) % n], d0 = unit([u - a[0], v - a[1]]), d1 = unit([b[0] - u, b[1] - v]);
    const n0 = [d0[1], -d0[0]], n1 = [d1[1], -d1[0]], turn = Math.atan2(d0[0] * d1[1] - d0[1] * d1[0], dot(d0, d1)), r = Math.max(r0, min);
    if (r < .01 || Math.abs(turn) < .02) { out.push({ p: [u, v], n: n0.map(x => x * s) }); if (Math.abs(turn) >= .02) out.push({ p: [u, v], n: n1.map(x => x * s) }); continue; }
    const k = r * Math.tan(Math.abs(turn) / 2), g = Math.sign(turn), c = [u - d0[0] * k - n0[0] * r * g, v - d0[1] * k - n0[1] * r * g], m = Math.max(2, Math.ceil(Math.abs(turn) / .4));
    for (let j = 0; j <= m; j++) { const w = turn * j / m, q = [n0[0] * Math.cos(w) - n0[1] * Math.sin(w), n0[0] * Math.sin(w) + n0[1] * Math.cos(w)]; out.push({ p: [c[0] + q[0] * r * g, c[1] + q[1] * r * g], n: q.map(x => x * s) }); }
  }
  return out;
}
// Fläche mit Löchern in Dreiecke zerlegen (Löcher anbinden, dann Ohren abschneiden)
function triangulate(outer, holes) {
  const clean = p => p.filter((a, i) => { const b = p[(i + 1) % p.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > .001; }), ccw = (p, w) => (area(p) > 0) === w ? p : [...p].reverse();
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), cut = (a, b, c, d) => side(a, b, c) * side(a, b, d) < -1e-9 && side(c, d, a) * side(c, d, b) < -1e-9;
  let P = ccw(clean(outer), true); const H = holes.map(h => ccw(clean(h), false)).sort((a, b) => Math.max(...b.map(p => p[0])) - Math.max(...a.map(p => p[0])));
  for (const [k, h] of H.entries()) {
    const on = (a, b, c) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = ((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / l; return t > 1e-6 && t < l - 1e-6 && Math.abs(side(a, b, c)) / l < 1e-6; };
    const free = (a, b) => ![P, ...H.slice(k)].some(q => q.some((c, i) => cut(a, b, c, q[(i + 1) % q.length]) || on(a, b, c)));
    const inside = (i, b) => { const a = P[(i + P.length - 1) % P.length], v = P[i], c = P[(i + 1) % P.length]; return side(a, v, c) > 0 ? side(a, v, b) > 0 && side(v, c, b) > 0 : side(a, v, b) > 0 || side(v, c, b) > 0; };   // Brücke muss an doppelten Ecken im richtigen Winkel liegen
    let best = null; for (const [i, a] of P.entries()) for (const [j, b] of h.entries()) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if ((!best || d < best.d) && inside(i, b) && free(a, b)) best = { d, i, j }; }
    P = [...P.slice(0, best.i + 1), ...h.slice(best.j), ...h.slice(0, best.j + 1), ...P.slice(best.i)];
  }
  const T = []; let guard = 0;
  while (P.length > 3 && guard++ < 1e4) {
    let ear = -1, flat = -1;
    for (const tol of [0, 1e-6]) for (let i = 0; i < P.length && ear < 0; i++) {   // zweiter Durchgang: Punkte genau auf der Kante stören nicht
      const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length], w = side(a, b, c);
      if (Math.abs(w) < 1e-7) { flat = i; continue; }
      if (w > 0 && !P.some(q => q !== a && q !== b && q !== c && !(q[0] === a[0] && q[1] === a[1]) && !(q[0] === b[0] && q[1] === b[1]) && !(q[0] === c[0] && q[1] === c[1]) && side(a, b, q) >= tol && side(b, c, q) >= tol && side(c, a, q) >= tol)) ear = i;
    }
    if (ear < 0) ear = flat; if (ear < 0) throw new Error('Fläche lässt sich nicht zerlegen: ' + JSON.stringify(P));
    if (ear !== flat) T.push([P[(ear + P.length - 1) % P.length], P[ear], P[(ear + 1) % P.length]]);
    P = P.filter((_, i) => i !== ear);
  }
  T.push(P); return T;
}

export class Solid {
  constructor(M, tiles = {}) { this.M = M; this.tiles = tiles; M.x = {}; }
  // Dreieck mit Normalen; ohne uv liegt die Textur in der Ebene, in die die Fläche am ehesten zeigt
  tri(m, P, N, uv) {
    let g = cross(sub(P[1], P[0]), sub(P[2], P[0])); if (Math.hypot(...g) < 1e-6) return;
    if (dot(g, [0, 1, 2].map(k => N[0][k] + N[1][k] + N[2][k])) < 0) { P = [P[0], P[2], P[1]]; N = [N[0], N[2], N[1]]; uv &&= [uv[0], uv[2], uv[1]]; g = g.map(v => -v); }
    const a = g.map(Math.abs), k = a[1] >= a[0] && a[1] >= a[2] ? 1 : a[0] >= a[2] ? 0 : 2, s = this.tiles[m] || 100;
    uv ??= P.map(p => k === 1 ? [p[0] / s, p[2] / s] : k === 0 ? [p[2] / s, -p[1] / s] : [p[0] / s, -p[1] / s]);
    const all = this.M.x[m] ??= new Map(), x = all.get(this.M.p) ?? { n: [], t: [] }; all.set(this.M.p, x); (this.M.p[m] ??= []).push(...P.flat()); x.n.push(...N.map(unit).flat()); x.t.push(...uv.flat());
  }
  quad(m, P, N, uv) { const q = N.length === 4 ? N : [N, N, N, N]; this.tri(m, [P[0], P[1], P[2]], [q[0], q[1], q[2]], uv && [uv[0], uv[1], uv[2]]); this.tri(m, [P[0], P[2], P[3]], [q[0], q[2], q[3]], uv && [uv[0], uv[2], uv[3]]); }
  // Umriss ausziehen. e = Kantenradius [bei t0, bei t1], holes = Löcher, warp verschiebt fertige Punkte, caps = welche Deckflächen
  extrude(m, axis, poly, t0, t1, { e = 0, holes = [], warp = p => p, caps = [1, 1], steps = 3, cap = m } = {}) {
    const E = Array.isArray(e) ? e : [e, e], A = AXIS[axis], min = Math.max(...E), paths = [outline(poly, min), ...holes.map(h => outline(h, min, true))];
    const ring = []; for (let i = steps; i >= 0 && E[0]; i--) { const w = i / steps * Math.PI / 2; ring.push([E[0] * (1 - Math.cos(w)), t0 + E[0] * (1 - Math.sin(w)), Math.cos(w), -Math.sin(w)]); }
    if (!E[0]) ring.push([0, t0, 1, 0]); if (!E[1]) ring.push([0, t1, 1, 0]);
    for (let i = 0; i <= steps && E[1]; i++) { const w = i / steps * Math.PI / 2; ring.push([E[1] * (1 - Math.cos(w)), t1 - E[1] * (1 - Math.sin(w)), Math.cos(w), Math.sin(w)]); }
    const at = (q, r) => warp(A(q.p[0] - q.n[0] * r[0], q.p[1] - q.n[1] * r[0], r[1])), nn = (q, r) => A(q.n[0] * r[2], q.n[1] * r[2], r[3]);
    for (const path of paths) for (let i = 0; i < path.length; i++) { const a = path[i], b = path[(i + 1) % path.length]; for (let k = 0; k + 1 < ring.length; k++) { const r = ring[k], s = ring[k + 1]; this.quad(m, [at(a, r), at(b, r), at(b, s), at(a, s)], [nn(a, r), nn(b, r), nn(b, s), nn(a, s)]); } }
    for (const [i, r] of [[0, ring[0]], [1, ring.at(-1)]]) if (caps[i]) { const [o, ...h] = paths.map(p => p.map(q => [q.p[0] - q.n[0] * r[0], q.p[1] - q.n[1] * r[0]])), n = A(0, 0, i ? 1 : -1); for (const t of triangulate(o, h)) this.tri(cap, t.map(p => warp(A(p[0], p[1], r[1]))), [n, n, n]); }
  }
  box(m, x0, y0, z0, x1, y1, z1, e = 0) { this.extrude(m, 'y', [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, { e, steps: 2 }); }
  // Drehkörper um eine Achse durch c, profile = [[Radius, Lage], …] mit steigender Lage (außen) bzw. fallender (innen)
  lathe(m, axis, c, profile, n = 24) {
    const A = AXIS[axis], P = (i, [r, t]) => { const w = i / n * 2 * Math.PI; return A(c[0] + r * Math.cos(w), c[1] + r * Math.sin(w), t); };
    for (let k = 0; k + 1 < profile.length; k++) {
      const [a, b] = [profile[k], profile[k + 1]], dr = b[0] - a[0], dt = b[1] - a[1], l = Math.hypot(dr, dt); if (l < 1e-6) continue;
      const N = i => { const w = i / n * 2 * Math.PI; return A(Math.cos(w) * dt / l, Math.sin(w) * dt / l, -dr / l); };
      for (let i = 0; i < n; i++) this.quad(m, [P(i, a), P(i + 1, a), P(i + 1, b), P(i, b)], [N(i), N(i + 1), N(i + 1), N(i)]);
    }
  }
  disc(m, axis, c, r, t0, t1, n = 24, e = 0) { const s = Math.sign(t1 - t0); const p = [[r, t0], [r, t1 - s * e], [r - e, t1], [0, t1]]; this.lathe(m, axis, c, s < 0 ? p.reverse() : p, n); }
  // Bild auf ein Rechteck legen, x nach rechts aus Sicht des Betrachters; dir 1 = Vorderseite (+z), −1 = Rückseite
  decal(m, dir, x0, y0, x1, y1, z, [u0, v0, u1, v1] = [0, 0, 1, 1]) { const X = x => x * dir; this.quad(m, [[X(x0), y0, z], [X(x1), y0, z], [X(x1), y1, z], [X(x0), y1, z]], [0, 0, dir], [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]); }
}
