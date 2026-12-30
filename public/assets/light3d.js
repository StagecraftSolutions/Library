// Umgebungslicht aller 3D-Ansichten: ein Regler, ein Wert (0–100), im Browser gemerkt.
// Der Wert hellt den Raum (Hintergrund von .m3d über --l3d…) und das Licht auf den Körpern auf.
// Nutzung in einer Ansicht:
//   HTML der Leiste:  ${Light3D.control()}
//   beim Zeichnen:    Light3D.ambient (Faktor für das Umgebungslicht), Light3D.direct (Faktor für gerichtetes Licht)
//   neu zeichnen:     Light3D.on(element, redraw) – endet von selbst, sobald element nicht mehr auf der Seite ist
(() => {
  'use strict';
  const KEY = 'library.light3d', START = 80, subs = new Map();
  const clean = v => { v = v == null || v === '' ? NaN : +v; return Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : START; };
  let value = START;
  try { value = clean(localStorage.getItem(KEY)); } catch { /* Speicher gesperrt: Regler gilt bis zum Neuladen */ }

  const paint = () => {
    const s = document.documentElement.style;
    s.setProperty('--l3d', `${value * .96}%`); s.setProperty('--l3d-edge', `${value * .74}%`);
    s.setProperty('--l3d-text', value > 45 ? 'black' : 'white');
    document.querySelectorAll('[data-light3d]').forEach(i => { if (+i.value !== value) i.value = value; });
    for (const [el, f] of subs) el.isConnected ? f() : subs.delete(el);
  };
  const set = v => { value = clean(v); try { localStorage.setItem(KEY, value); } catch { /* wie oben */ } paint(); };
  document.addEventListener('input', e => { if (e.target.matches?.('[data-light3d]')) set(e.target.value); });
  document.addEventListener('dblclick', e => { if (e.target.matches?.('[data-light3d]')) set(START); });

  window.Light3D = {
    get value() { return value; }, set,
    get ambient() { return .55 + value * .011; },   // 0 → 0,55 · 80 → 1,43 · 100 → 1,65
    get direct() { return .8 + value * .004; },
    on: (el, f) => { subs.set(el, f); },
    control: () => `<label class="light3d" title="Umgebungslicht, Doppelklick setzt zurück">Licht <input type="range" data-light3d min="0" max="100" value="${value}" aria-label="Umgebungslicht"></label>`,
  };
  paint();
})();
