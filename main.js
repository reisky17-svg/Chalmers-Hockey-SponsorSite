/* ============================================================
   DATA — paket och priser (prislista 26/27, maj 2026)
   Status (free/taken) styr både tröjkartan och kalkylatorn.
   ============================================================ */
const PACKAGES = {
  pos_A: { id:'pos_A', cat:'troja', letter:'A', name:'Byxor fram', place:'Framsidan av låren', desc:'Tydlig placering framsidan av låren. Stark visuell närvaro vid spel och i media.', price:15000, status:'taken', takenBy:'Löfbergs', until:'2027' },
  pos_B: { id:'pos_B', cat:'troja', letter:'B', name:'Byxor bak', place:'Baksidan av låren', desc:'Baksidan av låren. Fångar blickar vid rörelse och spelvändningar.', price:10000, status:'free' },
  pos_C: { id:'pos_C', cat:'troja', letter:'C', name:'Mage', place:'Lågt på tröjans framsida, mitt på magen', desc:'Mitt på magen, längs hemmen. Mycket synlig i närbilder och intervjuer.', price:10000, status:'free' },
  pos_D: { id:'pos_D', cat:'troja', letter:'D', name:'Rygg', place:'Mellan skulderbladen, ovanför numret', desc:'Mellan skulderbladen, ovanför nummer. Premium-läge bakifrån vid målfiranden.', price:15000, status:'taken', takenBy:'Sano Marin', until:'2027' },
  pos_E: { id:'pos_E', cat:'troja', letter:'E', name:'Bröst sida', place:'På båda sidor av bröstet', desc:'På båda sidor av bröstet. Ger bra exponering i närbilder och intervjuer.', price:10000, status:'taken', takenBy:'Joluca', until:'2027' },
  pos_F: { id:'pos_F', cat:'troja', letter:'F', name:'Bröst', place:'Högt på bröstet, över klubbmärket', desc:'Den mest synliga ytan på tröjan — högt upp på bröstet, över klubbloggan.', price:15000, status:'taken', takenBy:'Sejfa', until:'våren 2028' },
  pos_X: { id:'pos_X', cat:'troja', letter:'X', name:'Axlar', place:'Ovanpå båda axlarna', desc:'Båda axlar framifrån. Lågpris-alternativ med god exponering.', price:8000, status:'free' },
  pos_H: { id:'pos_H', cat:'troja', letter:'H', name:'Armar', place:'Högt på båda ärmarna', desc:'Högt på ärmen. Synlig i rörelse, sekundär plats till låg kostnad.', price:8000, status:'free' },
  pos_Panna: { id:'pos_Panna', cat:'hjalm', letter:'I', name:'Hjälm panna', place:'Mitt på hjälmens panna', desc:'Placering mitt på hjälmens panna. Mycket synlig i närbilder, lagfoton och videointervjuer.', price:10000, status:'taken', takenBy:'SUHL', until:'våren 2027' },
  pos_Sida: { id:'pos_Sida', cat:'hjalm', letter:'J', name:'Hjälm sida', place:'På hjälmens båda sidor', desc:'Placering på hjälmens sida. Syns bra från profilen vid spel och i rinken.', price:8000, status:'taken', takenBy:'Horda Stans AB', until:'våren 2027' },
  bas: { id:'bas', cat:'annat', name:'Baspaket', desc:'Er logga på våra matchposters (digitala och tryckta, uppsatta på campus) och synlighet i våra digitala kanaler.', price:5000, status:'free' },
  traning: { id:'traning', cat:'annat', name:'Träningströja', desc:'Logga stort på magen. Tröjorna används på varje träning och vid uppvärmning inför SUHL-matcher. Ni betalar en gång och syns i tre säsonger.', price:20000, status:'free' },
  fysisk: { id:'fysisk', cat:'annat', name:'Fysisk på match', desc:'Eget område på en hemmamatch för till exempel produktvisning, smakprov eller tävlingar. Pris per match.', price:3000, status:'free' },
  digital: { id:'digital', cat:'annat', name:'Digitalt inlägg', desc:'Ett sponsrat inlägg på Instagram eller TikTok. Innehållet tar vi fram tillsammans med er.', price:2500, status:'free' },
};

/* Kalkylatorn ligger i calculator.js och läser PACKAGES ovan. */

