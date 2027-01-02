// Gerüstteile Layher Allround. Aus specs entstehen Verbindungspunkte, Rohre und 3D-Modell, damit alle Teile zueinander passen.
// Maße in mm, x nach rechts, y nach oben, z nach vorn. Beschreibung: docs/geruest.md
// Belegt: Systemmaße, Rohr Ø 48,3, Rosetten alle 500 mm, erste 400 mm über dem Stielende. Köpfe, Profile und Rosettenscheibe sind nach Abbildung angenommen.
export const TUBE = 48.3, R = TUBE / 2, FIRST = 400, STEP = 500;
/** Anfangsstück: Rosette über der Spindelmutter und Sitz des Stiels darüber */
export const COLLAR = { rosette: 60, seat: 160 };
/** Abstand der Diagonalenköpfe von der Stielachse, Höhe der Belagauflage über der Rosette, Gitterträgerhöhe */
const DIAG = 60, REST = 20, CHORD = 500, Q = Math.SQRT1_2, D = Math.round(DIAG * Q * 100) / 100, END = 90;
const r = v => Math.round(v * 1e6) / 1e6 + 0;
const SIDES = [['o', 1, 0], ['v', 0, 1], ['w', -1, 0], ['h', 0, -1]], CORNERS = [['ov', 1, 1], ['wv', -1, 1], ['wh', -1, -1], ['oh', 1, -1]];
const plug = (id, system, origin, axis, extra) => ({ id, system, ...extra, origin, axis, up: axis[1] ? [0, 0, 1] : [0, 1, 0], turns: 1 });
const rosettes = ys => ys.flatMap((y, i) => [
  ...SIDES.map(([k, x, z]) => plug(`r${i + 1}${k}`, 'allround-rosette', [r(x * R), y, r(z * R)], [x, 0, z], { gender: 'f' })),
  ...CORNERS.map(([k, x, z]) => plug(`r${i + 1}${k}`, 'allround-diagonale', [x * D, y, z * D], [r(x * Q), 0, r(z * Q)], { gender: 'f' })),
]);
const levels = s => Array.from({ length: Math.round(s.length / STEP) }, (_, i) => FIRST + i * STEP);
const heads = (L, y, [a, b]) => [plug(a, 'allround-rosette', [-L / 2 + R, y, 0], [-1, 0, 0], { gender: 'm' }), plug(b, 'allround-rosette', [L / 2 - R, y, 0], [1, 0, 0], { gender: 'm' })];
const tube = (id, L, y) => ({ id, system: 'tube-50', from: [-L / 2 + END, y, 0], to: [L / 2 - END, y, 0] }), ledge = (id, L, y) => ({ id, system: 'allround-auflage', from: [-L / 2 + 40, y, 0], to: [L / 2 - 40, y, 0] });
const hooks = (L, y) => [-1, 1].map((s, i) => ({ id: 'ab'[i], system: 'allround-auflage', origin: [s * L / 2, y, 0], along: [0, 0, 1] }));

/** dock, rails und clamps eines Teils */
export function scaffoldJoints(a) {
  const s = a.specs, L = s.length;
  switch (s.form) {
    case 'Fußspindel': return { dock: [{ ...plug('mutter', 'allround-spindel', [0, a.motion[0].zero, 0], [0, 1, 0], { gender: 'm', part: 'mutter' }), turns: 24 }] };
    case 'Anfangsstück': return { dock: [{ ...plug('fuss', 'allround-spindel', [0, 0, 0], [0, -1, 0], { gender: 'f' }), turns: 24 }, { ...plug('kopf', 'allround-stiel', [0, COLLAR.seat, 0], [0, 1, 0], { gender: 'm' }), turns: 4 }, ...rosettes([COLLAR.rosette])] };
    case 'Stiel': {
      const ys = levels(s), ends = [5, ...ys.flatMap(y => [y - 10, y + 10]), L - 5];
      return { dock: [{ ...plug('fuss', 'allround-stiel', [0, 0, 0], [0, -1, 0], { gender: 'f' }), turns: 4 }, { ...plug('kopf', 'allround-stiel', [0, L, 0], [0, 1, 0], { gender: 'm' }), turns: 4 }, ...rosettes(ys)],
        rails: Array.from({ length: ys.length + 1 }, (_, i) => ({ id: `rohr${i + 1}`, system: 'tube-50', from: [0, ends[i * 2], 0], to: [0, ends[i * 2 + 1], 0] })) };
    }
    case 'O-Riegel': return { dock: heads(L, 0, 'ab'), rails: [tube('rohr', L, 0)] };
    case 'U-Riegel': return { dock: heads(L, 0, 'ab'), rails: [ledge('auflage', L, REST)] };
    case 'O-Gitterträger': return { dock: [...heads(L, 0, 'ab'), ...heads(L, -CHORD, 'cd')], rails: [tube('obergurt', L, 0), tube('untergurt', L, -CHORD)] };
    case 'U-Gitterträger': return { dock: [...heads(L, 0, 'ab'), ...heads(L, -CHORD, 'cd')], rails: [ledge('auflage', L, REST), tube('untergurt', L, -CHORD)] };
    case 'Diagonale': return { dock: [-1, 1].map((k, i) => plug('ab'[i], 'allround-diagonale', [k * (L / 2 - D), k * s.height / 2, D], [r(k * Q), 0, r(-Q)], { gender: 'm' })) };
    // Liegt über Eck im Feld, gezeichnet entlang x
    case 'Horizontaldiagonale': { const l = Math.SQRT2 * L / 2 - DIAG; return { dock: [-1, 1].map((k, i) => plug('ab'[i], 'allround-diagonale', [r(k * l), 0, 0], [k, 0, 0], { gender: 'm' })) }; }
    case 'Belag': case 'Durchstieg': return { clamps: hooks(L, 0) };
    case 'Bordbrett': return { clamps: [-1, 1].map((k, i) => ({ id: 'ab'[i], system: 'tube-50', origin: [k * L / 2, 90, 0], along: [0, 1, 0] })) };
    // Liegt mit dem Auflagerprofil auf zwei Riegeln im Abstand des Feldes, der nächste Ballastkörper auf ihm
    case 'Ballastkörper': return { clamps: hooks(s.length, 0), rails: [-1, 1].map((k, i) => ({ id: 'ab'[i], system: 'allround-auflage', from: [k * s.length / 2, a.dimensions.h, -500], to: [k * s.length / 2, a.dimensions.h, 500] })) };
    default: return {};
  }
}

