// Light that spreads from the finger on every button of the new funnel (see sky.css). Nothing depends on it.
(() => {
  // The app draws its sky at once when it opens from the landing page, so the page never flashes empty.
  if (document.getElementById('app') && true) document.body.insertAdjacentHTML('afterbegin', '<div class="sky" aria-hidden="true"><i></i></div>');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest?.(':is(.v3, .layout-ask) :is(.btn, .g-row, .chip, .asks a, .g-months button)');
    if (!b || b.disabled || still.matches || !b.animate) return;
    const r = b.getBoundingClientRect(), s = document.createElement('span');
    b.classList.add('has-rip'); s.className = 'rip'; s.setAttribute('aria-hidden', 'true');
    s.style.left = `${e.clientX - r.left}px`; s.style.top = `${e.clientY - r.top}px`; b.appendChild(s);
    const done = () => { s.remove(); b.classList.remove('has-rip'); };
    s.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `scale(${(r.width / 10) * 2.6})`, opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.16, 1, .3, 1)' }).onfinish = done;
  }, { passive: true });
})();