/* ============================================================
   HOTSPOTS + TOOLTIP + MODAL
   ============================================================ */
const tooltip = document.getElementById('zone-tooltip');
function showTooltip(e, pos){
  const p = PACKAGES[pos]; if (!p) return;
  const statusClass = p.status === 'free' ? 'free' : 'taken';
  const statusText = p.status === 'free' ? 'Ledig 26/27' : `Bokad av ${p.takenBy} t.o.m. ${p.until}`;
  tooltip.innerHTML = `
    <div class="tt-title">${p.letter} — ${p.name}</div>
    <div class="tt-price">${p.price.toLocaleString('sv-SE')} kr / år</div>
    <div class="tt-status ${statusClass}">${statusText}</div>
    ${p.status === 'free' ? '<div class="tt-hint">Klicka för detaljer</div>' : ''}
  `;
  tooltip.classList.add('show');
  positionTooltip(e);
}
function positionTooltip(e){
  const rect = tooltip.getBoundingClientRect();
  let x = e.clientX + 16, y = e.clientY + 16;
  if (x + rect.width > window.innerWidth - 10) x = e.clientX - rect.width - 16;
  if (y + rect.height > window.innerHeight - 10) y = e.clientY - rect.height - 16;
  tooltip.style.left = x + 'px';
  tooltip.style.top = y + 'px';
}
function hideTooltip(){ tooltip.classList.remove('show'); }

// Defer hotspot/zone binding until jersey section scrolls into view
(function(){
  function bindHotspots() {
    document.querySelectorAll('.hotspot, .zone').forEach(hot => {
      hot.addEventListener('mouseenter', e => showTooltip(e, hot.dataset.pos));
      hot.addEventListener('mousemove', positionTooltip);
      hot.addEventListener('mouseleave', hideTooltip);
      hot.addEventListener('click', () => openModalForPosition(hot.dataset.pos));
      hot.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModalForPosition(hot.dataset.pos);
        }
      });
    });
  }
  const jerseyEl = document.querySelector('#paket');
  if (!jerseyEl) { bindHotspots(); return; }
  const obs = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) { bindHotspots(); obs.disconnect(); }
  }, { rootMargin: '200px' });
  obs.observe(jerseyEl);
})();

// Front/Back toggle för matchtröjan — neutered; refinements.js owns this now
const jerseyToggle = null;

