// 3D-Ansicht eines Artikels aus den Daten der Library (keine 3D-Datei nötig):
//  – Geräte mit maßstäblicher Ansicht: Gehäuse aus Breite, Höhe und Einbautiefe, Ansichten als Textur, Anschlüsse und
//    Bedienteile als Körper aus data/meta/models3d.json (derselbe Code wie in der Rackmanufaktur, assets/rack3d.js)
//  – Einbaustecker: Körpermaße (body3d) und Modell der Vorderseite, eingebaut in ein Stück Blech
//  – Blenden, Wannen, Schubladen, Inlays, Handsender und Taschensender: Zeichenfunktionen der Rackmanufaktur
//    (assets/parts3d.js) mit den Maßen aus parts.json
//  – Geräte ohne Ansicht: nur der Hüllkörper aus den Maßen
// Nutzung: const v = await Device3D.mount(element, { kind, article, view, models, con, conKey, parts }); v.view('rear'); v.dims
(() => {
  'use strict';
  const W19 = 482.6, HE = 44.45, PLATE = 3;
  const base = new URL('.', document.currentScript.src).href;

  const once = {};
  const script = src => once[src] ??= new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = base + src; s.onload = res;
    s.onerror = () => { delete once[src]; rej(new Error(src + ' konnte nicht geladen werden')); };
    document.head.appendChild(s);
  });
  const load = async () => { await Promise.all([window.THREE || script('vendor/three-0.149.0.min.js'), script('rack3d.js')]); return window.THREE; };

  // Stile und Schriften der Ansicht: ein SVG als Bild sieht das Stylesheet der Seite nicht
  let cssP;
  const css = () => cssP ??= (async () => {
    const text = await fetch(base + 'rackview.css').then(r => r.text());
    const font = async (fam, w, file) => {
      try {
        const b = new Uint8Array(await fetch(`${base}fonts/${file}`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }));
        let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
        return `@font-face{font-family:"${fam}";font-weight:${w};src:url(data:font/woff2;base64,${btoa(s)}) format("woff2")}`;
      } catch { return ''; }
    };
    const f = await Promise.all([font('Barlow Condensed', 600, 'barlow-condensed-600-latin.woff2'), font('Barlow Condensed', 700, 'barlow-condensed-700-latin.woff2'), font('IBM Plex Mono', 500, 'ibm-plex-mono-500-latin.woff2')]);
    return f.join('') + text;
  })();

  // Ausschnitt [x, y, w, h] (mm) einer gezeichneten Ansicht als Textur
  async function texture(THREE, svg, [x, y, w, h], maxTex) {
    const k = Math.min(4, maxTex / w, maxTex / h), W = Math.round(w * k), H = Math.round(h * k);
    const s = svg.replace(/viewBox="[^"]*"/, `viewBox="${x} ${y} ${w} ${h}" width="${W}" height="${H}" preserveAspectRatio="none"`)
      .replace(/(<svg[^>]*>)/, `$1<style>${(await css()).replace(/</g, '&lt;')} svg.rv{width:${W}px;height:${H}px}</style>`);
    const img = new Image(); img.width = W; img.height = H;
    const url = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
    try { img.src = url; await img.decode(); } finally { setTimeout(() => URL.revokeObjectURL(url), 2000); }
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(img, 0, 0, W, H);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return t;
  }

  const lin = (THREE, c) => new THREE.Color(c).convertSRGBToLinear();
  function solid(THREE, g, mat, w, h, d, x, y, z, edge = true) {
    const geo = new THREE.BoxGeometry(w, h, d), m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m);
    if (edge) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x0c0e11, transparent: true, opacity: .5 })); e.position.copy(m.position); g.add(e); }
    return m;
  }

  // Maße des Gehäuses: Frontbreite, Gehäusebreite, Höhe, Tiefe (mm)
  function sizeOf(a, v) {
    const r = a.rack || {}, D = a.dimensions || {}, own = v?.w;
    const w = own || (r.mount === 'rack' ? W19 : r.width || D.w), h = own ? v.h : r.mount === 'rack' && r.units ? r.units * HE - .8 : r.height || D.h || (r.units ? r.units * HE - .8 : 0);
    const depth = r.depth || D.d;
    if (!w || !h || !depth) return null;
    return { w, h, depth, rack: !own && r.mount === 'rack', body: own || r.mount !== 'rack' ? w : Math.min(v?.hw || W19 - 2 * 16, W19 - 2 * 16) };
  }

  // PUSH-Lasche so groß wie in der gezeichneten Ansicht: Im gemeinsamen Modell ist sie größer und verdeckt die Kanalnummern.
  // Beschriftung dicht darüber rückt noch etwas hoch, weil die Lasche vorsteht.
  const TAB = { xlrf: 11, xlr5f: 11, ethercon: 12, combo: 12.5 }, SLIM = .7;   // Bezugsgröße des Modells
  const tabTop = {};
  const slimTabs = M => ({ ...M, models: Object.fromEntries(Object.entries(M.models).map(([k, m]) => {
    const tab = TAB[k] && m.parts.find(q => q.k === 'round' && q.mat === 'metal'); if (!tab) return [k, m];
    const low = tab.at[1] - tab.size[1] / 2, y = v => low + (v - low) * SLIM; tabTop[k] = low + tab.size[1] * SLIM;   // Unterkante bleibt
    return [k, { ...m, parts: m.parts.map(q => q === tab ? { ...q, size: q.size.map(v => v * SLIM), r: q.r * SLIM, at: [q.at[0], y(q.at[1])] }
      : q.at && Math.abs(q.at[0]) < 1 && q.z[0] >= tab.z[0] && Math.abs(q.at[1] - tab.at[1]) < tab.size[1] / 2 ? { ...q, at: [q.at[0], y(q.at[1])], ...Object.fromEntries(['s', 'r'].filter(x => q[x] != null).map(x => [x, Array.isArray(q[x]) ? q[x].map(v => v * SLIM) : q[x] * SLIM])) } : q) }];
  })) });
  const clearTabs = L => L?.map(t => {
    if (t.t !== 'txt') return t;
    const h = t.s || 2.6, line = c => c.y - tabTop[c.t] * (c.s || TAB[c.t]) / TAB[c.t] - h * .5 - 1.1;
    const c = L.find(e => tabTop[e.t] && !e.rot && Math.abs(t.x - e.x) < 5 && t.y < e.y - 6 && t.y > line(e));
    return c ? { ...t, y: line(c) } : t;
  });

  async function buildDevice(THREE, a, v, maxTex) {
    const S = sizeOf(a, v); if (!S) throw new Error('Maße fehlen');
    const g = new THREE.Group(), silver = a.rackmanufaktur?.extra?.col === 'silver';
    const plate = (v?.f || []).find(e => e.t === 'plate'), fin = window.Rack3D.FINISH[plate?.c];
    const color = fin ? fin.body : silver ? 0xb9bfc7 : 0x2b2e33, side = new THREE.MeshLambertMaterial({ color: lin(THREE, color) });
    const units = a.rack?.units || 1, opt = { units, silver }, H = S.rack ? units * HE : S.h;
    const flat = v?.real ? { ...v, f: clearTabs(v.f), r: clearTabs(v.r) } : v;
    const face = async (s, rect) => { const svg = v && window.RackView.render(flat, s, opt); return svg ? new THREE.MeshLambertMaterial({ map: await texture(THREE, svg, rect, maxTex) }) : side; };
    const z0 = S.rack ? -PLATE : 0, x0 = (W19 - S.body) / 2;   // Frontfläche liegt bei z = 0
    const front = await face('f', [0, 0, S.w, H]), rear = await face('r', S.rack ? [x0, 0, S.body, H] : [0, 0, S.w, H]);
    if (S.rack) solid(THREE, g, [side, side, side, side, front, side], S.w, S.h, PLATE, 0, 0, -PLATE / 2);
    solid(THREE, g, [side, side, side, side, S.rack ? side : front, rear], S.body, S.h - (S.rack ? 1.2 : 0), S.depth, 0, 0, z0 - S.depth / 2);
    // Anschlüsse und Bedienteile an die Stellen der Ansicht setzen
    if (v?.real) for (const [s, L] of [['f', v.f], ['r', v.r]]) for (const e of L || []) {
      const p = window.Rack3D.part(THREE, e.fm ? e : { ...e, rm: true }); if (!p) continue;
      const w = s === 'f' ? S.w : S.body, dir = s === 'f' ? 1 : -1;
      p.position.set(dir * (e.x - w / 2), H / 2 - e.y, s === 'f' ? 0 : z0 - S.depth);
      if (s === 'r') p.rotation.y = Math.PI;
      if (e.rot) p.rotation.z = -e.rot * Math.PI / 180;
      g.add(p);
    }
    return { group: g, dims: [S.w, S.h, S.depth + (S.rack ? PLATE : 0)], size: [S.w, S.rack ? H : S.h, S.depth] };
  }

  function buildConnector(THREE, key, con) {
    const g = new THREE.Group(), C = window.Rack3D.connector(THREE, key, con), M = c => new THREE.MeshLambertMaterial({ color: lin(THREE, c) });
    const col = { flange: M(0xa9b0b8), front: M(0x8e959d), body: M(0x2a2e34), rear: M(0x5d6873) };
    // Stück Blende (2 mm), damit man vorn und hinten unterscheidet
    const pw = C.fp.w + 16, ph = C.fp.h + 16;
    const sheet = new THREE.MeshLambertMaterial({ color: lin(THREE, 0x6d757f), transparent: true, opacity: .55 });
    solid(THREE, g, sheet, pw, ph, 2, 0, 0, -1.05);
    if (C.front) { g.add(C.front); }
    C.parts.forEach(q => {
      const r0 = C.front ? Math.max(q.r0, 2.1) : q.r0, len = q.r1 - r0; if (len <= .05 || C.front && q.r1 <= 0) return;
      const geo = q.d ? new THREE.CylinderGeometry(q.d / 2, q.d / 2, len, 40).rotateX(Math.PI / 2) : new THREE.BoxGeometry(q.w, q.h, len);
      const m = new THREE.Mesh(geo, col[q.m]); m.position.z = -(r0 + q.r1) / 2; g.add(m);
    });
    return { group: g, dims: null };
  }

  // Einbauteile: article.part3d = { kind, … } (aus scripts/build.mjs), parts = api/v1/rackmanufaktur/parts.json
  async function buildPart(THREE, p, parts, motion) {
    await Promise.all([script('parts3d.js'), ...['500', '600', '700', 'italic 700'].map(w => document.fonts.load(`${w} 20px "Barlow Condensed"`).catch(() => {}))]);
    const P = window.Parts3D(THREE, parts), K = P.kit(), g = new THREE.Group(), h = p.he * P.HE - .8, it = { ...p, devs: [] };
    if (p.kind === 'shelf') {
      P.shelf(THREE, K, g, it, h);
      for (const s of [-1, 1]) K.plate(g, s < 0 ? -P.W19 / 2 : P.W19 / 2 - 17, s < 0 ? 17 - P.W19 / 2 : P.W19 / 2, 0, h, -3, 0, K.mat(0x202226, 22, 0x34383e), P.earHoles(h, s));   // Rackohren
      return { group: g, dims: [P.W19, h, P.shelfDepth(it)] };
    }
    if (p.kind === 'drawer') {
      P.drawer(THREE, K, g, it, h);
      const slides = g.children.filter(o => o.userData.travel), j = motion?.find(q => q.id === 'kasten');   // startet offen
      const far = Math.max(...slides.map(o => o.userData.travel));   // Mittelschienen fahren nur einen Teil des Wegs mit
      const move = j && ((id, v) => { if (id === j.id) slides.forEach(o => o.position.set(...j.axis.map(x => x * v * o.userData.travel / far))); });
      move?.('kasten', j.max);
      return { group: g, dims: [P.W19, h, P.drawerDepth(it)], move, start: j && { kasten: j.max } };
    }
    if (p.kind === 'inlay') {
      const I = P.INLAYS[p.id].inlay; P.inlay(THREE, K, g, it, I, 0, 0);
      const gear = g.children[0].children.slice(1);
      return { group: g, dims: [I.w, I.h, I.d], toggle: gear.length ? { label: 'Mit Sendern', set: on => gear.forEach(o => { o.visible = on; }) } : null };
    }
    if (p.kind === 'handheld') {   // liegt quer, Bedienfeld nach vorn
      const S = P.HANDHELDS[p.id].handheld, C = P.CAPSULES[p.capsule || S.capsule], c = C.capsule;
      P.mic(THREE, K, g, S, { ...c, short: C.short }); g.rotation.x = Math.PI / 2;
      const wide = Math.max(...S.profile.map(q => q[1]), ...c.collar.map(q => q[1]), ...c.grille.map(q => q[1]));
      return { group: g, dims: [S.joint + c.grille[c.grille.length - 1][0], wide], dimsTitle: 'Länge × größter Durchmesser' };
    }
    if (p.kind === 'bodypack') {
      const S = P.BODYPACKS[p.id].bodypack; P.pack(THREE, K, g, S);
      g.children[0].rotation.z = 0;   // im Inlay liegt er quer, hier steht er
      g.traverse(o => {   // und die Antenne steht gerade statt im Antennenkanal des Inlays zu liegen
        if (o.geometry?.type !== 'TubeGeometry') return;
        const { path, radius } = o.geometry.parameters, a = path.getPoint(0), b = a.clone().setY(a.y + path.getLength());
        o.geometry.dispose(); o.geometry = new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, radius, 12);
      });
      return { group: g, dims: [S.w, S.h, S.d], dimsTitle: 'Breite × Höhe × Tiefe ohne Antenne' };
    }
    // Beschriftungsblende: im Konfigurator kommt das Blech aus der Frontansicht, hier eine glatte Platte
    P.cover(THREE, K, g, p.kind === 'label' ? { ...it, kind: 'blank' } : it, h); return { group: g, dims: [P.W19, h], dimsTitle: 'Breite × Höhe' };
  }

  const VIEWS = { iso: [.6, 1.1], front: [0, Math.PI / 2], rear: [Math.PI, Math.PI / 2], side: [Math.PI / 2, Math.PI / 2], top: [0, .001], bottom: [0, Math.PI - .001] };

  let live = null;   // höchstens eine Ansicht gleichzeitig, sonst gehen dem Browser die WebGL-Kontexte aus
  function dispose() {
    if (!live) return;
    const { r, scene, ro } = live; live = null; ro.disconnect();
    scene.traverse(o => { if (o.geometry && !o.isMesh) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if (m.map) m.map.dispose(); } });
    r.dispose(); r.forceContextLoss();
  }

  async function mount(el, { article, view, models, con, conKey, parts, alive = () => true }) {
    const THREE = await load();
    if (!alive()) return null;
    if (models) window.Rack3D.setModels(slimTabs(models));
    dispose();
    let r;
    try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { throw Object.assign(new Error('WebGL nicht verfügbar'), { code: 'webgl' }); }
    let built;
    try { built = conKey ? buildConnector(THREE, conKey, con) : article.part3d && parts ? await buildPart(THREE, article.part3d, parts, article.motion) : await buildDevice(THREE, article, view, Math.min(4096, r.capabilities.maxTextureSize)); }
    catch (e) { r.dispose(); throw e; }
    if (!alive()) { r.dispose(); return null; }
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.outputEncoding = THREE.sRGBEncoding;
    const scene = new THREE.Scene(); scene.add(built.group);
    const glow = article?.part3d && parts && article.part3d.kind !== 'inlay' ? 1.5 : 1;   // schwarze Bleche und Sender sonst kaum zu erkennen
    const hemi = new THREE.HemisphereLight(0xffffff, 0xa9b3c2), dirs = []; scene.add(hemi);
    for (const [i, p] of [[.7, [.5, 1, .8]], [.4, [-.6, .3, -1]]]) { const l = new THREE.DirectionalLight(0xffffff); l.position.set(...p); scene.add(l); dirs.push([l, i]); }
    const lights = () => { hemi.intensity = 1.25 * glow * window.Light3D.ambient; for (const [l, i] of dirs) l.intensity = i * glow * window.Light3D.direct; };
    const box = new THREE.Box3().setFromObject(built.group), mid = box.getCenter(new THREE.Vector3()), ext = box.getSize(new THREE.Vector3());
    const rad = ext.length() / 2, cam = new THREE.PerspectiveCamera(30, 1, rad / 100, rad * 30);
    const st = { th: VIEWS.iso[0], ph: VIEWS.iso[1], zoom: 1, tgt: mid.clone() };
    const cv = r.domElement; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', '3D-Ansicht, mit der Maus drehbar');
    el.replaceChildren(cv);

    let queued = false;
    const draw = () => {
      queued = false; if (!live || live.r !== r || !el.isConnected) return;
      const w = el.clientWidth || 600, h = el.clientHeight || 340, asp = w / h;
      r.setSize(w, h, false); cam.aspect = asp; cam.updateProjectionMatrix();
      const dir = new THREE.Vector3(Math.sin(st.ph) * Math.sin(st.th), Math.cos(st.ph), Math.sin(st.ph) * Math.cos(st.th));
      // Abstand so, dass der Hüllquader ins Bild passt (Ecken in Kameraachsen gemessen)
      cam.position.copy(st.tgt).add(dir); cam.up.set(0, 1, 0); cam.lookAt(st.tgt); cam.updateMatrixWorld();
      const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(); cam.matrixWorld.extractBasis(X, Y, Z);
      const t = Math.tan(cam.fov * Math.PI / 360); let dist = 0;
      for (let i = 0; i < 8; i++) {
        const p = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(mid);
        dist = Math.max(dist, p.dot(Z) + Math.abs(p.dot(X)) / (t * asp), p.dot(Z) + Math.abs(p.dot(Y)) / t);
      }
      cam.position.copy(st.tgt).addScaledVector(dir, dist * 1.08 * st.zoom); cam.updateMatrixWorld();
      lights(); r.render(scene, cam);
    };
    const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    const ptr = new Map(); let pinch = 0;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); pinch = 0; });
    cv.addEventListener('pointermove', e => {
      const o = ptr.get(e.pointerId); if (!o) return;
      const dx = e.clientX - o[0], dy = e.clientY - o[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; }
      if (e.buttons & 6 || e.shiftKey) {   // rechts, Mitte oder Umschalt: verschieben
        const k = cam.position.distanceTo(st.tgt) * 2 * Math.tan(cam.fov * Math.PI / 360) / (el.clientHeight || 340), X = new THREE.Vector3(), Y = new THREE.Vector3(); cam.matrixWorld.extractBasis(X, Y, new THREE.Vector3());
        st.tgt.addScaledVector(X, -dx * k).addScaledVector(Y, dy * k);
      } else { st.th -= dx * .01; st.ph = Math.max(.001, Math.min(Math.PI - .001, st.ph - dy * .01)); }
      redraw();
    });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { ptr.delete(e.pointerId); pinch = 0; });
    const zoom = f => { st.zoom = Math.max(.08, Math.min(4, st.zoom * f)); redraw(); };
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0015)); }, { passive: false });
    const go = n => { const v = VIEWS[n]; if (!v) return; Object.assign(st, { th: v[0], ph: v[1], zoom: 1 }); st.tgt.copy(mid); redraw(); };
    cv.addEventListener('dblclick', () => go('iso'));
    const ro = new ResizeObserver(redraw); ro.observe(el); window.Light3D.on(cv, redraw);
    live = { r, scene, ro }; draw();
    const T = built.toggle;
    return { dims: built.dims, dimsTitle: built.dimsTitle, view: go, move: built.move && ((id, v) => { built.move(id, v); redraw(); }), start: built.start, toggle: T && { label: T.label, set: on => { T.set(on); redraw(); } } };
  }

  window.Device3D = { mount, dispose };
})();
