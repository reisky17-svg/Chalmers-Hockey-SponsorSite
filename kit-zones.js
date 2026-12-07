/* Matchstället: reklamplatser på tröja, byxor och hjälm.
   - Visar ett plagg i taget och markerar platsen man pekar på eller väljer.
   - Hämtar status och pris från PACKAGES i main.js, så att en bokning bara
     behöver ändras på ett ställe. Saknas PACKAGES gäller texten i index.html.
   - Lediga platser kan visa besökarens eget företagsnamn. */
(function () {
  'use strict';
  const root = document.querySelector('.kit');
  if (!root) return;

  // Flikarna, plus knapparna som växlar mellan hjälmens två bilder
  const tabs = [...root.querySelectorAll('.kit-tabs [data-view], .kit-flip [data-view]')];
  const flip = root.querySelector('.kit-flip');
  const stage = root.querySelector('.kit-stage');
  const views = [...root.querySelectorAll('.kit-view')];
  const zones = [...root.querySelectorAll('.kit-zone')];
  const rows = [...root.querySelectorAll('.kit-row')];
  const viewer = root.querySelector('.kit-viewer');
  const capTitle = root.querySelector('.kit-caption-title');
  const capMeta = root.querySelector('.kit-caption-meta');
  const cta = root.querySelector('.kit-cta');
  const nameInput = root.querySelector('#kit-name');

  const GROUP = { 'troja-fram': 'Tröja', 'troja-bak': 'Tröja', 'byxor-fram': 'Byxor', 'byxor-bak': 'Byxor', 'hjalm': 'Hjälm', 'hjalm-sida': 'Hjälm' };
  const kr = n => n.toLocaleString('sv-SE').replace(/ | /g, ' ') + ' kr';
  const data = typeof PACKAGES !== 'undefined' ? PACKAGES : {};

  /* ---- Platserna: en post per plats, läst från listan ---- */
  const spots = {};
  rows.forEach(row => {
    const pos = row.dataset.pos;
    const p = data[pos];
    const s = spots[pos] = {
      pos,
      view: row.dataset.view,
      row,
      zones: zones.filter(z => z.dataset.pos === pos),
      name: row.querySelector('.kit-name').textContent.trim(),
      price: row.querySelector('.kit-price').textContent.trim(),
      free: row.classList.contains('is-free'),
      holder: row.querySelector('.kit-status').textContent.trim(),
    };
    s.title = GROUP[s.view] === 'Tröja' ? s.name : GROUP[s.view] + ' ' + s.name.toLowerCase();

    // Stäm av mot PACKAGES (main.js)
    if (p) {
      if (typeof p.price === 'number') s.price = kr(p.price);
      const free = p.status === 'free';
      if (free !== s.free) {
        s.free = free;
        s.holder = free ? 'Ledig' : (p.takenBy || 'Bokad');
        s.zones.forEach(z => {
          z.innerHTML = '';
          if (!free) z.dataset.text = s.holder; // ingen logga inlagd ännu: visa namnet
        });
      }
    }

    row.classList.toggle('is-free', s.free);
    row.querySelector('.kit-price').textContent = s.price;
    row.querySelector('.kit-status').textContent = s.free ? 'Ledig' : s.holder;
    s.zones.forEach(z => {
      z.classList.toggle('is-free', s.free);
      z.classList.toggle('is-taken', !s.free);
      z.setAttribute('aria-label', s.title + ', ' + s.price + ' per år, ' + (s.free ? 'ledig' : 'bokad av ' + s.holder));
      if (s.free || z.dataset.text) {
        const label = document.createElement('span');
        label.className = 'kit-zone-label';
        z.appendChild(label);
      }
    });
  });

  const all = Object.values(spots);
  const freeCount = all.filter(s => s.free).length;

  /* ---- Text i platserna ---- */
  function fit(view) {
    view.querySelectorAll('.kit-zone-label').forEach(label => {
      const z = label.parentElement;
      label.style.transform = '';
      const w = label.offsetWidth, h = label.offsetHeight;
      if (!w || !h) return;
      const k = Math.min(1, (z.clientWidth - 8) / w, (z.clientHeight - 4) / h);
      label.style.transform = k < 1 ? 'scale(' + k + ')' : '';
    });
  }
  function setLabels() {
    const name = nameInput ? nameInput.value.trim() : '';
    zones.forEach(z => {
      const label = z.querySelector('.kit-zone-label');
      if (!label) return;
      const s = spots[z.dataset.pos];
      const own = s && s.free && name;
      z.classList.toggle('has-name', !!own);
      label.textContent = own ? name : (z.dataset.text || 'Ledig');
    });
    views.forEach(v => { if (!v.hidden) fit(v); });
  }

  /* ---- Läge: vilket plagg som visas och vilken plats som är vald ---- */
  const narrow = window.matchMedia('(max-width: 520px)');
  const state = { view: views[0].dataset.view, selected: null, preview: null, previewView: null };
  // En plats kan synas i flera bilder (Horda Stans finns på hjälmen både framifrån och från sidan)
  const inView = (pos, view) => spots[pos].zones.some(z => z.closest('.kit-view').dataset.view === view);

  function render() {
    const active = state.preview || state.selected;
    const view = state.preview ? state.previewView : state.view;

    tabs.forEach(t => {
      const on = t.dataset.view === view || t.dataset.also === view;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    views.forEach(v => {
      const show = v.dataset.view === view;
      if (show && v.hidden) { v.hidden = false; fit(v); }
      else if (!show) v.hidden = true;
    });
    const helmet = view.indexOf('hjalm') === 0;
    if (flip) flip.hidden = !helmet;
    stage.classList.toggle('has-flip', helmet);
    zones.forEach(z => {
      z.classList.toggle('is-on', z.dataset.pos === state.selected);
      z.classList.toggle('is-hl', z.dataset.pos === state.preview);
    });
    rows.forEach(r => {
      const on = r.dataset.pos === state.selected;
      r.classList.toggle('is-on', on);
      r.classList.toggle('is-hl', r.dataset.pos === state.preview);
      r.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    const s = active && spots[active];
    if (!s) {
      capTitle.textContent = freeCount + ' av ' + all.length + ' platser är lediga';
      capMeta.textContent = 'Välj en plats på bilden eller i listan.';
      cta.hidden = true;
      return;
    }
    capTitle.textContent = s.title;
    capMeta.textContent = s.price + ' per år · ';
    const status = document.createElement('span');
    status.textContent = s.free ? 'Ledig' : s.holder;
    if (s.free) status.className = 'is-free-text';
    capMeta.appendChild(status);
    // Knappen gäller den valda platsen, inte den man bara pekar på
    cta.hidden = s.pos !== state.selected;
    cta.textContent = s.free ? 'Skicka förfrågan' : (narrow.matches ? 'Väntelista' : 'Ställ er på väntelistan');
    cta.classList.toggle('is-quiet', !s.free);
    cta.dataset.pos = s.pos;
  }

  function select(pos, fromList) {
    state.selected = state.selected === pos && !fromList ? null : pos;
    state.preview = null;
    // Val i listan visar platsens egen bild, klick i bilden stannar i den bild man ser
    if (state.selected && (fromList || !inView(pos, state.view))) state.view = spots[pos].view;
    render();
    // På mobil ligger listan under bilden: visa bilden när man väljer i listan
    if (fromList && viewer) {
      const r = viewer.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight + 40) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        viewer.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
    }
  }
  function preview(pos, fromList) {
    state.preview = pos;
    state.previewView = pos ? (fromList || !inView(pos, state.view) ? spots[pos].view : state.view) : null;
    render();
  }

  /* ---- Händelser ---- */
  const canHover = window.matchMedia('(hover: hover)').matches;
  narrow.addEventListener('change', render);

  tabs.forEach(t => t.addEventListener('click', () => {
    state.view = t.dataset.view;
    state.preview = null;
    if (state.selected && !inView(state.selected, state.view)) state.selected = null;
    render();
  }));

  zones.forEach(z => {
    z.addEventListener('click', () => select(z.dataset.pos, false));
    if (canHover) {
      z.addEventListener('mouseenter', () => preview(z.dataset.pos));
      z.addEventListener('mouseleave', () => preview(null));
    }
  });

  rows.forEach(r => {
    r.addEventListener('click', () => select(r.dataset.pos, true));
    if (canHover) {
      r.addEventListener('mouseenter', () => preview(r.dataset.pos, true));
      r.addEventListener('mouseleave', () => preview(null));
    }
  });

  cta.addEventListener('click', () => {
    const s = spots[cta.dataset.pos];
    if (!s) return;
    if (typeof window.openContactModal !== 'function') {
      location.hash = '#contact';
      return;
    }
    window.openContactModal('zone', s.pos);
    const msg = document.getElementById('cfm-message');
    if (msg) {
      msg.value = s.free
        ? 'Hej! Vi är intresserade av platsen ' + s.title + ' på matchstället (' + s.price + ' per år).\n\n'
        : 'Hej! Vi vill gärna stå på väntelistan för platsen ' + s.title + ' på matchstället (' + s.price + ' per år).\n\n';
      msg.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });

  if (nameInput) nameInput.addEventListener('input', setLabels);

  // Passa in texten igen när bilden ändrar storlek eller ett typsnitt har laddats
  const refit = () => views.forEach(v => { if (!v.hidden) fit(v); });
  if ('ResizeObserver' in window) new ResizeObserver(refit).observe(stage);
  else window.addEventListener('resize', refit);
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(refit);
    if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', refit);
  }

  // Hämta övriga plaggbilder i förväg så att bytet går direkt
  function preload() {
    views.forEach(v => { const img = v.querySelector(':scope > img'); if (img) img.loading = 'eager'; });
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { preload(); io.disconnect(); } }, { rootMargin: '600px' });
    io.observe(root);
  } else preload();

  setLabels();
  render();
})();
