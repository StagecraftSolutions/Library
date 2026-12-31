// Erzeugt von scripts/sync-renderer.mjs aus Rackmanufaktur (Commit a7bfc56) – nicht von Hand ändern.
// Parts3D(THREE, PARTS) liefert die Zeichenfunktionen der Einbauteile; PARTS = api/v1/rackmanufaktur/parts.json.
window.Parts3D = (THREE, PARTS) => {
const W3 = { THREE }, devOf = () => null;   // Wannen werden hier ohne Geräte gezeigt
const HE = 44.45, W19 = 482.6, EAR = 16, CW = 18;
const partDrawer = o => ({ ...o, key: he => o.keys[he] ?? o.keys[o.hes[0]] });
const DRAWERS = Object.fromEntries(Object.entries(PARTS.drawers).map(([k, o]) => [k, partDrawer(o)]));
// Schubladen-Inlays (parts.json: inlays): Form und Taschen kommen aus der Library
const INLAYS = { ...(PARTS.inlays || {}) };
// Handsender für die Plätze im Inlay; ohne eigene Wahl liegt das zum Inlay passende Modell drin
const HANDHELDS = { ...(PARTS.handhelds || {}) };
const BODYPACKS = { ...(PARTS.bodypacks || {}) }, CAPSULES = { ...(PARTS.capsules || {}) };
// Plätze im Inlay: welche Sender liegen drin (ids), welche müssen beschafft werden (buy)
const SLOTS = { handheld: { list: HANDHELDS, ids: 'mics', buy: 'micBuy', def: 'mic', n: 'Handsender' }, bodypack: { list: BODYPACKS, ids: 'packs', buy: 'packBuy', def: 'pack', n: 'Taschensender' } };
const slotOf = (it, I, t, n) => { const S = SLOTS[t], v = it[S.ids] && it[S.ids][n]; return v == null ? I[S.def] || '' : v; };
const capOf = (it, H, n) => { const v = it.caps && it.caps[n], C = CAPSULES[v]; return C && C.capsule.family === H.handheld.family ? v : H.handheld.capsule; };
const drawerOf = it => DRAWERS[it.dw] || DRAWERS.ah;
const drawerTravel = it => { const D = drawerOf(it); return (D.travel && D.travel[it.he]) || drawerInner(it).d - 6; };
const drawerFront = it => { const f = drawerOf(it).front; return f && f[it.he] || 'slot'; };
const drawerDepth = it => { const D = drawerOf(it); return D.depth[it.he] ?? D.depth[D.hes[0]]; };
const SHELVES = PARTS.shelves;
const shelfOf = it => it.kind === 'drawer' ? { mode: 'free', innerW: drawerInner(it).w, depth: drawerInner(it).d, short: 'Schublade', acc: ['free', 'bmd'] } : SHELVES[it.shelf] || SHELVES.ah_1u;
const shelfDepth = it => Math.max(it.cut && it.cutLen ? it.cutLen : shelfOf(it).depth, ...(it.devs || []).map(o => { if (!devOf(o.dev)) return 0; if (!bayOf(it)) return devOf(o.dev).d || 0; const P = devPlace(it, o); return +devOf(o.dev).d ? Math.round(P.z + P.bd) : 0; }));
const inlayOf = () => null;   // Inlays haben eigene Artikel
function w3PartKit(THREE, hot) {
  const M = new Map(), edge = new THREE.LineBasicMaterial({ color: 0x70767f, transparent: true, opacity: .45 });
  const mat = (c, shininess = 18, spec = 0x22252a) => { const k = c + ':' + shininess; return M.get(k) || (M.set(k, hot || new THREE.MeshPhongMaterial({ color: new THREE.Color(c).convertSRGBToLinear(), shininess, specular: new THREE.Color(spec).convertSRGBToLinear() })), M.get(k)); };
  const add = (p, geo, m, x = 0, y = 0, d = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, -d); p.add(q); return q; };
  const lines = (p, q) => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(q.geometry, 30), edge); l.position.copy(q.position); l.rotation.copy(q.rotation); p.add(l); };
  const box = (p, x0, x1, y0, y1, d0, d1, m, outline = true) => { const q = add(p, new THREE.BoxGeometry(x1 - x0, y1 - y0, d1 - d0), m, (x0 + x1) / 2, (y0 + y1) / 2, (d0 + d1) / 2); if (outline) lines(p, q); return q; };
  const cylZ = (p, r, len, m, x, y, d, seg = 24) => add(p, new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2), m, x, y, d);
  const rr = (s, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  // Blech in der Frontebene mit Ausschnitten (holes: [x, y, w, h, r])
  const plate = (p, x0, x1, y0, y1, d0, d1, m, holes = []) => {
    const sh = rr(new THREE.Shape(), x0, y0, x1 - x0, y1 - y0, 1.2);
    holes.forEach(q => sh.holes.push(rr(new THREE.Path(), q[0] - q[2] / 2, q[1] - q[3] / 2, q[2], q[3], q[4])));
    const q = add(p, new THREE.ExtrudeGeometry(sh, { depth: d1 - d0, bevelEnabled: false, curveSegments: 5 }), m, 0, 0, d1); lines(p, q); return q;
  };
  return { mat, add, box, cylZ, plate, lines, rr };
}
const RACK_X = 232.55;   // halber Lochabstand der 19″-Schiene (465,1 mm)
// Langlöcher in den Rackohren (side: -1 links, 1 rechts, 0 beide) und die Käfigmutter-Schrauben darin
const earHoles = (h, side = 0) => { const out = []; for (let u = 0; u * HE < h - 10; u++) [6.35, Math.min(38.1, h - u * HE - 5.5)].forEach(y => (side ? [side] : [-1, 1]).forEach(s => out.push([s * RACK_X, u * HE + y, 10, 6.6, 3.3]))); return out; };
function w3Screws(K, p, h, d = -3) {   // schwarze Linsenkopfschrauben mit Kreuzschlitz und schwarzer Unterlegscheibe
  const washer = K.mat(0x141518, 30, 0x3a3d42), head = K.mat(0x17181a, 45, 0x55585e), slot = K.mat(0x020203, 2);
  const lens = new W3.THREE.SphereGeometry(4.6, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1, .5);
  earHoles(h).forEach(([x, y]) => {
    K.cylZ(p, 6.2, 1.2, washer, x, y, d - .6); K.cylZ(p, 4.6, .8, head, x, y, d - 1.6); K.add(p, lens, head, x, y, d - 2);
    K.box(p, x - 2.3, x + 2.3, y - .45, y + .45, d - 4.55, d - 4.1, slot, false); K.box(p, x - .45, x + .45, y - 2.3, y + 2.3, d - 4.55, d - 4.1, slot, false);
  });
}
// Blende: Frontblech mit Rackohren, oben und unten 14 mm abgekantet (U-Profil); Gitter- und Bürstenblende mit echten Öffnungen
function w3Cover(THREE, K, G, it, h) {
  const steel = K.mat(0x1c1d20), half = W19 / 2, holes = earHoles(h);
  if (it.kind === 'vent') {
    const px = 11, py = 9.6, rows = Math.max(2, Math.floor((h - 12) / py) + 1), y0 = (h - (rows - 1) * py) / 2;
    for (let r = 0; r < rows; r++) for (let x = -198 + (r % 2) * px / 2; x <= 198; x += px) holes.push([x, y0 + r * py, 6.6, 6.6, 3.3]);
  }
  const brush = it.kind === 'brush', bw = 400, bh = Math.min(21, h - 10);
  if (brush) holes.push([0, h / 2, bw, bh, 2]);
  if (it.kind !== 'label') K.plate(G, -half, half, 0, h, -2.5, 0, steel, holes);
  [[0, 1.5], [h - 1.5, h]].forEach(([a, b]) => K.box(G, -half + 20, half - 20, a, b, 0, 14, steel));
  if (brush) {
    const n = 420, len = bh / 2 + .6, geo = new THREE.BoxGeometry(.55, len, .55), inst = new THREE.InstancedMesh(geo, K.mat(0x44474d, 8), n * 4), o = new THREE.Object3D();
    let i = 0;
    for (const top of [1, -1]) for (let row = 0; row < 2; row++) for (let k = 0; k < n; k++) {
      o.position.set(-bw / 2 + (k + .5) * bw / n + row * .4, h / 2 + top * (bh / 2 - len / 2), .2 - row * 1.1);
      o.rotation.set(0, 0, ((k * 37 + row * 11) % 13 - 6) * .006); o.updateMatrix(); inst.setMatrixAt(i++, o.matrix);
    }
    G.add(inst);
    [1, -1].forEach(s => K.box(G, -bw / 2 - 4, bw / 2 + 4, h / 2 + s * bh / 2 - 1, h / 2 + s * bh / 2 + 3, 0, 4, K.mat(0x8f959c, 40), false));
  }
  w3Screws(K, G, h, it.kind === 'label' ? -3 : -2.5);
}
// Rackwanne: Lochblech-Boden, schräg zulaufende Seitenwangen, Aufkantung hinten
function w3Shelf(THREE, K, G, it, h) {
  const S = shelfOf(it), depth = shelfDepth(it), steel = K.mat(0x202226, 22, 0x34383e);
  w3Screws(K, G, h);
  if (S.kit || S.mode === 'grid' && !S.depth) return;   // Kits: die Geräte bilden selbst den Einbau
  const half = W19 / 2 - EAR - .8;
  const floor = K.rr(new THREE.Shape(), -half, 0, half * 2, depth, 1);
  for (let d = 55; d < depth - 30; d += 42) for (let x = -165; x <= 165; x += 66) floor.holes.push(K.rr(new THREE.Path(), x - 21, d - 3.5, 42, 7, 3.5));
  const f = K.add(G, new THREE.ExtrudeGeometry(floor, { depth: 1.9, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2), steel, 0, 0, 0); K.lines(G, f);
  const top = h - 3, run = Math.min(70, depth * .25);
  [-1, 1].forEach(s => {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(depth, 0); sh.lineTo(depth, 13); sh.lineTo(depth - 14, 13); sh.lineTo(run, top); sh.lineTo(0, top); sh.lineTo(0, 0);
    if (h > 60 && depth > 180) { const p = new THREE.Path(); p.moveTo(30, 14); p.lineTo(depth * .45, 14); p.lineTo(30 + run * .6, top - 14); p.lineTo(30, top - 14); p.lineTo(30, 14); sh.holes.push(p); }
    const q = K.add(G, new THREE.ExtrudeGeometry(sh, { depth: 1.5, bevelEnabled: false }).rotateY(Math.PI / 2), steel, s > 0 ? half - 1.5 : -half, 0, 0); K.lines(G, q);
  });
  K.box(G, -half + 1.5, half - 1.5, 0, 13, depth - 1.5, depth, steel);
}
/* Schublade: Korpus mit Rackohren fest, Frontklappe + Kasten als eigene Gruppe (userData.tray) – die fährt beim Öffnen aus.
   Inlay und Inhalt liegen in dieser Gruppe und fahren mit. body 'u': Gehäuse als umgedrehtes U, unten und hinten offen, die Wanne
   hängt frei in Auszugschienen. Beim Vollauszug (travel mindestens Innentiefe) fährt eine Mittelschiene den halben Weg mit. */
const drawerInner = it => { const D = drawerOf(it), i = D.inner && D.inner[it.he]; return i ? { w: i[0], h: i[1], d: i[2] } : { w: 401, h: it.he * HE - 14, d: drawerDepth(it) - 19 }; };
function w3Drawer(THREE, K, G, it, h) {
  const D = drawerOf(it), I = drawerInner(it), inlay = inlayOf(it), depth = drawerDepth(it);
  const steel = K.mat(0x1c1d20), inside = K.mat(0x26282c), rail = K.mat(D.body === 'u' ? 0x7f858c : 0x9ba1a8, 60, 0x70747a), half = W19 / 2;
  const iw = Math.max(I.w, inlay ? inlay.w + .5 : 0) / 2, U = D.body === 'u', hw = Math.min(half - 21.5, iw + (U ? 14 : 8));
  [-1, 1].forEach(s => { K.plate(G, s < 0 ? -half : hw + 1.5, s < 0 ? -hw - 1.5 : half, 0, h, -3, 0, steel, earHoles(h, s)); K.box(G, s * (hw + .2), s * (hw + 1.5), .5, h - .5, 0, depth, steel); });
  K.box(G, -hw, hw, h - 1.5, h - .5, 0, depth, steel);
  if (U) [-1, 1].forEach(s => K.box(G, s < 0 ? -hw : hw - 12, s < 0 ? 12 - hw : hw, .5, h - 1.5, depth - 1.2, depth, steel));   // hinten nur zwei schmale Kanten
  else { K.box(G, -hw, hw, .5, 1.5, 0, depth, steel); K.box(G, -hw, hw, 1.5, h - 1.5, depth - 1.2, depth, steel); }
  w3Screws(K, G, h);
  const T = new THREE.Group(); G.add(T); T.userData = { tray: it.id, travel: drawerTravel(it) };
  const floor = 3, wall = floor + Math.min(I.h, h - 8), end = Math.min(I.d + 4, depth - 3);
  K.box(T, -iw - 1.2, iw + 1.2, floor - 1.2, floor, 0, end, inside);
  [-1, 1].forEach(s => { K.box(T, s < 0 ? -iw - 1.2 : iw, s < 0 ? -iw : iw + 1.2, floor, wall, 0, end, inside); if (!U) K.box(T, s * (iw + 1.3), s * (iw + 4.5), h / 2 - 7, h / 2 + 7, 4, end - 4, rail); });
  if (U) {   // Kugelauszug: Profil außen am Gehäuse, Mitte (nur Vollauszug), innen an der Wanne
    const rh = Math.min(45, h - 12) / 2, ry = Math.max(rh + 5, Math.min(h * .45, 38)), full = drawerTravel(it) >= I.d, M = full ? new THREE.Group() : null;
    const track = (p, s, x, r, lip, d0, d1) => { const X = (a, b) => s < 0 ? [-b, -a] : [a, b]; K.box(p, ...X(x, x + 1.2), ry - r, ry + r, d0, d1, rail); [-1, 1].forEach(t => K.box(p, ...X(x - Math.max(0, lip), x + Math.max(1.2, -lip)), ry + t * r - (t > 0 ? 1.2 : 0), ry + t * r + (t > 0 ? 0 : 1.2), d0, d1, rail, false)); };
    if (M) { G.add(M); M.userData = { tray: it.id, travel: drawerTravel(it) / 2 }; }
    [-1, 1].forEach(s => {
      track(G, s, hw - 1.3, rh, 9, 6, end - 12);
      if (M) { track(M, s, hw - 6, rh - 2.5, 4, 8, end - 12); K.box(M, s < 0 ? 2 - hw : hw - 6.6, s < 0 ? 6.6 - hw : hw - 2, ry - rh + 6, ry + rh - 6, 8, 20, K.mat(0x1a1b1d), false); }
      track(T, s, iw + 1.3, rh - 6, -5, 10, end - 12);
      [34, 74].forEach(d => K.box(T, s < 0 ? -iw - 3 : iw + 2.4, s < 0 ? -iw - 2.4 : iw + 3, ry - 3, ry + 3, d, d + 12, K.mat(0x3b3e43), false));
    });
  }
  K.box(T, -iw, iw, floor, wall, end - 1.2, end, inside);
  // Frontklappe mit Griffmulde (und Schloss)
  const fw = hw + 1, gw = 130, gh = Math.min(20, h * .34), gy = h / 2;
  const front = drawerFront(it), latch = front === 'latch';
  K.plate(T, -fw, fw, .8, h - .8, -5, -2, steel, front === 'lip' ? [] : latch ? [[0, gy, 40, 27, 2.5]] : [[0, gy, gw, gh, gh / 2]]);
  K.box(T, -fw + 2, fw - 2, 1.5, h - 1.5, -2, 0, steel, false);
  if (latch) { const m = K.mat(0x0c0c0d, 30); [[-22, 22, 13.5, 16.5], [-22, 22, -16.5, -13.5], [-22, -20, -13.5, 13.5], [20, 22, -13.5, 13.5]].forEach(([p, q, u, v]) => K.box(T, p, q, gy + u, gy + v, -6.2, -5, m, false)); K.box(T, -18, 18, gy + 4, gy + 12, -4.2, -2, m); }   // Rahmen und Falle
  else if (front === 'lip') { K.box(T, -fw + 4, fw - 4, h - 4.2, h - 1.2, -16, -5, steel); K.box(T, -fw + 4, fw - 4, h - 9, h - 4.2, -16, -14.4, steel); }
  else K.box(T, -gw / 2 + 4, gw / 2 - 4, gy - gh / 2 + .5, gy - gh / 2 + 3.5, -5, -2.5, rail);
  if (D.lock && front !== 'lip') { const x = latch ? 48 : fw - 24; K.cylZ(T, 8.5, 2.4, rail, x, gy, -5.6); K.cylZ(T, 5.5, 1, K.mat(0x55595f, 40), x, gy, -7); K.box(T, x - .8, x + .8, gy - 3.6, gy + 3.6, -7.8, -7.4, K.mat(0x070708), false); }
  const room = wall - floor, lead = Math.max(.3, (end - 1.2 - (inlay ? inlay.d : 0)) / 2);
  if (inlay) w3Inlay(THREE, K, T, it, inlay, floor, lead);
  else if (it.foam && D.foam) {   // Rasterschaum
    const fh = Math.min(room - 4, 55), m = K.mat(0x17181a, 2);
    K.box(T, -iw + 1, iw - 1, floor, floor + fh, 4, end - 4, m);
    for (let x = -iw + 26; x < iw - 10; x += 25) K.box(T, x, x + .8, floor + fh, floor + fh + .2, 4, end - 4, K.mat(0x3a3d42), false);
    for (let d = 29; d < end - 12; d += 25) K.box(T, -iw + 1, iw - 1, floor + fh, floor + fh + .2, d, d + .8, K.mat(0x3a3d42), false);
  }
}
// Schaumstoff aus den Taschen des Inlays: exakte Flächen aus den Umrissen (Trapeze zwischen allen Ecken und Schnittpunkten),
// oben schwarz, tiefer als die Deckschicht farbig
const INLAY_GEO = new Map(), INLAY_SKIN = 15;
const inlayOutline = q => {
  if (!q.r) return q.p;
  const [x, y, w, h] = q.r, r = Math.min(q.rr || 0, w / 2, h / 2), P = [];
  [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]].forEach(([cx, cy, a0]) => { for (let k = 0; k <= 12; k++) { const a = (a0 + k * 7.5) * Math.PI / 180; P.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } });
  return P;
};
function inlayGeo(THREE, I) {
  const sig = JSON.stringify(I); if (INLAY_GEO.has(sig)) return INLAY_GEO.get(sig);
  const polys = [{ P: [[0, 0], [I.w, 0], [I.w, I.d], [0, I.d]], d: 0 }, ...(I.pockets || []).map(q => ({ P: inlayOutline(q), d: Math.min(I.h - .5, q.d) }))];
  const edges = [];
  polys.forEach(q => q.P.forEach((a, i) => { const b = q.P[(i + 1) % q.P.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-6) edges.push({ a, b, q }); }));
  // jede Kante an allen Schnittpunkten teilen
  edges.forEach(e => { e.cut = [0, 1]; });
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const e = edges[i], f = edges[j], rx = e.b[0] - e.a[0], ry = e.b[1] - e.a[1], sx = f.b[0] - f.a[0], sy = f.b[1] - f.a[1], den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-9) continue;
    const qx = f.a[0] - e.a[0], qy = f.a[1] - e.a[1], t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den;
    if (t > -1e-9 && t < 1 + 1e-9 && u > -1e-9 && u < 1 + 1e-9) { e.cut.push(t); f.cut.push(u); }
  }
  const depthAt = (x, y) => {
    let d = 0;
    polys.forEach(q => { let ins = false; q.P.forEach((a, i) => { const b = q.P[(i + 1) % q.P.length]; if (a[1] > y !== b[1] > y && x < a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) ins = !ins; }); if (ins) d = Math.max(d, q.d); });
    return d;
  };
  const pos = [], nor = [], col = [], lin = c => new THREE.Color(c).convertSRGBToLinear(), black = lin(0x1b1c1f), core = lin(0x12997f);
  const quad = (v, n, c) => { [0, 1, 2, 0, 2, 3].forEach(k => { pos.push(...v[k]); nor.push(...n); col.push(c.r, c.g, c.b); }); };
  const X = x => x - I.w / 2, Z = y => y - I.d / 2;   // Zeichnung: y nach unten = nach vorn (+z)
  // Deckfläche: Streifen zwischen allen y-Werten, darin kreuzt sich keine Kante
  const ys = [...new Set(edges.flatMap(e => e.cut.map(t => Math.round((e.a[1] + (e.b[1] - e.a[1]) * t) * 1e4) / 1e4)))].sort((a, b) => a - b);
  for (let k = 0; k + 1 < ys.length; k++) {
    const y0 = ys[k], y1 = ys[k + 1], ym = (y0 + y1) / 2; if (y1 - y0 < 1e-3) continue;
    const xAt = (e, y) => e.a[0] + (y - e.a[1]) / (e.b[1] - e.a[1]) * (e.b[0] - e.a[0]);
    const act = edges.filter(e => (e.a[1] - ym) * (e.b[1] - ym) < 0).sort((a, b) => xAt(a, ym) - xAt(b, ym));
    for (let n = 0; n + 1 < act.length; n++) {
      const l = act[n], r = act[n + 1], xm = (xAt(l, ym) + xAt(r, ym)) / 2; if (xAt(r, ym) - xAt(l, ym) < 1e-4 || xm < 0 || xm > I.w) continue;
      const d = depthAt(xm, ym), y = I.h - d;
      quad([[X(xAt(l, y0)), y, Z(y0)], [X(xAt(l, y1)), y, Z(y1)], [X(xAt(r, y1)), y, Z(y1)], [X(xAt(r, y0)), y, Z(y0)]], [0, 1, 0], d > INLAY_SKIN ? core : black);
    }
  }
  // Wände: an jedem Kantenstück mit verschiedenen Tiefen links und rechts
  const done = new Set();
  edges.forEach(e => {
    const t = [...e.cut].sort((a, b) => a - b), dx = e.b[0] - e.a[0], dy = e.b[1] - e.a[1], len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
    for (let k = 0; k + 1 < t.length; k++) {
      if ((t[k + 1] - t[k]) * len < .01) continue;
      const p = [e.a[0] + dx * t[k], e.a[1] + dy * t[k]], q = [e.a[0] + dx * t[k + 1], e.a[1] + dy * t[k + 1]], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      const key = Math.round(mx * 100) + ':' + Math.round(my * 100); if (done.has(key)) continue; done.add(key);
      const side = s => { const x = mx + nx * s * .02, y = my + ny * s * .02; return x < 0 || x > I.w || y < 0 || y > I.d ? I.h : depthAt(x, y); };
      const a = side(1), b = side(-1); if (Math.abs(a - b) < .01) continue;
      const top = I.h - Math.min(a, b), bot = I.h - Math.max(a, b), cut = I.h - INLAY_SKIN, s = a > b ? 1 : -1;   // Normale zeigt in die tiefere Seite
      [[Math.max(bot, cut), top, black], [bot, Math.min(top, cut), core]].forEach(([y0, y1, c]) => { if (y1 - y0 > .01) quad([[X(p[0]), y0, Z(p[1])], [X(q[0]), y0, Z(q[1])], [X(q[0]), y1, Z(q[1])], [X(p[0]), y1, Z(p[1])]], [nx * s, 0, ny * s], c); });
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  INLAY_GEO.set(sig, g); return g;
}
function w3Inlay(THREE, K, T, it, I, floor, lead) {
  const G = new THREE.Group(); T.add(G); G.position.set(0, floor, -(lead + I.d / 2));
  const foam = new THREE.Mesh(inlayGeo(THREE, I).clone(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); G.add(foam);
  const off = it.gearOff || []; let slot = 0, pslot = 0;
  (I.gear || []).forEach(o => {
    if (off.includes(o.t)) return;
    let spec = null, cap = null;
    if (o.t === 'handheld') { const n = slot++, H = HANDHELDS[slotOf(it, I, 'handheld', n)]; if (!H) return; spec = H.handheld; const C = CAPSULES[capOf(it, H, n)]; if (!C) return; cap = { ...C.capsule, short: C.short }; }
    if (o.t === 'bodypack') { const P = BODYPACKS[slotOf(it, I, 'bodypack', pslot++)]; if (!P) return; spec = P.bodypack; }
    const g = new THREE.Group(); G.add(g); g.position.set(o.x - I.w / 2, I.h, o.y - I.d / 2); g.rotation.y = -(o.a || 0) * Math.PI / 180;
    W3GEAR[o.t] && W3GEAR[o.t](THREE, K, g, o, spec, cap);
  });
}
/* Funkmikrofon-Handsender nach den Maßen aus der Library (extra.handheld): Drehkörper mit gewebtem Korb,
   Display, Taster und Beschriftung; Metall spiegelt eine gemalte Studio-Umgebung */
const MIC_TEX = new Map();
const micTex = (THREE, key, w, h, draw, srgb = true) => {
  let t = MIC_TEX.get(key);
  if (!t) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); t = new THREE.CanvasTexture(c); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; MIC_TEX.set(key, t); }
  return t;
};
const micEnv = THREE => {
  const t = micTex(THREE, 'env', 512, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f4f6f8'); g.addColorStop(.45, '#8d949c'); g.addColorStop(.55, '#3a3d42'); g.addColorStop(1, '#111214'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff'; x.filter = 'blur(5px)'; [[30, 30, 80, 60], [210, 20, 40, 110], [370, 45, 100, 40]].forEach(r => x.fillRect(...r));
  });
  t.mapping = THREE.EquirectangularReflectionMapping; return t;
};
// Drahtgewebe des Korbs: zwei schräge Drahtscharen, dahinter dunkel
const micMesh = (THREE, black) => {
  const t = micTex(THREE, 'mesh' + black, 512, 256, (x, w, h) => {
    x.fillStyle = black ? '#050506' : '#1c1f22'; x.fillRect(0, 0, w, h);
    const step = 16;
    [1, -1].forEach(dir => { for (let k = -h; k < w + h; k += step) {
      [[5.5, black ? '#17181a' : '#70767d', 0], [3, black ? '#3b3e43' : '#c9ced4', -.6], [1, black ? '#6a6f76' : '#ffffff', -1.3]].forEach(([lw, c, off]) => { x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); x.moveTo(k + off, 0); x.lineTo(k + off + dir * h, h); x.stroke(); });
    } });
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const micMats = THREE => {
  const env = micEnv(THREE), lin = c => new THREE.Color(c).convertSRGBToLinear();
  const std = (c, metalness, roughness, extra) => new THREE.MeshStandardMaterial({ color: lin(c), metalness, roughness, envMap: env, side: THREE.DoubleSide, ...extra });
  return { std, body: std(0x1a1b1e, .55, .42), cap: std(0x0f1012, .2, .6), rubber: std(0x0d0e0f, 0, .85), ring: std(0xaab0b7, 1, .28), dark: std(0x24262a, .9, .35), plate: std(0x141517, .4, .5), key: std(0x070708, .3, .35), gold: std(0xc9a24a, 1, .35) };
};
const FONT = '"Barlow Condensed", "Arial Narrow", sans-serif';
// Aufdruck als Textur: w × h in mm, Text mittig
const printTex = (THREE, text, w, h, color = '#e9ebee', weight = '700') => micTex(THREE, ['p', text, w, h, color, weight].join(), Math.round(w * 20), Math.round(h * 20), (x, W, H) => { x.fillStyle = color; x.font = `${weight} ${H * .86}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H / 2, W * .96); });
// Display: LCD (graugrün) oder OLED (schwarz, weiße Schrift), große Mittelzeile, Akku
const lcdTex = (THREE, D) => micTex(THREE, 'lcd' + JSON.stringify(D), Math.round(D.w * 20), Math.round(D.h * 20), (x, W, H) => {
  x.fillStyle = D.oled ? '#05080d' : '#a9b7ab'; x.fillRect(0, 0, W, H);
  x.fillStyle = x.strokeStyle = D.oled ? '#e4f4ff' : '#111a14'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const L = D.lines, n = Math.max(2, L.length), row = H / (n + .25);
  L.forEach((t, i) => { const big = i === (L.length > 2 ? 1 : L.length - 1); x.font = `${big ? 700 : 500} ${row * (big ? 1.2 : .82)}px ${FONT}`; x.fillText(t, W / 2, row * (i + .65), W * .92); });
});
const flat = (THREE, map, extra) => new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, transparent: true, depthWrite: false, ...extra });
function w3Mic(THREE, K, g, S, C) {
  const M = micMats(THREE), J = S.joint, L = J + C.grille[C.grille.length - 1][0], at = l => l - L / 2, y0 = -21;
  const lathe = (pts, mat) => { const geo = new THREE.LatheGeometry(pts.map(([l, d]) => new THREE.Vector2(d / 2, at(l))), 64); K.add(g, geo.rotateZ(-Math.PI / 2), mat, 0, y0); };
  const P = S.profile;
  for (let i = 0; i + 1 < P.length; i++) lathe([[P[i][0], P[i][1]], [P[i + 1][0], P[i + 1][1]]], M[P[i + 1][2]] || M.body);
  const interp = (pts, l) => { let i = 1; while (i < pts.length - 1 && pts[i][0] < l) i++; const [a, da] = pts[i - 1], [b, db] = pts[i]; return (da + (db - da) * Math.min(1, Math.max(0, (l - a) / (b - a || 1)))) / 2; };
  const full = [...P, ...C.collar.map(([l, d]) => [J + l, d]), ...C.grille.map(([l, d]) => [J + l, d])];
  const R = l => interp(full, l);
  // Kapsel: Trennfuge, Kragen, Korb
  K.add(g, new THREE.TorusGeometry(C.collar[0][1] / 2, .7, 8, 48).rotateY(Math.PI / 2), M.key, at(J), y0);
  lathe(C.collar.map(([l, d]) => [J + l, d]), M.body);
  const silver = C.color === 'silver', tex = micMesh(THREE, !silver).clone(); tex.needsUpdate = true; tex.repeat.set(3, 1.5);
  lathe(C.grille.map(([l, d]) => [J + l, d]), M.std(silver ? 0xffffff : 0x9aa0a8, silver ? .85 : .7, .36, { map: tex, bumpMap: tex, bumpScale: .5 }));
  const band = (l, t, mat) => K.add(g, new THREE.TorusGeometry(R(l) + .1, t, 10, 64).rotateY(Math.PI / 2), mat, at(l), y0);
  band(J + C.grille[0][0], silver ? 1.5 : 1.1, silver ? M.ring : M.dark);
  if (C.ring) band(J + C.ring, 1.2, silver ? M.ring : M.dark);
  // schwarzer Korb mit Stegen (KSM8)
  if (C.struts) for (let k = 0; k < C.struts; k++) {
    const a = (k + .5) * Math.PI * 2 / C.struts, pts = C.grille.slice(0, -2).map(([l, d]) => new THREE.Vector3(at(J + l), y0 + Math.cos(a) * (d / 2 + .5), Math.sin(a) * (d / 2 + .5)));
    K.add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 1.6, 8), M.dark, 0, 0);
  }
  // aufliegende Fläche auf der Oberseite, folgt dem Profil: Breite = Umfang, Höhe = Längsachse
  const decal = (l0, l1, wide, mat, lift, across = 0) => {
    const pts = []; for (let k = 0; k <= 12; k++) { const l = l0 + (l1 - l0) * k / 12; pts.push(new THREE.Vector2(R(l) + lift, at(l))); }
    const r = R((l0 + l1) / 2) + lift, th = wide / r;
    K.add(g, new THREE.LatheGeometry(pts, 24, -Math.PI / 2 - th / 2 + across / r, th).rotateZ(-Math.PI / 2), mat, 0, y0);
  };
  const print = (text, l, h, wide, color, weight, lift = .5, across = 0) => decal(l - h / 2, l + h / 2, wide, flat(THREE, printTex(THREE, text, wide, h, color, weight)), lift, across);
  if (C.logo) print(S.brand, J + C.logo, 6, silver ? 24 : 26, '#e9ebee', 'italic 700');
  if (C.name) print(C.short, J + C.name, 5, 20, '#aeb4bb', '600');
  if (C.badge) decal(J + C.badge - 6, J + C.badge + 6, 12, flat(THREE, micTex(THREE, 'badge', 128, 128, x => { x.fillStyle = '#b9bfc6'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = '#17181a'; x.beginPath(); x.arc(64, 64, 40, 0, 7); x.fill(); x.fillStyle = '#e9ebee'; x.font = 'italic 700 62px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('S', 64, 67); })), 2.4);
  // Bedienfeld am Handstück
  const B = S.panel, pl = B.plate;
  decal(pl.y[0], pl.y[1], pl.w, M.plate, .15);
  print(S.model || B.model, pl.y[1] - 3, 4, 16, '#c9ced4', '600');
  const D = B.display;
  decal(D.y - D.h / 2 - .8, D.y + D.h / 2 + .8, D.w + 1.6, M.key, .3);
  decal(D.y - D.h / 2, D.y + D.h / 2, D.w, flat(THREE, lcdTex(THREE, D)), .5);
  if (B.ir) decal(B.ir.y - B.ir.h / 2, B.ir.y + B.ir.h / 2, B.ir.w, M.std(0x2a0b0d, .3, .12), .45);
  // Taster: Knopf, der aus dem Mantel steht; a = Winkel um die Längsachse (mm quer)
  const knob = (l, across, r, h, mat) => {
    const rad = R(l), a = across / rad, q = K.add(g, new THREE.CylinderGeometry(r * .86, r, h, 24), mat, at(l), y0 + Math.cos(a) * (rad + h / 2 - .4));
    q.position.z = Math.sin(a) * (rad + h / 2 - .4); q.rotation.x = a;
  };
  if (B.buttons) {
    const b = B.buttons;
    [-1, 1].forEach((s, i) => { knob(b.y, s * b.gap / 2, 2.5, 1.6, M.key); print(b.labels[i], b.y - 4.6, 3, 9, '#aeb4bb', '500', .5, s * b.gap / 2); });
    decal(b.y - 2, b.y + 2, b.gap - 6, M.std(0x3a1012, .3, .12), .45);
  }
  if (B.led) knob(B.led.y, 0, 1, .7, new THREE.MeshBasicMaterial({ color: 0x35e06a }));
  if (B.knob) { knob(B.knob.y, 0, 5.6, 1.2, M.dark); knob(B.knob.y, 0, 3, 2.6, M.key); print('O', B.knob.y, 3.6, 4, '#c9ced4', '700', .6, -8.6); print('|', B.knob.y, 3.6, 2, '#c9ced4', '700', .6, 8.6); }
  if (B.rocker) {   // breiter Schalter mit Griffrillen
    const k = B.rocker;
    decal(k.y - k.h / 2 - 1, k.y + k.h / 2 + 1, k.w + 2, M.key, .35);
    decal(k.y - k.h / 2 + .6, k.y + k.h / 2 - .6, k.w - 2, M.dark, 1);
    [-2, 0, 2].forEach(d => decal(k.y + d - .35, k.y + d + .35, k.w - 5, M.ring, 1.45));
  }
  if (B.series) print(B.series.text, B.series.y, 5, 28, '#8d949c', '600');
  // Antennenfuß mit Ladekontakten (SLX-D)
  if (B.knob) [-6, -3, 0, 3, 6].forEach(a => decal(8, 17, 1.6, M.gold, .2, a));
}
/* Taschensender nach den Maßen aus der Library: eigene Koordinaten u = Breite, v = Höhe (oben +), n = Front */
function w3Pack(THREE, K, g, S) {
  const M = micMats(THREE), G = new THREE.Group(); g.add(G);
  // in der Tasche steht er hochkant: Oberseite zeigt in −x, etwa 14 mm schauen heraus
  G.rotation.z = Math.PI / 2; G.position.set(0, 14 - S.w / 2, 0);
  const { w, h, d } = S, r = Math.min(S.corner, w / 2 - 1), bv = Math.min(2.2, d / 6);
  const slab = (W, H, rad, depth, bevel, mat, v = 0, n = 0) => {
    const sh = K.rr(new THREE.Shape(), -W / 2 + bevel, v - H / 2 + bevel, W - 2 * bevel, H - 2 * bevel, Math.max(.5, rad - bevel));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: depth - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 14 });
    geo.translate(0, 0, -depth / 2 + bevel); const q = new THREE.Mesh(geo, mat); q.position.z = n; G.add(q); return q;
  };
  const shell = S.contacts ? M.std(0x17181b, .25, .5) : M.std(0x33363b, .75, .38);   // Kunststoff (SLX-D) oder Metallgehäuse
  slab(w, h, r, d, bv, shell);
  const front = d / 2;
  const plate = (mat, u, v, W, H, lift = .15) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); q.position.set(u, v, front + lift); G.add(q); return q; };
  const print = (text, v, ht, wd, color, weight) => plate(flat(THREE, printTex(THREE, text, wd, ht, color, weight)), 0, v, wd, ht, .5);
  const D = S.display;
  if (D.bezel) slab(D.w + 8, D.h + 8, 6, 1.6, .5, M.key, D.y, front - .3);
  else slab(D.w + 4, D.h + 4, 2, 1.2, .3, M.key, D.y, front - .35);
  plate(flat(THREE, lcdTex(THREE, D)), 0, D.y, D.w, D.h, D.bezel ? .6 : .35);
  print(S.brand, D.y + D.h / 2 + 8, 5.5, w * .55, '#e9ebee', 'italic 700');
  print(S.model, D.y - D.h / 2 - 8, 4.5, 20, '#aeb4bb', '600');
  if (S.door) {   // Batteriefach: Fuge und seitliche Riegel
    const v = -h / 2 + h * S.door;
    plate(M.key, 0, v, w - 2, .9, .1);
  }
  // die Seiten, die aus der Schaumtasche schauen: Teilfuge, Griffrillen, Modellname
  [-1, 1].forEach(s => {
    const line = (v, len, t, depth) => { const q = new THREE.Mesh(new THREE.BoxGeometry(.4, len, t), M.key); q.position.set(s * (w / 2 + .05), v, depth); G.add(q); };
    line(0, h - 2 * r - 2, .7, d / 2 - bv - 1.6);
    for (let k = 0; k < 6; k++) line(-h / 2 + r + 8 + k * 3, 1.2, d * .5, 0);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(24, 6), flat(THREE, printTex(THREE, S.model, 24, 6, '#b9bec5', '600'))); t.rotation.set(0, s * Math.PI / 2, -s * Math.PI / 2); t.position.set(s * (w / 2 + .4), h * .14, -1); G.add(t);
  });
  // Gürtelclip auf der Rückseite, oben umgebogen
  { const steel = M.std(0x2c2e33, 1, .3), n = -d / 2;
    const plate2 = new THREE.Mesh(new THREE.BoxGeometry(w * .46, h * .62, 1), steel); plate2.position.set(0, h * .12, n - 2.6); G.add(plate2);
    const bend = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, w * .46, 16).rotateZ(Math.PI / 2), steel); bend.position.set(0, h * .43, n - 1.4); G.add(bend); }
  if (S.contacts) [-4.8, -2.4, 0, 2.4, 4.8].forEach(u => plate(M.gold, u, -h / 2 + 10, 1.4, 7, .2));
  // Oberseite: Antenne, Mikrofonbuchse, Schalter
  const cyl = (u, v, rt, rb, len, mat) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, len, 24), mat); q.position.set(u, v + len / 2, 0); G.add(q); return q; };
  const top = h / 2 - (r > 10 ? 3 : .2);
  cyl(S.jack, top, 5.2, 5.6, 4, M.ring); cyl(S.jack, top + 4, 4.2, 4.2, 2.6, M.ring); cyl(S.jack, top + 6.6, 3, 3, .4, M.key);
  cyl(S.jack ? 0 : 12, top, 2, 2, 2.5, M.dark);
  cyl(S.jack ? 6 : 6, top, .9, .9, 1, new THREE.MeshBasicMaterial({ color: 0x35e06a }));
  const a = S.antenna, ax = a.x;
  let v0 = top;
  if (a.base === 'sma') { cyl(ax, v0, 3.6, 3.6, 5, M.ring); cyl(ax, v0 + 5, 2.2, 3.2, 6, M.cap); v0 += 11; }
  else if (a.base === 'thick') { cyl(ax, v0, 3, 4.6, 10, M.cap); v0 += 10; }
  else { cyl(ax, v0, 1.8, 3, 6, M.cap); v0 += 6; }
  // Peitsche, läuft flach in den Antennenkanal und taucht ab
  const curve = new THREE.CatmullRomCurve3([[ax, v0, 0], [ax - 2, v0 + 6, 0], [ax - 11, v0 + 8, 0], [ax - 26, v0 + 5, 0], [ax - 44, v0 + 3, 0]].map(p => new THREE.Vector3(...p)));
  G.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 1.3, 10), M.cap));
}
// Inhalt der Taschen: lokal y = 0 an der Schaumoberfläche, x = Längsachse (a = 0)
const W3GEAR = {
  handheld(THREE, K, g, o, S, C) { w3Mic(THREE, K, g, S, C); },   // Form aus der Library, Kopf in +x
  bodypack(THREE, K, g, o, S) { w3Pack(THREE, K, g, S); },
  battery(THREE, K, g) {   // Wechselakku, ovaler Querschnitt mit Kontakten oben
    const M = micMats(THREE), sh = K.rr(new THREE.Shape(), -14, -7, 28, 14, 7);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 46, bevelEnabled: true, bevelThickness: 1, bevelSize: .7, bevelSegments: 3, curveSegments: 14 }).rotateX(-Math.PI / 2);
    K.add(g, geo, M.body, 0, -36);
    [-4, 4].forEach(x => K.add(g, new THREE.CylinderGeometry(2.6, 2.6, 1, 20), M.gold, x, 11.4));
    const q = new THREE.Mesh(new THREE.PlaneGeometry(20, 5), flat(THREE, printTex(THREE, 'Li-ion', 20, 5, '#8d949c', '600'))); q.position.set(0, 2, 7.8); g.add(q);
  },
};
return { W19, HE, DRAWERS, INLAYS, HANDHELDS, BODYPACKS, CAPSULES, kit: () => w3PartKit(THREE, null), earHoles, cover: w3Cover, shelf: w3Shelf, shelfDepth, drawer: w3Drawer, drawerDepth, drawerTravel, inlay: w3Inlay, mic: w3Mic, pack: w3Pack };
};
