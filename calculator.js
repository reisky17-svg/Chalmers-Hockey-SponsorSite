/* ============================================================
   SPONSORKALKYLATOR 26/27
   Sponsorn bygger sitt paket själv. Priser och status kommer från
   PACKAGES i main.js, så kalkylatorn och tröjkartan visar alltid
   samma lediga platser.
   ============================================================ */

const CALC_CONFIG = {
  // Ingår Baspaketet alltid? (fråga till styrelsen, se PR)
  basRequired: true,
  // Max antal hemmamatcher med fysisk närvaro. [PLATSHÅLLARE: antal hemmamatcher 26/27]
  maxMatches: 8,
  maxPosts: 10,
  // Visningar per inlägg. Median per TikTok-video, inte en garanti.
  reach: {
    show: true,
    medianViewsPerPost: 9408,
    source: 'Median per TikTok-video, 56 videor publicerade juni 2025 – 20 maj 2026 (visningar räknade 21 maj 2026). Instagram ingår inte.'
  }
};

/* Startförslag per mål. FÖRSLAG från kalkylatorn, inte bestämda paket. */
const CALC_PRESETS = {
  rekrytera: { zones: [], traning: false, matches: 1, posts: 2 },
  varumarke: { zones: ['cheapest'], traning: false, matches: 0, posts: 2 },
  lokalt:    { zones: [], traning: false, matches: 2, posts: 2 },
  eget:      { zones: [], traning: false, matches: 0, posts: 0 },
};

const calcState = {
  goal: null,
  bas: true,
  zones: new Set(),
  traning: false,
  matches: 0,
  posts: 0,
  budget: null,
};

const sek = n => n.toLocaleString('sv-SE') + ' kr';
const freeZones = () => Object.values(PACKAGES)
  .filter(p => (p.cat === 'troja' || p.cat === 'hjalm') && p.status === 'free')
  .sort((a, b) => a.price - b.price || a.letter.localeCompare(b.letter));
const takenZones = () => Object.values(PACKAGES)
  .filter(p => (p.cat === 'troja' || p.cat === 'hjalm') && p.status !== 'free');

/* ---------- Beräkning ---------- */
function calcLines(){
  const lines = [];
  if (calcState.bas || CALC_CONFIG.basRequired) {
    lines.push({ key: 'bas', label: PACKAGES.bas.name, price: PACKAGES.bas.price });
  }
  freeZones().forEach(z => {
    if (calcState.zones.has(z.id)) lines.push({ key: z.id, label: `Zon ${z.letter} · ${z.name}`, price: z.price });
  });
  if (calcState.traning) lines.push({ key: 'traning', label: PACKAGES.traning.name, price: PACKAGES.traning.price });
  if (calcState.matches > 0) {
    lines.push({ key: 'fysisk', label: `${PACKAGES.fysisk.name} × ${calcState.matches}`, price: PACKAGES.fysisk.price * calcState.matches });
  }
  if (calcState.posts > 0) {
    lines.push({ key: 'digital', label: `${calcState.posts === 1 ? 'Digitalt inlägg' : 'Digitala inlägg'} × ${calcState.posts}`, price: PACKAGES.digital.price * calcState.posts });
  }
  return lines;
}

function getCalcSummary(){
  const lines = calcLines();
  const total = lines.reduce((s, l) => s + l.price, 0);
  return { lines, total };
}
window.getCalcSummary = getCalcSummary;

/* ---------- Rendering: val ---------- */
function stepper(key, value, max, unitPrice, unitLabel){
  return `
    <div class="calc-stepper" data-key="${key}">
      <button type="button" class="cs-btn" data-delta="-1" aria-label="Färre" ${value <= 0 ? 'disabled' : ''}>−</button>
      <span class="cs-value tnum" aria-live="polite">${value}</span>
      <button type="button" class="cs-btn" data-delta="1" aria-label="Fler" ${value >= max ? 'disabled' : ''}>+</button>
      <span class="cs-unit">${sek(unitPrice)} / ${unitLabel}</span>
    </div>`;
}

