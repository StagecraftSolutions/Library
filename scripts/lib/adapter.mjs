// Adapter, Zapfen, Haken, Schellen und Distanzstangen. Eigene, vereinfachte Formen nach den Hauptmaßen, keine Herstellerdateien und keine Logos.
// Maße in mm, y nach oben. Ursprung: docs/verbindungspunkte.md. Haken und Schellen: clamps.mjs
import { cHook as hook, Clamped, halfCoupler, selflock, stud, superClamp } from './clamps.mjs';
const screw = (M, x, z, y0, y1, r) => { M.cyl('steel', 'y', [x, z], y0, y1, r); for (let y = y0 + 1.5; y < y1 - 1; y += 3) M.cyl('zinc', 'y', [x, z], y, y + 1, r + .15, { n: 18 }); };
// Zapfen mit Ringnut von a nach b (b = freies Ende)
const spigot = (M, a, b, r, m = 'steel') => {
  const d = Math.sign(b - a), n0 = a + d * Math.min(18, Math.abs(b - a) * .35), n1 = n0 + d * (r > 10 ? 12 : 6), tip = b - d * 2, c = (p, q, ...o) => M.cyl(m, 'y', [0, 0], Math.min(p, q), Math.max(p, q), ...o);
  c(a, n0, r); c(n0, n1, r - (r > 10 ? 2 : 1.4)); c(n1, tip, r); if (d > 0) M.cyl(m, 'y', [0, 0], tip, b, r, { r2: r - 2 }); else M.cyl(m, 'y', [0, 0], b, tip, r - 2, { r2: r });
};
const knob = (M, y, r, m = 'black') => { M.rod('steel', [0, y, r - 2], [0, y, r + 16], 4); M.rod(m, [0, y, r + 14], [0, y, r + 28], 11, 8); };
// Hülse für Rohr 35 mm: y 0 = Rohrende, der Boden reicht bis top
const sleeve = (M, low, top, m = 'black') => { M.cyl(m, 'y', [0, 0], low, 0, 21, { ri: 17.7, n: 36 }); M.cyl(m, 'y', [0, 0], 0, top, 21, { n: 36 }); knob(M, low + 24, 21); };
// Einfache C-Klammer am Schwenkbügel: Ursprung = Rohrmitte, Rohr entlang x, Auflage bei -45
export const cHook = M => {
  M.cyl('black', 'x', [0, 0], -22, 22, 33, { ri: 25.5, n: 32 }); M.box('black', -22, -45, -15, 22, -30, 15); M.box('black', -12, -14, 32, 12, 14, 48);
  M.cyl('steel', 'y', [0, 40], -44, 22, 5); M.cyl('steel', 'y', [0, 40], -44, -38, 9, { n: 6 });
};
/** Klemme am Rohr, darunter eine Schraube mit Durchmesser d */
const held = (draw, seat, d, L) => (a, M) => { const S = new Clamped(M); draw(S); if (d) stud(S, seat, d, L); return M; };
const ring = (M, y, ri, d, m = 'steel') => { const R = ri + d, n = 24, at = i => [R * Math.cos(i / n * 2 * Math.PI), y + R * Math.sin(i / n * 2 * Math.PI), 0]; for (let i = 0; i < n; i++) M.rod(m, at(i), at(i + 1), d, 10); };
const rod = ({ bolt = 30, tube = 35 } = {}) => (a, M) => {   // Distanzstange: y 0 = Auflage am Gewinde M20
  const H = a.specs.minHeight, run = a.motion?.[0]; screw(M, 0, 0, -bolt, 0, 10); M.cyl('steel', 'y', [0, 0], 0, 6, 19, { n: 6 });
  if (!run) { M.cyl('black', 'y', [0, 0], 6, H, tube / 2, { n: 36 }); M.cyl('black', 'y', [0, 0], 6, 40, tube / 2 + 3, { n: 36 }); return M; }
  const top = H - 230; M.cyl('black', 'y', [0, 0], 6, top, 20, { ri: 17.8, n: 36 }); M.cyl('black', 'y', [0, 0], top - 66, top + 5, 26); M.rod('black', [0, top - 30, 20], [0, top - 30, 62], 6); M.rod('black', [-22, top - 30, 62], [22, top - 30, 62], 7); M.rod('steel', [20, top - 30, 0], [44, top - 30, 0], 5); M.ball('black', [48, top - 30, 0], 9, 12);
  M.part('hoehe'); M.cyl('black', 'y', [0, 0], 30, H, tube / 2, { n: 36 }); return M;
};
const mini = (thread, long) => (a, M) => { spigot(M, 0, -42, 8); M.cyl('steel', 'y', [0, 0], 0, 8, 12, { n: 6 }); screw(M, 0, 0, 8, 8 + long, thread / 2); return M; };
const double = (a, M) => { spigot(M, 0, -30, 8, 'zinc'); M.cyl('zinc', 'y', [0, 0], 0, 8, 10.5, { n: 6 }); spigot(M, 8, 38, 8, 'zinc'); for (const [y, r] of [[-30, 3.2], [38, 4.7]]) M.cyl('hole', 'y', [0, 0], y - .05, y + .05, r); return M; };
const base = (a, M) => { const R = a.dimensions.w / 2, h = a.dimensions.h; M.cyl('black', 'y', [0, 0], 0, 4, R - 4, { n: 64 }); M.cyl('black', 'y', [0, 0], 4, h * .6, R, { n: 64 }); M.cyl('black', 'y', [0, 0], h * .6, h, R, { r2: R - 12, n: 64 }); M.cyl('steel', 'y', [0, 0], h - .05, h, 17); M.cyl('hole', 'y', [0, 0], h - .1, h + .05, 10); return M; };

