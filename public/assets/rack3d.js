// Erzeugt von scripts/sync-renderer.mjs aus Rackmanufaktur (Commit a7bfc56) – nicht von Hand ändern.
// 3D-Körper der Anschlüsse und Bedienteile (Maße in mm, x rechts, y oben, z aus der Fläche heraus). Braucht three.js.
window.Rack3D = (() => {
const WIRE = { models3d: null }, W3 = {};
let CON = {};
const HE = 44.45, W19 = 482.6, EAR = 16, CW = 18;

const FINISH = {   // Blechfarbe einer Ansicht (plate.c): Verlauf oben/Mitte/unten, Gehäusefarbe in 3D
  anth: { g: ['#4b4d52', '#3d3f44', '#313337'], body: 0x3a3c40 }, slate: { g: ['#3d4451', '#323945', '#282e38'], body: 0x303641 },
  silver: { g: ['#dadee2', '#c7ccd1', '#b2b8be'], body: 0xc3c8cd }, black: { g: ['#2c2e31', '#222427', '#17181a'], body: 0x24262a },
  blue: { g: ['#34449c', '#2b3a8f', '#222f78'], body: 0x2b3a8f }, red: { g: ['#7d3335', '#6b282b', '#551e21'], body: 0x6b282b } };

const D_FP = { w: 26, h: 31, cut: [{ t: 'c', d: 24 }, { t: 'h', x: 9.5, y: -12, d: 3.2 }, { t: 'h', x: -9.5, y: 12, d: 3.2 }] };

const dDrill = c => {
  if (!c) return 0;
  if (c.fit === 'dblank') return c.drill || 0;
  const F = c.fit === 'fp' && c.fp;
  if (!F || F.w > 24 || F.h > 24 || (F.cut || []).length !== 1) return 0;
  const q = F.cut[0];
  return q.t === 'c' && !q.x && !q.y ? q.d : 0;
};

const fpOf = k => { const c = CON[k] || CON.blank; return c.fit === 'fp' ? c.fp : D_FP; };

function conParts(k) {
  const C = CON[k] || {}, B = C.b3d, F = fpOf(k), fl = { w: F.w, h: F.h };
  const shape = (o, fb) => o && o.d ? { d: o.d } : o && o.w && o.h ? { w: o.w, h: o.h } : fb;
  if (!B) return { gen: true, end: 22, parts: [{ r0: -2, r1: 0, ...fl, m: 'flange' }, { r0: 0, r1: 22, d: Math.min(22, fl.w, fl.h), m: 'body' }] };
  const fh = (B.front && B.front.height) || 2, fd = Math.min(fh, (B.front && B.front.flange) || 2), bd = (B.body && B.body.depth) || 20;
  const parts = [{ r0: -fd, r1: 0, ...fl, m: 'flange' }];
  if (fh > fd + .1) parts.push({ r0: -fh, r1: -fd, ...shape(B.front, { w: fl.w * .75, h: fl.h * .75 }), m: 'front' });
  parts.push({ r0: 0, r1: bd, ...shape(B.body, { w: Math.min(fl.w, 26) * .85, h: Math.min(fl.h, 26) * .85 }), m: 'body' });
  if (B.rear && B.rear.depth) parts.push({ r0: Math.max(0, B.rear.depth - 6), r1: B.rear.depth + .5, ...shape(B.rear, { w: 9, h: 7 }), m: 'rear' });
  return { end: Math.max(bd, (B.rear && B.rear.depth) || 0), parts, chk: !!B.chk };
}

function w3Kit(THREE) {
  const D = WIRE.models3d || {};
  if (W3.kit && W3.kit.D === D) return W3.kit;
  const lin = c => new THREE.Color(c).convertSRGBToLinear();   // Ausgabe ist sRGB
  const M = new Map(), G = new Map();
  const mat = n => M.get(n) || (M.set(n, (([color, shininess = 30, spec = '#333333']) => new THREE.MeshPhongMaterial({ color: lin(color), shininess, specular: lin(spec) }))((D.materials || {})[n] || ['#888888'])), M.get(n));
  const geo = (k, f) => G.get(k) || (G.set(k, f()), G.get(k));
  return W3.kit = { D, mat, geo };
}
/* Ein Teil eines Modells (Library data/meta/models3d.json). Maße in mm bei Größe "ref" des Modells. */
function w3Prim(THREE, g, q, e) {
  const { D, mat, geo } = w3Kit(THREE);
  const add = (gm, m, x, y, z) => { const o = new THREE.Mesh(gm, mat(m === 'phase' && e.c ? 'pl_' + e.c : m)); o.position.set(x, y, z); g.add(o); return o; };   // phase: Aderfarbe des Elements
  const [x, y] = q.at || [0, 0], [z0, z1] = Array.isArray(q.z) ? q.z : [q.z || 0, q.z || 0], len = z1 - z0, zc = (z0 + z1) / 2;
  const cyl = (r, a, b, m, cx, cy, seg = 28) => add(geo(`c${r}|${b - a}|${seg}`, () => new THREE.CylinderGeometry(r, r, b - a, seg).rotateX(Math.PI / 2)), m, cx, cy, (a + b) / 2);
  switch (q.k) {
    case 'cyl': cyl(q.r, z0, z1, q.mat, x, y, q.seg); break;
    case 'box': {
      const gm = geo(`b${q.size[0]}|${q.size[1]}|${len}`, () => new THREE.BoxGeometry(q.size[0], q.size[1], len));
      const P = q.polar, n = P ? P.n : 1;
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, o = add(gm, q.mat, P ? Math.cos(a) * P.r : x, P ? Math.sin(a) * P.r : y, zc); o.rotation.z = P ? a : (q.rot || 0) * Math.PI / 180; }
      break;
    }
    case 'ring': {   // offener Ring mit gebrochener Kante: Profil um die z-Achse gedreht
      const [ri, ro] = q.r;
      add(geo(`r${ri}|${ro}|${z0}|${z1}`, () => { const c = Math.min((ro - ri) * .35, len * .35);
        return new THREE.LatheGeometry([[ri, z0], [ro, z0], [ro, z1 - c], [ro - c, z1], [ri + c, z1], [ri, z1 - c], [ri, z0]].map(([r, z]) => new THREE.Vector2(r, z)), 40).rotateX(Math.PI / 2); }), q.mat, x, y, 0);
      break;
    }
    case 'round': {   // Platte mit gerundeten Ecken
      const [w, hh] = q.size, c = Math.min(q.r, w / 2, hh / 2);
      add(geo(`o${w}|${hh}|${c}|${len}`, () => { const s = new THREE.Shape(), a = w / 2, b = hh / 2;
        s.moveTo(-a + c, -b); s.lineTo(a - c, -b); s.quadraticCurveTo(a, -b, a, -b + c); s.lineTo(a, b - c); s.quadraticCurveTo(a, b, a - c, b);
        s.lineTo(-a + c, b); s.quadraticCurveTo(-a, b, -a, b - c); s.lineTo(-a, -b + c); s.quadraticCurveTo(-a, -b, -a + c, -b);
        return new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }).translate(0, 0, -len / 2); }), q.mat, x, y, zc);
      break;
    }
    case 'text': {   // Aufschrift (PUSH, Lock) als durchsichtige Fläche mit Schrift, q.s = Schrifthöhe in mm
      const color = ((D.materials || {})[q.mat] || ['#888888'])[0], key = `x${q.v}|${q.s}|${color}`;
      const T = geo(key, () => { const cv = document.createElement('canvas'), c = cv.getContext('2d'), px = 64, font = `700 ${px}px sans-serif`;
        c.font = font; cv.width = Math.ceil(c.measureText(q.v).width) + 8; cv.height = px + 16; c.font = font; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.v, cv.width / 2, cv.height / 2);
        const map = new THREE.CanvasTexture(cv); map.encoding = THREE.sRGBEncoding; map.anisotropy = 4;
        return { gm: new THREE.PlaneGeometry(q.s / px * cv.width, q.s / px * cv.height), m: new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }) }; });
      const o = new THREE.Mesh(T.gm, T.m); o.position.set(x, y, zc); g.add(o);
      break;
    }
    case 'torus': add(geo(`t${q.r}|${q.tube}`, () => new THREE.TorusGeometry(q.r, q.tube, 6, 48)), q.mat, x, y, zc); break;
    case 'contacts': {   // Kontaktbild eines Multipins: Ringe [Radiusanteil, Anzahl] je Polzahl
      const pins = String(q.pins || e.pins || 25), rings = (D.contacts || {})[pins] || [[0, 1]], d = q.span / .52 * (+pins >= 37 ? .045 : .058);
      rings.forEach(([rf, n]) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2;
        q.d.forEach(([k, a0, a1, m]) => cyl(d * k, a0, a1, m, rf * Math.cos(a) * q.span, -rf * Math.sin(a) * q.span, 10)); } });
      break;
    }
  }
}
function w3Part(THREE, e) {
  const { D, mat, geo } = w3Kit(THREE), g = new THREE.Group();
  // powerCON in Ansichten: TRUE1 oder die blaue/graue Buchse, je nach Beschriftung des Elements
  const out = /\bout\b|thru|ausgang|link/i.test(e.l || ''), pc = e.t === 'powercon' && (/true1/i.test(e.l || '') ? (out ? 'true1_out' : 'true1_in') : (out ? 'pcon_b' : 'pcon_a'));
  const T = (D.models || {})[pc] || (D.models || {})[e.t];
  if (T) {
    if (T.size && e[T.size] === undefined) return null;   // z. B. DIN-Schiene (w/h) statt DIN-Buchse (r)
    const inner = new THREE.Group(); g.add(inner);
    const rm = e.rm && (T.parts.some(q => q.fl) || e.t === 'ethercon' || e.t === 'mp');   // von hinten eingebaut: Flansch hinter dem Blech, Stecker fast bündig
    T.parts.forEach(q => {
      if ((e.noFlange && q.fl) || (q.when && !Object.entries(q.when).every(([k, v]) => (e[k] || 'm') === v))) return;
      if (rm && q.fl) { if (q.k === 'cyl') { const n = new THREE.Group(); inner.add(n); w3Prim(THREE, n, q, e); n.children.forEach(o => { o.scale.z = .3; o.position.z *= .25; }); } return; }   // nur die Schraubenköpfe, flach
      w3Prim(THREE, inner, q, e);
    });
    const k = (e[T.size || 's'] || T.ref) / T.ref;
    inner.scale.set(k, k, rm ? k * (e.t === 'mp' ? .3 : .45) : k);
    return g;
  }
  // Teile, deren Form aus Breite und Höhe des Elements folgt
  const add = (gm, m, x, y, z) => { const o = new THREE.Mesh(gm, mat(m)); o.position.set(x, y, z); g.add(o); return o; };
  const box = (w, h, z0, z1, m) => add(geo(`b${w}|${h}|${z1 - z0}`, () => new THREE.BoxGeometry(w, h, z1 - z0)), m, 0, 0, (z0 + z1) / 2);
  const cyl = (r, len, m, x, y, z) => add(geo(`c${r}|${len}|28`, () => new THREE.CylinderGeometry(r, r, len, 28).rotateX(Math.PI / 2)), m, x, y, z);
  if (e.t === 'phx') {   // Klemmleiste: Block mit Drahteinführungen und Schraubköpfen
    const v = e.h > e.w, n = e.n || 4, L = (v ? e.h : e.w) - 2, T2 = v ? e.w : e.h;
    box(e.w, e.h, 0, 6, 'green');
    for (let k = 0; k < n; k++) { const t = -L / 2 + (k + .5) * L / n, a = Math.min(L / n * .62, T2 * .46), cx = v ? 0 : t, cy = v ? -t : 0;
      box(a, a, 6, 6.15, 'dark').position.set(cx - (v ? T2 * .17 : 0), cy + (v ? 0 : T2 * .17), 6.08);
      cyl(Math.min(a * .42, T2 * .14), .6, 'metal', cx + (v ? T2 * .24 : 0), cy - (v ? 0 : T2 * .24), 6.3); }
  }
  else if (e.t === 'sw') { box(e.w + 2, e.h + 2, 0, 1.6, 'shell'); box(e.w - 1.6, e.h - 1.6, 1.6, 3.4, 'black').rotation.x = -.14; }
  else if (e.t === 'bar') {   // Griffbügel: Stange auf zwei Stegen; x/y = linke obere Ecke wie in der Zeichnung
    const v = e.h > e.w, len = v ? e.h : e.w, t = v ? e.w : e.h, d = e.d || 14, mx = e.w / 2, my = -e.h / 2;
    const hm = e.c === 'chrome' ? 'metal' : 'shell', rod = cyl(t / 2, len, hm, mx, my, d); if (v) rod.rotation.x = Math.PI / 2; else rod.rotation.y = Math.PI / 2;
    [-1, 1].forEach(s => cyl(t / 2.4, d, hm, mx + (v ? 0 : s * (len / 2 - t / 2)), my + (v ? s * (len / 2 - t / 2) : 0), d / 2));
  } else if (e.t === 'mcb' || e.t === 'rcd') {   // Reiheneinbaugeräte: x/y = linke obere Ecke, Teile je Teilungseinheit
    const h = e.h, at = (w, bh, cx, cy, z0, z1, m) => box(w, bh, z0, z1, m).position.set(cx, -cy, (z0 + z1) / 2);
    const lever = (cx, w) => { at(w * 1.3, h * .3, cx, h * .47, 3.5, 4.2, 'dark'); at(w, h * .13, cx, h * .41, 4.2, 13, e.t === 'rcd' ? 'blue' : 'black'); };
    if (e.t === 'mcb') {
      const m = e.p || 17.5;
      for (let k = 0; k < e.n; k++) { const cx = k * m + m / 2; at(m - .6, h, cx, h / 2, 0, 2, 'grey'); at(m - .6, h * .9, cx, h * .5, 2, 3, 'white');
        at(m * .75, h * .41, cx, h * .435, 3, 4.5, 'grey'); at(m * .44, h * .24, cx, h * .39, 4.5, 11, 'metal'); at(m * .75, h * .08, cx, h * .6, 4.5, 12, 'black');
        if (e.test) at(m * .5, h * .15, cx, h * .11, 3, 4.6, 'yellow'); }
    } else {
      at(e.w, h, e.w / 2, h / 2, 0, 2, 'grey'); at(e.w - .8, h * .58, e.w / 2, h * .5, 2, 4, 'white');
      lever(e.w * .5, e.w * .22); cyl(2.6, 2.4, 'yellow', e.w * .78, -h * .3, 5);
    }
  } else return null;
  return g;
}
/* Einbaustecker in Steckerfeldern: Modell zum Stecktyp (models3d.connectors), sonst null */
function w3ConModel(THREE, k, mount) {
  const C = CON[k] || {}, map = (WIRE.models3d || {}).connectors || {}, t = String(C.type || '');
  const n = map[k] ? k : Object.keys(map).find(n => t === n || t.startsWith(n + '_'));   // erst der Stecker selbst, dann sein Typ
  const P = n ? w3Part(THREE, { ...map[n], t: map[n].model, noFlange: true }) : null;
  if (!P) return null;
  // Von vorn: Flansch liegt auf der Blende. Von hinten: Flansch hinter der Blende, vorn nur Loch mit Stecker bündig und Schrauben.
  const rear = mount === 'r', d = C.fit === 'd' && !dDrill(C), own = ((WIRE.models3d.models || {})[map[n].model] || {}).own, G = new THREE.Group(), { mat } = w3Kit(THREE);
  const add = (gm, m, x, y, z) => { const o = new THREE.Mesh(gm, mat(m)); o.position.set(x, y, z); G.add(o); };
  const screws = (dx, dy, z) => [-1, 1].forEach(a => add(new THREE.CylinderGeometry(1.5, 1.5, .6, 14).rotateX(Math.PI / 2), 'metal', a * dx, a * dy, z + .3));
  let z = .15;   // knapp vor der Blendenfläche, sonst flackern deckungsgleiche Flächen
  if (d && !own && !rear) { add(new THREE.BoxGeometry(26, 31, 2), 'panel', 0, 0, z + 1); screws(9.5, 12, z + 2); z += 2; }
  if (rear) {
    if (d) screws(9.5, 12, z);
    const h = new THREE.Box3().setFromObject(P).max.z; if (h > 1.4) P.scale.z *= 1.4 / h;
  }
  if ((!d || own) && !rear) return w3Part(THREE, { ...map[n], t: map[n].model });   // eigener Flansch aus dem Modell
  P.position.z = z; G.add(P);
  return G;
}

return {
  EAR, FINISH,
  setModels: m => { WIRE.models3d = m; },
  part: (THREE, e) => w3Part(THREE, e),
  // Einbaustecker: con = Eintrag aus rackmanufaktur/connectors.json → Körper hinter der Blende, Modell der Vorderseite
  connector(THREE, key, con) { CON = { [key]: con }; return { ...conParts(key), known: !!con.b3d, fp: fpOf(key), front: w3ConModel(THREE, key, con.mount) }; },
};
})();