function renderOptions(){
  const el = document.getElementById('calc-options');
  if (!el) return;
  const zones = freeZones();
  const taken = takenZones();

  const basLocked = CALC_CONFIG.basRequired;
  el.innerHTML = `
    <div class="calc-group">
      <div class="cg-title">Grund</div>
      <label class="calc-option ${basLocked ? 'is-locked' : ''}">
        <input type="checkbox" data-opt="bas" ${calcState.bas || basLocked ? 'checked' : ''} ${basLocked ? 'disabled' : ''}>
        <span class="co-main"><span class="co-name">${PACKAGES.bas.name}${basLocked ? ' <span class="co-tag">ingår alltid</span>' : ''}</span><span class="co-desc">${PACKAGES.bas.desc}</span></span>
        <span class="co-price tnum">${sek(PACKAGES.bas.price)}</span>
      </label>
    </div>

    <div class="calc-group">
      <div class="cg-title">Logga på matchstället <a href="#paket" class="cg-link">Se zonerna på tröjan</a></div>
      ${zones.length ? zones.map(z => `
        <label class="calc-option">
          <input type="checkbox" data-zone="${z.id}" ${calcState.zones.has(z.id) ? 'checked' : ''}>
          <span class="co-main"><span class="co-name"><span class="co-letter">${z.letter}</span>${z.name}</span><span class="co-desc">${z.desc}</span></span>
          <span class="co-price tnum">${sek(z.price)}</span>
        </label>`).join('') : '<p class="cg-empty">Alla platser på matchstället är bokade just nu. Hör av er så sätter vi er på väntelistan.</p>'}
      ${taken.length ? `<p class="cg-taken">Bokade 26/27: ${taken.map(z => `${z.letter} ${z.name.toLowerCase()}`).join(', ')}.</p>` : ''}
    </div>

    <div class="calc-group">
      <div class="cg-title">Mer synlighet</div>
      <label class="calc-option">
        <input type="checkbox" data-opt="traning" ${calcState.traning ? 'checked' : ''}>
        <span class="co-main"><span class="co-name">${PACKAGES.traning.name}</span><span class="co-desc">${PACKAGES.traning.desc}</span></span>
        <span class="co-price tnum">${sek(PACKAGES.traning.price)}</span>
      </label>
      <div class="calc-option calc-option--qty">
        <span class="co-main"><span class="co-name">${PACKAGES.fysisk.name}</span><span class="co-desc">${PACKAGES.fysisk.desc}</span></span>
        ${stepper('matches', calcState.matches, CALC_CONFIG.maxMatches, PACKAGES.fysisk.price, 'match')}
      </div>
      <div class="calc-option calc-option--qty">
        <span class="co-main"><span class="co-name">${PACKAGES.digital.name}</span><span class="co-desc">${PACKAGES.digital.desc}</span></span>
        ${stepper('posts', calcState.posts, CALC_CONFIG.maxPosts, PACKAGES.digital.price, 'inlägg')}
      </div>
    </div>`;
}

/* ---------- Rendering: resultat ---------- */
function renderSummary(){
  const el = document.getElementById('calc-result');
  if (!el) return;
  const { lines, total } = getCalcSummary();

  const reachHtml = (CALC_CONFIG.reach.show && calcState.posts > 0) ? `
    <div class="calc-reach">
      <div class="cr-num tnum">ca ${(CALC_CONFIG.reach.medianViewsPerPost * calcState.posts).toLocaleString('sv-SE')}</div>
      <div class="cr-label">förväntade visningar på TikTok för ${calcState.posts === 1 ? 'ert inlägg' : `era ${calcState.posts} inlägg`}</div>
      <div class="cr-source">${CALC_CONFIG.reach.source} Ett enskilt inlägg kan gå både bättre och sämre.</div>
    </div>` : '';

  el.innerHTML = `
    <div class="result-header">
      <h3>Ert paket</h3>
      <div class="result-price">
        <div class="amount tnum">${total.toLocaleString('sv-SE')}</div>
        <div class="per">kr / år</div>
      </div>
    </div>
    <ul class="result-items">
      ${lines.map(l => `<li><div class="name"><strong>${l.label}</strong></div><div class="price tnum">${sek(l.price)}</div></li>`).join('')}
    </ul>
    ${reachHtml}
    <p class="calc-note">Priserna gäller säsongen 26/27. Paketet är en förfrågan, vi bekräftar innehåll och tillgänglighet när vi hörs.</p>
    <button type="button" class="btn-primary calc-cta" onclick="openContactModal('calculator')">Skicka förfrågan med det här paketet →</button>
  `;

  const mob = document.getElementById('cmb-amount');
  if (mob) mob.textContent = sek(total);
  renderBudget(total);
}

