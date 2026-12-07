/* ============================================================
   SPONSORKALKYLATOR 26/27
   Sponsorn bygger sitt paket själv. Priser och status kommer från
   PACKAGES i main.js, så kalkylatorn och tröjkartan visar alltid
   samma lediga platser. Platserna visas med namn, inte bokstäver.
   ============================================================ */

const CALC_CONFIG = {
  // Baspaketet ingår i alla sponsringsmodeller (sponsorbroschyren).
  basRequired: true,
  // Max antal matcher med fysisk närvaro = antal hemmamatcher per säsong.
  maxMatches: 4,
  maxPosts: 10,
  // Träningströjan betalas en gång och gäller tre säsonger (Elliot, dec 2026).
  traningSeasons: 3
};

/* Startförslag per mål. FÖRSLAG från kalkylatorn, inte bestämda paket. */
const CALC_PRESETS = {
  rekrytera: { label: 'Rekrytera studenter', hint: 'Förslag: träffa studenterna på en hemmamatch och syns i våra kanaler med två inlägg.', zones: [], traning: false, matches: 1, posts: 2 },
  varumarke: { label: 'Bli kända på campus', hint: 'Förslag: logga på matchstället hela säsongen och två inlägg i våra kanaler.', zones: ['cheapest'], traning: false, matches: 0, posts: 2 },
  lokalt:    { label: 'Sälja lokalt', hint: 'Förslag: möt publiken på två hemmamatcher och nå våra följare med två inlägg.', zones: [], traning: false, matches: 2, posts: 2 },
  eget:      { label: 'Bygga själva', hint: 'Ni börjar med baspaketet och lägger till det ni vill ha.', zones: [], traning: false, matches: 0, posts: 0 },
};

const calcState = {
  goal: null,
  zones: new Set(),
  traning: false,
  matches: 0,
  posts: 0,
  budget: null,
};

const sek = n => n.toLocaleString('sv-SE') + ' kr';
const isZone = p => p.cat === 'troja' || p.cat === 'hjalm';
const freeZones = () => Object.values(PACKAGES)
  .filter(p => isZone(p) && p.status === 'free')
  .sort((a, b) => a.price - b.price || a.name.localeCompare(b.name, 'sv'));
const takenZones = () => Object.values(PACKAGES).filter(p => isZone(p) && p.status !== 'free');
// Platserna har inga bokstäver utåt. Nyckeln (H, X, Panna …) används bara i länkar och för bildfilen.
const zoneKey = z => z.id.replace(/^pos_/, '');
const zoneLabel = z => /^(Byxor|Hjälm)/.test(z.name) ? z.name : `Tröja · ${z.name}`;

/* ---------- Beräkning ---------- */
function calcLines(){
  const lines = [{ key: 'bas', label: PACKAGES.bas.name, price: PACKAGES.bas.price, locked: CALC_CONFIG.basRequired }];
  freeZones().forEach(z => {
    if (calcState.zones.has(z.id)) lines.push({ key: z.id, label: zoneLabel(z), price: z.price });
  });
  if (calcState.traning) lines.push({ key: 'traning', label: `${PACKAGES.traning.name} · engångskostnad`, price: PACKAGES.traning.price, once: true });
  if (calcState.matches > 0) {
    lines.push({ key: 'matches', label: `${PACKAGES.fysisk.name} × ${calcState.matches}`, price: PACKAGES.fysisk.price * calcState.matches });
  }
  if (calcState.posts > 0) {
    lines.push({ key: 'posts', label: `${calcState.posts === 1 ? 'Digitalt inlägg' : 'Digitala inlägg'} × ${calcState.posts}`, price: PACKAGES.digital.price * calcState.posts });
  }
  return lines;
}

/* Länk som öppnar sidan med samma paket förvalt. */
function calcLink(){
  const q = new URLSearchParams();
  const keys = freeZones().filter(z => calcState.zones.has(z.id)).map(zoneKey);
  if (keys.length) q.set('plats', keys.join(','));
  if (calcState.traning) q.set('troja', '1');
  q.set('matcher', String(calcState.matches));
  q.set('inlagg', String(calcState.posts));
  if (calcState.budget) q.set('budget', String(calcState.budget));
  if (calcState.goal) q.set('mal', calcState.goal);
  return `${location.origin}${location.pathname}?${q.toString().replace(/%2C/g, ',')}#calc`;
}

