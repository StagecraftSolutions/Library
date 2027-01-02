// Zeichenstift für runde, organische Formen (Menschen, Bäume, Instrumente): wie Solid, dazu Verschieben, Drehen und Schläuche mit eigenem Querschnitt.
// Maße in mm, x nach rechts, y nach oben, z nach vorn.
import { Solid } from './solid.mjs';
import { MATERIALS } from './speakers.mjs';

export const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), len = a => Math.hypot(...a);
export const unit = a => { const l = len(a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** Zufall mit festem Anfang, damit jede Datei bei jedem Lauf gleich entsteht */
export const random = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Drehung um eine Achse in Grad als Spalten [x, y, z] */
export const turn = (axis, deg) => { const w = deg * Math.PI / 180, c = Math.cos(w), s = Math.sin(w); return axis === 'x' ? [[1, 0, 0], [0, c, s], [0, -s, c]] : axis === 'y' ? [[c, 0, -s], [0, 1, 0], [s, 0, c]] : [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };
/** Lage, in der y nach `up` zeigt und z möglichst nach `front` */
export const facing = (up, front) => { const y = unit(up), x = unit(cross(y, front)); return [x, y, cross(x, y)]; };
export const on = (R, p) => [0, 1, 2].map(i => R[0][i] * p[0] + R[1][i] * p[1] + R[2][i] * p[2]);

export class Pen extends Solid {
  constructor(M) { super(M, Object.fromEntries(Object.entries(MATERIALS).map(([k, m]) => [k, m.tile]))); this.stack = []; }
  /** Zeichnet `draw` verschoben nach `at`, gedreht mit `rot` (auch mehrere, die letzte zuerst) und mit `k` vergrößert */
  put(at, rot, draw, k = 1) { this.stack.push({ at, k, R: (rot?.[0]?.[0]?.length ? rot : rot ? [rot] : []).toReversed() }); draw(); this.stack.pop(); return this; }
  point(p) { for (const s of this.stack.toReversed()) { for (const R of s.R) p = on(R, p); p = p.map((v, i) => v * s.k + s.at[i]); } return p; }
  way(n) { for (const s of this.stack.toReversed()) for (const R of s.R) n = on(R, n); return n; }
  tri(m, P, N, uv) {
    if (!uv && !MATERIALS[m].map) uv = [[0, 0], [0, 0], [0, 0]];   // ohne Bild keine Texturlage, so teilen sich Dreiecke ihre Ecken
    if (this.stack.length && !uv) { const g = cross(sub(P[1], P[0]), sub(P[2], P[0])).map(Math.abs), k = g[1] >= g[0] && g[1] >= g[2] ? 1 : g[0] >= g[2] ? 0 : 2, s = this.tiles[m] || 100; uv = P.map(p => k === 1 ? [p[0] / s, p[2] / s] : k === 0 ? [p[2] / s, -p[1] / s] : [p[0] / s, -p[1] / s]); }
    super.tri(m, P.map(p => this.point(p)), N.map(n => this.way(n)), uv);
  }
  /** Netz aus Ringen mit gleich vielen Punkten, rund geschlossen. Normalen zeigen von der Mitte jedes Rings weg */
  skin(m, rings, { open = false } = {}) {
    const n = rings[0].length, mid = rings.map(r => r.reduce((s, p) => add(s, p), [0, 0, 0]).map(v => v / n)), at = (i, j) => rings[Math.max(0, Math.min(rings.length - 1, i))][open ? Math.max(0, Math.min(n - 1, j)) : (j + n) % n];
    const N = rings.map((r, i) => r.map((p, j) => {
      let g = cross(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1))), out = sub(p, mid[i]);
      if (len(g) < 1e-3 || len(out) < 1) { const e = i === 0 ? sub(mid[0], mid[1]) : sub(mid.at(-1), mid.at(-2)); return unit(e); }   // Spitze
      return unit(dot(g, out) < 0 ? g.map(v => -v) : g);
    }));
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < (open ? n - 1 : n); j++) { const k = (j + 1) % n; this.quad(m, [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]], [N[i][j], N[i][k], N[i + 1][k], N[i + 1][j]]); }
  }
  /** Schlauch durch `line`: je Punkt [x, y, z] ein Halbmesser r oder [quer, tief]; `side` ist die Querrichtung. caps: runde Enden */
  tube(m, line, r, { n = 10, side = [1, 0, 0], caps = [1, 1] } = {}) {
    const R = line.map((_, i) => { const v = Array.isArray(r) ? r[i] : r; return Array.isArray(v) ? v : [v, v]; }), dir = line.map((_, i) => unit(sub(line[Math.min(i + 1, line.length - 1)], line[Math.max(0, i - 1)])));
    const ring = (p, d, [a, b]) => { let u = add(side, d, -dot(side, d)); if (len(u) < .05) u = add([0, 0, 1], d, -d[2]); u = unit(u); const v = cross(d, u); return Array.from({ length: n }, (_, j) => { const w = j / n * 2 * Math.PI; return p.map((x, k) => x + u[k] * a * Math.cos(w) + v[k] * b * Math.sin(w)); }); };
    const rings = line.map((p, i) => ring(p, dir[i], R[i])), cap = (i, s) => [.55, .87, 1].map((h, k) => ring(add(line[i], dir[i], s * h * Math.min(...R[i])), dir[i], R[i].map(v => v * [.84, .5, .001][k])));
    if (caps[0]) rings.unshift(...cap(0, -1).toReversed()); if (caps[1]) rings.push(...cap(line.length - 1, 1)); this.skin(m, rings);
  }
  rod(m, a, b, r, n = 8) { this.tube(m, [a, b], r, { n, caps: [0, 0] }); const d = unit(sub(b, a)); for (const [p, s] of [[a, -1], [b, 1]]) this.skin(m, [this.#circle(p, d, r, n), this.#circle(add(p, d, s * .01), d, .01, n)]); }
  #circle(p, d, r, n) { let u = add([1, 0, 0], d, -d[0]); if (len(u) < .05) u = add([0, 0, 1], d, -d[2]); u = unit(u); const v = cross(d, u); return Array.from({ length: n }, (_, j) => { const w = j / n * 2 * Math.PI; return p.map((x, k) => x + r * (u[k] * Math.cos(w) + v[k] * Math.sin(w))); }); }
  ball(m, c, r, n = 10, rows = 6) { const [a, b, d] = Array.isArray(r) ? r : [r, r, r]; this.skin(m, Array.from({ length: rows + 1 }, (_, i) => { const f = i / rows * Math.PI, s = Math.max(.001, Math.sin(f)); return Array.from({ length: n }, (_, j) => { const w = j / n * 2 * Math.PI; return [c[0] + a * s * Math.cos(w), c[1] - b * Math.cos(f), c[2] + d * s * Math.sin(w)]; }); })); }
}
/** Glatte geschlossene Linie durch Punkte [u, v], für Umrisse von Korpus und Kopfplatte */
export const smooth = (P, k = 5) => P.flatMap((b, i) => { const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length], d = P[(i + 2) % P.length]; if (b[2] && c[2]) return [[b[0], b[1]]]; return Array.from({ length: k }, (_, j) => { const t = j / k; return [0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)); }); });
