// GDTF-Share in der Library: Konto, Einlesen und der Abschnitt Herkunft. Licht und DMX-Belegung zeigt light.js.
// Der lokale Dienst scripts/gdtf-server.mjs reiht die Geräte als normale Artikel in api/v1 ein; ohne ihn bleibt die Seite unverändert.
// Nutzt $, esc, nf, S, DB, apply, detail, loadDB, renderHome aus index.html. Siehe docs/gdtf-share.md
window.GDTF = (() => {
  'use strict';
  const CAT = 'licht/scheinwerfer';
  let on = false, account = false, fetchedAt = null, sync = null, msg = '', busy = false, timer = 0, seen = 0;
  const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '');
  async function call(path, body) {
    const r = await fetch('gdtf/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (r.ok) return j;
    if (j.code === 'login') account = false;
    throw Object.assign(new Error(j.error || `HTTP ${r.status}`), { code: j.code });
  }

  // ---------- Leiste über der Liste ----------
  const CREDIT = '<b>Powered by GDTF</b> · Daten aus <a href="https://gdtf-share.com/" target="_blank" rel="noopener noreferrer">GDTF-Share</a>. Rechte bei den jeweiligen Urhebern, nicht Teil der veröffentlichten Library-Daten.';
  const btn = (k, t, main) => `<button class="btn${main ? ' primary' : ''}" type="button" data-gdtf="${k}">${t}</button>`;
  function readState() {
    if (!sync?.total) return '';
    const { total, done, failed, open, running, error } = sync, bad = failed ? ` ${nf(failed)} ${failed === 1 ? 'Datei war' : 'Dateien waren'} nicht lesbar.` : '';
    if (running) return `<div class="gbar"><span role="status">${nf(done + failed)} von ${nf(total)} Geräten eingelesen.${bad}<progress max="${total}" value="${done + failed}" aria-label="Fortschritt beim Einlesen"></progress></span>${btn('stop', 'Anhalten')}</div>`;
    if (!open) return failed ? `<p class="sub">Alle Geräte sind eingelesen.${bad}</p>` : '';
    return `<div class="gbar"><span>${done ? `${nf(done)} von ${nf(total)} Geräten sind eingelesen.` : 'Bisher sind nur Name, Hersteller und DMX-Kanäle bekannt.'}${bad} Das Einlesen aller Geräte ergänzt Maße, Gewicht, 3D-Modell, Bewegung und Licht. Es dauert lange und macht nach einer Pause dort weiter.${error ? ` <span role="alert">${esc(error)}</span>` : ''}</span>${btn('read', done ? 'Weiter einlesen' : 'Alle Geräte einlesen', true)}</div>`;
  }
  function update() {
    if (!on) return;
    const box = $('#gdtf'), light = S.cat === CAT || S.cat === 'licht', state = !account ? 'login' : busy ? 'loading' : 'ready';
    box.hidden = !(light || (!S.cat && !!$('#rows [data-id^="gdtf-"]')));
    if (state === 'login') {
      if (box.dataset.state !== 'login') box.innerHTML = `<p><b>Scheinwerfer aus GDTF-Share anzeigen</b></p><p class="sub">Trage dein Konto von gdtf-share.com ein. Es wird nur auf diesem Rechner gespeichert, in einer Datei, die nur dein Benutzer lesen kann, und nur an GDTF-Share geschickt.</p>
        <form id="gdtfLogin" class="gform"><label>Benutzername<input name="user" autocomplete="username" required></label><label>Passwort<input name="password" type="password" autocomplete="current-password" required></label>
        <button class="btn primary" type="submit">Verbinden</button><p class="sub" role="alert">${esc(msg)}</p></form>`;
    } else {
      const html = state === 'loading' ? '<p role="status">Geräte aus GDTF-Share werden geladen …</p>'
        : `<div class="gbar"><span>${fetchedAt ? `${nf(sync?.total || 0)} Geräte aus GDTF-Share · Stand ${new Date(fetchedAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}` : ''}${msg ? ` <span role="alert">${esc(msg)}</span>` : ''}</span>${btn('refresh', fetchedAt ? 'Aktualisieren' : 'Erneut versuchen')}${btn('logout', 'Konto entfernen')}</div>${readState()}${fetchedAt ? `<p class="sub">${CREDIT}</p>` : ''}`;
      if (box._html !== html || box.dataset.state === 'login') { const f = box.contains(document.activeElement) && document.activeElement.dataset.gdtf; box.innerHTML = box._html = html; if (f) (box.querySelector(`[data-gdtf="${f}"]`) || box.querySelector('[data-gdtf]'))?.focus(); }
    }
    box.dataset.state = state;
  }
  async function status() { const j = await call('status'); if (j.service !== 'gdtf-share') throw new Error('anderer Dienst'); account = j.account; fetchedAt = j.fetchedAt; sync = j.sync; return j; }
  async function reload() { await loadDB(); renderHome(); apply(true); seen = sync ? sync.done : 0; }
  async function refresh(force) {
    busy = true; msg = ''; update();
    try { await call('list' + (force ? '?refresh=1' : '')); } catch (e) { msg = e.message; }
    try { await status(); await reload(); } catch (e) { msg ||= e.message; }
    busy = false; update();
  }
  // Beim Einlesen alle 2 s der Stand, die Liste selbst nur alle paar hundert Geräte und am Ende
  function watch() {
    clearTimeout(timer); if (!sync?.running) return;
    timer = setTimeout(async () => {
      try { await status(); if (!sync.running || sync.done - seen >= 500) await reload(); update(); } catch (e) { msg = 'Der lokale Dienst antwortet nicht.'; sync.running = false; update(); return; }
      watch();
    }, 2000);
  }

  // ---------- Artikel ----------
  const origin = f => f.uploader === 'Manuf.' ? '<span class="tag ok">vom Hersteller</span>' : '<span class="tag">von Nutzern</span>';
  const tags = a => `<span class="tag" title="Daten aus GDTF-Share">GDTF</span> ${origin(a.gdtf)}${has3d(a) ? ' <span class="tag" title="3D-Ansicht vorhanden">3D</span>' : ''}${a.gdtf.pending ? ' <span class="tag">noch nicht eingelesen</span>' : a.gdtf.error ? ' <span class="tag warn">nicht lesbar</span>' : ''}`;
  const full = new WeakSet();
  // Vollständigen Artikel holen, bevor die Seite ihn zeigt. Liefert false, wenn er schon da ist
  function prepare(a, push) {
    if (!a.gdtf || full.has(a)) return false;
    $('#dlg-body').innerHTML = `<div class="dh"><div><p class="eyebrow">${esc(catPath(a.category))} · ${esc(a.manufacturer)}</p><h2 id="dlg-title">${esc(a.name)}</h2><div>${tags(a)}</div></div>
      <button class="close" type="button" aria-label="Schließen" data-close>×</button></div><div class="db"><p class="vload" role="status">GDTF-Datei wird geladen …</p></div>`;
    window.Device3D.dispose(); m3d = null;
    if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; S.id = a.id; if (push) syncURL();
    fetch(`api/v1/articles/${encodeURIComponent(a.id)}.json`, { cache: 'no-store' }).then(async r => {
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      const i = DB.articles.findIndex(x => x.id === a.id), n = j.article; n._h = haystack(n); full.add(n);
      if (i >= 0) DB.articles[i] = n;
      if (dlg.open && S.id === a.id) detail(a.id, false);
    }).catch(e => { if (dlg.open && S.id === a.id) $('#dlg-body .db').innerHTML = `<p class="desc" role="alert">${esc(e.message)}</p>`; });
    return true;
  }
  const dl = l => `<dl class="kv">${l.filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  function originSection(a) {
    const f = a.gdtf; if (!f) return '';
    return `<section><h3>Herkunft</h3>${dl([['Hochgeladen', f.uploader === 'Manuf.' ? 'vom Hersteller' : 'von einem Nutzer'], ['Konto', f.creator], ['Revision', f.revision], ['Geändert', f.lastModified && new Date(f.lastModified * 1000).toLocaleDateString('de-DE')], ['GDTF-Version', f.version], ['Bewertung', f.rating ? `${nf(f.rating, 1)} von 5` : ''], ['Betriebstemperatur', f.temperature && `${nf(f.temperature[0])} bis ${nf(f.temperature[1])} °C`]])}
      <p class="sub">${CREDIT}</p><div class="actions"><a class="btn" href="gdtf/file/${+f.rid}.gdtf" download="${esc(`${a.manufacturer}@${a.name}.gdtf`.replace(/[\\/:*?"<>|]/g, '_'))}">GDTF-Datei herunterladen</a></div></section>`;
  }
  // Abschnitt im eigenen Library-Artikel: gleicher Hersteller und gleicher Name
  function matchSection(a) {
    if (a.gdtf || !a.manufacturer) return '';
    const mk = norm(a.manufacturer), nm = norm(a.name), short = nm.startsWith(mk) ? nm.slice(mk.length) : nm;
    const l = DB.articles.filter(x => x.gdtf && x.manufacturer === a.manufacturer && [nm, short].includes(norm(x.name)));
    return l.length ? `<section><h3>GDTF-Share</h3><div class="mnt">${l.map(x => `<div class="m"><b>${esc(x.name)}</b>${origin(x.gdtf)}<span class="sub">${esc(x.gdtf.revision)}</span><button class="linkbtn" type="button" data-gid="${esc(x.id)}">GDTF-Daten zeigen</button></div>`).join('')}</div><p class="sub">Powered by GDTF</p></section>` : '';
  }
  const sections = a => originSection(a) + matchSection(a);

  async function init() {
    if (!['localhost', '127.0.0.1'].includes(location.hostname)) return;   // auf dem Server gibt es den Dienst nicht
    let j; try { j = await status(); on = true; } catch { return; }
    seen = sync.done; update();
    if (!account) return;
    if (!j.fetchedAt || j.stale) await refresh();
    watch();
    const a = S.id && !dlg.open && DB.articles.find(x => x.id === S.id); if (a?.gdtf) detail(S.id, false);   // Direktlink
  }
  document.addEventListener('click', async e => {
    const r = e.target.closest('[data-gid]'); if (r) { detail(r.dataset.gid); return; }
    const b = e.target.closest('[data-gdtf]'); if (!b) return;
    const k = b.dataset.gdtf; b.disabled = true;
    if (k === 'refresh') { refresh(true); return; }
    try {
      if (k === 'logout') { await call('logout', {}); msg = ''; await status(); await reload(); }
      else { sync = await call('sync', { run: k === 'read' }); msg = ''; watch(); }
    } catch (x) { msg = x.message; }
    b.disabled = false; $('#gdtf')._html = ''; update();
  });
  document.addEventListener('submit', async e => {
    if (e.target.id !== 'gdtfLogin') return;
    e.preventDefault();
    const d = new FormData(e.target), b = e.target.querySelector('button'); b.disabled = true;
    try { await call('login', { user: d.get('user'), password: d.get('password') }); account = true; await refresh(); }
    catch (x) { b.disabled = false; e.target.querySelector('[role=alert]').textContent = x.message; }
  });
  return { init, update, tags, prepare, sections };
})();
