// Traversen: Geometrie aus den Verbindungspunkten (dock) des Artikels. Gerade, Ecken, T- und X-Stücke entstehen aus
// derselben Regel, deshalb können Modell, dock und rails nicht auseinanderlaufen. Maße in mm, y nach oben.
// Ursprung: Gerade = Mitte, Ecken = Schnittpunkt der Traversenachsen, Bodenplatte = Mitte der Standfläche (y 0).
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(...a), unit = a => a.map(v => v / len(a)), neg = a => a.map(v => -v || 0);
const r2 = v => Math.round(v * 100) / 100 || 0;

// Rohr von a nach b in beliebiger Richtung; ri = Innenradius (offen), rb = Radius am Ende b (Konus)
function tube(M, m, a, b, r, { ri = 0, rb = r, n = 18 } = {}) {
  const d = unit(add(b, a, -1)), u = unit(cross(Math.abs(d[1]) > .9 ? [0, 0, 1] : [0, 1, 0], d)), v = cross(d, u);
  const at = (c, q, i) => { const w = i / n * 2 * Math.PI; return add(add(c, u, q * Math.cos(w)), v, q * Math.sin(w)); };
  for (let i = 0; i < n; i++) {
    M.quad(m, at(a, r, i), at(a, r, i + 1), at(b, rb, i + 1), at(b, rb, i));
    if (ri) { M.quad(m, at(a, ri, i + 1), at(a, ri, i), at(b, ri, i), at(b, ri, i + 1)); M.quad(m, at(a, ri, i), at(a, ri, i + 1), at(a, r, i + 1), at(a, r, i)); M.quad(m, at(b, rb, i), at(b, rb, i + 1), at(b, ri, i + 1), at(b, ri, i)); }
    else { M.tri(m, a, at(a, r, i + 1), at(a, r, i)); M.tri(m, b, at(b, rb, i), at(b, rb, i + 1)); }
  }
}
function ball(M, m, c, r, n = 12) {
  const at = (i, j) => { const w = i / n * 2 * Math.PI, h = (j / (n / 2) - .5) * Math.PI; return [c[0] + r * Math.cos(h) * Math.sin(w), c[1] + r * Math.sin(h), c[2] + r * Math.cos(h) * Math.cos(w)]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n / 2; j++) { if (j) M.tri(m, at(i, j), at(i + 1, j), at(i + 1, j + 1)); if (j < n / 2 - 1 || !j) M.tri(m, at(i, j), at(i + 1, j + 1), at(i, j + 1)); }
}