// Geschweifter Schäkel: Ursprung = Auflage im Bügel, der Bolzen liegt unten, Last auf seiner Oberseite bei -F. Buchstaben wie im Maßblatt
const shackle = ([A, B, C, D, E, F, G, I]) => (a, M) => {
  const r = A / 2, R = G / 2 + r, x1 = (E + D) / 2, y1 = -F - B / 2, n = 14, p = Array.from({ length: n + 1 }, (_, i) => { const w = (-25 + i / n * 230) * Math.PI / 180; return [R * Math.cos(w), -G / 2 + R * Math.sin(w), 0]; });
  for (let i = 0; i < n; i++) M.rod('zinc', p[i], p[i + 1], r, 16); for (const q of p) M.ball('zinc', q, r, 12); M.rod('zinc', p[0], [x1, y1 + C * .3, 0], r, 16); M.rod('zinc', p[n], [-x1, y1 + C * .3, 0], r, 16);
  for (const s of [-1, 1]) M.cyl('zinc', 'x', [y1, 0], s * x1 - D / 2, s * x1 + D / 2, C / 2 + .1, { n: 32 });
  const x0 = -E / 2 - D - 2; M.cyl('steel', 'x', [y1, 0], x0, x0 + I - B, B / 2, { n: 24 }); M.box('steel', x0 + I - B, y1 - B * .8, -B * .25, x0 + I, y1 + B * .8, B * .25); return M;
};

// Langer gerader Schäkel als Lastbügel des DRK-208: Ursprung = Auflage innen im Bogen, Lochmitte bei -59. Auch im Flugrahmen verwendet
export const LOADBOW = { h: 59 };
export const loadBow = (M, y0 = 0, z = 0) => {
  const r = 6, X = 18.5, yc = y0 - (X - r), yb = y0 - LOADBOW.h, p = Array.from({ length: 13 }, (_, i) => [X * Math.cos(i * 15 * Math.PI / 180), yc + X * Math.sin(i * 15 * Math.PI / 180), z]);
  for (let i = 0; i < 12; i++) M.rod('zinc', p[i], p[i + 1], r, 16); for (const q of p) M.ball('zinc', q, r, 12);
  for (const s of [-1, 1]) { M.rod('zinc', [s * X, yc, z], [s * X, yb + 10, z], r, 16); M.cyl('zinc', 'x', [yb, z], s * X - r, s * X + r, 13.5, { n: 32 }); }
  M.cyl('steel', 'x', [yb, z], -X - r - 2, X + r + 6, 7, { n: 24 }); M.cyl('steel', 'x', [yb, z], X + r, X + r + 6, 11, { n: 6 });
};
// Ovaler Ring in der x-y-Ebene: Ursprung = Auflage oben innen, die Last hängt unten innen
const oval = (d, L, W, m) => (a, M) => {
  const r = d / 2, R = W / 2 + r, s = L / 2 - W / 2, c = -L / 2, n = 12, p = [];
  for (const [t, a0] of [[1, 0], [-1, 180]]) for (let i = 0; i <= n; i++) { const w = (a0 + i * 180 / n) * Math.PI / 180; p.push([R * Math.cos(w), c + t * s + R * Math.sin(w), 0]); }
  p.forEach((q, i) => { M.rod(m, q, p[(i + 1) % p.length], r, 16); M.ball(m, q, r, 12); }); return M;
};

