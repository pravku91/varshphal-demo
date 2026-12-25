// Landing page behaviour: tracking, quiz, sticky CTA. Works without it too (links are plain links).
(() => {
  const cfg = JSON.parse(document.getElementById('vp-config').textContent);
  const vp = cfg.preview ? null : window.vpTrack; // gallery previews record nothing
  vp?.init(cfg.tracking, { lp: cfg.lp });
  vp?.attribution();
  vp?.event('lp_view', { lp: cfg.lp, lang: cfg.lang });

  // Carry ad parameters (utm, fbclid, ids) from the landing URL into the app.
  const keep = new URLSearchParams(location.search);
  document.querySelectorAll('[data-cta]').forEach((a) => {
    const u = new URL(a.href, location.href);
    keep.forEach((v, k) => { if (!u.searchParams.has(k)) u.searchParams.set(k, v); });
    a.href = u.pathname + u.search;
    a.addEventListener('click', () => vp?.event('cta_click', { lp: cfg.lp, where: a.closest('.sticky') ? 'sticky' : a.closest('.viewer') ? 'viewer' : a.closest('.hero') ? 'hero' : 'body' }));
    // Layout ask: the visitor's question is itself the link into the app.
    if (a.dataset.ask) a.addEventListener('click', () => vp?.event('quiz_answer', { focus: a.dataset.ask }));
  });
  document.querySelector('[data-mine]')?.addEventListener('click', () => vp?.event('resume_report', { from: 'lp', lp: cfg.lp }));
  document.querySelector('[data-lang-switch]')?.addEventListener('click', () => vp?.event('lang_switch', { to: cfg.lang === 'hi' ? 'en' : 'hi' }));

  // Quiz: one tap picks the focus area, then the CTA appears with it preset.
  const quiz = document.querySelector('[data-quiz]');
  if (quiz) {
    quiz.querySelectorAll('[data-focus]').forEach((b) => b.addEventListener('click', () => {
      quiz.querySelectorAll('[data-focus]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      vp?.event('quiz_answer', { focus: b.dataset.focus });
      const u = new URL(quiz.dataset.next, location.href);
      u.searchParams.set('focus', b.dataset.focus);
      keep.forEach((v, k) => { if (!u.searchParams.has(k)) u.searchParams.set(k, v); });
      quiz.querySelector('.qnext').hidden = false;
      let a = quiz.querySelector('a.btn');
      if (!a) { a = document.createElement('a'); a.className = 'btn wide'; quiz.appendChild(a); a.addEventListener('click', () => vp?.event('cta_click', { lp: cfg.lp, where: 'quiz' })); }
      a.textContent = document.querySelector('.sticky .btn').textContent;
      a.href = u.pathname + u.search;
      document.querySelectorAll('.sticky [data-cta]').forEach((s) => { s.href = a.href; });
    }));
  }

  // Sample report viewer (akash, jan1): sample pages are plain links to the image; with <dialog> they open here.
  const viewer = document.querySelector('[data-viewer]');
  if (viewer && typeof viewer.showModal === 'function') {
    const pages = JSON.parse(viewer.dataset.pages), img = viewer.querySelector('[data-vimg]'), title = viewer.querySelector('[data-vtitle]');
    let j = 0;
    const show = (k) => { j = (k + pages.length) % pages.length; img.src = viewer.dataset.base + pages[j][0] + '.webp'; img.alt = title.textContent = pages[j][1]; viewer.scrollTop = 0; };
    document.querySelectorAll('[data-page]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      show(Math.max(0, pages.findIndex(([p]) => p === a.dataset.page)));
      viewer.showModal();
      vp?.event('sample_open', { lp: cfg.lp, page: a.dataset.page });
    }));
    viewer.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (b) b.dataset.v === 'close' ? viewer.close() : show(j + (b.dataset.v === 'next' ? 1 : -1));
    });
  }

  // Sticky CTA once the hero button scrolls out of view.
  const sticky = document.querySelector('.sticky');
  const heroCta = document.querySelector('.hero .btn, .hero [data-quiz], .hero .asks');
  if (sticky && heroCta && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => sticky.classList.toggle('show', !e.isIntersecting)).observe(heroCta);
})();
