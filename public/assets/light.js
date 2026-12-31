// Abschnitte Licht und DMX-Belegung im Artikel, aus beam, optics und dmx (docs/scheinwerfer.md, docs/licht.md).
// Nutzt $, esc, nf, S, DB aus index.html
window.Light = (() => {
  'use strict';
  const dl = l => `<dl class="kv">${l.filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  const ang = v => `${nf(v, v % 1 ? 1 : 0)}°`, two = ([a, b], f) => a === b ? f(a) : `${f(a)} bis ${f(b)}`;
  // Mit beam stehen Winkel, Lichtstrom und Farbtemperatur dort und die Wege in motion (docs/licht.md)
  function optics(a) {
    const b = a.beam, o = a.optics; if (!b) return o;
    const way = id => a.motion?.find(j => j.id === id), l = Array.isArray(b.lumens) ? b.lumens : [b.lumens, b.lumens], pan = way('drehung'), tilt = way('neigung');
    return { ...o, lm: b.lumens && l, zoom: b.angle, edge: b.edge === 'hard' ? 'hart' : 'weich', kelvin: b.kelvin, lamp: o?.lamp || { led: 'LED', halogen: 'Halogen', discharge: 'Discharge' }[b.source], turn: pan && [pan.min, pan.max], tip: tilt && [tilt.min, tilt.max], guess: b.assumed || [] };
  }
  function lightSection(a) {
    const o = optics(a); if (!o) return '';
    const cone = v => 2 * 10 * Math.tan(v / 2 * Math.PI / 180), wide = o.zoom[1] < 170, un = new Set(o.unset || []), mark = (k, t) => t + (un.has(k) ? ' (Vorgabewert der Datei, wohl nicht gemessen)' : o.guess?.includes({ lm: 'lumens' }[k] || k) ? ' (angenommen)' : ''), lm = [o.lm].flat();
    const can = [['mix', 'Farbmischung'], ['wheel', 'Farbrad'], ['gobos', 'drehbare Gobos'], ['statics', 'feste Gobos'], ['animation', 'Animationsrad'], ['prism', 'Prisma'], ['iris', 'Iris'], ['frost', 'Frost'], ['shaper', 'Blendenschieber'], ['strobe', 'Strobe']].filter(([k]) => o[k]).map(([, n]) => n);
    const slot = (w, s) => `<li>${s.image && a.gdtf ? `<img src="api/v1/media/${encodeURIComponent(a.id)}/${encodeURIComponent(s.image)}.png" alt="" loading="lazy">` : `<i${s.color ? ` style="background:${esc(s.color)}"` : ''}></i>`}<span>${esc(s.name || 'offen')}${s.facets ? ` (${s.facets}-fach)` : ''}</span></li>`;
    return `<section><h3>Licht</h3>${dl([
      ['Lichtstrom', o.lm && mark('lm', two(lm.length > 1 ? lm : [lm[0], lm[0]], v => `${nf(v)} lm`))], [o.zoom[0] === o.zoom[1] ? 'Abstrahlwinkel' : 'Zoom', mark('beam', two(o.zoom, ang))], ['Feldwinkel', o.field && o.zoom[0] === o.zoom[1] && mark('field', ang(o.field))],
      ['Lichtkegel in 10 m', wide && `Ø ${two(o.zoom, v => nf(cone(v), 1) + ' m')}`], ['Rand', { hart: 'hart, abbildend', weich: 'weich' }[o.edge]],
      ['Schwenken', o.pan && `± ${ang(o.pan)}`], ['Neigen', o.tilt && `± ${ang(o.tilt)}`], ['Schwenken', o.turn && two(o.turn, ang)], ['Neigen (0° waagerecht, 90° nach unten)', o.tip && two(o.tip, ang)], ['Farbtemperatur', o.cct ? two(o.cct, v => nf(v) + ' K') : o.kelvin && mark('kelvin', `${nf(o.kelvin)} K`)], ['Farbwiedergabe', o.cri && String(o.cri)],
      ['Leuchtmittel', { LED: 'LED', Discharge: 'Entladungslampe', Tungsten: 'Glühlampe', Halogen: 'Halogen' }[o.lamp] || o.lamp], ['Lichtaustritte', o.beams?.length > 1 && nf(o.beams.length)], ['Einzeln steuerbare Flächen', o.cells?.filter(c => c.origin).map(c => c.name || c.id).join(', ')], ['Funktionen', can.join(', ')],
      ['Farben der LEDs', o.emitters?.map(e => e.name + (e.nm ? ` (${nf(e.nm)} nm)` : '')).join(', ')]])}
      ${(o.wheels || []).map(w => `<h4>${esc(w.name)}</h4>${w.slots.some(s => s.color || s.image) ? `<ul class="slots">${w.slots.map(s => slot(w, s)).join('')}</ul>` : `<p class="sub">${esc(w.slots.map(s => s.name || 'offen').join(', '))}</p>`}`).join('')}</section>`;
  }
  function dmxSection(a) {
    const M = a.dmx?.modes; if (!M?.[0]?.channels) return '';
    return `<section><h3>DMX-Belegung</h3><select id="dmxMode" aria-label="DMX-Modus">${M.map((m, i) => `<option value="${i}">${esc(m.name)}${/Kan[aä]l/.test(m.name) ? '' : ` · ${nf(m.footprint)} Kanäle`}</option>`).join('')}</select>
      <div class="gdmx" id="dmxTable" tabindex="0" role="region" aria-label="Kanaltabelle">${dmxTable(M[0], partNames(a))}</div><p class="sub">Werte 0–255, bei 16-Bit-Kanälen für das obere Byte.</p></section>`;
  }
  const partNames = a => Object.fromEntries([...(a.motion || []), ...(a.optics?.cells || [])].map(x => [x.id, x.name || x.id]));
  function dmxTable(m, names = {}) {
    const multi = m.channels.some(c => c.break), use = f => {
      const name = f.name || f.attr, ph = f.phys && !(f.phys[0] === 0 && f.phys[1] === 1) ? ` <span class="sub">${f.phys.map(v => nf(v, v % 1 ? 1 : 0)).join(' … ')}</span>` : '';
      return `<li><b>${f.from}–${f.to}</b> <span>${esc(name)}${ph}${f.sets ? `<ul>${f.sets.map(s => `<li><b>${s.from}–${s.to}</b> <span>${esc(s.name)}</span></li>`).join('')}</ul>` : ''}</span></li>`;
    };
    return m.channels.length ? `${m.description ? `<p class="sub">${esc(m.description)}</p>` : ''}<table class="vt"><thead><tr>${multi ? '<th>Bereich</th>' : ''}<th>Kanal</th><th>Funktion</th><th>Teil</th></tr></thead><tbody>${m.channels.map(c => {
      const plain = c.functions.length === 1 && !c.functions[0].sets && !c.functions[0].phys;
      return `<tr>${multi ? `<td>${c.break || 1}</td>` : ''}<td>${c.at.join(', ') || 'ohne'}</td><td>${plain ? esc(c.functions[0].name ? `${c.attr}: ${c.functions[0].name}` : c.attr) : `<details><summary>${esc(c.attr)}</summary><ul class="fn">${c.functions.map(use).join('')}</ul></details>`}</td><td>${esc(names[c.part] || c.part || '')}</td></tr>`;
    }).join('')}</tbody></table>` : '<p class="sub">Dieser Modus hat keine Kanäle.</p>';
  }
  document.addEventListener('change', e => { if (e.target.id !== 'dmxMode') return; const a = DB.articles.find(x => x.id === S.id); if (a) $('#dmxTable').innerHTML = dmxTable(a.dmx.modes[+e.target.value], partNames(a)); });
  return { sections: a => lightSection(a) + dmxSection(a) };
})();
