// Rundschlingen: eine geschlossene Schlaufe, die je nach Anschlagart (hitches im Artikel) anders liegt. Für jede Anschlagart
// entsteht ein eigener Knoten im Modell. Die Höhe der Last folgt aus der Nutzlänge, sie wird gerechnet, nicht geschätzt.
// Maße in mm, y nach oben. Ursprung: Mitte des ersten gegriffenen Rohrs, bei „gerade“ der Aufhängepunkt.
const TUBE = 25, dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

// Seilweg von der Last über die Rohre zur zweiten Schlaufe in der Ebene [z, y]; r = Abstand Rohrmitte bis Seilmitte
function side(from, zs, to, r) {
  const touch = (c, p, left) => { const d = dist(p, [c, 0]), f = Math.atan2(p[1], p[0] - c), g = Math.acos(r / d), z = s => c + r * Math.cos(f + s * g); return (z(1) < z(-1)) === left ? f + g : f - g; };
  const out = [from], turn = 2 * Math.PI, arc = (c, a, b) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) / .16)); for (let i = 0; i <= n; i++) { const w = a + (b - a) * i / n; out.push([c + r * Math.cos(w), r * Math.sin(w)]); } };
  const up = Math.PI / 2, norm = (a, lo) => { while (a < lo) a += turn; while (a >= lo + turn) a -= turn; return a; };
  arc(zs[0], norm(touch(zs[0], from, true), up), up); arc(zs.at(-1), up, norm(touch(zs.at(-1), to, false), up - turn));
  out.push(to); return out;
}
// Schließt den Weg zur Schlaufe: hin bei +x, zurück bei −x, an den Enden rund. wa, wb = halbe Breite an beiden Enden
function loop(way, wa, wb) {
  const fine = []; way.forEach((p, i) => { if (!i) return fine.push(p); const q = way[i - 1], n = Math.max(1, Math.ceil(dist(p, q) / 40)); for (let k = 1; k <= n; k++) fine.push(lerp(q, p, k / n)); });
  const cut = (P, w) => { const out = [P[0]]; let s = 0; for (let i = 1; i < P.length; i++) { const l = dist(P[i], P[i - 1]); for (const t of [.06, .2, .45, .75, 1].map(v => v * w)) if (s < t && s + l > t) out.push(lerp(P[i - 1], P[i], (t - s) / l)); out.push(P[i]); s += l; } return out; };
  const P = cut(cut(fine, wa).reverse(), wb).reverse(), s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + dist(P[i], P[i - 1]));
  const L = s.at(-1), x = q => { const w = wa + (wb - wa) * q / L, e = (d, r) => d < r ? Math.sqrt(1 - (1 - d / r) ** 2) : 1; return w * e(q, wa) * e(L - q, wb); };
  const A = P.map(([z, y], i) => [x(s[i]), y, z]);
  return [...A, ...A.slice(1, -1).reverse().map(([a, y, z]) => [-a, y, z])];
}
const around = P => P.reduce((s, p, i) => s + dist(p, P[(i + 1) % P.length]), 0);

// Seilweg einer Anschlagart; h = Tiefe der Last unter dem Ursprung
const WAY = {
  gerade: (h, r, d) => loop([[0, d / 2], [0, -h - d / 2]], 14, 14),
  umgelegt: (h, r, d) => loop(side([-5, -h - d / 2], [0], [5, -h - d / 2], r), 16, 16),
  durch: (h, r, d) => loop(side([113, -h - d / 2], [0, 240], [127, -h - d / 2], r), 16, 16),
  geschnuert: (h, r, d) => {   // zweites Ende umschließt den eigenen Strang dicht unter dem Rohr
    const back = side([0, -h - d / 2], [0], [r - 4, -r - 34], r).map(([z, y]) => [z, y]);
    return loop(back, 13, 13 + d);
  },
};
export function slingWay(a, id) {
  const { length: L, d } = a.specs, r = TUBE + d / 2, all = around(WAY.gerade(L, r, d)); let lo = 80, hi = L * 1.1;   // Nutzlänge = Abstand der Auflagen bei gerader Schlinge
  for (let i = 0; i < 40; i++) { const h = (lo + hi) / 2; if (around(WAY[id](h, r, d)) < all) lo = h; else hi = h; }
  return { way: WAY[id](lo, r, d), drop: Math.round(lo) };
}
// Anschlagarten, wie sie im Artikel stehen müssen: Rohre und Lastpunkt aus der Nutzlänge
export function slingHitch(a, id) {
  const y = -slingWay(a, id).drop, clamp = (k, z) => ({ id: k, system: 'tube-50', origin: [0, 0, z], along: [1, 0, 0] });
  return { ...(id === 'gerade' ? {} : { clamps: id === 'durch' ? [clamp('a', 0), clamp('b', 240)] : [clamp('a', 0)] }),
    hang: [...(id === 'gerade' ? [{ id: 'oben', role: 'up', origin: [0, 0, 0] }] : []), { id: 'last', role: 'down', origin: [0, y, id === 'durch' ? 120 : 0] }] };
}
export function slingModel(a, M) {
  const R = a.specs.d / 2, n = 12;
  for (const { id } of a.hitches) {
    M.part(id); const { way: P } = slingWay(a, id), m = P.length;
    // Ringe ohne Verdrehung entlang des Wegs
    const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, dot = (p, q) => p.reduce((s, x, i) => s + x * q[i], 0), cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const T = P.map((_, i) => unit(P[(i + 1) % m].map((v, k) => v - P[(i + m - 1) % m][k]))); let u = unit(cross(T[0], [.3, .5, .8]));
    const ring = P.map((p, i) => { u = unit(u.map((x, k) => x - dot(u, T[i]) * T[i][k])); const w = cross(T[i], u); return Array.from({ length: n + 1 }, (_, k) => { const f = k / n * 2 * Math.PI; return p.map((x, j) => x + R * (Math.cos(f) * u[j] + Math.sin(f) * w[j])); }); });
    for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) M.quad('black', ring[i][k], ring[i][k + 1], ring[i + 1][k + 1], ring[i + 1][k]);
    let best = 0, gap = 1e9; const A = ring[m - 1], B = ring[0]; for (let s = 0; s < n; s++) { const g = dist(A[0], B[s]); if (g < gap) { gap = g; best = s; } }   // Naht: letzte Drehlage ausgleichen
    for (let k = 0; k < n; k++) M.quad('black', A[k], A[k + 1], B[(k + 1 + best) % n], B[(k + best) % n]);
  }
  return M;
}
