// GDTF-Share in der Library: liest .gdtf-Dateien (ZIP mit description.xml und 3D-Modellen) im Browser und zeigt sie an.
// Aktiv nur mit dem lokalen Dienst scripts/gdtf-server.mjs; ohne ihn bleibt die Katalogseite unverändert.
// Nutzt $, esc, nf, S, DB, go, syncURL aus index.html und Model3D für die 3D-Ansicht. Siehe docs/gdtf-share.md
window.GDTF = (() => {
  'use strict';

  // ---------- ZIP ----------
  function zipEntries(buf) {
    const dv = new DataView(buf), out = new Map();
    let e = buf.byteLength - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Keine gültige GDTF-Datei');
    let p = dv.getUint32(e + 16, true);
    for (let n = dv.getUint16(e + 10, true); n--;) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('ZIP-Verzeichnis beschädigt');
      const nl = dv.getUint16(p + 28, true), name = new TextDecoder().decode(new Uint8Array(buf, p + 46, nl));
      out.set(name.toLowerCase(), { method: dv.getUint16(p + 10, true), size: dv.getUint32(p + 20, true), at: dv.getUint32(p + 42, true) });
      p += 46 + nl + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
    }
    return async name => {
      const z = out.get(name.toLowerCase()); if (!z) return null;
      const start = z.at + 30 + dv.getUint16(z.at + 26, true) + dv.getUint16(z.at + 28, true), raw = buf.slice(start, start + z.size);
      if (z.method === 0) return raw;
      if (z.method !== 8) throw new Error('Unbekannte ZIP-Kompression');
      return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    };
  }

  // ---------- 3DS → Dreiecke ----------
  function parse3DS(buf) {
    const dv = new DataView(buf), parts = [];
    const walk = (p, end, obj) => {
      while (p + 6 <= end) {
        const id = dv.getUint16(p, true), len = dv.getUint32(p + 2, true), stop = Math.min(p + len, end); let q = p + 6;
        if (len < 6) return;
        if (id === 0x4D4D || id === 0x3D3D) walk(q, stop);
        else if (id === 0x4000) { while (q < stop && dv.getUint8(q)) q++; walk(q + 1, stop); }
        else if (id === 0x4100) {
          const m = {}; walk(q, stop, m);
          if (m.v && m.f) { const pos = new Float32Array(m.f.length * 3); m.f.forEach((i, k) => pos.set(m.v.subarray(i * 3, i * 3 + 3), k * 3)); parts.push({ pos, color: null }); }
        } else if (id === 0x4110 && obj) { const n = dv.getUint16(q, true) * 3; obj.v = new Float32Array(n); for (let i = 0; i < n; i++) obj.v[i] = dv.getFloat32(q + 2 + i * 4, true); }
        else if (id === 0x4120 && obj) { const n = dv.getUint16(q, true); obj.f = []; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) obj.f.push(dv.getUint16(q + 2 + i * 8 + k * 2, true)); }
        p += len;
      }
    };
    walk(0, buf.byteLength);
    return parts;
  }

  // ---------- Grundkörper, wenn eine Datei kein (lesbares) Modell mitbringt ----------
  function primitive(type, [l, w, h]) {
    const t = [], quad = (a, b, c, d) => t.push(...a, ...b, ...c, ...a, ...c, ...d);
    if (/cylinder/i.test(type)) {
      for (let i = 0, n = 32; i < n; i++) {
        const [a, b] = [i, i + 1].map(k => [Math.cos(k / n * 2 * Math.PI) * l / 2, Math.sin(k / n * 2 * Math.PI) * w / 2]);
        quad([...a, -h / 2], [...b, -h / 2], [...b, h / 2], [...a, h / 2]);
        t.push(0, 0, h / 2, ...a, h / 2, ...b, h / 2, 0, 0, -h / 2, ...b, -h / 2, ...a, -h / 2);
      }
    } else {
      const v = (x, y, z) => [x * l / 2, y * w / 2, z * h / 2];
      for (const s of [-1, 1]) {
        quad(v(s, -1, -1), v(s, 1, -1), v(s, 1, 1), v(s, -1, 1));
        quad(v(-1, s, -1), v(1, s, -1), v(1, s, 1), v(-1, s, 1));
        quad(v(-1, -1, s), v(1, -1, s), v(1, 1, s), v(-1, 1, s));
      }
    }
    return [{ pos: new Float32Array(t), color: null }];
  }

  // ---------- description.xml ----------
  const kids = (n, tag) => [...(n?.children || [])].filter(c => !tag || c.tagName === tag);
  const at = (n, k) => n?.getAttribute(k) || '';
  const num = (n, k) => { const v = parseFloat(at(n, k)); return Number.isFinite(v) ? v : 0; };
  // GDTF: vier Zeilen, Verschiebung in der letzten Spalte → 3×4-Matrix, zeilenweise
  const matrix = s => { const v = (s.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).map(Number); return v.length === 16 ? v.slice(0, 12) : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; };
  const mul = (a, b) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0)); return o; };
  const move = (m, p) => { const o = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) for (let r = 0; r < 3; r++) o[i + r] = m[r * 4] * p[i] + m[r * 4 + 1] * p[i + 1] + m[r * 4 + 2] * p[i + 2] + m[r * 4 + 3]; return o; };

  async function parse(buf) {
    const read = zipEntries(buf), xml = await read('description.xml');
    if (!xml) throw new Error('description.xml fehlt');
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(xml), 'application/xml');
    const type = doc.querySelector('GDTF > FixtureType');
    if (!type || doc.querySelector('parsererror')) throw new Error('description.xml ist nicht lesbar');
    return { read, doc, type };
  }

  // Modelle nach dem Geometriebaum des Modus zusammensetzen (Meter, z nach oben)
  async function assemble({ read, type }, mode) {
    const defs = new Map(kids(kids(type, 'Models')[0], 'Model').map(m => [at(m, 'Name'), m]));
    const roots = kids(kids(type, 'Geometries')[0]), byName = new Map(roots.map(g => [at(g, 'Name'), g]));
    const cache = new Map(), out = []; let simple = 0;
    const load = name => {
      if (!cache.has(name)) cache.set(name, (async () => {
        const m = defs.get(name); if (!m) return [];
        const file = at(m, 'File'), dim = ['Length', 'Width', 'Height'].map(k => num(m, k)); let parts = null;
        if (file) {
          try {
            const b = await read(`models/gltf/${file}.glb`);
            // glTF hat y nach oben, GDTF z
            if (b) parts = (await window.Model3D.parseGLTF(b, true)).map(p => ({ ...p, pos: move([1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0], p.pos) }));
          } catch { /* z. B. komprimierte Netze: unten 3DS versuchen */ }
          if (!parts?.length) { try { const b = await read(`models/3ds/${file}.3ds`); if (b) parts = parse3DS(b); } catch { /* Grundkörper */ } }
        }
        if (!parts?.length) { if (dim.some(d => !d)) return []; simple++; return primitive(at(m, 'PrimitiveType'), dim); }
        // Netz auf die Maße des Model-Eintrags bringen
        const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
        for (const p of parts) for (let i = 0; i < p.pos.length; i++) { const k = i % 3, v = p.pos[i]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
        const s = dim.map((d, k) => d && hi[k] - lo[k] > 1e-9 ? d / (hi[k] - lo[k]) : 0), any = s.find(Boolean) || 1;
        const [x, y, z] = s.map(v => v || any);
        return parts.map(p => ({ ...p, pos: move([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0], p.pos) }));
      })());
      return cache.get(name);
    };
    const walk = async (g, parent, depth, override) => {
      if (depth > 40) return;
      const here = mul(parent, matrix(at(g, 'Position')));
      if (g.tagName === 'GeometryReference') {
        const ref = byName.get(at(g, 'Geometry')); if (!ref) return;
          for (const p of await load(at(g, 'Model') || at(ref, 'Model'))) out.push({ pos: move(here, p.pos), color: p.color });
        for (const c of kids(ref)) if (c.hasAttribute('Name')) await walk(c, here, depth + 1);
        return;
      }
      for (const p of await load(override || at(g, 'Model'))) out.push({ pos: move(here, p.pos), color: p.color });
      for (const c of kids(g)) if (c.hasAttribute('Name')) await walk(c, here, depth + 1);
    };
    const root = byName.get(at(mode, 'Geometry')) || roots[0];
    if (root) await walk(root, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], 0);
    return { parts: out.filter(p => p.pos.length), simple };
  }

  // DMX-Belegung eines Modus; Kanäle in Vorlagen (GeometryReference, z. B. Pixel) je Vorkommen
  function channels(type, mode) {
    const roots = kids(kids(type, 'Geometries')[0]), rootOf = new Map(), refs = new Map();
    for (const r of roots) for (const g of [r, ...r.querySelectorAll('*')]) { if (g.hasAttribute('Name')) rootOf.set(at(g, 'Name'), r); }
    const main = roots.find(r => at(r, 'Name') === at(mode, 'Geometry')) || roots[0];
    for (const g of main?.querySelectorAll('GeometryReference') || []) { const k = at(g, 'Geometry'); if (!refs.has(k)) refs.set(k, []); refs.get(k).push(g); }
    const out = [];
    for (const c of kids(kids(mode, 'DMXChannels')[0], 'DMXChannel')) {
      const off = at(c, 'Offset').split(',').map(Number).filter(n => n > 0), root = rootOf.get(at(c, 'Geometry')), brk = at(c, 'DMXBreak') || '1';
      const attr = kids(c, 'LogicalChannel').map(l => at(l, 'Attribute')).filter(Boolean).join(', ');
      if (!off.length) continue;   // virtueller Kanal ohne Adresse
      const uses = root && root !== main ? refs.get(at(root, 'Name')) || [] : [null];
      for (const u of uses) {
        const bs = u ? kids(u, 'Break') : [], b = brk === 'Overwrite' ? bs.at(-1) : bs.find(x => (at(x, 'DMXBreak') || '1') === brk);
        const add = b ? (num(b, 'DMXOffset') || 1) - 1 : 0;
        out.push({ brk: brk === 'Overwrite' ? at(b, 'DMXBreak') || '1' : brk, at: off.map(n => n + add), attr, geo: u ? at(u, 'Name') : at(c, 'Geometry') });
      }
    }
    return out.sort((a, b) => a.brk - b.brk || a.at[0] - b.at[0]);
  }

  // ---------- Lokaler Dienst ----------
  let on = false, account = false, list = null, fetchedAt = '', shown = 100, hits = [], byKey = new Map(), cur = null;
  const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '');
  async function call(path, body) {
    const r = await fetch('gdtf/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
    if (r.ok) return r;
    const j = await r.json().catch(() => ({}));
    if (j.code === 'login') account = false;
    throw Object.assign(new Error(j.error || `HTTP ${r.status}`), { code: j.code });
  }
  async function loadList(refresh) {
    const j = await (await call('list' + (refresh ? '?refresh=1' : ''))).json(), latest = new Map();
    // je Gerät (uuid) nur die neueste Revision
    for (const f of j.list) { if (!Number.isInteger(+f.rid)) continue; const k = f.uuid || f.rid, o = latest.get(k); if (!o || f.lastModified > o.lastModified) latest.set(k, f); }
    list = [...latest.values()].sort((a, b) => String(a.manufacturer).localeCompare(b.manufacturer, 'de') || String(a.fixture).localeCompare(b.fixture, 'de', { numeric: true }));
    byKey = new Map();
    for (const f of list) { f._h = `${f.manufacturer} ${f.fixture}`.toLowerCase(); const k = norm(f.manufacturer) + '|' + norm(f.fixture); if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(f); }
    fetchedAt = j.fetchedAt; account = true;
  }

  // ---------- Anzeige ----------
  const origin = f => f.uploader === 'Manuf.' ? '<span class="tag ok">vom Hersteller</span>' : '<span class="tag">von Nutzern</span>';
  const day = t => t ? new Date(t * 1000).toLocaleDateString('de-DE') : '';
  const CREDIT = '<b>Powered by GDTF</b> · Daten aus <a href="https://gdtf-share.com/" target="_blank" rel="noopener noreferrer">GDTF-Share</a>, unverändert. Rechte bei den jeweiligen Urhebern, nicht Teil der Library-Daten.';

  function update() {
    if (!on) return;
    const active = S.src === 'gdtf', words = S.q.toLowerCase().split(/\s+/).filter(Boolean);
    hits = list ? list.filter(f => words.every(w => f._h.includes(w))) : [];
    $('#browse').classList.toggle('gdtf', active);
    const sw = $('#srcsw'); sw.hidden = false;
    sw.innerHTML = [['', 'Library', nf(DB.articles.length)], ['gdtf', 'GDTF-Share', list ? nf(hits.length) : '']].map(([k, t, n]) => `<button type="button" class="chip" data-src="${k}" aria-pressed="${(k === 'gdtf') === active}">${t}${n ? ` <span>${n}</span>` : ''}</button>`).join('');
    if (active) panel();
  }
  function panel(msg = '') {
    const box = $('#gdtf');
    if (!account) {
      box.innerHTML = `<div class="crumbs"><h2>GDTF-Share verbinden</h2></div>
        <p class="lead">Trage hier dein Konto von gdtf-share.com ein. Es wird nur auf diesem Rechner gespeichert, in einer Datei, die nur dein Benutzer lesen kann, und nur an GDTF-Share geschickt.</p>
        <form id="gdtfLogin" class="gform"><label>Benutzername<input name="user" autocomplete="username" required></label><label>Passwort<input name="password" type="password" autocomplete="current-password" required></label>
        <button class="btn primary" type="submit">Verbinden</button><p class="sub" role="alert">${esc(msg)}</p></form>`;
      return;
    }
    if (!list) { box.innerHTML = `<p class="vload" role="status">${msg ? esc(msg) : 'Geräteliste wird geladen …'}</p>${msg ? '<button class="btn" type="button" data-gdtf="refresh">Erneut versuchen</button>' : ''}`; return; }
    const part = hits.slice(0, shown);
    box.innerHTML = `<div class="crumbs"><h2>${S.q ? `GDTF-Share: „${esc(S.q)}“` : 'GDTF-Share'}</h2></div>
      <div class="resbar"><div aria-live="polite">${nf(hits.length)} von ${nf(list.length)} Geräten · Stand ${new Date(fetchedAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}${msg ? ` · ${esc(msg)}` : ''}</div>
      <div class="dl"><button class="btn" type="button" data-gdtf="refresh">Aktualisieren</button><button class="btn" type="button" data-gdtf="logout">Konto entfernen</button></div></div>
      <div class="gscroll"><table><thead><tr><th scope="col">Gerät</th><th scope="col">Hersteller</th><th scope="col">Herkunft</th><th scope="col" class="num">DMX-Kanäle</th><th scope="col" class="num">Geändert</th></tr></thead><tbody>
      ${part.map(f => { const n = (f.modes || []).map(m => m.dmxfootprint).filter(Boolean), a = Math.min(...n), b = Math.max(...n); return `<tr tabindex="0" data-rid="${+f.rid}"><td><div class="nm">${esc(f.fixture)}</div><div class="sub">${esc(f.revision || '')}</div></td><td>${esc(f.manufacturer)}</td><td>${origin(f)}</td><td class="num">${n.length ? (a === b ? a : `${a}–${b}`) : ''}</td><td class="num">${day(f.lastModified)}</td></tr>`; }).join('')}
      </tbody></table></div>${hits.length ? '' : '<div class="empty">Keine Geräte gefunden.</div>'}
      ${hits.length > shown ? '<div class="more"><button class="btn" type="button" data-gdtf="more">Weitere anzeigen</button></div>' : ''}<p class="sub">${CREDIT}</p>`;
  }

  async function open(rid, push = true) {
    const f = list?.find(x => +x.rid === +rid); if (!f) return;
    cur = { rid: +rid }; const me = cur;
    window.Device3D.dispose(); m3d = null;
    $('#dlg-body').innerHTML = `<div class="dh"><div><p class="eyebrow">GDTF-Share · ${esc(f.manufacturer)}</p><h2 id="dlg-title">${esc(f.fixture)}</h2><div>${origin(f)}</div></div>
      <button class="close" type="button" aria-label="Schließen" data-close>×</button></div><div class="db" id="gdtfBody"><p class="vload" role="status">GDTF-Datei wird geladen …</p></div>`;
    if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
    S.id = ''; S.gdtf = String(+rid); if (push) syncURL();
    const alive = () => cur === me && !!document.getElementById('gdtfBody');
    try {
      const g = await parse(await (await call(`file/${+rid}.gdtf`)).arrayBuffer()); if (!alive()) return;
      me.g = g; me.modes = kids(kids(g.type, 'DMXModes')[0], 'DMXMode');
      const t = g.type, ph = kids(kids(t, 'PhysicalDescriptions')[0], 'Properties')[0], temp = kids(ph, 'OperatingTemperature')[0], beams = [...t.querySelectorAll('Geometries Beam')];
      const same = (k, unit) => { const v = new Set(beams.map(b => at(b, k))); return v.size === 1 && parseFloat([...v][0]) ? `${nf(+[...v][0], 0)} ${unit}` : ''; };
      const kv = [['Name in der Datei', at(t, 'LongName') || at(t, 'Name')], ['Kurzname', at(t, 'ShortName')], ['Gewicht', num(kids(ph, 'Weight')[0], 'Value') && fmtKg(num(kids(ph, 'Weight')[0], 'Value'))],
        ['Betriebstemperatur', temp && `${nf(num(temp, 'Low'))} bis ${nf(num(temp, 'High'))} °C`], ['Leuchtmittel', [...new Set(beams.map(b => at(b, 'LampType')).filter(Boolean))].join(', ')],
        ['Leistung je Lichtquelle', same('PowerConsumption', 'W')], ['Lichtstrom je Quelle', same('LuminousFlux', 'lm')], ['Farbtemperatur', same('ColorTemperature', 'K')], ['Abstrahlwinkel', same('BeamAngle', '°')],
        ['Farb-/Goboräder', kids(kids(t, 'Wheels')[0], 'Wheel').map(w => at(w, 'Name')).join(', ')]].filter(([, v]) => v);
      const from = [['Hochgeladen', f.uploader === 'Manuf.' ? 'vom Hersteller' : 'von einem Nutzer'], ['Konto', f.creator], ['Revision', f.revision], ['Geändert', day(f.lastModified)], ['GDTF-Version', f.version], ['Bewertung', +f.rating ? `${nf(+f.rating, 1)} von 5` : ''], ['Revisions-ID', String(+f.rid)]].filter(([, v]) => v);
      const dl = l => `<dl class="kv">${l.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
      $('#gdtfBody').innerHTML = `<section><h3>3D-Ansicht</h3><div class="m3d big room" id="m3d"><p class="vload">3D-Ansicht wird geladen …</p></div>
          <div class="m3dbar"><span class="seg" role="group" aria-label="Blickrichtung">${[['iso', '3D'], ['front', 'Vorn'], ['rear', 'Hinten'], ['side', 'Seite'], ['top', 'Oben'], ['bottom', 'Unten']].map(([k, n], i) => `<button type="button" data-m3d="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</span><span class="dims" id="m3d-dims"></span></div>
          <p class="m3dnote" id="gdtfNote">Ziehen dreht, Mausrad oder zwei Finger zoomen, Doppelklick setzt zurück.</p></section>
        ${at(t, 'Description') ? `<p class="desc">${esc(at(t, 'Description'))}</p>` : ''}
        ${kv.length ? `<section><h3>Daten</h3>${dl(kv)}</section>` : ''}
        ${me.modes.length ? `<section><h3>DMX-Belegung</h3><select id="gdtfMode" aria-label="DMX-Modus">${me.modes.map((m, i) => `<option value="${i}">${esc(at(m, 'Name'))}</option>`).join('')}</select><div class="gdmx" id="gdtfDmx"></div></section>` : ''}
        <section><h3>Herkunft</h3>${dl(from)}<p class="sub">${CREDIT}</p></section>
        <div class="actions"><a class="btn" href="gdtf/file/${+rid}.gdtf" download="${esc(`${f.manufacturer}@${f.fixture}.gdtf`.replace(/[\\/:*?"<>|]/g, '_'))}">GDTF-Datei herunterladen</a></div>`;
      dmx(0); await view(0);
    } catch (e) {
      if (alive()) { $('#gdtfBody').innerHTML = `<p class="desc" role="alert">${esc(e.code ? e.message : `Die GDTF-Datei konnte nicht gelesen werden: ${e.message}`)}</p>`; if (!account) { update(); } }
    }
  }
  function dmx(i) {
    const rows = channels(cur.g.type, cur.modes[i]), multi = new Set(rows.map(r => r.brk)).size > 1;
    $('#gdtfDmx').innerHTML = rows.length ? `<table class="vt"><thead><tr>${multi ? '<th>Bereich</th>' : ''}<th>Kanal</th><th>Funktion</th><th>Teil</th></tr></thead><tbody>${rows.map(r => `<tr>${multi ? `<td>${esc(r.brk)}</td>` : ''}<td>${r.at.join(', ')}</td><td>${esc(r.attr)}</td><td>${esc(r.geo)}</td></tr>`).join('')}</tbody></table>` : '<p class="sub">Dieser Modus hat keine Kanäle.</p>';
  }
  // glTF-Farben sind linear; Schwarz etwas anheben, damit Kanten und Flächen erkennbar bleiben
  const tint = c => c ? c.map(v => 0.32 + 0.68 * Math.max(0, Math.min(1, v)) ** (1 / 2.2)) : [0.42, 0.45, 0.49];
  async function view(i) {
    const me = cur, box = document.getElementById('m3d'), root = at(me.modes[i], 'Geometry');
    if (me.root === root && me.root !== undefined) return;   // gleiche Bauform, Blickrichtung behalten
    me.root = root;
    const ok = () => cur === me && me.root === root && document.getElementById('m3d') === box;
    try {
      const { parts, simple } = await assemble(me.g, me.modes[i]); if (!ok()) return;
      if (!parts.length) { box.innerHTML = '<p class="vload">Diese Datei enthält kein 3D-Modell.</p>'; return; }
      const v = await window.Model3D.mount(box, { parts: parts.map(p => ({ ...p, color: tint(p.color) })), up: 'z', scale: 1000 }); if (!ok()) return;
      m3d = v; document.querySelectorAll('[data-m3d]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m3d === 'iso'));
      $('#m3d-dims').textContent = v.dims.map(x => nf(x)).join(' × ') + ' mm'; $('#m3d-dims').title = 'Breite × Höhe × Tiefe';
      if (simple) $('#gdtfNote').textContent += ` ${simple === 1 ? 'Ein Teil ist' : `${simple} Teile sind`} nur als Grundkörper dargestellt.`;
    } catch (e) { if (ok()) box.innerHTML = `<p class="vload">${e.code === 'webgl' ? 'Dieser Browser kann keine 3D-Ansicht zeigen.' : '3D-Ansicht konnte nicht geladen werden.'}</p>`; }
  }
  // Abschnitt im Library-Artikel: gleicher Hersteller und gleicher Name
  function articleSection(a) {
    if (!on || !list || !a.manufacturer) return '';
    const mk = norm(a.manufacturer), nm = norm(a.name), l = byKey.get(`${mk}|${nm}`) || (nm.startsWith(mk) && byKey.get(`${mk}|${nm.slice(mk.length)}`)) || [];
    return l.length ? `<section><h3>GDTF-Share</h3><div class="mnt">${l.map(f => `<div class="m"><b>${esc(f.fixture)}</b>${origin(f)}<span class="sub">${esc(f.revision || '')}</span><button class="linkbtn" type="button" data-rid="${+f.rid}">GDTF-Daten zeigen</button></div>`).join('')}</div><p class="sub">Powered by GDTF</p></section>` : '';
  }

  async function refresh(force) {
    try { await loadList(force); update(); } catch (e) { update(); if (S.src === 'gdtf') panel(e.message); }
  }
  async function init() {
    if (!['localhost', '127.0.0.1'].includes(location.hostname)) return;   // auf dem Server gibt es den Dienst nicht
    try { const r = await fetch('gdtf/status', { cache: 'no-store' }), j = r.ok && await r.json(); if (j?.service !== 'gdtf-share') return; account = j.account; on = true; } catch { return; }
    const nav = document.createElement('a'); nav.href = '?src=gdtf'; nav.textContent = 'GDTF-Share'; document.querySelector('.top nav a').after(nav);
    update();
    if (account) await refresh();
    if (S.gdtf) open(S.gdtf, false);
    else if (S.id && articleSection(DB.articles.find(a => a.id === S.id) || {})) detail(S.id, false);   // Direktlink: Abschnitt nachtragen
  }
  document.addEventListener('click', async e => {
    const src = e.target.closest('[data-src]'); if (src) { S.src = src.dataset.src; shown = 100; update(); syncURL(); return; }
    const r = e.target.closest('[data-rid]'); if (r) { open(r.dataset.rid); return; }
    const b = e.target.closest('[data-gdtf]'); if (!b) return;
    if (b.dataset.gdtf === 'more') { shown += 100; panel(); }
    if (b.dataset.gdtf === 'refresh') { b.disabled = true; refresh(true); }
    if (b.dataset.gdtf === 'logout') { try { await call('logout', {}); account = false; list = null; update(); } catch (x) { panel(x.message); } }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('tr[data-rid]')) { e.preventDefault(); open(e.target.dataset.rid); } });
  document.addEventListener('change', e => { if (e.target.id === 'gdtfMode') { dmx(+e.target.value); view(+e.target.value); } });
  document.addEventListener('submit', async e => {
    if (e.target.id !== 'gdtfLogin') return;
    e.preventDefault();
    const d = new FormData(e.target), b = e.target.querySelector('button'); b.disabled = true;
    try { await call('login', { user: d.get('user'), password: d.get('password') }); account = true; panel(); await refresh(); }
    catch (x) { b.disabled = false; e.target.querySelector('[role=alert]').textContent = x.message; }
  });
  return { init, update, articleSection, close() { cur = null; S.gdtf = ''; }, resetPage() { shown = 100; } };
})();