const modalBackdrop = document.getElementById('modal-backdrop');
const modalContent = document.getElementById('modal-content');
function openModalForPosition(posId){
  const p = PACKAGES[posId]; if (!p) return;
  hideTooltip();
  if (p.status === 'free') {
    openContactModal('zone', posId);
    return;
  } else {
    modalContent.innerHTML = `
      <div class="modal-eyebrow">Bokad position</div>
      <h3>${p.letter} — ${p.name}</h3>
      <div class="modal-price">${p.price.toLocaleString('sv-SE')} kr / år</div>
      <div class="modal-taken-info">
        Bokad av <strong>${p.takenBy}</strong> med kontrakt t.o.m. <strong>${p.until}</strong>.
      </div>
      <p class="modal-desc">${p.desc}</p>
      <div class="modal-actions">
        <a href="mailto:chalmershockey@gmail.com?subject=Väntelista%20för%20${encodeURIComponent(p.name)}" class="btn-primary">Sätt mig på väntelista</a>
        <button class="btn-ghost" onclick="closeModal()">Stäng</button>
      </div>`;
  }
  modalBackdrop.classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeModal(){
  modalBackdrop.classList.remove('show');
  document.body.style.overflow = '';
}
document.getElementById('modal-close').addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', e => { if (e.target === modalBackdrop) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && modalBackdrop.classList.contains('show')) closeModal(); });

/* ============================================================
   COUNTERS
   ============================================================ */
function animateCounter(el, target, formatSpec, suffix=''){
  const cssDuration = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--counter-duration')) || 2400;
  const start = performance.now();
  function tick(now){
    const t = Math.min((now-start)/cssDuration, 1);
    const eased = 1 - Math.pow(1-t, 3);
    const val = Math.round(target * eased);
    el.textContent = formatNumber(val, formatSpec) + suffix;
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
function formatNumber(val, spec){
  if (spec === 'abbrev') {
    if (val >= 1000000) return (val/1000000).toFixed(1).replace('.0','') + 'M';
    if (val >= 1000) return (val/1000).toFixed(0) + 'k';
    return val.toString();
  }
  return val.toLocaleString('sv-SE');
}
const counterObserver = new IntersectionObserver((entries)=>{
  entries.forEach(entry=>{
    if (entry.isIntersecting) {
      const metric = entry.target;
      const target = +metric.dataset.target;
      const fmt = metric.dataset.format || 'number';
      const suffix = metric.dataset.suffix || '';
      const counterEl = metric.querySelector('[data-counter]');
      if (counterEl && !counterEl.dataset.done) {
        animateCounter(counterEl, target, fmt, suffix);
        counterEl.dataset.done = '1';
      }
    }
  });
}, { threshold: 0.4 });
document.querySelectorAll('.metric').forEach(m=>counterObserver.observe(m));

const revealObs = new IntersectionObserver((entries)=>{
  entries.forEach(entry=>{
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
      revealObs.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el=>revealObs.observe(el));

/* ============================================================
   CONTACT FORM MODAL (CFM) — Web3Forms
   ============================================================ */

const CFM_ACCESS_KEY = 'ce667656-033f-4fc3-a3dd-daf27ca0cf8c';

function openContactModal(context, posId) {
  const backdrop = document.getElementById('cfm-backdrop');
  const body = document.getElementById('cfm-body');
  if (!backdrop || !body) return;

  let subjectLine = 'Sponsringsförfrågan – Chalmers Hockey 26/27';
  let messagePre = '';
  let contextLabel = '';

  if (context === 'calculator') {
    const sum = (typeof getCalcSummary === 'function') ? getCalcSummary() : null;
    if (sum && sum.lines.length) {
      const total = sum.total.toLocaleString('sv-SE');
      subjectLine = `Intresseanmälan sponsring – ${total} kr`;
      messagePre = 'Hej! Vi är intresserade av följande paket för säsongen 26/27:\n'
        + sum.lines.map(l => '- ' + l.label + ' (' + l.price.toLocaleString('sv-SE') + ' kr)').join('\n')
        + `\n\nTotalt: ${total} kr`
        + (sum.once ? ` första säsongen, varav ${sum.once.toLocaleString('sv-SE')} kr är en engångskostnad för träningströjan.\n` : ' per säsong.\n')
        + (sum.goalLabel ? `Mål: ${sum.goalLabel}.\n` : '')
        + (sum.budget ? `Budget: ${sum.budget.toLocaleString('sv-SE')} kr.\n` : '')
        + (sum.link ? `Länk till paketet: ${sum.link}\n` : '')
        + '\n';
      contextLabel = `Ert paket · ${total} kr`;
    }
  } else if (context === 'custom') {
    subjectLine = 'Skräddarsytt sponsringspaket – diskussion';
    messagePre = 'Hej! Vi är intresserade av att diskutera ett skräddarsytt sponsorupplägg utanför era standardpaket.\n\n';
    contextLabel = 'Skräddarsytt paket';
  } else if (context === 'zone' && posId) {
    const p = PACKAGES[posId];
    if (p) {
      subjectLine = `Förfrågan om ${p.name}`;
      messagePre = `Hej! Vi är intresserade av sponsorpositionen ${p.letter} — ${p.name} (${p.price.toLocaleString('sv-SE')} kr/år).\n\n`;
      contextLabel = `${p.letter} — ${p.name}`;
    }
  } else if (context === 'partner') {
    subjectLine = 'Partnerförfrågan – Chalmers Hockey 26/27';
    messagePre = 'Hej! Vi är intresserade av att bli partner med Chalmers Hockey inför säsongen 26/27.\n\n';
    contextLabel = 'Partnerskap';
  }

  const ZONE_IMAGES = { C: 'assets/zones/C.png', F: 'assets/zones/F.png', X: 'assets/zones/X.png', B: 'assets/zones/B.png', H: 'assets/zones/H.png' };
  const zoneLetter = (context === 'zone' && posId && PACKAGES[posId]) ? PACKAGES[posId].letter : null;
  const zoneImgSrc = zoneLetter && ZONE_IMAGES[zoneLetter] ? ZONE_IMAGES[zoneLetter] : null;
  const zoneImgHtml = zoneImgSrc ? `<img class="cfm-zone-image" src="${zoneImgSrc}" alt="Zon ${zoneLetter} på matchtröjan">` : '';

  body.innerHTML = `
    <div class="cfm-header">
      <div class="cfm-header-text">
        <div class="cfm-eyebrow">Kontakta oss</div>
        <h2 id="cfm-title" class="cfm-title">Kom igång med er sponsring</h2>
        ${contextLabel ? `<div class="cfm-context-badge">${contextLabel}</div>` : ''}
        ${(context === 'zone' && posId && PACKAGES[posId] && PACKAGES[posId].status === 'free' && typeof addZoneToCalc === 'function') ? `<button type="button" class="cfm-add-calc" onclick="closeContactModal(); addZoneToCalc('${posId}')">Lägg i kalkylatorn och bygg vidare →</button>` : ''}
      </div>
      ${zoneImgHtml}
    </div>
    <form class="cfm-form" id="cfm-form" novalidate>
      <input type="hidden" name="access_key" value="${CFM_ACCESS_KEY}">
      <input type="hidden" name="subject" value="${subjectLine}">
      <input type="hidden" name="from_name" value="Chalmers Hockey Sponsorsite">
      <input type="checkbox" name="botcheck" style="display:none" tabindex="-1" autocomplete="off">

      <div class="cfm-field">
        <label class="cfm-label" for="cfm-company">Företag <span class="cfm-required">*</span></label>
        <input class="cfm-input" id="cfm-company" name="company" type="text" placeholder="Ert företagsnamn" autocomplete="organization" required minlength="2">
        <div class="cfm-error" id="cfm-company-err" aria-live="polite"></div>
      </div>

      <div class="cfm-field">
        <label class="cfm-label" for="cfm-contact">Kontaktperson <span class="cfm-required">*</span></label>
        <input class="cfm-input" id="cfm-contact" name="name" type="text" placeholder="Ert namn" autocomplete="name" required minlength="2">
        <div class="cfm-error" id="cfm-contact-err" aria-live="polite"></div>
      </div>

      <div class="cfm-row">
        <div class="cfm-field">
          <label class="cfm-label" for="cfm-email">E-post <span class="cfm-required">*</span></label>
          <input class="cfm-input" id="cfm-email" name="email" type="email" placeholder="ert@foretag.se" autocomplete="email" required>
          <div class="cfm-error" id="cfm-email-err" aria-live="polite"></div>
        </div>
        <div class="cfm-field">
          <label class="cfm-label" for="cfm-phone">Telefon</label>
          <input class="cfm-input" id="cfm-phone" name="phone" type="tel" placeholder="+46 70 000 00 00" autocomplete="tel">
        </div>
      </div>

      <div class="cfm-field">
        <label class="cfm-label" for="cfm-message">Vad vill ni diskutera? <span class="cfm-required">*</span></label>
        <textarea class="cfm-input cfm-textarea" id="cfm-message" name="message" placeholder="Berätta kort om er verksamhet och vad ni letar efter…" required minlength="10">${messagePre}</textarea>
        <div class="cfm-error" id="cfm-message-err" aria-live="polite"></div>
      </div>

      <button class="btn-primary cfm-submit" id="cfm-submit" type="submit" disabled>
        <span class="cfm-submit-text">Skicka förfrågan</span>
        <span class="cfm-submit-spinner" aria-hidden="true"></span>
      </button>
      <div class="cfm-privacy">Vi svarar inom 2 arbetsdagar. Er information delas aldrig med tredje part.</div>
    </form>
  `;

  const form = document.getElementById('cfm-form');
  const submit = document.getElementById('cfm-submit');
  const fields = {
    company: {
      el: document.getElementById('cfm-company'),
      err: document.getElementById('cfm-company-err'),
      validate: v => v.trim().length >= 2 ? '' : 'Minst 2 tecken krävs'
    },
    contact: {
      el: document.getElementById('cfm-contact'),
      err: document.getElementById('cfm-contact-err'),
      validate: v => v.trim().length >= 2 ? '' : 'Minst 2 tecken krävs'
    },
    email: {
      el: document.getElementById('cfm-email'),
      err: document.getElementById('cfm-email-err'),
      validate: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Ange en giltig e-postadress'
    },
    message: {
      el: document.getElementById('cfm-message'),
      err: document.getElementById('cfm-message-err'),
      validate: v => v.trim().length >= 10 ? '' : 'Minst 10 tecken krävs'
    }
  };

  function validateField(key) {
    const f = fields[key];
    const msg = f.validate(f.el.value);
    f.err.textContent = msg;
    f.el.classList.toggle('cfm-input--error', !!msg && f.el.dataset.touched === 'true');
    return !msg;
  }

  function checkSubmit() {
    const allValid = Object.keys(fields).every(k => !fields[k].validate(fields[k].el.value));
    submit.disabled = !allValid;
  }

  Object.keys(fields).forEach(key => {
    const f = fields[key];
    f.el.addEventListener('input', () => { checkSubmit(); if (f.el.dataset.touched === 'true') validateField(key); });
    f.el.addEventListener('blur', () => { f.el.dataset.touched = 'true'; validateField(key); checkSubmit(); });
  });

  // Initial check — pre-filled message text may satisfy min-length
  checkSubmit();

  form.addEventListener('submit', async e => {
    e.preventDefault();
    Object.keys(fields).forEach(key => { fields[key].el.dataset.touched = 'true'; validateField(key); });
    if (!Object.keys(fields).every(k => !fields[k].validate(fields[k].el.value))) return;

    submit.disabled = true;
    submit.classList.add('cfm-submit--loading');

    const payload = {};
    new FormData(form).forEach((v, k) => { payload[k] = v; });

    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (json.success) {
        showCfmSuccess();
      } else {
        showCfmError();
      }
    } catch (_) {
      showCfmError();
    }
  });

  backdrop.setAttribute('aria-hidden', 'false');
  backdrop.classList.add('cfm-backdrop--show');
  document.body.style.overflow = 'hidden';
  setTimeout(() => { const el = document.getElementById('cfm-company'); if (el) el.focus(); }, 60);
}

function showCfmSuccess() {
  const body = document.getElementById('cfm-body');
  if (!body) return;
  body.innerHTML = `
    <div class="cfm-result cfm-result--success">
      <div class="cfm-result-icon" aria-hidden="true">✓</div>
      <h2 class="cfm-result-title">Tack för er förfrågan!</h2>
      <p class="cfm-result-text">Vi återkommer inom 2 arbetsdagar. Kolla gärna in oss på sociala medier under tiden.</p>
      <div class="cfm-social-links">
        <a href="https://www.instagram.com/chalmershockey/" target="_blank" rel="noopener" class="cfm-social-link">Instagram</a>
        <a href="https://www.tiktok.com/@chalmershockey" target="_blank" rel="noopener" class="cfm-social-link">TikTok</a>
      </div>
      <button class="btn-ghost cfm-close-result" onclick="closeContactModal()">Stäng</button>
    </div>
  `;
}

function showCfmError() {
  const submit = document.getElementById('cfm-submit');
  if (submit) { submit.disabled = false; submit.classList.remove('cfm-submit--loading'); }
  const form = document.getElementById('cfm-form');
  if (!form) return;
  let banner = document.getElementById('cfm-error-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'cfm-error-banner';
    banner.className = 'cfm-error-banner';
    form.appendChild(banner);
  }
  banner.innerHTML = 'Något gick fel. Prova igen eller <a href="mailto:chalmershockey@gmail.com?subject=Sponsringsförfrågan%2026%2F27" class="cfm-fallback-link">maila direkt</a>.';
}

function closeContactModal() {
  const backdrop = document.getElementById('cfm-backdrop');
  if (!backdrop) return;
  backdrop.setAttribute('aria-hidden', 'true');
  backdrop.classList.remove('cfm-backdrop--show');
  document.body.style.overflow = '';
}

(function setupCfm() {
  function bind() {
    const backdrop = document.getElementById('cfm-backdrop');
    const closeBtn = document.getElementById('cfm-close');
    if (backdrop) backdrop.addEventListener('click', e => { if (e.target === backdrop) closeContactModal(); });
    if (closeBtn) closeBtn.addEventListener('click', closeContactModal);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
})();

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const bd = document.getElementById('cfm-backdrop');
    if (bd && bd.classList.contains('cfm-backdrop--show')) closeContactModal();
  }
});