// Gurte eines Teils: { a, b, endA, endB } – endA/endB: dort sitzt ein Verbinder. Dazu die Streben [von, nach].
export function trussFrame(dock, sys) {
  const H = sys.axis / 2, IN = 60, legs = dock.map(p => ({ d: p.axis, L: dot(p.origin, p.axis) })), chords = [], braces = [], knots = [];
  const zig = (P, Q, t0, t1) => {   // Fachwerk zwischen zwei Gurten; P, Q: Punkt auf dem Gurt bei t
    const n = Math.round((t1 - t0) / 250) || (t1 - t0 > 90 ? 1 : 0);
    for (let i = 0; i < n; i++) { const a = t0 + (t1 - t0) * i / n, b = t0 + (t1 - t0) * (i + 1) / n; braces.push(i % 2 ? [Q(a), P(b)] : [P(a), Q(b)]); }
  };
  const lat = d => { const e = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; return [e, cross(d, e)]; };
  if (legs.length === 2 && dot(legs[0].d, legs[1].d) < -.999) {   // Gerade
    const { d, L } = legs[0], L2 = legs[1].L, [e, f] = lat(d), at = (s, t) => q => add(add(d.map(v => v * q), e, s * H), f, t * H), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(c => at(...c));
    for (const c of C) chords.push({ a: c(-L2), b: c(L), endA: true, endB: true });
    C.forEach((P, i) => { const Q = C[(i + 1) % 4]; braces.push([P(IN - L2), Q(IN - L2)], [P(L - IN), Q(L - IN)]); if (L + L2 >= 400) zig(P, Q, IN - L2, L - IN); });
    return { chords, braces, knots };
  }
  const planar = legs.length === 2 && Math.abs(dot(legs[0].d, legs[1].d)) > 1e-3;
  const K = planar ? H / Math.tan(Math.acos(dot(legs[0].d, legs[1].d)) / 2) : H;   // Knoten liegen bei ±K auf der Achse
  const has = d => legs.some(l => dot(l.d, d) > .999);
  for (const [i, { d, L }] of legs.entries()) {
    let [e, f] = lat(d); if (planar && dot(f, legs[1 - i].d) < 0) f = neg(f);
    const open = (s, t) => planar ? t > 0 : has(e.map(v => v * s)) || has(f.map(v => v * t)), thru = has(neg(d));
    const at = (s, t) => q => add(add(d.map(v => v * q), e, s * H), f, t * H), from = (s, t) => thru ? K : open(s, t) ? K : -K;
    const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [s, t] of cs) {
      const c = at(s, t);
      if (!thru) { chords.push({ a: c(from(s, t)), b: c(L), endB: true }); knots.push(c(from(s, t))); }
      else if (i < legs.findIndex(l => dot(l.d, d) < -.999)) chords.push({ a: c(-legs.find(l => dot(l.d, d) < -.999).L), b: c(L), endA: true, endB: true });
    }
    cs.forEach(([s, t], j) => { const [s2, t2] = cs[(j + 1) % 4], P = at(s, t), Q = at(s2, t2), t0 = Math.max(from(s, t), from(s2, t2)); braces.push([P(L - IN), Q(L - IN)]); zig(P, Q, t0, L - IN); });
    if (planar) for (const s of [-1, 1]) { if (!i) braces.push([at(s, -1)(-K), at(s, 1)(K)]); }
    if (planar && !i) for (const t of [-1, 1]) braces.push([at(-1, t)(t * K), at(1, t)(t * K)]);
  }
  if (!planar) for (const [x, y, z] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [-1, 1]) for (const t of [-1, 1]) {   // Würfelkanten ohne Gurt
    const p = k => { const v = [0, 0, 0]; v[x] = k; v[y] = s * H; v[z] = t * H; return v; }, on = q => chords.some(c => { const d = unit(add(c.b, c.a, -1)), w = add(q, c.a, -1), k = dot(w, d); return k > -1 && k < len(add(c.b, c.a, -1)) + 1 && len(add(w, d, -k)) < 1; });
    if (!(on(p(-H)) && on(p(0)) && on(p(H)))) braces.push([p(-H), p(H)]);
  }
  return { chords, braces, knots };
}
const LATTICE = ['Gerade', 'Ecke', 'T-Stück', 'X-Stück'];
// Gurte als rails: Klammern dürfen überall sitzen, nur nicht auf den letzten 50 mm am Verbinder
export function trussRails(a, sys) {
  const chords = a.specs.form === 'Boxcorner' ? boxChords(sys, 95) : !LATTICE.includes(a.specs.form) ? [] : trussFrame(a.dock, sys).chords;
  let g = 0, f = 0;
  return chords.map(c => { const d = unit(add(c.b, c.a, -1)); return { id: c.free ? `frei${++f}` : `gurt${++g}`, system: `tube-${sys.tube}`, from: (c.endA ? add(c.a, d, 50) : c.a).map(r2), to: (c.endB ? add(c.b, d, -50) : c.b).map(r2) }; });
}
const boxChords = (sys, k) => [[0, 1, 2], [1, 2, 0], [2, 0, 1]].flatMap(([x, y, z]) => [-1, 1].flatMap(s => [-1, 1].map(t => { const p = v => { const q = [0, 0, 0]; q[x] = v; q[y] = s * sys.axis / 2; q[z] = t * sys.axis / 2; return q; }; return { a: p(-k), b: p(k), free: x === 1 }; })));   // frei: Gurte ohne Strebe, im Modell die senkrechten

