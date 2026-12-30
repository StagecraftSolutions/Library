// 3D-Ansicht eines ProCase-Cases auf der Katalogseite. Die Geometrie kommt aus case3d.js (wie im Konfigurator),
// die Maße stehen im Artikel unter rackmanufaktur.extra. three.js wird erst bei Bedarf geladen.
(() => {
  'use strict';
  const load = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { s.remove(); rej(new Error(src)); }; document.head.appendChild(s); });
  let libs = null;
  const ready = () => libs ||= Promise.resolve(window.THREE || load('assets/vendor/three-0.149.0.min.js')).then(() => window.case3d || load('assets/case3d.js?v=1')).catch(e => { libs = null; throw e; });
  let gl = null;   // ein Renderer für alle Artikel, damit die WebGL-Kontexte nicht ausgehen

  async function mount(box, article) {
    await ready();
    const THREE = window.THREE, x = article.rackmanufaktur.extra, body = x.body, qsd = body.style === 'qsd';
    const units = article.variants.map(v => v.units), rear = x.rear === 'std';
    const lo = x.railMin ?? 150, hi = x.railMax ?? body.d - body.front;
    const S = { he: units.includes(8) ? 8 : units[0], rear, rail: x.railMax ?? x.use, wheels: true, f: false, r: false, glass: false };
    const check = (k, t) => `<label><input type="checkbox" data-c3="${k}"${S[k] ? ' checked' : ''}> ${t}</label>`;
    box.innerHTML = `<div class="m3d c3d"><p class="vload">Modell wird geladen …</p></div>
      <div class="m3dbar c3dbar"><label>Höhe <select data-c3="he">${units.map(u => `<option value="${u}"${u === S.he ? ' selected' : ''}>${u} HE</option>`).join('')}</select></label>
        ${qsd || body.dolly ? check('wheels', qsd ? 'Rollen' : 'Rollenbrett') : ''}${check('f', (qsd ? 'Tür' : 'Deckel') + ' vorn zu')}${check('r', (qsd ? 'Tür' : 'Deckel') + ' hinten zu')}
        ${x.rear === 'opt' ? check('rear', 'Hintere Schiene') : ''}${check('glass', 'Durchsichtig')}
        <label data-c3rail>Hintere Schiene <input type="range" data-c3="rail" min="${lo}" max="${hi}" value="${S.rail}"> <output></output></label>
        ${window.Light3D.control()}<span class="dims"></span></div>
      <p class="m3dnote">Ziehen zum Drehen, Mausrad zum Zoomen, Doppelklick setzt zurück. Nach Produktfotos gezeichnet, Wandstärken und Beschläge geschätzt.</p>`;
    const wrap = box.querySelector('.c3d');
    if (!gl) { try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { const err = new Error('webgl'); err.code = 'webgl'; throw err; } gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.outputEncoding = THREE.sRGBEncoding; }
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 5, 30000);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x8a96a6); scene.add(hemi);
    const d1 = new THREE.DirectionalLight(0xffffff); d1.position.set(.5, 1, .8); scene.add(d1);
    const d2 = new THREE.DirectionalLight(0xffffff); d2.position.set(-.6, .3, -1); scene.add(d2);
    wrap.innerHTML = ''; wrap.appendChild(gl.domElement);
    const V = { th: .6, ph: 1.15, zoom: 1 }, tgt = new THREE.Vector3();
    let group = null, fit = 1000;
    const draw = () => {
      if (!wrap.isConnected) return;
      const w = wrap.clientWidth || 600, h = wrap.clientHeight || 340; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      const r = fit * V.zoom / Math.min(1, cam.aspect);
      cam.position.set(tgt.x + r * Math.sin(V.ph) * Math.sin(V.th), tgt.y + r * Math.cos(V.ph), tgt.z + r * Math.sin(V.ph) * Math.cos(V.th)); cam.lookAt(tgt);
      const L = window.Light3D; hemi.intensity = .95 * L.ambient; d1.intensity = .55 * L.direct; d2.intensity = .25 * L.direct;
      gl.render(scene, cam);
    };
    const build = () => {
      if (group) { scene.remove(group); group.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); }
      group = window.case3d(THREE, body, { he: S.he, rail: S.rear ? S.rail : null, lids: { f: S.f, r: S.r }, wheels: S.wheels, glass: S.glass });
      scene.add(group);
      const u = group.userData, ht = u.yMax - u.yMin, depth = u.back - u.front;
      tgt.set(0, (u.yMin + u.yMax) / 2, -(u.front + u.back) / 2);
      fit = Math.hypot(u.w, ht, depth) / 2 / Math.sin(cam.fov * Math.PI / 360) * .95;
      box.querySelector('.dims').textContent = `${u.w} × ca. ${Math.round(ht)} × ${body.d} mm`;
      const rl = box.querySelector('[data-c3rail]'); rl.hidden = !S.rear || lo >= hi; rl.querySelector('output').textContent = `${S.rail} mm`;
      draw();
    };
    const set = e => { const t = e.target, k = t.dataset.c3; if (!k) return; S[k] = t.type === 'checkbox' ? t.checked : +t.value; build(); };
    box.querySelector('.c3dbar').addEventListener('input', set);
    const el = gl.domElement, ac = (gl.ac?.abort(), gl.ac = new AbortController()).signal;
    let drag = null;
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); drag = [e.clientX, e.clientY]; }, { signal: ac });
    el.addEventListener('pointermove', e => { if (!drag) return; V.th -= (e.clientX - drag[0]) * .008; V.ph = Math.min(3, Math.max(.15, V.ph - (e.clientY - drag[1]) * .008)); drag = [e.clientX, e.clientY]; draw(); }, { signal: ac });
    ['pointerup', 'pointercancel'].forEach(n => el.addEventListener(n, () => { drag = null; }, { signal: ac }));
    el.addEventListener('wheel', e => { e.preventDefault(); V.zoom = Math.min(3, Math.max(.3, V.zoom * Math.exp(e.deltaY * .001))); draw(); }, { passive: false, signal: ac });
    el.addEventListener('dblclick', () => { Object.assign(V, { th: .6, ph: 1.15, zoom: 1 }); draw(); }, { signal: ac });
    addEventListener('resize', draw, { signal: ac });
    build(); window.Light3D.on(wrap, draw);
  }
  window.CaseView = { mount };
})();
