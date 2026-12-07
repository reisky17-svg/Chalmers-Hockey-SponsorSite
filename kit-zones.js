/* Matchstället: vyväljare, koppling mellan bild och tabell, öppnar modalen */
(function () {
  const section = document.querySelector('.kit-section');
  if (!section) return;

  const tabs = section.querySelectorAll('.kit-tabs [data-kit-view]');
  const views = section.querySelectorAll('.kit-view');
  const zones = section.querySelectorAll('.kit-zone');
  const rows = section.querySelectorAll('.kit-row[data-pos]');

  function showView(name) {
    tabs.forEach(t => {
      const on = t.dataset.kitView === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    views.forEach(v => { v.hidden = v.dataset.kitView !== name; });
  }

  function highlight(pos, on) {
    zones.forEach(z => z.classList.toggle('is-hl', on && z.dataset.pos === pos));
    rows.forEach(r => r.classList.toggle('is-hl', on && r.dataset.pos === pos));
  }

  function open(pos) {
    if (typeof window.openModalForPosition === 'function') window.openModalForPosition(pos);
  }

  tabs.forEach(t => t.addEventListener('click', () => showView(t.dataset.kitView)));

  zones.forEach(z => {
    z.addEventListener('mouseenter', () => highlight(z.dataset.pos, true));
    z.addEventListener('mouseleave', () => highlight(z.dataset.pos, false));
    z.addEventListener('click', () => open(z.dataset.pos));
  });

  rows.forEach(r => {
    r.addEventListener('mouseenter', () => { showView(r.dataset.kitView); highlight(r.dataset.pos, true); });
    r.addEventListener('mouseleave', () => highlight(r.dataset.pos, false));
    r.addEventListener('focus', () => { showView(r.dataset.kitView); highlight(r.dataset.pos, true); });
    r.addEventListener('blur', () => highlight(r.dataset.pos, false));
    r.addEventListener('click', () => { showView(r.dataset.kitView); open(r.dataset.pos); });
  });
})();