function renderBudget(total){
  const el = document.getElementById('calc-budget-status');
  if (!el) return;
  const b = calcState.budget;
  if (!b) { el.textContent = ''; el.className = 'calc-budget-status'; return; }
  const diff = b - total;
  if (diff >= 0) {
    el.textContent = diff === 0 ? 'Paketet landar exakt på er budget.' : `Paketet ryms i budgeten. ${sek(diff)} kvar.`;
    el.className = 'calc-budget-status is-ok';
  } else {
    el.textContent = `Paketet är ${sek(-diff)} över budget. Ta bort något, eller hör av er så hittar vi en lösning.`;
    el.className = 'calc-budget-status is-over';
  }
}

function renderCalc(){ renderOptions(); renderSummary(); }

/* ---------- Interaktion ---------- */
function applyPreset(goal){
  const p = CALC_PRESETS[goal];
  if (!p) return;
  calcState.goal = goal;
  calcState.zones = new Set();
  p.zones.forEach(z => {
    if (z === 'cheapest') { const c = freeZones()[0]; if (c) calcState.zones.add(c.id); }
    else if (PACKAGES[z] && PACKAGES[z].status === 'free') calcState.zones.add(z);
  });
  calcState.traning = p.traning;
  calcState.matches = Math.min(p.matches, CALC_CONFIG.maxMatches);
  calcState.posts = Math.min(p.posts, CALC_CONFIG.maxPosts);
  document.querySelectorAll('#calc-goals .chip').forEach(c => {
    const on = c.dataset.goal === goal;
    c.classList.toggle('active', on);
    c.setAttribute('aria-checked', on ? 'true' : 'false');
  });
  if (goal === 'eget') {
    const cp = document.getElementById('custom-package');
    if (cp) { cp.classList.remove('highlight-pulse'); void cp.offsetWidth; cp.classList.add('highlight-pulse'); }
  }
  renderCalc();
}

/* Lägg till en zon från tröjkartan och scrolla till kalkylatorn. */
function addZoneToCalc(posId){
  const p = PACKAGES[posId];
  if (!p || p.status !== 'free') return;
  calcState.zones.add(posId);
  renderCalc();
  const calc = document.getElementById('calc');
  if (calc) calc.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
window.addZoneToCalc = addZoneToCalc;

(function initCalc(){
  const form = document.getElementById('calc-form');
  if (!form) return;

  document.getElementById('calc-goals').addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (chip) applyPreset(chip.dataset.goal);
  });

  form.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.zone) {
      t.checked ? calcState.zones.add(t.dataset.zone) : calcState.zones.delete(t.dataset.zone);
    } else if (t.dataset.opt === 'traning') {
      calcState.traning = t.checked;
    } else if (t.dataset.opt === 'bas') {
      calcState.bas = t.checked;
    } else return;
    renderSummary();
  });

  form.addEventListener('click', e => {
    const btn = e.target.closest('.cs-btn');
    if (!btn) return;
    const key = btn.closest('.calc-stepper').dataset.key;
    const max = key === 'matches' ? CALC_CONFIG.maxMatches : CALC_CONFIG.maxPosts;
    calcState[key] = Math.max(0, Math.min(max, calcState[key] + (+btn.dataset.delta)));
    renderCalc();
    const again = document.querySelector(`.calc-stepper[data-key="${key}"] .cs-btn[data-delta="${btn.dataset.delta}"]`);
    if (again && !again.disabled) again.focus();
  });

  document.getElementById('calc-budget').addEventListener('input', e => {
    const v = parseInt(String(e.target.value).replace(/\s/g, ''), 10);
    calcState.budget = Number.isFinite(v) && v > 0 ? v : null;
    renderBudget(getCalcSummary().total);
  });

  // Mobil: visa summeringsraden bara när formuläret syns men inte resultatet.
  const bar = document.getElementById('calc-mobilebar');
  const result = document.getElementById('calc-result');
  if (bar && result && 'IntersectionObserver' in window) {
    let formIn = false, resultIn = false;
    const update = () => {
      const show = formIn && !resultIn;
      bar.classList.toggle('show', show);
      bar.setAttribute('aria-hidden', show ? 'false' : 'true');
    };
    new IntersectionObserver(es => { formIn = es[0].isIntersecting; update(); }).observe(form);
    new IntersectionObserver(es => { resultIn = es[0].isIntersecting; update(); }).observe(result);
  }

  applyPreset('rekrytera');
})();
