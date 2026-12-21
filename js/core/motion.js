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
  CC.motion = { reveal: reveal };
})(window.CC = window.CC || {});