// ---------- Zubehör. clamps: Mitte des Rohrs, das die Klammer greift; along = Richtung dieses Rohrs ----------
// Halbschelle um ein Rohr entlang z bei c, Öffnung nach oben oder unten
function hook(M, c, along = [0, 0, 1], m = 'aluDark') { const a = add(c, along, -25), b = add(c, along, 25); tube(M, m, a, b, 34, { ri: 25.5, n: 20 }); }
// Halbschelle mit Gabel: c Mitte des gegriffenen Rohrs, u dessen Richtung, p Gelenkpunkt. Maße aus der Zeichnung von CJS 151505024H
function halfCoupler(M, c, u, p) {
  const n = unit(add(p, c, -1)), q = cross(u, n), P = (s, t, k = 0) => add(add(add(c, n, s), q, t), u, k), bar = (s0, t0, s1, t1, r, m = 'aluDark') => tube(M, m, P(s0, t0), P(s1, t1), r, { n: 14 });
  tube(M, 'aluDark', P(0, 0, -25), P(0, 0, 25), 37, { ri: 25.5, n: 28 });
  for (const t of [-37.5, 37.5]) tube(M, 'aluDark', P(15, t, -25), P(15, t, 25), 11.5, { n: 16 });
  tube(M, 'aluDark', P(-25, 39, -25), P(-25, 39, 25), 10, { n: 14 });   // Bügelende, durch das die Schraube geht
  bar(15, 39, -58, 39, 6, 'steel'); bar(-36, 39, -44, 39, 11, 'steel'); bar(-50, 20, -50, 58, 5, 'steel');
  for (const t of [-17, 17]) {   // Gabel, zum Gelenk hin schmaler
    const f = (s, k, d) => P(s, t + d, k), S = [[30, -25], [30, 25], [48, 25], [72, 12], [72, -12], [48, -25]];
    for (const d of [-5, 5]) for (let i = 1; i < 5; i++) M.tri('aluDark', f(...S[0], d), f(...S[i], d), f(...S[i + 1], d));
    S.forEach((v, i) => { const w = S[(i + 1) % 6]; M.quad('aluDark', f(...v, -5), f(...w, -5), f(...w, 5), f(...v, 5)); });
  }
  bar(62, -26, 62, 26, 6, 'steel');
}
const PARTS = {
  // Rohr entlang x. An jedem Ende eine Halbschelle auf einem Gelenk (motion schelle_a, schelle_b), Achse quer zu Rohr und Gurt
  Eckaussteifung(a, M) {
    const { tube: t = 50, wall = 3 } = a.specs, J = id => a.motion.find(j => j.id === id), A = J('schelle_a').origin, B = J('schelle_b').origin, move = J('auszug'), y = A[1], x0 = A[0] + 32, x1 = B[0] - 32, r = t / 2;
    const stub = (P, s) => { tube(M, 'aluDark', [P[0] + s * 26, y, 0], [P[0] + s * 32, y, 0], r, { n: 24 }); M.box('aluDark', ...(s > 0 ? [P[0] - 12, y - 14, -10, P[0] + 28] : [P[0] - 28, y - 14, -10, P[0] + 12]), y + 14, 10); };
    stub(A, 1);
    if (!move) tube(M, 'alu', [x0, y, 0], [x1, y, 0], r, { ri: r - wall });
    else { tube(M, 'alu', [x0, y, 0], [x1 - 50, y, 0], r, { ri: r - wall }); M.part(move.id); tube(M, 'alu', [x0 + 60, y, 0], [x1, y, 0], 22.5, { ri: 19.5 }); }
    stub(B, -1);
    for (const [id, c] of [['schelle_a', a.clamps[0]], ['schelle_b', a.clamps[1]]]) { M.part(id); halfCoupler(M, c.origin, c.along, J(id).origin); }
    return M;
  },
  Planenträger(a, M) {   // Haken unten, Rohr 60 mm über der Mitte des Gurtrohrs
    const L = a.clamps[1].origin[0], y = 60, m = a.motion[0];
    const claw = x => { hook(M, [x, 0, 0]); tube(M, 'aluDark', [x, 32, 0], [x, y, 0], 12, { n: 12 }); };
    claw(0); tube(M, 'alu', [-25, y, 0], [L - 120, y, 0], 25, { ri: 21 }); M.part(m.id); tube(M, 'alu', [100, y, 0], [L + 25, y, 0], 20, { ri: 17 }); claw(L);
    return M;
  },
  Spindelfuß(a, M) {   // y 0 = Boden, gezeichnet ganz eingefahren
    if (a.specs.system === 'truss-hofkon-290-4') return trusspole(a, M);
    const top = a.dock[0].origin[1], H = 120, c = [[-H, -H], [H, -H], [H, H], [-H, H]], id = a.motion[0].id;
    M.box('steel', -75, 0, -75, 75, 8, 75); tube(M, 'steel', [0, 8, 0], [0, 500, 0], 19); 
    M.part(id); tube(M, 'steel', [-80, 40, 0], [80, 40, 0], 9, { n: 12 }); tube(M, 'steel', [0, 28, 0], [0, 56, 0], 28); tube(M, 'alu', [0, 56, 0], [0, 110, 0], 25);
    c.forEach(([x, z], i) => { const n = c[(i + 1) % 4]; tube(M, 'alu', [0, 85, 0], [x, top - 140, z], 25); ball(M, 'alu', [x, top - 140, z], 25); tube(M, 'alu', [x, top - 140, z], [x, top - 50, z], 25); tube(M, 'aluDark', [x, top - 50, z], [x, top, z], 25, { ri: 19 }); tube(M, 'alu', [x, top - 75, z], [n[0], top - 75, n[1]], 10, { n: 10 }); });
    return M;
  },
  Unterlage(a, M) {   // Holzplatte, mit recess und recessDepth rund ausgefräst
    const { w, h, d } = a.dimensions, { recess: r, recessDepth: t } = a.specs, n = 32, R = r / 2, at = (q, i, y) => { const v = i / n * 2 * Math.PI; return [q * Math.cos(v), y, q * Math.sin(v)]; };
    if (!r) { M.box('birch', -w / 2, 0, -d / 2, w / 2, h, d / 2); return M; }
    M.box('birch', -w / 2, 0, -d / 2, w / 2, h - t, d / 2);
    const edge = i => { const v = i / n * 2 * Math.PI, k = 1 / Math.max(Math.abs(Math.cos(v)), Math.abs(Math.sin(v))); return [w / 2 * k * Math.cos(v), h, d / 2 * k * Math.sin(v)]; }, low = p => [p[0], h - t, p[2]];
    for (let i = 0; i < n; i++) { M.quad('film', at(R, i, h), edge(i), edge(i + 1), at(R, i + 1, h)); M.quad('birch', at(R, i, h - t), at(R, i, h), at(R, i + 1, h), at(R, i + 1, h - t)); M.quad('birch', low(edge(i)), edge(i), edge(i + 1), low(edge(i + 1))); M.tri('birch', [0, h - t + .05, 0], at(R, i + 1, h - t + .05), at(R, i, h - t + .05)); }
    return M;
  },
  Schelle(a, M) {   // zwei Schellen übereinander, die obere um 90° gedreht; Breite 50, Öffnung für Rohr 48–51
    const D = a.clamps[1].origin[1], E = (a.dimensions.h - D) / 2, X = a.dimensions.w - 61, dark = a.specs.finish === 'schwarz', body = dark ? 'black' : 'aluDark', bolt = dark ? 'black' : 'steel', one = (y, s, w) => {
      const P = (u, v, k) => w ? [k, y + v * s, u] : [u, y + v * s, k], bar = (u0, v0, u1, v1, r, m = body, k0 = 0, k1 = 0) => tube(M, m, P(u0, v0, k0), P(u1, v1, k1), r, { n: 14 });
      tube(M, body, P(0, 0, -25), P(0, 0, 25), 37, { ri: 25.5 }); tube(M, body, P(-37.5, -15, -25), P(-37.5, -15, 25), 11.5, { n: 14 }); tube(M, body, P(37.5, -15, -25), P(37.5, -15, 25), 11.5, { n: 14 });
      tube(M, body, P(X, 25, -25), P(X, 25, 25), 12, { n: 14 }); bar(39, -10, 39, E - 11, 6, bolt); bar(39, E - 23, 39, E - 16, 11, bolt); bar(26, E - 6, 52, E - 6, 6, bolt);
    };
    one(0, -1, 0); one(D, 1, 1); tube(M, body, [0, 30, 0], [0, D - 30, 0], 25);
    return M;
  },
};
// Fußplatte für vier Konushülsen mit Rohr für eine Gerüstspindel; Maße aus der Zeichnung des Herstellers
function trusspole(a, M) {
  const id = a.motion[0].id, top = a.dock[0].origin[1], y = top - 166, W = 152.5, q = Math.SQRT1_2, H = 120;
  M.box('steel', -75, 0, -75, 75, 8, 75); tube(M, 'steel', [0, 8, 0], [0, a.specs.spindle, 0], 19);
  M.part(id); tube(M, 'steel', [0, y - 28, 0], [0, y, 0], 28); tube(M, 'steel', [-80, y - 16, 0], [80, y - 16, 0], 9, { n: 12 });
  tube(M, 'alu', [0, y, 0], [0, y + 140, 0], 25, { ri: 22 }); M.box('alu', -W, y + 110, -W, W, y + 116, W);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const p = (r, t, h) => [x * q * r + z * q * t, h, z * q * r - x * q * t], c = (h, t) => [p(24, t, h), p(208, t, h)], [A, B] = c(y + 30, -2), [C, E] = c(y + 110, -2), [F, G] = c(y + 30, 2), [I, J] = c(y + 110, 2);
    M.quad('alu', A, B, E, C); M.quad('alu', G, F, I, J); M.quad('alu', B, G, J, E); M.quad('alu', F, G, B, A);
    tube(M, 'aluDark', [x * H, y + 116, z * H], [x * H, top, z * H], 25, { ri: 15 });
  }
  return M;
}
// ---------- Podestzubehör: Ursprung Mitte unten; Geländer y 0 = Oberkante Podest, Treppe y 0 = Boden und z 0 = Bühnenkante ----------
export function stageExtra(a, M) {
  const s = a.specs, gt = s.system === 'GT Stage Deck', m = gt ? 'black' : 'steel', bar = (p, q, r, n = 14) => tube(M, m, p, q, r, { n });
  if (s.form === 'Geländer') {
    const w = s.length / 2, h = s.height ?? 1100, r = gt ? 20 : 33.7 / 2, x = gt ? w - r : w,   // Nivtec: Länge = Abstand der Pfosten, passend zu den Öffnungen im Podest
       top = h - r, foot = gt ? 60 : 110;
    for (const k of [-x, x]) bar([k, 0, 0], [k, top, 0], r);
    bar([-x, top, 0], [x, top, 0], r); for (const k of [-x, x]) ball(M, m, [k, top, 0], r);
    bar([-x, foot, 0], [x, foot, 0], r);
    if (s.fill === 'Senkrechte Stäbe') { const n = Math.ceil(2 * x / 118); for (let i = 1; i < n; i++) { const k = -x + 2 * x * i / n; bar([k, foot, 0], [k, top, 0], 6, 8); } }
    else bar([-x, (foot + top) / 2, 0], [x, (foot + top) / 2, 0], r);
    return M;
  }
  if (s.form === 'Treppe') {   // gezeichnet für die größte Bühnenhöhe
    const n = s.steps, H = s.stageHeightMax, rise = H / (n + 1), run = 250, W = 500;
    for (let i = 1; i <= n; i++) { const y = rise * i, z = run * (n - i); M.box('black', -W + 30, y - 30, z, W - 30, y, z + run + 20); M.box('alu', -W + 30, y - 31, z + run + 14, W - 30, y + .5, z + run + 22); }
    for (const x of [-W + 15, W - 15]) { const p = [x, H - 40, 0], q = [x, 20, run * (n + .6)]; for (const o of [0, -110]) bar(add(p, [0, o, 0]), add(q, [0, o < 0 ? 0 : 0, o * .9]), 15, 10); M.box('steel', x - 6, 0, run * (n - .1), x + 6, 60, run * (n + .75)); }
    return M;
  }
  if (s.form === 'Handlauf') {
    const n = s.steps ?? 4, H = s.stageHeightMax ?? 1000, k = (H - 40) / (250 * (n + .6)), y = z => H - 40 - z * k, z1 = 250 * (n + .3), r = 17;
    for (const z of [150, z1 - 200]) bar([0, y(z), 0].map((v, i) => i === 2 ? z : v), [0, y(z) + 950, z], r);
    for (const o of [500, 950]) bar([0, y(-50) + o, -50], [0, y(z1) + o, z1], r);
    for (const z of [-50, z1]) bar([0, y(z) + 500, z], [0, y(z) + 950, z], r);
    return M;
  }
  if (s.form === 'Stoffblende') { const w = a.dimensions.w / 2, h = a.dimensions.h; M.box('black', -w, 0, -.75, w, h - 25, .75); M.box('hole', -w, h - 25, -1.5, w, h, 1.5); return M; }
}