export const ADAPTER = {
  dbtechnologies_drk_208_lastbuegel: (a, M) => { loadBow(M); return M; }, stairville_o_ring_a16: oval(16, 110, 60, 'black'),
  greenpin_g4161_1000: shackle([10, 11, 23, 10, 17, 37, 26, 54]), greenpin_g4161_2000: shackle([13.5, 16, 34, 13, 22, 51, 32, 73]), greenpin_g4161_3250: shackle([16, 19, 40, 16, 27, 64, 43, 89]),
  adamhall_sls36tv28: (a, M) => { spigot(M, 0, -80, 14, 'zinc'); M.cyl('zinc', 'y', [0, 0], 0, 10, 22.5, { n: 40 }); M.cyl('zinc', 'y', [0, 0], 10, 107, 17.5, { n: 36 }); M.cyl('zinc', 'y', [0, 0], 107, 110, 17.5, { r2: 15, n: 36 }); return M; },
  gravity_sf36m10m: (a, M) => { sleeve(M, -72, 10); screw(M, 0, 0, 10, 28, 5); return M; },
  gravity_sf3616m: (a, M) => { sleeve(M, -84, 14); spigot(M, 14, 56, 8); return M; },
  gravity_sf36t28f: (a, M) => { M.cyl('black', 'y', [0, 0], -62, 0, 21, { ri: 17.7, n: 36 }); M.cyl('black', 'y', [0, 0], 0, 4, 21, { n: 36 }); M.cyl('black', 'y', [0, 0], 4, 38, 21, { ri: 14.4, n: 36 }); knob(M, -38, 21); knob(M, 21, 21); return M; },
  dbtechnologies_m12_35: (a, M) => { sleeve(M, -80, 8); screw(M, 0, 0, 8, 28, 6); return M; },
  adamhall_slstv28m10: (a, M) => { spigot(M, 15, -100, 14, 'zinc'); M.cyl('hole', 'y', [0, 0], 14.95, 15, 5); return M; },
  globaltruss_472: (a, M) => { spigot(M, 15, -95, 14, 'zinc'); M.cyl('steel', 'y', [0, 0], 15, 17.5, 12); screw(M, 0, 0, 17.5, 37.5, 5); return M; },
  spigot_16_m10_innen: (a, M) => { spigot(M, 0, -42, 8); M.cyl('steel', 'y', [0, 0], 0, 36, 11, { n: 6 }); M.cyl('hole', 'y', [0, 0], 35.95, 36.05, 5); return M; },
  spigot_16_m10: mini(10, 20), spigot_16_m12: mini(12, 25), manfrotto_013: double, spigot_16_16: double,
  manfrotto_035: held(S => superClamp(S)),
  globaltruss_5030_b: held(S => selflock(S), -81, 10, 30),
  globaltruss_812_b: held(S => selflock(S, { seat: -62, top: 54, s: .8 }), -62, 10, 25),
  quick_trigger_clamp: held(S => halfCoupler(S, { lever: true, top: 30 }), -40.5, 10, 25),
  halbschelle_m10: held(S => halfCoupler(S), -40.5, 10, 30), halbschelle_m12: held(S => halfCoupler(S), -40.5, 12, 30),
  c_haken_m10: held(S => hook(S), -58, 10, 30), 
  c_haken_16: (a, M) => { held(S => hook(S))(a, M); M.cyl('steel', 'y', [0, 0], -62, -58, 12, { n: 6 }); spigot(M, -62, -104, 8); return M; },
  globaltruss_5034_b: (a, M) => { const S = new Clamped(M); halfCoupler(S, { top: 52.5 }); S.disc('stahl', 'y', [0, 0], 20, -40.5, -55, 32, 1); S.lathe('stahl', 'y', [0, 0], [[0, -81.5], [12, -81.5], [13, -80], [20, -55]], 32); S.disc('stahl', 'x', [-64, 0], 5.5, -28, 28, 20, 1); return M; },
  globaltruss_5033_b: (a, M) => { const S = new Clamped(M); halfCoupler(S); S.disc('stahl', 'y', [0, 0], 11, -40.5, -48, 24, 1); ring(M, -65.5, 12, 4); return M; },
  halbschelle_tv28: (a, M) => { const S = new Clamped(M); halfCoupler(S); S.disc('stahl', 'y', [0, 0], 20, -40.5, -46, 32, 1); spigot(M, -46, -131, 14); return M; },
  ringoese_m12: (a, M) => { ring(M, -26, 15, 5.75); M.cyl('zinc', 'y', [0, 0], -7, 0, 15); screw(M, 0, 0, 0, 40, 6); M.cyl('zinc', 'y', [0, 0], 14, 16.5, 12); M.cyl('zinc', 'y', [0, 0], 16.5, 26.5, 10.5, { n: 6 }); return M; },
  km_19683: (a, M) => { const h = a.dimensions.h; screw(M, 0, 0, -20, 0, 10); M.cyl('zinc', 'y', [0, 0], 0, h - 22, 17.5, { n: 36 }); M.cyl('zinc', 'y', [0, 0], h - 22, h - 20, 17.5, { r2: 16, n: 36 }); return M; },
  km_21334: rod(), km_21337: rod(), km_26736: rod(), km_26700: base,
};
