// Erzeugt von scripts/sync-renderer.mjs aus Rackmanufaktur (Commit a7bfc56) – nicht von Hand ändern.
// case3d(THREE, body, optionen) baut ein ProCase-Gehäuse; body = rackmanufaktur.extra.body des Artikels.
/* ---------- CASE3D: ProCase-Gehäuse in 3D (der Block wird von der Library übernommen, scripts/sync-renderer.mjs) ----------
   case3d(THREE, body, o) → THREE.Group. body = Maße aus der Library (Artikel: rackmanufaktur.extra.body).
   o = { he, rail: Abstand hintere Schiene ab Frontschiene oder null, lids: {f, r}, wheels, glass }
   Lage: x mittig, y = 0 Unterkante der 19″-Öffnung, z = −Tiefe hinter der Frontschiene (mm).
   group.userData = { yMin, yMax, w, front, back } (Tiefen ab Frontschiene). */
function case3d(THREE, body, o) {
  const U = 44.45, H = o.he * U, G = new THREE.Group(), qsd = body.style === 'qsd';
  const W = body.w, pad = body.pad, zf = -body.front, zb = zf + body.d, y0 = -pad, y1 = H + pad;
  const M = new Map(), mat = (c, sh = 12, sp = 0x222222, clear) => {
    const k = `${c}|${sh}|${sp}|${clear ? 1 : 0}`;
    if (!M.has(k)) M.set(k, new THREE.MeshPhongMaterial({ color: new THREE.Color(c).convertSRGBToLinear(), shininess: sh, specular: new THREE.Color(sp).convertSRGBToLinear(), side: THREE.DoubleSide,
      ...(clear && { transparent: true, opacity: .16, depthWrite: false }) }));
    return M.get(k);
  };
  const g = !!o.glass;   // durchsichtig: Wände und Türen, damit man ins Rack sieht
  const skin = mat(qsd ? 0x2c2e31 : 0x2a2c30, qsd ? 18 : 9, qsd ? 0x333333 : 0x444444, g), alu = mat(0xc4c8cc, 60, 0x999999), alu2 = mat(0xa9aeb3, 45, 0x777777),
    zinc = mat(0xd4d7da, 55, 0x888888), black = mat(0x141517, 10), rubber = mat(0x101112, 4), blue = mat(0x1a5fb4, 30, 0x555555),
    grey = mat(0x56595e, 14, 0x333333, g), steel = mat(0x6c7076, 35, 0x666666), ply = mat(0xc49a66, 8), inside = mat(0x8a8d91, 10, 0x222222, g), dark = mat(0x0b0c0d, 2);
  const add = (geo, m, x, y, d, parent = G) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, -d); parent.add(q); return q; };
  const box = (x0, x1, ya, yb, da, db, m, parent) => add(new THREE.BoxGeometry(x1 - x0, yb - ya, db - da), m, (x0 + x1) / 2, (ya + yb) / 2, (da + db) / 2, parent);
  const cylX = (r, len, m, x, y, d, parent) => add(new THREE.CylinderGeometry(r, r, len, 32).rotateZ(Math.PI / 2), m, x, y, d, parent);
  const cylY = (r, len, m, x, y, d, parent) => add(new THREE.CylinderGeometry(r, r, len, 24), m, x, y, d, parent);
  const cylZ = (r, len, m, x, y, d, parent) => add(new THREE.CylinderGeometry(r, r, len, 24).rotateX(Math.PI / 2), m, x, y, d, parent);
  const rrect = (p, x, y, w, h, r) => { p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r); p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h); p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r); p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y); return p; };
  const rbox = (w, h, t, r, m, x, y, d, face = 'z', parent) => {   // Platte mit runden Ecken; face = Achse der Dicke
    const geo = new THREE.ExtrudeGeometry(rrect(new THREE.Shape(), -w / 2, -h / 2, w, h, Math.min(r, w / 2, h / 2)), { depth: t, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -t / 2);
    if (face === 'x') geo.rotateY(Math.PI / 2); if (face === 'y') geo.rotateX(Math.PI / 2);
    return add(geo, m, x, y, d, parent);
  };
  const label = (text, w, h, x, y, d, ry) => {   // Schriftzug als Text auf einem Schild, keine Logo-Grafik
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = Math.round(320 * h / w);
    const c = cv.getContext('2d'); c.fillStyle = '#c9cdd1'; c.fillRect(0, 0, cv.width, cv.height); c.strokeStyle = '#2a2c2f'; c.lineWidth = 10; c.strokeRect(12, 12, cv.width - 24, cv.height - 24);
    c.fillStyle = '#1c1d1f'; c.font = `700 ${Math.round(cv.height * .55)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, cv.width / 2, cv.height / 2 + 2);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const q = add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }), x, y, d); q.rotation.y = ry; return q;
  };
  const castor = (x, yTop, d, height, wheel, brake) => {   // Lenkrolle mit blauem Rad; yTop = Anschraubfläche
    const r = wheel / 2, cy = yTop - height + r, trail = d + 22;
    box(x - 50, x + 50, yTop - 4, yTop, d - 42, d + 42, zinc);
    [[-38, -30], [38, -30], [-38, 30], [38, 30]].forEach(([a, b]) => cylY(5, 3, steel, x + a, yTop - 5, d + b));
    cylY(30, 10, zinc, x, yTop - 9, d);
    box(x - 26, x + 26, cy + r + 2, yTop - 12, d - 22, trail + 8, zinc);
    [-23, 23].forEach(a => { const s = rbox(34, yTop - 12 - cy + 10, 3, 14, zinc, x + a, (yTop - 12 + cy - 10) / 2, (d + trail) / 2, 'x'); s.rotation.x = -.28; });
    cylX(r, 32, blue, x, cy, trail); cylX(r * .66, 34, black, x, cy, trail); cylX(r * .52, 36, zinc, x, cy, trail); cylX(7, 56, steel, x, cy, trail);
    if (brake) { const t = box(x - 24, x + 24, cy + r - 2, cy + r + 4, d - r - 24, d - 8, zinc); t.rotation.x = -.18; box(x - 26, x + 26, cy + r + 2, cy + r + 9, d - r - 30, d - r - 16, alu2); }
  };
  let yMin = y0;

  if (qsd) {
    const xo = W / 2, t = 10, ow = 262, oy0 = -30, oy1 = H + 30;
    // Außenwände, Boden, Deckel
    [-1, 1].forEach(s => box(s * xo - (s > 0 ? t : 0), s * xo + (s < 0 ? t : 0), y0, y1, zf, zb, skin));
    box(-xo + t, xo - t, y0, y0 + t, zf, zb, skin); box(-xo + t, xo - t, y1 - t, y1, zf, zb, skin);
    // Stirnrahmen vorn und hinten mit Schaumstoffrand und sichtbarer Sperrholzkante
    [[zf, zf + 14], [zb - 14, zb]].forEach(([a, b]) => {
      box(-xo + t, -ow, y0 + t, y1 - t, a, b, skin); box(ow, xo - t, y0 + t, y1 - t, a, b, skin);
      box(-ow, ow, y0 + t, oy0, a, b, skin); box(-ow, ow, oy1, y1 - t, a, b, skin);
      const e = a === zf ? a - .6 : b + .6;
      box(-ow - 4, -ow, oy0 - 4, oy1 + 4, e - .5, e + .5, ply); box(ow, ow + 4, oy0 - 4, oy1 + 4, e - .5, e + .5, ply);
      box(-ow, ow, oy0 - 4, oy0, e - .5, e + .5, ply); box(-ow, ow, oy1, oy1 + 4, e - .5, e + .5, ply);
    });
    // Kantenprofile (34 mm Schenkel) mit Nieten, Flachecken
    const P = 34, k = 2.2, rivets = [];
    [-1, 1].forEach(s => [[y0, 1], [y1, -1]].forEach(([y, u]) => {   // Längskanten
      box(Math.min(s * xo, s * (xo - P)), Math.max(s * xo, s * (xo - P)), y - (u > 0 ? k : 0), y + (u < 0 ? k : 0), zf, zb, alu);
      box(s * xo - (s < 0 ? k : 0), s * xo + (s > 0 ? k : 0), Math.min(y, y + u * P), Math.max(y, y + u * P), zf, zb, alu);
      for (let d = zf + 60; d < zb - 40; d += 85) rivets.push([s * (xo + k), y + u * 17, d, 'x'], [s * (xo - 17), y - u * k, d, 'y']);
    }));
    [[zf, 1], [zb, -1]].forEach(([d, v]) => {
      const da = v > 0 ? d - k : d, db = v > 0 ? d : d + k;
      [-1, 1].forEach(s => {   // senkrechte Kanten
        box(Math.min(s * xo, s * (xo - P)), Math.max(s * xo, s * (xo - P)), y0, y1, da, db, alu);
        box(s * xo - (s < 0 ? k : 0), s * xo + (s > 0 ? k : 0), y0, y1, Math.min(d, d + v * P), Math.max(d, d + v * P), alu);
        for (let y = y0 + 50; y < y1 - 40; y += 85) rivets.push([s * (xo - 17), y, d - v * k, 'z'], [s * (xo + k), y, d + v * 17, 'x']);
      });
      [[y0, 1], [y1, -1]].forEach(([y, u]) => {   // Querkanten
        box(-xo, xo, Math.min(y, y + u * P), Math.max(y, y + u * P), da, db, alu);
        box(-xo, xo, y - (u > 0 ? k : 0), y + (u < 0 ? k : 0), Math.min(d, d + v * P), Math.max(d, d + v * P), alu);
        for (let x = -xo + 60; x < xo - 40; x += 80) rivets.push([x, y + u * 17, d - v * k, 'z'], [x, y - u * k, d + v * 17, 'y']);
      });
    });
    rivets.forEach(([x, y, d, a]) => (a === 'x' ? cylX : a === 'y' ? cylY : cylZ)(3.4, 2.4, alu2, x, y, d));
    [-1, 1].forEach(s => [y0, y1].forEach(y => [zf, zb].forEach(d => {
      const sy = y === y0 ? -1 : 1, sd = d === zf ? -1 : 1;
      box(Math.min(s * (xo - 30), s * (xo + 3)), Math.max(s * (xo - 30), s * (xo + 3)), Math.min(y - sy * 30, y + sy * 3), Math.max(y - sy * 30, y + sy * 3), Math.min(d - sd * 30, d + sd * 3), Math.max(d - sd * 30, d + sd * 3), alu2);
    })));
    // Stapelmulden oben
    [-150, 150].forEach(x => [zf + body.d * .24, zf + body.d * .76].forEach(d => { rbox(110, 82, 2, 14, zinc, x, y1 + 1, d, 'y'); rbox(84, 56, 2.4, 10, steel, x, y1 + 1.4, d, 'y'); rbox(56, 30, 2.8, 8, zinc, x, y1 + 1.8, d, 'y'); }));
    // 4 Klappgriffe, je Seite zwei
    const gy = H / 2 - Math.min(20, H * .08);
    [-1, 1].forEach(s => [zf + body.d * .27, zf + body.d * .73].forEach(d => {
      rbox(116, 150, 3, 16, zinc, s * (xo + 1.5), gy, d, 'x'); rbox(90, 112, 3.4, 10, steel, s * (xo + 1.8), gy, d, 'x');
      [-42, 42].forEach(a => [-62, 62].forEach(b => cylX(4, 6, alu2, s * (xo + 3), gy + b, d + a)));
      box(s * (xo + 3) - (s < 0 ? 6 : 0), s * (xo + 3) + (s > 0 ? 6 : 0), gy - 34, gy + 4, d - 36, d - 28, zinc); box(s * (xo + 3) - (s < 0 ? 6 : 0), s * (xo + 3) + (s > 0 ? 6 : 0), gy - 34, gy + 4, d + 28, d + 36, zinc);
      cylZ(9, 72, rubber, s * (xo + 9), gy - 34, d);
    }));
    [-1, 1].forEach(s => label('ProCase', 74, 36, s * (xo + 1), y1 - 66, zf + 92, s * Math.PI / 2));
    // Quick-Slide-Türen: zu = vor der Öffnung; offen = seitlich ins Case geschoben (vorn rechts, hinten links)
    const dw = 2 * ow - 3, dh = oy1 - oy0 - 3, door = (rear, closed) => {
      const at = rear ? zb - 8 : zf + 8, sx = rear ? -1 : 1;
      if (!closed) {
        const len = Math.min(dw, body.d - 40), a = rear ? zb - 16 - len : zf + 16, x = sx * (ow - 8);
        box(x - 5, x + 5, oy0 + 2, oy1 - 2, a, a + len, skin);
        box(x - 5.4, x + 5.4, oy0 + 2, oy1 - 2, rear ? a + len - 2 : a, rear ? a + len : a + 2, ply);
        return;
      }
      const out = rear ? 1 : -1;
      box(-dw / 2, dw / 2, oy0 + 1.5, oy1 - 1.5, at - 5, at + 5, skin);
      const fz = at + out * 5.6, edge = (xa, xb, ya, yb) => box(xa, xb, ya, yb, fz - .5, fz + .5, ply);
      edge(-dw / 2, dw / 2, oy0 + 1.5, oy0 + 5); edge(-dw / 2, dw / 2, oy1 - 5, oy1 - 1.5); edge(-dw / 2, -dw / 2 + 3.5, oy0 + 5, oy1 - 5); edge(dw / 2 - 3.5, dw / 2, oy0 + 5, oy1 - 5);
      rbox(56, 66, 2, 12, ply, -sx * (dw / 2 - 42), H / 2, at + out * 6.2); rbox(46, 56, 2.6, 10, dark, -sx * (dw / 2 - 42), H / 2, at + out * 6.4); rbox(12, 36, 3.4, 4, zinc, -sx * (dw / 2 - 42) - 10, H / 2, at + out * 6.6);
      [H * .18, H * .82].forEach(y => box(sx * (dw / 2) - 16, sx * (dw / 2), y - 30, y + 30, at + out * 5, at + out * 8, black));
    };
    door(false, !!(o.lids && o.lids.f)); door(true, !!(o.lids && o.lids.r));
    // Gummigelagerter Innenkäfig mit Stahlschienen für Käfigmuttern
    const rail = o.rail == null ? 430 : o.rail, ca = -2, cb2 = Math.min(zb - 16, rail + 24);
    box(-246, 246, -12, -8, ca, cb2, inside);
    [-1, 1].forEach(s => {
      box(s * 246 - 1.5, s * 246 + 1.5, -12, H + 8, ca, 46, grey); box(s * 246 - 1.5, s * 246 + 1.5, -12, H + 8, rail - 44, cb2, grey);
      [[-8, 34], [H - 30, H + 6]].forEach(([a, b]) => box(s * 244 - 1.2, s * 244 + 1.2, a, b, 40, rail - 38, grey));
      for (const d of [70, rail - 70]) { for (const y of [6, H - 6]) { cylX(14, 26, rubber, s * 261, y, d); cylX(9, 4, zinc, s * 242, y, d); } }
    });
    [0, rail].forEach((d, i) => {
      const back = i ? 1 : -1;
      [-1, 1].forEach(s => {
        const x = s * 233;
        box(x - 8, x + 8, -6, H + 6, d + (i ? 0 : .5), d + (i ? -1.5 : 2), steel);
        for (let u = 0; u < o.he; u++) [6.35, 22.22, 38.1].forEach(h => box(x - 4.7, x + 4.7, u * U + h - 4.7, u * U + h + 4.7, d - .4 + (i ? -1.2 : .5), d + .4 + (i ? -1.2 : .5) - back * .6, dark));
        box(s * 241.5 - 1, s * 241.5 + 1, -6, H + 6, Math.min(d, d - back * 26), Math.max(d, d - back * 26), steel);
      });
    });
    // Rollen: 4 Blue-Wheels, die vorderen gebremst
    if (o.wheels) { const h = body.castor; [-1, 1].forEach(s => [[zf + 62, true], [zb - 84, false]].forEach(([d, brake]) => castor(s * (xo - 62), y0 - 2, d, h, body.wheel, brake))); yMin = y0 - 2 - h; }
  } else {
    // Pro Rackmodul: Seitenwangen 12 mm mit runder Nase, Boden und Deckel 15 mm mit gewölbter Vorderkante
    const xo = W / 2, t = 12, bt = 15, H2 = y1 - y0, nose = Math.min(34, H2 / 2), L = body.d;
    [-1, 1].forEach(s => {
      const sh = new THREE.Shape(); sh.moveTo(zf + nose, y0); sh.lineTo(zb, y0); sh.lineTo(zb, y1); sh.lineTo(zf + nose, y1);
      sh.quadraticCurveTo(zf, y1, zf, y1 - nose); sh.lineTo(zf, y0 + nose); sh.quadraticCurveTo(zf, y0, zf + nose, y0);
      const slot = (d, y, w, h) => sh.holes.push(rrect(new THREE.Path(), d - w / 2, y - h / 2, w, h, Math.min(w, h) / 2));
      const my = (y0 + y1) / 2, gh = Math.max(20, Math.min(H2 - 40, 130));
      slot(zf + 24, my, 20, gh > 40 ? gh : 20);
      slot(zf + L * .42, my, 80, Math.min(24, H2 - 34)); slot(zb - 90, my, 80, Math.min(24, H2 - 34));
      const geo = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 10 }).rotateY(Math.PI / 2);   // Form-x → Tiefe
      const q = new THREE.Mesh(geo, skin); q.position.x = s > 0 ? xo - t : -xo; G.add(q);
    });
    const xi = xo - t;
    [[y0, y0 + bt], [y1 - bt, y1]].forEach(([a, b], top) => {
      const sh = new THREE.Shape(), back = zb - 2, fc = zf + 40, notch = x => { sh.lineTo(x + 36, back); sh.lineTo(x + 36, back - 14); sh.quadraticCurveTo(x + 36, back - 50, x, back - 50); sh.quadraticCurveTo(x - 36, back - 50, x - 36, back - 14); sh.lineTo(x - 36, back); };
      sh.moveTo(-xi, fc); sh.quadraticCurveTo(0, zf - 6, xi, fc); sh.lineTo(xi, back); notch(110); notch(-110); sh.lineTo(-xi, back); sh.lineTo(-xi, fc);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: b - a, bevelEnabled: false, curveSegments: 16 }).rotateX(-Math.PI / 2);   // Form-y → Tiefe
      const q = new THREE.Mesh(geo, skin); q.position.y = a; G.add(q);
    });
    // Stapelmulden, Schriftzug, Gummifüße
    [-xi + 34, xi - 34].forEach(x => [zf + 74, zf + L * .38, zf + L * .66, zb - 40].forEach(d => { cylY(17, 1, dark, x, y1 + .3, d); cylY(17, 1, dark, x, y0 - .3, d); }));
    const tag = label('ProCase', 90, 24, 0, y1 + .8, zf + 64, 0); tag.rotation.x = -Math.PI / 2;
    [-xi + 34, xi - 34].forEach(x => [zf + 74, zb - 40].forEach(d => cylY(15, 8, rubber, x, y0 - 4, d))); yMin = y0 - 8;
    // Alu-Rackschiene (RSS) vorn mit Gummikeder, hintere Schiene wenn eingebaut
    [0, ...(o.rail == null ? [] : [o.rail])].forEach((d, i) => [-1, 1].forEach(s => {
      const off = i ? -1 : 1, da = d + (i ? -3 : .2), db = d + (i ? -.2 : 3);
      box(s > 0 ? 226 : -xi, s > 0 ? xi : -226, y0 + bt, y1 - bt, da, db, alu);
      box(s * xi - (s > 0 ? 8 : 0), s * xi + (s < 0 ? 8 : 0), y0 + bt, y1 - bt, Math.min(d, d + off * 22), Math.max(d, d + off * 22), alu2);
      box(s * 233 - 2.5, s * 233 + 2.5, y0 + bt, y1 - bt, db, db + 1, rubber);
    }));
    // Deckel (Zubehör): Kunststoffdeckel zwischen den Wangen, vorn mit zwei Schlössern
    const lid = (a, b, out) => {
      box(-xi + .5, xi - .5, y0 + 1, y1 - 1, a, b, mat(0x17181a, 14, 0x333333, g));
      [-150, 150].forEach(x => { const f = out < 0 ? a : b; rbox(70, Math.min(34, H2 - 16), 2, 6, black, x, (y0 + y1) / 2, f + out); rbox(40, Math.min(14, H2 - 30), 3, 3, steel, x, (y0 + y1) / 2, f + out * 1.6); });
    };
    if (o.lids && o.lids.f) lid(zf + 2, zf + 40, -1);
    if (o.lids && o.lids.r) lid(zb - 2, zb + 36, 1);
    // Rollenbrett (ProCase 1355RB2) mit 4 Blue-Wheels, zwei mit Bremse
    if (o.wheels && body.dolly) {
      const D = body.dolly, top = y0 - 4, th = 18, mid = zf + L / 2, a = mid - D.d / 2, b = mid + D.d / 2;
      const sh = rrect(new THREE.Shape(), -D.w / 2, a, D.w, D.d, 14);
      sh.holes.push(new THREE.Path().absarc(0, mid, 42, 0, Math.PI * 2, true));
      const q = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2), mat(0x222327, 10)); q.position.y = top - th; G.add(q);
      [-1, 1].forEach(s => [[a + 62, true], [b - 84, false]].forEach(([d, brake]) => castor(s * (D.w / 2 - 62), top - th, d, D.h - th, D.wheel, brake)));
      yMin = top - D.h;
    }
  }
  G.userData = { yMin, yMax: y1, w: W, front: zf, back: zb };
  return G;
}
window.case3d = case3d;