function getCalcSummary(){
  const lines = calcLines();
  const total = lines.reduce((s, l) => s + l.price, 0);
  const preset = CALC_PRESETS[calcState.goal];
  const once = lines.filter(l => l.once).reduce((s, l) => s + l.price, 0);
  return { lines, total, once, perSeason: total - once, budget: calcState.budget, goalLabel: preset ? preset.label : '', link: calcLink() };
}
window.getCalcSummary = getCalcSummary;

/* ---------- Rendering: val ---------- */
function stepper(key, value, max, unitPrice, unitLabel, name){
  return `
    <div class="calc-stepper" data-key="${key}">
      <button type="button" class="cs-btn" data-delta="-1" aria-label="Färre ${name}" ${value <= 0 ? 'disabled' : ''}>−</button>
      <span class="cs-value tnum">${value}</span>
      <button type="button" class="cs-btn" data-delta="1" aria-label="Fler ${name}" ${value >= max ? 'disabled' : ''}>+</button>
      <span class="cs-unit">${sek(unitPrice)} / ${unitLabel}${value >= max ? ' · max' : ''}</span>
    </div>`;
}

function renderOptions(){
  const el = document.getElementById('calc-options');
  if (!el) return;
  const zones = freeZones();
  const taken = takenZones();
  const { total } = getCalcSummary();
  const left = calcState.budget ? calcState.budget - total : null;
  // Val som inte ryms i den budget sponsorn angett markeras, men går fortfarande att välja.
  const noFit = (price, selected) => left !== null && !selected && price > left;
  const fitTag = on => on ? '<small class="co-over">över budget</small>' : '';
  const basLocked = CALC_CONFIG.basRequired;

  el.innerHTML = `
    <div class="calc-group">
      <div class="cg-title">Grund</div>
      <div class="calc-option is-on is-locked">
        <span class="co-check" aria-hidden="true">✓</span>
        <span class="co-main"><span class="co-name">${PACKAGES.bas.name}${basLocked ? ' <span class="co-tag">ingår alltid</span>' : ''}</span><span class="co-desc">${PACKAGES.bas.desc}</span></span>
        <span class="co-price tnum">${sek(PACKAGES.bas.price)}</span>
      </div>
    </div>

    <div class="calc-group">
      <div class="cg-title">Logga på matchstället <a href="#paket" class="cg-link">Se platserna</a></div>
      ${zones.length ? zones.map(z => {
        const on = calcState.zones.has(z.id);
        const over = noFit(z.price, on);
        return `
        <label class="calc-option calc-option--zone ${on ? 'is-on' : ''} ${over ? 'is-over' : ''}">
          <input type="checkbox" data-zone="${z.id}" ${on ? 'checked' : ''}>
          <img class="co-thumb" src="assets/zones/${zoneKey(z)}.png" alt="" width="48" height="48" loading="lazy" decoding="async" onerror="this.remove()">
          <span class="co-main"><span class="co-name">${z.name}</span><span class="co-desc">${z.place || z.desc}</span></span>
          <span class="co-price tnum">${sek(z.price)}${fitTag(over)}</span>
        </label>`;
      }).join('') : '<p class="cg-empty">Alla platser på matchstället är bokade just nu. Hör av er så sätter vi er på väntelistan.</p>'}
      ${taken.length ? `<p class="cg-taken">Redan bokade: ${taken.map(z => z.name.toLowerCase()).join(', ')}.</p>` : ''}
    </div>

    <div class="calc-group">
      <div class="cg-title">Mer synlighet</div>
      <label class="calc-option ${calcState.traning ? 'is-on' : ''} ${noFit(PACKAGES.traning.price, calcState.traning) ? 'is-over' : ''}">
        <input type="checkbox" data-opt="traning" ${calcState.traning ? 'checked' : ''}>
        <span class="co-main"><span class="co-name">${PACKAGES.traning.name}</span><span class="co-desc">${PACKAGES.traning.desc}</span></span>
        <span class="co-price tnum">${sek(PACKAGES.traning.price)}<small class="co-once">en gång</small>${fitTag(noFit(PACKAGES.traning.price, calcState.traning))}</span>
      </label>
      <div class="calc-option calc-option--qty ${calcState.matches ? 'is-on' : ''}">
        <span class="co-main"><span class="co-name">${PACKAGES.fysisk.name}</span><span class="co-desc">${PACKAGES.fysisk.desc}</span></span>
        ${stepper('matches', calcState.matches, CALC_CONFIG.maxMatches, PACKAGES.fysisk.price, 'match', 'matcher')}
      </div>
      <div class="calc-option calc-option--qty ${calcState.posts ? 'is-on' : ''}">
        <span class="co-main"><span class="co-name">${PACKAGES.digital.name}</span><span class="co-desc">${PACKAGES.digital.desc}</span></span>
        ${stepper('posts', calcState.posts, CALC_CONFIG.maxPosts, PACKAGES.digital.price, 'inlägg', 'inlägg')}
      </div>
    </div>`;
}

