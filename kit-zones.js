/* Matchstället: reklamplatser på tröja, byxor och hjälm.
   - Visar ett plagg i taget och markerar platsen man pekar på eller väljer.
   - Hämtar status och pris från PACKAGES i main.js, så att en bokning bara
     behöver ändras på ett ställe. Saknas PACKAGES gäller texten i index.html.
   - Lediga platser kan visa besökarens eget företagsnamn.
   - Hjälmen går att vrida med reglaget eller genom att dra i den. */
(function () {
  'use strict';
  const root = document.querySelector('.kit');
  if (!root) return;

  const tabs = [...root.querySelectorAll('.kit-tabs [data-view]')];
  const views = [...root.querySelectorAll('.kit-view')];
  const zones = [...root.querySelectorAll('.kit-zone')];
  const rows = [...root.querySelectorAll('.kit-row')];
  const viewer = root.querySelector('.kit-viewer');
  const capTitle = root.querySelector('.kit-caption-title');
  const capMeta = root.querySelector('.kit-caption-meta');
  const cta = root.querySelector('.kit-cta');
  const nameInput = root.querySelector('#kit-name');

  const GROUP = { 'troja-fram': 'Tröja', 'troja-bak': 'Tröja', 'byxor-fram': 'Byxor', 'byxor-bak': 'Byxor', 'hjalm': 'Hjälm' };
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

  /* ---- Vridbar hjälm ----
     Hjälmen är en 3D-modell som är renderad i förväg till en bildruta var
     femte grad (assets/kit/hjalm/). Vänster håll är samma rutor spegelvända.
     Märkena är vanliga platser som läggs ut på hjälmens yta: hörnen nedan är
     punkter på modellen, och VP är kameran som bildrutorna togs med. */
  const turnView = root.querySelector('.kit-view--turn');
  const turn = turnView && (function () {
    const STEP = 5, MAX = 110;
    const VP = [5.1446, 0, 0, 0, 0, 5.1141, -0.1089, -0.1087, 0, -0.5593, -0.9961, -0.9941, 0, 1.6876, 9.4404, 9.6214];
    const CAM = [0, 0.72, 9.6];
    const SIZE = 1300, CROP = [164, 150, 972, 1017];   // renderingens storlek och utsnitt (x, y, bredd, höjd)
    const MARKS = {
      panna: { q: [[-0.2, 0.489, 1.265], [0.2, 0.489, 1.265], [0.2, 0.247, 1.329], [-0.2, 0.247, 1.329]], n: [0, 0.258, 0.966] },
      hoger: { q: [[0.930, 0.562, 0.338], [0.925, 0.572, -0.402], [0.994, 0.331, -0.405], [1.000, 0.322, 0.335]], n: [0.961, 0.278, -0.004] },
      vanster: { q: [[-0.925, 0.572, -0.402], [-0.930, 0.562, 0.338], [-1.000, 0.322, 0.335], [-0.994, 0.331, -0.405]], n: [-0.961, 0.278, -0.004] },
    };
    const canvas = turnView.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const control = root.querySelector('.kit-turn');
    const slider = control.querySelector('input');
    const stage = root.querySelector('.kit-stage');
    const marks = [...turnView.querySelectorAll('[data-mark]')];
    const frames = [];
    let deg = +slider.value, loading = false, timer = 0;

    function load() {
      if (loading) return;
      loading = true;
      for (let a = 0; a <= MAX; a += STEP) {
        const im = new Image();
        im.onload = () => { frames[a / STEP] = im; draw(); };
        im.src = 'assets/kit/hjalm/' + String(a).padStart(3, '0') + '.webp';
      }
    }
    function draw() {
      const want = Math.abs(deg) / STEP;
      let best = null, dist = Infinity;
      frames.forEach((im, i) => { if (Math.abs(i - want) < dist) { best = im; dist = Math.abs(i - want); } });
      if (!best) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (deg < 0) ctx.setTransform(-1, 0, 0, 1, canvas.width, 0);
      ctx.drawImage(best, 0, 0, canvas.width, canvas.height);
      turnView.classList.add('is-live');
    }

    const rot = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
    function project(p) {   // punkt på hjälmen -> läge i bildrutan (0..1)
      const w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
      const u = ((VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / w + 1) / 2 * SIZE;
      const v = (1 - (VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / w) / 2 * SIZE;
      return [(u - CROP[0]) / CROP[2], (v - CROP[1]) / CROP[3]];
    }
    // Avbildar en rektangel (w × h) på fyra hörn: uppe vänster, uppe höger, nere höger, nere vänster
    function quadMatrix(w, h, q) {
      const [x0, y0] = q[0], [x1, y1] = q[1], [x2, y2] = q[2], [x3, y3] = q[3];
      const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3;
      const dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
      const det = dx1 * dy2 - dx2 * dy1;
      const g = (sx * dy2 - dx2 * sy) / det, k = (dx1 * sy - sx * dy1) / det;
      const m = [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w,
                 (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h,
                 0, 0, 1, 0, x0, y0, 0, 1];
      return 'matrix3d(' + m.map(n => +n.toFixed(7)).join(',') + ')';
    }
    function place() {
      const W = turnView.clientWidth, H = turnView.clientHeight, a = -deg * Math.PI / 180;
      if (!W) return;
      marks.forEach(z => {
        const m = MARKS[z.dataset.mark];
        const q3 = m.q.map(p => rot(p, a)), n = rot(m.n, a);
        const c = [0, 1, 2].map(i => (q3[0][i] + q3[2][i]) / 2);
        const v = [CAM[0] - c[0], CAM[1] - c[1], CAM[2] - c[2]];
        const facing = (n[0] * v[0] + n[1] * v[1] + n[2] * v[2]) / Math.hypot(v[0], v[1], v[2]);
        const away = facing < 0.3;   // märket är vänt bort från betraktaren
        z.classList.toggle('is-away', away);
        if (away) return;
        z.style.opacity = Math.min(1, (facing - 0.3) / 0.15 + 0.15).toFixed(2);   // tonas in när det vrids fram
        z.style.transform = quadMatrix(z.offsetWidth, z.offsetHeight, q3.map(p => { const r = project(p); return [r[0] * W, r[1] * H]; }));
      });
    }

    function set(d) {
      deg = Math.max(-MAX, Math.min(MAX, Math.round(d / STEP) * STEP));
      slider.value = deg;
      draw();
      place();
    }
    function stop() { clearInterval(timer); timer = 0; }
    function turnTo(target) {
      stop();
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { set(target); return; }
      timer = setInterval(() => {
        if (deg === target) { stop(); return; }
        set(deg + Math.sign(target - deg) * STEP);
      }, 26);
    }
    // Vrid så att platsen syns (när man väljer den i listan)
    function focus(pos) {
      const side = deg < 0 ? -1 : 1;
      if (pos === 'pos_Sida' && Math.abs(deg) < 60) turnTo(side * 75);
      else if (pos === 'pos_Panna' && Math.abs(deg) > 40) turnTo(side * 20);
    }
    function sync(view) {
      const on = view === 'hjalm';
      control.hidden = !on;
      stage.classList.toggle('is-turn', on);
      if (!on) { stop(); return; }
      load();
      draw();
      place();
    }

    slider.addEventListener('input', () => { stop(); set(+slider.value); });

    // Dra i hjälmen för att vrida den
    let drag = null, moved = false;
    turnView.addEventListener('pointerdown', e => {
      if (e.button) return;
      drag = { x: e.clientX, deg };
      moved = false;
    });
    window.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) < 8) return;
      moved = true;
      stop();
      turnView.classList.add('is-dragging');
      set(drag.deg - dx / turnView.clientWidth * 190);
    });
    const end = () => { drag = null; turnView.classList.remove('is-dragging'); };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    // Ett drag ska inte räknas som ett klick på en plats
    turnView.addEventListener('click', e => {
      if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; }
    }, true);

    return { sync, place, focus };
  })();

  /* ---- Läge: vilket plagg som visas och vilken plats som är vald ---- */
  const narrow = window.matchMedia('(max-width: 520px)');
  const state = { view: views[0].dataset.view, selected: null, preview: null };

  function render() {
    const active = state.preview || state.selected;
    const view = state.preview ? spots[state.preview].view : state.view;

    tabs.forEach(t => {
      const on = t.dataset.view === view;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    views.forEach(v => {
      const show = v.dataset.view === view;
      if (show && v.hidden) { v.hidden = false; fit(v); }
      else if (!show) v.hidden = true;
    });
    if (turn) turn.sync(view);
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
    if (state.selected) state.view = spots[pos].view;
    render();
    if (turn && fromList && state.selected) turn.focus(pos);
    // På mobil ligger listan under bilden: visa bilden när man väljer i listan
    if (fromList && viewer) {
      const r = viewer.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight + 40) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        viewer.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
    }
  }
  function preview(pos) { state.preview = pos; render(); }

  /* ---- Händelser ---- */
  const canHover = window.matchMedia('(hover: hover)').matches;
  narrow.addEventListener('change', render);

  tabs.forEach(t => t.addEventListener('click', () => {
    state.view = t.dataset.view;
    state.preview = null;
    if (state.selected && spots[state.selected].view !== state.view) state.selected = null;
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
      r.addEventListener('mouseenter', () => { preview(r.dataset.pos); if (turn) turn.focus(r.dataset.pos); });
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
  const refit = () => { views.forEach(v => { if (!v.hidden) fit(v); }); if (turn) turn.place(); };
  if ('ResizeObserver' in window) new ResizeObserver(refit).observe(root.querySelector('.kit-stage'));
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
