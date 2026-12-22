/**
 * Motion: one-time scroll reveals. Elements with .reveal fade/rise in when
 * they enter the viewport; data-reveal-stagger on a parent staggers children.
 * Reduced-motion users see everything immediately (handled in CSS too).
 */
(function (CC) {
  'use strict';
  let observer;
  function reveal(root) {
    const els = CC.utils.qsa('.reveal:not(.is-visible)', root);
    if (CC.utils.reducedMotion() || !('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-visible')); return; }
    if (!observer) {
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    }
    CC.utils.qsa('[data-reveal-stagger]', root).forEach((parent) => {
      CC.utils.qsa(':scope > .reveal', parent).forEach((child, i) => child.style.setProperty('--reveal-delay', (i * 80) + 'ms'));
    });
    els.forEach((el) => observer.observe(el));
  }

  /* Spotlight: cards light up softly under the cursor. One delegated listener
     writes the pointer position into --mx/--my on the card being hovered;
     the glow itself is CSS (.project-card::after etc. in components.css). */
  const SPOT = '.project-card, .id-card, .cat-card, .stat-tile, .compare__card';
  function spotlight() {
    if (spotlight.on || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    spotlight.on = true;
    let frame = 0, last;
    document.addEventListener('pointermove', (e) => {
      last = e;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const card = last.target.closest && last.target.closest(SPOT);
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (last.clientX - r.left) + 'px');
        card.style.setProperty('--my', (last.clientY - r.top) + 'px');
      });
    }, { passive: true });
  }

  /* Page transitions: the page content fades up on arrival (CSS, on #main) and
     fades out briefly before an internal link navigates. The background scene
     and navigation bars stay put, so moving between pages feels like one app. */
  function transitions() {
    if (transitions.on) return;
    transitions.on = true;
    const root = document.documentElement;
    root.classList.add('has-page-in');
    window.addEventListener('pageshow', (e) => { if (e.persisted) root.classList.remove('is-leaving'); });
    if (CC.utils.reducedMotion()) return;
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.dataset.noTransition != null) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // same page / hash link
      e.preventDefault();
      root.classList.add('is-leaving');
      setTimeout(() => { location.href = url.href; }, 170);
    });
  }

  CC.motion = { reveal: reveal, spotlight: spotlight, transitions: transitions };
})(window.CC = window.CC || {});