const cone = (M, c, y0, y1) => { tube(M, 'zinc', [c[0], y0, c[1]], [c[0], y1, c[1]], 22, { rb: 17 }); const y = (y0 + y1) / 2; tube(M, 'steel', [c[0] - 28, y, c[1]], [c[0] + 28, y, c[1]], 5, { n: 10 }); };
export function trussModel(a, sys, M) {
  if (PARTS[a.specs.form]) return PARTS[a.specs.form](a, M);
  const { form, tube: tb = sys.tube, brace = sys.brace } = a.specs, R = tb / 2, H = sys.axis / 2, rb = brace / 2;
  if (form === 'Bodenplatte') {
    const { w, h, d } = a.dimensions, T = 5, q = 34.5, P = [];
    for (const [sx, sz, w0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= 6; i++) { const b = (w0 + i * 15) * Math.PI / 180; P.push([sx * (w / 2 - q) + q * Math.cos(b), sz * (d / 2 - q) + q * Math.sin(b)]); }
    P.forEach((p, i) => { const n = P[(i + 1) % P.length]; M.tri('alu', [0, T, 0], [n[0], T, n[1]], [p[0], T, p[1]]); M.tri('alu', [0, 0, 0], [p[0], 0, p[1]], [n[0], 0, n[1]]); M.quad('alu', [p[0], 0, p[1]], [p[0], T, p[1]], [n[0], T, n[1]], [n[0], 0, n[1]]); });
    for (const x of [-H, H]) for (const z of [-H, H]) if (a.dock[0].gender === 'f') { tube(M, 'aluDark', [x, T, z], [x, h, z], R, { ri: 19 }); tube(M, 'steel', [x, T, z], [x, T + 4, z], 19); } else cone(M, [x, z], T, h);
    return M;
  }
  if (form === 'Verbinder') {
    if (a.specs.gender === 'doppelt') { tube(M, 'zinc', [-6, 0, 0], [6, 0, 0], 22); for (const s of [-1, 1]) { tube(M, 'zinc', [s * 6, 0, 0], [s * 42, 0, 0], 22, { rb: 17 }); tube(M, 'steel', [s * 24, -34, 0], [s * 24, 34, 0], 6, { rb: 4.5, n: 14 }); } }
    else { tube(M, 'zinc', [0, 0, 0], [0, 8, 0], 22); tube(M, 'zinc', [0, 8, 0], [0, 45, 0], 22, { rb: 17 }); tube(M, 'steel', [0, -18, 0], [0, 0, 0], 6, { n: 16 }); tube(M, 'steel', [-34, 26, 0], [34, 26, 0], 6, { rb: 4.5, n: 14 }); }
    return M;
  }
  if (form === 'Boxcorner') {
    for (const c of boxChords(sys, H)) { const d = unit(add(c.b, c.a, -1)); tube(M, 'alu', c.a, c.b, R - .6); for (const [p, s] of [[c.a, -1], [c.b, 1]]) { tube(M, 'aluDark', add(p, d, -s * 20), add(p, d, s * R), R); tube(M, 'hole', add(p, d, s * R), add(p, d, s * (R + .2)), 6, { n: 14 }); } }
    // Streben: [Flächennormale, Achse der Gurte, an denen sie sitzen]; die vier Gurte in y bleiben frei. Bei einer Strebe je Fläche kreuzen sich die gegenüberliegenden
    for (const [x, y] of [[0, 2], [1, 0], [2, 0]]) for (const s of [-1, 1]) for (const k of a.specs.bracing === 'gekreuzt' ? [-1, 1] : [s]) { const p = v => { const q = [0, 0, 0]; q[x] = s * H; q[y] = v * k * 62; q[3 - x - y] = v * H; return q; }; tube(M, 'alu', p(-1), p(1), rb, { n: 8 }); }
    return M;
  }
  const { chords, braces, knots } = trussFrame(a.dock, sys);
  for (const c of chords) {
    const d = unit(add(c.b, c.a, -1)), S = Math.min(50, len(add(c.b, c.a, -1)) / 2 - 10), a1 = c.endA ? add(c.a, d, S) : c.a, b1 = c.endB ? add(c.b, d, -S) : c.b;
    tube(M, 'alu', a1, b1, R);
    for (const [on, p, q] of [[c.endA, c.a, a1], [c.endB, c.b, b1]]) if (on) {   // Verbinderhülse mit Rillen und Bolzenloch
      tube(M, 'aluDark', p, q, R, { ri: 19 }); const g = unit(add(q, p, -1));
      for (const k of [10, 38]) if (k < S) tube(M, 'steel', add(p, g, k), add(p, g, k + 2), R + .1);
      const o = Math.abs(g[1]) > .9 ? [1, 0, 0] : [0, 1, 0], m = add(p, g, S / 2); tube(M, 'hole', add(m, o, -R - .1), add(m, o, R + .1), 6, { n: 12 });
    }
  }
  for (const p of knots) ball(M, 'alu', p, R);
  for (const [p, q] of braces) tube(M, 'alu', p, q, rb, { n: 8 });
  return M;
}