const rosette = (M, y) => {
  M.cyl('zinc', 'y', [0, 0], y - 4.5, y + 4.5, 34, { ri: R, n: 16 }); M.cyl('zinc', 'y', [0, 0], y - 4.5, y + 4.5, 61, { ri: 53, n: 24 });
  for (let i = 0; i < 8; i++) { const w = (i + .5) * Math.PI / 4; M.rod('zinc', [32 * Math.sin(w), y, 32 * Math.cos(w)], [55 * Math.sin(w), y, 55 * Math.cos(w)], 4.5, 6); }
};
/** Keilkopf am Ende k (−1 links, 1 rechts) auf Höhe y */
const head = (M, L, k, y) => { const x = v => k * (L / 2 - v), b = (m, p, q, y0, y1, t) => M.box(m, Math.min(x(p), x(q)), y + y0, -t, Math.max(x(p), x(q)), y + y1, t); b('zinc', 27, 84, 6, 32, 17); b('zinc', 27, 84, -32, -6, 17); b('zinc', 64, 84, -32, 32, 17); b('steel', 40, 46, -48, 62, 9); };
const chord = (M, L, y) => { M.cyl('zinc', 'x', [y, 0], -L / 2 + 80, L / 2 - 80, R, { n: 18 }); for (const k of [-1, 1]) head(M, L, k, y); };
/** U-Profil, oben offen: darin hängen die Krallen der Beläge */
const profile = (M, L, y) => { const x = L / 2 - 80; M.box('zinc', -x, y - 28, -26, x, y - 24, 26); for (const s of [-1, 1]) M.box('zinc', -x, y - 24, s > 0 ? 22 : -26, x, y + REST, s > 0 ? 26 : -22); for (const k of [-1, 1]) head(M, L, k, y); };
/** Pfosten und Streben eines Gitterträgers */
const lattice = (M, L) => { const n = Math.max(2, Math.round(L / 1000) * 2), x = i => -L / 2 + 150 + (L - 300) * i / n; for (let i = 0; i <= n; i += n / 2) M.rod('zinc', [x(i), -20, 0], [x(i), -CHORD + 20, 0], 15, 10); for (let i = 0; i < n; i++) M.rod('zinc', [x(i), i % 2 ? -CHORD + 20 : -20, 0], [x(i + 1), i % 2 ? -20 : -CHORD + 20, 0], 13, 10); };
const claws = (M, L, w) => { for (const k of [-1, 1]) for (const z of w > 400 ? [-w / 2 + 60, w / 2 - 60] : [-w / 2 + 50, w / 2 - 50]) { const a = k * (L / 2 + 14), b = k * (L / 2 - 50); M.box('zinc', Math.min(a, b), -12, z - 22, Math.max(a, b), 8, z + 22); } };