/* ---------- Rendering: resultat ---------- */
function renderSummary(){
  const el = document.getElementById('calc-result');
  if (!el) return;
  const { lines, total, once, perSeason } = getCalcSummary();

  el.innerHTML = `
    <div class="result-header">
      <h3>Ert paket</h3>
      <div class="result-price">
        <div class="amount tnum">${total.toLocaleString('sv-SE')}</div>
        <div class="per">${once ? 'kr första säsongen' : 'kr / säsong'}</div>
      </div>
    </div>
    <ul class="result-items">
      ${lines.map(l => `<li>
        <div class="name"><strong>${l.label}</strong></div>
        <div class="price tnum">${sek(l.price)}</div>
        ${l.locked ? '<span class="ri-spacer" aria-hidden="true"></span>' : `<button type="button" class="ri-remove" data-remove="${l.key}" aria-label="Ta bort ${l.label}">×</button>`}
      </li>`).join('')}
    </ul>
    ${once ? `<p class="calc-split">Träningströjan betalas en gång och gäller ${CALC_CONFIG.traningSeasons} säsonger. Resten av paketet kostar <strong class="tnum">${sek(perSeason)}</strong> per säsong.</p>` : ''}
    ${lines.length === 1 ? '<p class="calc-empty">Lägg till en plats på matchstället, matcher eller inlägg för att bygga vidare.</p>' : ''}
    <p class="calc-note">Priserna gäller säsongen 26/27. Platser på matchstället är exklusive tryckkostnad. Paketet är en förfrågan, vi bekräftar innehåll och tillgänglighet när vi hörs.</p>
    <button type="button" class="btn-primary calc-cta" onclick="openContactModal('calculator')">Skicka förfrågan med det här paketet →</button>
    <button type="button" class="calc-share" id="calc-share">Kopiera länk till paketet</button>
  `;

  const mob = document.getElementById('cmb-amount');
  if (mob) mob.textContent = sek(total);
  const live = document.getElementById('calc-live');
  if (live) live.textContent = `Paketet kostar nu ${sek(total)}.`;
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

/* Rita om allt, men behåll tangentbordsfokus där användaren var. */
function renderCalc(){
  const a = document.activeElement;
  let sel = null;
  if (a && a.closest && a.closest('#calc-options')) {
    if (a.dataset.zone) sel = `[data-zone="${a.dataset.zone}"]`;
    else if (a.dataset.opt) sel = `[data-opt="${a.dataset.opt}"]`;
    else if (a.classList.contains('cs-btn')) sel = `.calc-stepper[data-key="${a.closest('.calc-stepper').dataset.key}"] .cs-btn[data-delta="${a.dataset.delta}"]`;
  }
  renderOptions();
  renderSummary();
  if (sel) {
    let t = document.querySelector('#calc-options ' + sel);
    // Knappen kan ha blivit avstängd (0 eller max): flytta fokus till den andra.
    if (t && t.disabled) t = t.parentElement.querySelector('.cs-btn:not(:disabled)');
    if (t) t.focus({ preventScroll: true });
  }
}

/* ---------- Interaktion ---------- */
function setGoalUi(goal){
  document.querySelectorAll('#calc-goals .chip').forEach(c => {
    const on = c.dataset.goal === goal;
    c.classList.toggle('active', on);
    c.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const hint = document.getElementById('calc-goal-hint');
  if (hint) hint.textContent = CALC_PRESETS[goal] ? CALC_PRESETS[goal].hint + (goal === 'eget' ? '' : ' Justera fritt.') : '';
}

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
  setGoalUi(goal);
  renderCalc();
}

/* Läs ett paket från adressen (?plats=H,X&troja=1&matcher=2&inlagg=3&budget=15000&mal=rekrytera). */
function loadFromUrl(){
  const q = new URLSearchParams(location.search);
  if (!['plats', 'troja', 'matcher', 'inlagg', 'budget', 'mal'].some(k => q.has(k))) return false;
  const int = (k, max) => Math.max(0, Math.min(max, parseInt(q.get(k), 10) || 0));
  calcState.zones = new Set();
  (q.get('plats') || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean).forEach(key => {
    const z = freeZones().find(f => zoneKey(f).toLowerCase() === key);
    if (z) calcState.zones.add(z.id);
  });
  calcState.traning = q.get('troja') === '1';
  calcState.matches = int('matcher', CALC_CONFIG.maxMatches);
  calcState.posts = int('inlagg', CALC_CONFIG.maxPosts);
  calcState.budget = int('budget', 10000000) || null;
  calcState.goal = CALC_PRESETS[q.get('mal')] ? q.get('mal') : null;
  const input = document.getElementById('calc-budget');
  if (input && calcState.budget) input.value = calcState.budget.toLocaleString('sv-SE');
  setGoalUi(calcState.goal);
  renderCalc();
  return true;
}

/* Lägg till en plats från matchställets bild och scrolla till kalkylatorn. */
function addZoneToCalc(posId){
  const p = PACKAGES[posId];
  if (!p || p.status !== 'free') return;
  calcState.zones.add(posId);
  renderCalc();
  const calc = document.getElementById('calc');
  if (calc) calc.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
window.addZoneToCalc = addZoneToCalc;

function copyCalcLink(btn){
  const link = calcLink();
  const done = ok => {
    btn.textContent = ok ? 'Länken är kopierad ✓' : link;
    setTimeout(() => { if (btn.isConnected && ok) btn.textContent = 'Kopiera länk till paketet'; }, 2500);
  };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(link).then(() => done(true), () => done(false));
  } else {
    const ta = document.createElement('textarea');
    ta.value = link; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    done(ok);
  }
}

(function initCalc(){
  const form = document.getElementById('calc-form');
  const result = document.getElementById('calc-result');
  if (!form || !result) return;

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
    } else return;
    renderCalc();
  });

  form.addEventListener('click', e => {
    const btn = e.target.closest('.cs-btn');
    if (!btn) return;
    const key = btn.closest('.calc-stepper').dataset.key;
    const max = key === 'matches' ? CALC_CONFIG.maxMatches : CALC_CONFIG.maxPosts;
    calcState[key] = Math.max(0, Math.min(max, calcState[key] + (+btn.dataset.delta)));
    renderCalc();
  });

  result.addEventListener('click', e => {
    const rm = e.target.closest('.ri-remove');
    if (rm) {
      const k = rm.dataset.remove;
      if (k === 'traning') calcState.traning = false;
      else if (k === 'matches' || k === 'posts') calcState[k] = 0;
      else calcState.zones.delete(k);
      renderCalc();
      const next = result.querySelector('.ri-remove') || result.querySelector('.calc-cta');
      if (next) next.focus({ preventScroll: true });
      return;
    }
    const share = e.target.closest('#calc-share');
    if (share) copyCalcLink(share);
  });

  const budget = document.getElementById('calc-budget');
  budget.addEventListener('input', e => {
    const v = parseInt(String(e.target.value).replace(/\D/g, ''), 10);
    calcState.budget = Number.isFinite(v) && v > 0 ? v : null;
    renderCalc();
  });
  budget.addEventListener('blur', () => {
    budget.value = calcState.budget ? calcState.budget.toLocaleString('sv-SE') : '';
  });

  // Mobil: visa summeringsraden bara när formuläret syns men inte resultatet.
  const bar = document.getElementById('calc-mobilebar');
  if (bar && 'IntersectionObserver' in window) {
    let formIn = false, resultIn = false;
    bar.inert = true;
    const update = () => {
      const show = formIn && !resultIn;
      bar.classList.toggle('show', show);
      bar.setAttribute('aria-hidden', show ? 'false' : 'true');
      bar.inert = !show;
    };
    new IntersectionObserver(es => { formIn = es[0].isIntersecting; update(); }).observe(form);
    new IntersectionObserver(es => { resultIn = es[0].isIntersecting; update(); }).observe(result);
  }

  if (!loadFromUrl()) applyPreset('rekrytera');
})();
