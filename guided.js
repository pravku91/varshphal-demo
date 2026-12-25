// The guided flow (form variant "guided" + preview variant "v3", entered from the "ask" landing page).
// One question a screen, easiest first; the moon sign is shown as soon as it can be known; then a preview that
// answers with the visitor's own question. Same APIs, events and saved profile as the other variants.
import { ICON, MONTHS, FIRST_YEAR, pad2, dobFrom, tobFrom, stepsProfile } from './flow.js';

export const G_STEPS = ['focus', 'follow', 'dob', 'tob', 'place', 'name'];

// Copy: each idea once, in as few words as keep it true.
const C = {
  hi: {
    focus: 'आप सबसे पहले किस बारे में जानना चाहते हैं?', skip: 'यह सवाल छोड़ें',
    ask: { marriage_timing: 'शादी', partner_feelings: 'प्रेम संबंध', married_life: 'वैवाहिक जीवन', career: 'नौकरी', money: 'पैसा', business: 'व्यापार', family: 'संतान और परिवार', health: 'स्वास्थ्य', studies: 'पढ़ाई और परीक्षा', abroad: 'विदेश जाना', peace: 'मन की शांति' },
    dob: 'आपकी जन्म तिथि क्या है?', tob: 'आपका जन्म किस समय हुआ था?', tobSub: 'जन्म प्रमाणपत्र में लिखा समय सबसे सही रहेगा।', noTob: 'मुझे जन्म का समय नहीं पता', noTobSub: 'कोई बात नहीं। हम दोपहर 12 बजे का समय मानकर गणना करेंगे, इसलिए आपके लग्न में फ़र्क आ सकता है।',
    place: 'आपका जन्म कहाँ हुआ था?', moon: 'आपकी चंद्र राशि', moonNote: 'भारत में जन्म मानकर',
    name: 'आपका पूरा नाम क्या है?', nameLabel: 'पूरा नाम', edit: 'बदलें', make: 'मेरी कुंडली बनाएँ', making: 'कुंडली बन रही है…', privacy: 'आपकी जानकारी सिर्फ़ आपकी रिपोर्ट बनाने के लिए है।',
    ready: (n) => `${n} जी, आपकी कुंडली तैयार है`,
    // With no good period, lead with the strongest month: every chart has one, and it is in the report.
    found: (g, c) => (g && c ? `2027 में इसके लिए ${g} अच्छे दौर हैं, और ${c} दौर में सावधानी ज़रूरी है` : g ? `2027 में इसके लिए ${g} अच्छे दौर हैं` : '2027 में इसके लिए एक महीना सबसे मज़बूत है'),
    foundSub: 'यह समय कब आएगा और क्यों, पूरी रिपोर्ट में पढ़ें।', open: 'पूरी रिपोर्ट में देखें', dasha: 'महादशा',
    do: 'करें', dont: 'ध्यान रखें', rest: 'बाकी 11 महीने', inside: 'रिपोर्ट के अंदर', insideNote: 'नमूना रिपोर्ट, काल्पनिक नाम',
    list: ['आपके अच्छे और सावधानी वाले दौर, तारीख के साथ', '12 महीनों का अलग-अलग फल', 'जीवन के 9 क्षेत्र, करियर से स्वास्थ्य तक', 'आपकी कुंडली के उपाय और मंत्र'],
    pay: 'पूरी रिपोर्ट पाएँ', price: 'आपकी 2027 रिपोर्ट', priceSub: (p) => `${p} पेज · हिंदी PDF · मिनटों में`, once: 'एक बार',
    assure: ['GST शामिल, कोई ऑटो-पे नहीं', 'तकनीकी कारण से रिपोर्ट न बने तो पूरा पैसा वापस', 'जन्म विवरण ग़लत डल गया? 7 दिन के अंदर बताएँ, रिपोर्ट बिना शुल्क दोबारा बनेगी'], policy: 'रिफ़ंड नीति', upi: 'UPI, कार्ड या नेट बैंकिंग',
    locked: 'पूरी रिपोर्ट में', back: 'पीछे', next: 'आगे बढ़ें', step: (n, of) => `${of} में से ${n}`,
  },
  en: {
    focus: 'What would you like to know about first?', skip: 'Skip this question',
    ask: { marriage_timing: 'Marriage', partner_feelings: 'Love life', married_life: 'Married life', career: 'Job and career', money: 'Money', business: 'Business', family: 'Children and family', health: 'Health', studies: 'Studies and exams', abroad: 'Going abroad', peace: 'Inner peace' },
    dob: 'What is your date of birth?', tob: 'What time were you born?', tobSub: 'The time on your birth certificate is best.', noTob: "I don't know my birth time", noTobSub: 'That is fine. We will calculate for 12 noon, so your lagna may differ.',
    place: 'Where were you born?', moon: 'Your moon sign', moonNote: 'For a birth in India',
    name: 'What is your full name?', nameLabel: 'Full name', edit: 'Change', make: 'Make my chart', making: 'Making your chart…', privacy: 'Your details are used only to make your report.',
    ready: (n) => `${n}, your chart is ready`,
    found: (g, c) => { const s = `${g} good period${g > 1 ? 's' : ''}`; return g && c ? `2027 has ${s} for this, and ${c} when you should be careful` : g ? `2027 has ${s} for this` : 'One month of 2027 is your strongest for this'; },
    foundSub: 'Your full report tells you when, and why.', open: 'See it in the full report', dasha: 'Main dasha',
    do: 'Do', dont: 'Take care', rest: 'The other 11 months', inside: 'Inside the report', insideNote: 'Sample report, fictional name',
    list: ['Your good and careful periods, with dates', 'A separate reading for all 12 months', '9 areas of life, from career to health', 'Remedies and mantras for your chart'],
    pay: 'Get my full report', price: 'Your 2027 report', priceSub: (p) => `${p} pages · English PDF · in minutes`, once: 'one-time',
    assure: ['GST included, no auto-pay', 'Full refund if a technical problem stops your report', 'Entered a wrong birth detail? Tell us within 7 days and we remake it at no charge'], policy: 'Refund policy', upi: 'UPI, card or net banking',
    locked: 'In the full report', back: 'Back', next: 'Continue', step: (n, of) => `${n} of ${of}`,
  },
};
// Progress: six moons, waxing to full.
const MOONS = (n) => G_STEPS.map((_, i) => { const k = (i + 1) / G_STEPS.length, x = (1 - 2 * k) * 7; return `<svg viewBox="0 0 18 18" class="${i + 1 < n ? 'done' : i + 1 === n ? 'now' : ''}" aria-hidden="true"><circle cx="9" cy="9" r="7.6"/><path d="M9 2a7 7 0 0 1 0 14A${Math.abs(x).toFixed(1)} 7 0 0 ${x > 0 ? 0 : 1} 9 2z"/></svg>`; }).join('');
const LOCK = '<svg class="g-lock" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/></svg>';