export function scaffoldModel(a, M) {
  const s = a.specs, L = s.length;
  switch (s.form) {
    case 'Fußspindel': {
      const H = L, y = a.motion[0].zero; M.box('zinc', -75, 0, -75, 75, 6, 75); M.cyl('steel', 'y', [0, 0], 6, H, 17.5, { ri: 14, n: 20 });
      for (let t = 24; t < H - 130; t += 16.2) M.cyl('steel', 'y', [0, 0], t, t + 6, 19, { r2: 17.5, n: 16 });
      M.part('mutter'); M.cyl('zinc', 'y', [0, 0], y - 34, y, 28, { ri: 19, n: 20 }); for (const k of [-1, 1]) M.box('zinc', k > 0 ? 24 : -102.5, y - 26, -7, k > 0 ? 102.5 : -24, y - 12, 7); break;
    }
    case 'Anfangsstück': M.cyl('zinc', 'y', [0, 0], 0, COLLAR.seat - 30, R, { ri: R - 3.2, n: 20 }); M.cyl('zinc', 'y', [0, 0], COLLAR.seat - 60, 240, R + 4.5, { ri: R + .6, n: 20 }); rosette(M, COLLAR.rosette); break;
    case 'Stiel': M.cyl('zinc', 'y', [0, 0], 0, L, R, { n: 20 }); M.cyl('zinc', 'y', [0, 0], L, L + 160, 19, { n: 16 }); for (const y of levels(s)) rosette(M, y); break;
    case 'O-Riegel': chord(M, L, 0); break;
    case 'U-Riegel': profile(M, L, 0); if (s.reinforced) { const x = L / 2 - 130; M.cyl('zinc', 'x', [-62, 0], -x, x, 17, { n: 14 }); for (const k of [-1, 1]) M.rod('zinc', [k * x, -62, 0], [k * (L / 2 - 86), -28, 0], 15, 10); for (const t of [-.5, 0, .5]) M.box('zinc', t * x - 20, -50, -5, t * x + 20, -26, 5); } break;
    case 'O-Gitterträger': chord(M, L, 0); chord(M, L, -CHORD); lattice(M, L); break;
    case 'U-Gitterträger': profile(M, L, 0); chord(M, L, -CHORD); lattice(M, L); break;
    case 'Diagonale': { const A = [-L / 2 + D + 18, -s.height / 2, D + 14], B = [L / 2 - D - 18, s.height / 2, D + 14]; M.rod('zinc', A, B, R, 18); for (const [P, k] of [[A, -1], [B, 1]]) { M.rod('zinc', [P[0], P[1], P[2] + 30], [P[0], P[1], P[2] - 34], 14, 12); M.rod('zinc', [P[0], P[1], P[2] - 26], [k * (L / 2 - 20), P[1], 20], 20, 8); M.box('steel', P[0] + k * 6 - 4, P[1] - 46, 22, P[0] + k * 6 + 4, P[1] + 58, 40); } break; }
    case 'Horizontaldiagonale': { const l = Math.SQRT2 * L; M.cyl('zinc', 'x', [0, 0], -l / 2 + 80, l / 2 - 80, R, { n: 18 }); for (const k of [-1, 1]) head(M, l, k, 0); break; }
    case 'Belag': case 'Durchstieg': {
      const w = s.deckWidth - 4, x = L / 2 - 30, hatch = s.form === 'Durchstieg', top = 28, m = hatch ? 'alu' : 'zinc';
      M.box(m, -x, top - 4, -w / 2, x, top, w / 2); for (const k of [-1, 1]) { M.box(m, -x, -36, k > 0 ? w / 2 - 4 : -w / 2, x, top - 4, k > 0 ? w / 2 : -w / 2 + 4); M.box(m, k > 0 ? x - 4 : -x, -36, -w / 2, k > 0 ? x : -x + 4, top - 4, w / 2); }
      claws(M, L, w);
      if (hatch) { const h = s.hatch / 2, c = L / 2 - 120 - h; for (const [p, q, u, v] of [[c - h, c + h, -w / 2 + 50, -w / 2 + 56], [c - h, c + h, w / 2 - 56, w / 2 - 50], [c - h, c - h + 6, -w / 2 + 50, w / 2 - 50], [c + h - 6, c + h, -w / 2 + 50, w / 2 - 50]]) M.box('hole', p, top, u, q, top + .6, v); M.cyl('steel', 'z', [c - h + 40, top + 3], -45, 45, 4, { n: 8 }); }
      else for (let t = -x + 70; t < x - 50; t += 80) for (const z of w > 250 ? [-.3, 0, .3] : [-.2, .2]) M.cyl('hole', 'y', [t, z * w], top, top + .5, 9, { n: 8 });
      break;
    }
    case 'Bordbrett': { const x = L / 2 - 40; M.box('birch', -x, 15, -15, x, 165, 15); for (const k of [-1, 1]) M.box('zinc', k > 0 ? x - 60 : -L / 2 + 26, 40, 15, k > 0 ? L / 2 - 26 : -x + 60, 150, 19); break; }
    case 'Leiter': { const h = a.dimensions.h, w = a.dimensions.w; for (const k of [-1, 1]) M.box('alu', k > 0 ? w / 2 - 22 : -w / 2, 0, -25, k > 0 ? w / 2 : -w / 2 + 22, h, 25); for (let y = 150; y < h - 60; y += 250) M.box('alu', -w / 2 + 22, y - 12, -14, w / 2 - 22, y + 12, 14); break; }
    case 'Ballastkörper': { const { w, h, d } = a.dimensions; M.box('concrete', -w / 2, 8, -d / 2, w / 2, h, d / 2); for (const k of [-1, 1]) { M.box('zinc', k * L / 2 - 30, 0, -d / 2 + 20, k * L / 2 + 30, 8, d / 2 - 20); for (const z of [-1, 1]) M.box('hole', k * 420 - 90, 70, z > 0 ? d / 2 - 1 : -d / 2 - .01, k * 420 + 90, 130, z > 0 ? d / 2 + .01 : -d / 2 + 1); } break; }
    default: return null;
  }
  return M;
}
