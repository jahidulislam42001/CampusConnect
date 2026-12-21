/**
 * Light / dark theme.
 * The inline script in each page <head> sets <html data-theme> before first
 * paint (saved choice in localStorage "cc:theme", else the system setting).
 * This module provides the toggle buttons and keeps every toggle in sync.
 *
 *   CC.theme.get()            → 'dark' | 'light'
 *   CC.theme.set('light')     → applies and saves
 *   CC.theme.toggle()
 *   CC.theme.button(extraCls) → HTML for a toggle button (bound automatically)
 */
(function (CC) {
  'use strict';
  const KEY = 'cc:theme';
  const root = document.documentElement;

  function get() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

  function set(t, opts) {
    const next = t === 'light' ? 'light' : 'dark';
    const animate = !(opts && opts.instant) && !CC.utils.reducedMotion();
    if (animate) { root.classList.add('is-theming'); setTimeout(() => root.classList.remove('is-theming'), 420); }
    root.setAttribute('data-theme', next);
    try { localStorage.setItem(KEY, next); } catch (e) { /* storage unavailable: theme still applies for this page */ }
    sync();
    document.dispatchEvent(new CustomEvent('cc:themechange', { detail: { theme: next } }));
  }

  function toggle() { set(get() === 'dark' ? 'light' : 'dark'); }

  function label() { return get() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'; }

  function button(extra) {
    return '<button type="button" class="theme-toggle' + (extra ? ' ' + extra : '') + '" data-theme-toggle aria-label="' + label() + '" title="' + label() + '">' +
      '<span class="theme-toggle__icons" aria-hidden="true">' + CC.icon('sun', { size: 18, className: 'theme-toggle__sun' }) + CC.icon('moon', { size: 18, className: 'theme-toggle__moon' }) + '</span>' +
      '<span class="theme-toggle__text">' + (get() === 'dark' ? 'Light mode' : 'Dark mode') + '</span></button>';
  }

  function sync() {
    document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
      b.setAttribute('aria-label', label()); b.setAttribute('title', label());
      const tx = b.querySelector('.theme-toggle__text'); if (tx) tx.textContent = get() === 'dark' ? 'Light mode' : 'Dark mode';
    });
    document.querySelectorAll('[data-theme-choice]').forEach((i) => { i.checked = i.value === get(); });
  }

  document.addEventListener('click', (e) => { if (e.target.closest('[data-theme-toggle]')) toggle(); });
  document.addEventListener('change', (e) => { const i = e.target.closest('[data-theme-choice]'); if (i && i.checked) set(i.value); });

  // follow the system setting until the person picks a theme themselves
  try {
    const mq = matchMedia('(prefers-color-scheme: light)');
    mq.addEventListener('change', (e) => { if (!localStorage.getItem(KEY)) { root.setAttribute('data-theme', e.matches ? 'light' : 'dark'); sync(); document.dispatchEvent(new CustomEvent('cc:themechange')); } });
  } catch (e) { /* older browsers: no live system updates */ }

  CC.theme = { get, set, toggle, button, sync };
})(window.CC = window.CC || {});