// First screen still to be answered; everything answered → the last one, where the details are checked.
export function firstOpen(S, F = {}) {
  const p = S.profile || {};
  if (!S.answers?.focus?.length) return 1;
  if (!S.answers.followUp && !S.followSeen) return 2;
  if (dobFrom(F.d, F.m, F.y).error) return 3;
  if (tobFrom(F.h, F.mi, F.ap, F.tobUnknown).error) return 4;
  return p.place ? 6 : 5;
}

export function makeGuided(X) {
  const { S, esc, tr, t, vp, api, save, go, $, app, fsState, fmtDate, tobText, bindPlace, fieldEv, onSaved, money, mineBanner, langToggle } = X;
  const c = () => C[S.lang] || C.en;
  const header = (back) => `<div class="top"><button type="button" class="back" ${back} aria-label="${esc(c().back)}">←</button>${langToggle()}</div>`;
  const opt = (v, label, cur) => `<option value="${v}"${String(cur ?? '') === String(v) ? ' selected' : ''}>${esc(label)}</option>`;
  const sel = (id, label, html, cur) => `<label class="fs-sel" for="${id}"><span>${esc(label)}</span><select class="input" id="${id}">${html.includes('data-ph') ? html : `<option value=""${cur ? '' : ' selected'}>–</option>${html}`}</select></label>`;
  const row = (attr, key, label, on, icon) => `<button type="button" class="g-row" ${attr}="${esc(key)}" aria-pressed="${on}">${icon ? `<i class="ic ic-${icon}" aria-hidden="true"></i>` : ''}${esc(label)}</button>`;

  function form() {
    const L = c(), A = S.answers, F = fsState(), p = S.profile || {}, QS = X.qs();
    const n = S.fstep = Math.min(Math.max(S.fstep || 1, 1), G_STEPS.length), key = G_STEPS[n - 1];
    const follow = QS.followUp[A.focus[0]], tapOnly = key === 'focus' || key === 'follow';
    const screens = {
      focus: () => `<h2>${esc(L.focus)}</h2><div class="g-rows two">${QS.focus.map((f) => row('data-gfocus', f.key, L.ask[f.key] || tr(f.label), A.focus[0] === f.key, ICON[f.key])).join('')}</div>`,
      follow: () => `<h2>${esc(follow ? tr(follow.q) : L.focus)}</h2><div class="g-rows">${(follow?.options || []).map(([k, l]) => row('data-gfollow', k, tr(l), A.followUp === k)).join('')}</div><button type="button" class="linkbtn" id="gSkip">${esc(L.skip)}</button>`,
      dob: () => `<h2>${esc(L.dob)}</h2><div class="fs-row3">${sel('fsD', t('day'), Array.from({ length: 31 }, (_, i) => opt(i + 1, i + 1, F.d)).join(''), F.d)}${sel('fsM', t('month'), MONTHS[S.lang].map((m, i) => opt(i + 1, m, F.m)).join(''), F.m)}${sel('fsY', t('yearSel'), X.yearOptions(F.y))}</div>`,
      tob: () => `<h2>${esc(L.tob)}</h2><p class="muted">${esc(L.tobSub)}</p><div class="fs-row2">${sel('fsH', t('hour'), Array.from({ length: 12 }, (_, i) => opt(i + 1, i + 1, F.tobUnknown ? '' : F.h)).join(''), F.tobUnknown ? '' : F.h)}${sel('fsMi', t('minute'), Array.from({ length: 60 }, (_, i) => opt(i, pad2(i), F.tobUnknown ? '' : F.mi)).join(''), F.tobUnknown ? '' : F.mi)}</div>
        <div class="fs-ampm" role="group">${['am', 'pm'].map((a) => `<button type="button" class="chip" data-ap="${a}" aria-pressed="${F.ap === a && !F.tobUnknown}"><b>${t(a)[0]}</b><small>${esc(t(a)[1])}</small></button>`).join('')}</div>
        <div class="g-alt"><button type="button" class="g-row" id="fsUnknown" aria-pressed="${!!F.tobUnknown}">${esc(L.noTob)}</button><p>${esc(L.noTobSub)}</p></div>`,
      place: () => `${S.moon?.sign ? `<div class="g-moon"><i class="orb moon" aria-hidden="true"></i><p><span>${esc(L.moon)}</span><b>${esc(S.moon.sign)}</b><small>${esc(L.moonNote)}</small></p></div>` : ''}<h2>${esc(L.place)}</h2>
        <div class="field"><label for="pob" class="sr">${esc(t('pob'))}</label><input class="input big" id="pob" autocomplete="off" enterkeyhint="search" placeholder="${esc(t('pobPh'))}" value="${esc(p.place?.label || '')}" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="sugg" aria-describedby="pobHint"><span class="hint" id="pobHint">${p.place ? `<span class="picked">✓ ${esc(p.place.label)}</span>` : esc(t('pobHint'))}</span><div id="sugg" class="sugg flow" hidden role="listbox"></div></div>`,
      name: () => `<h2>${esc(L.name)}</h2><div class="field"><label for="name" class="sr">${esc(L.nameLabel)}</label><input class="input big" id="name" name="name" autocomplete="name" autocapitalize="words" enterkeyhint="done" maxlength="60" value="${esc(p.name || '')}"></div>
        <div class="field"><span id="glabel" class="fs-lbl">${esc(t('gender'))}</span><div class="chips" role="group" aria-labelledby="glabel">${['female', 'male', 'other'].map((g) => `<button type="button" class="chip" data-gender="${g}" aria-pressed="${p.gender === g}">${esc(t(g))}</button>`).join('')}</div></div>
        <div class="g-check">${[[3, t('dob'), p.dob ? fmtDate(p.dob) : '–'], [4, t('tob'), tobText(p) || '–'], [5, t('pob'), p.place?.label || '–']].map(([s, k, v]) => `<button type="button" data-gstep="${s}"><span>${esc(k)}</span><b>${esc(v)}</b><i>${esc(L.edit)}</i></button>`).join('')}</div><p class="muted g-priv">${esc(L.privacy)}</p>`,
    };
    return `<section class="screen v3 fs g-${key}">${header('data-fback')}
      <div class="fs-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${G_STEPS.length}" aria-valuenow="${n}" aria-label="${esc(L.step(n, G_STEPS.length))}">${MOONS(n)}</div>
      <form class="content" id="birthForm" novalidate>${n <= 3 ? mineBanner() : ''}${screens[key]()}<p class="err" id="birthErr" role="alert"></p></form>
      ${tapOnly ? '' : `<div class="cta fs-cta"><button class="btn big" form="birthForm" type="submit">${esc(key === 'name' ? L.make : L.next)}</button></div>`}</section>`;
  }

  // Asked before leaving the time screen, so the next one opens with the moon sign already on it. Never blocks.
  async function loadMoon() {
    const { dob, tob, tobUnknown } = S.profile, key = [dob, tobUnknown ? '' : tob, S.lang].join('|');
    if (S.moon?.key === key) return;
    S.moon = null;
    const r = await Promise.race([api('/api/moon', { method: 'POST', body: { dob, tob, tobUnknown: !!tobUnknown, lang: S.lang } }), new Promise((ok) => setTimeout(ok, 1500, null))]).catch(() => null);
    if (r) S.moon = { key, sign: r.moonSign };
    save();
  }

  function bindForm(el, goStep) {
    const L = c(), A = S.answers, F = fsState(), n = S.fstep, key = G_STEPS[n - 1], err = $('#birthErr');
    const fail = (field, code, msg, focusEl) => { err.textContent = msg; fieldEv('field_error', field, { code }); err.scrollIntoView({ block: 'center' }); focusEl?.focus(); };
    app.querySelectorAll('[data-fback]').forEach((b) => b.onclick = () => (n <= 1 ? go('landing') : history.state?.prev ? history.back() : goStep(n - 1, { push: false })));
    app.querySelectorAll('[data-gstep]').forEach((b) => b.onclick = () => { S.gReturn = true; goStep(+b.dataset.gstep); });
    // After changing one detail from the last screen, go straight back to it.
    const after = (k) => { const r = S.gReturn && firstOpen(S, F) === 6; S.gReturn = false; return r ? 6 : k; };
    const tap = (b, next) => { b.parentElement.querySelectorAll('.g-row').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); setTimeout(next, 200); };
    app.querySelectorAll('[data-gfocus]').forEach((b) => b.onclick = () => { if (A.focus[0] !== b.dataset.gfocus) { A.focus = [b.dataset.gfocus]; A.followUp = ''; } save(); fieldEv('field_done', 'focus'); vp('quiz_answer', { focus: b.dataset.gfocus }); tap(b, () => goStep(2)); });
    app.querySelectorAll('[data-gfollow]').forEach((b) => b.onclick = () => { A.followUp = b.dataset.gfollow; S.followSeen = true; save(); fieldEv('field_done', 'follow'); tap(b, () => goStep(3)); });
    if ($('#gSkip')) $('#gSkip').onclick = () => { S.followSeen = true; save(); goStep(3); };
    for (const [id, k] of [['fsD', 'd'], ['fsM', 'm'], ['fsY', 'y'], ['fsH', 'h'], ['fsMi', 'mi']]) {
      const x = $('#' + id); if (x) x.onchange = () => { F[k] = x.value; if (k === 'h' || k === 'mi') { F.tobUnknown = false; $('#fsUnknown').setAttribute('aria-pressed', 'false'); } save(); err.textContent = ''; };
    }
    app.querySelectorAll('[data-ap]').forEach((b) => b.onclick = () => { F.ap = b.dataset.ap; F.tobUnknown = false; save(); err.textContent = ''; app.querySelectorAll('[data-ap]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); $('#fsUnknown').setAttribute('aria-pressed', 'false'); });
    if (key === 'place') bindPlace(() => setTimeout(() => S.fstep === 5 && S.step === 'birth' && goStep(after(6)), 260));
    const name = $('#name'); if (name) name.oninput = () => { S.profile.name = name.value; save(); err.textContent = ''; };

    let busy = false;
    const next = async () => {
      if (busy) return;
      err.textContent = '';
      if (key === 'dob') {
        const d = dobFrom(F.d, F.m, F.y);
        if (d.error) return fail('dob', d.error, t({ missing: 'eDobMissing', invalid: 'eDobInvalid', future: 'eDobFuture' }[d.error]), ['fsD', 'fsM', 'fsY'].map((i) => $('#' + i)).find((x) => !x.value) || $('#fsD'));
        fieldEv('field_done', 'dob');
      } else if (key === 'tob') {
        const tb = tobFrom(F.h, F.mi, F.ap, F.tobUnknown);
        if (tb.error) return fail('tob', tb.error, t('eTob'), ['fsH', 'fsMi'].map((i) => $('#' + i)).find((x) => !x.value) || $('[data-ap]'));
        fieldEv('field_done', 'tob', F.tobUnknown ? { unknown: 1 } : {});
      } else if (key === 'place') {
        if (!S.profile.place) return fail('pob', 'not_picked', t('ePob'), $('#pob'));
      } else if (key === 'name') {
        S.profile.name = name.value.trim();
        if (S.profile.name.length < 2) return fail('name', 'short', t('eName'), name);
        fieldEv('field_done', 'name');
        const gap = !A.focus.length ? 1 : dobFrom(F.d, F.m, F.y).error ? 3 : tobFrom(F.h, F.mi, F.ap, F.tobUnknown).error ? 4 : !S.profile.place ? 5 : 0;
        if (gap) return goStep(gap);
      }
      S.profile = stepsProfile({ ...S.profile, lang: S.lang, year: X.cfg().defaultYear }, { name: S.profile.name, ...F }); save();
      const btn = app.querySelector('.fs-cta .btn'), label = btn.textContent;
      if (key === 'tob') { busy = true; btn.disabled = true; await loadMoon(); }
      if (key !== 'name') return S.step === 'birth' && S.fstep === n && goStep(after(n + 1));
      busy = true; btn.disabled = true; btn.innerHTML = `<span class="spin" aria-hidden="true"></span> ${esc(L.making)}`;
      try {
        const r = await api('/api/profiles', { method: 'POST', body: S.profile });
        S.profileId = r.profileId; S.preview = null; save(); vp('details_submitted', { lang: S.lang });
        if (r.reportId) return X.openReport(r.reportId);
        await onSaved();
      } catch (x) { fail('server', String(x.status || 'network'), x.status ? x.message : t('eNet')); }
      finally { busy = false; if (btn.isConnected) { btn.disabled = false; btn.textContent = label; } }
    };
    el.onsubmit = (e) => { e.preventDefault(); next(); };
    if ($('#fsUnknown')) $('#fsUnknown').onclick = () => { F.tobUnknown = true; save(); next(); };
  }

  function preview(P, M) {
    const L = c(), V = P.v3, asked = S.answers.focus[0], yr = S.profile.year, first = (S.profile.name || '').split(' ')[0], extras = M.packs.length > 1 || M.addons.length;
    const strike = M.regular && S.cart.pack === 'single' && !S.cart.addons.length ? `<s>${money(M.regular)}</s> ` : '';
    return `<section class="screen v3 pv3">${header('data-gedit')}
      <div class="content">${mineBanner()}
        <div><h2>${esc(L.ready(first))}</h2><p class="muted">${esc(t('basis')(S.profile))}</p></div>
        ${S.minor ? `<p class="muted">${esc(t('minorNote'))}</p>` : ''}${X.retryPanel()}
        <dl class="g-facts">${S.profile.tobUnknown ? `<div><dt>${esc(L.dasha)}</dt><dd>${esc(P.dasha.md)}</dd></div>` : `<div><dt>${esc(t('lagna'))}</dt><dd>${esc(P.lagna)}</dd></div>`}<div><dt>${esc(t('moon'))}</dt><dd>${esc(P.moonSign)}</dd></div><div><dt>${esc(t('star'))}</dt><dd>${esc(P.nakshatra)}</dd></div></dl>
        <div class="g-answer"><i class="g-art" aria-hidden="true"></i><p class="g-ask">${asked ? `<i class="ic ic-${ICON[asked]}" aria-hidden="true"></i>` : ''}${esc(L.ask[asked] || V.focus.label)}</p><h3>${esc(L.found(V.windows, V.cautions))}</h3><p>${esc(L.foundSub)}</p><button type="button" class="btn" data-locked="focus_month" data-src="locked_focus_month">${LOCK} ${esc(L.open)} · ${money(X.cartTotal())}</button></div>
        <article class="g-leaf"><header><h3>${esc(V.open.month)} ${yr}</h3>${V.open.score ? `<span>${esc(V.open.level)} · ${V.open.score}/100</span>` : ''}</header>
          <p class="g-head">${esc(V.open.headline)}</p><p>${esc(V.open.advice)}</p><dl><div><dt>${esc(L.do)}</dt><dd>${esc(V.open.dos[0])}</dd></div><div><dt>${esc(L.dont)}</dt><dd>${esc(V.open.donts[0] || '')}</dd></div></dl></article>
        <div><h3>${esc(L.rest)}</h3><div class="g-months">${MONTHS[S.lang].map((m, i) => (i + 1 === V.open.m ? '' : `<button type="button" data-locked="month" data-src="locked_month_${i + 1}" aria-label="${esc(`${m}: ${L.locked}`)}">${esc(m)}${LOCK}</button>`)).join('')}</div></div>
        <div><h3>${esc(L.inside)}</h3><div class="g-pages">${['p25', 'p49', 'p54', 'p56'].map((x) => `<img src="lp/img/s/${S.lang}/${x}-t.webp" alt="" width="320" height="670" loading="lazy" decoding="async">`).join('')}</div><p class="muted g-small">${esc(L.insideNote)}</p></div>
        ${X.astroMini()}
        <div class="g-price"><div class="g-total"><div><h3>${esc(L.price)}</h3><p>${esc(L.priceSub(V.pages))}</p></div><p class="g-amt">${strike}<b>${money(X.cartTotal())}</b><small>${esc(L.once)}</small></p></div>
          ${strike ? `<p class="g-offer">${esc(t('offer'))}</p>` : ''}<ul class="g-list">${L.list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${extras ? X.paywall(M, true) : ''}
          <button type="button" class="btn big" data-pay data-src="price_box">${esc(L.pay)} · ${money(X.cartTotal())}</button><p class="g-upi">${esc(L.upi)}</p>
          <ul class="g-assure">${L.assure.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><a href="/refund" target="_blank" rel="noopener">${esc(L.policy)}</a></div>
        ${M.testPrice ? `<p class="testprice">TEST PRICE: live payment of ${money(M.base)}. Refund from the Razorpay dashboard.</p>` : ''}
        ${X.cfg().paymentsMode === 'mock' && !X.cfg().showcase ? `<p class="muted g-small">${esc(t('mockPay'))}</p>` : ''}
      </div><div class="cta g-bar"><p>${strike}<b>${money(X.cartTotal())}</b><small>${esc(L.once)}</small></p><button class="btn big" id="pay" data-pay data-src="sticky">${esc(L.pay)}</button></div></section>`;
  }
  const bindPreview = () => app.querySelectorAll('[data-gedit]').forEach((b) => b.onclick = () => { S.fstep = 6; history.state?.prev ? history.back() : go('birth'); });
  return { form, bindForm, preview, bindPreview };
}
// Newest year first, with the empty choice sitting beside 1992: the phone's list opens around the usual birth years
// and no year is ever chosen for the visitor.
export function yearOptions(cur, label, nowY = new Date().getFullYear()) {
  let s = '';
  for (let y = nowY; y >= FIRST_YEAR; y--) { if (y === 1992) s += `<option value="" data-ph${cur ? '' : ' selected'}>${label}</option>`; s += `<option value="${y}"${String(cur) === String(y) ? ' selected' : ''}>${y}</option>`; }
  return s;
}
