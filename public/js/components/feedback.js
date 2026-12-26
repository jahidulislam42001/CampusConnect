/**
 * Feedback components: Toast, Modal (+ confirm dialog, drawer), EmptyState,
 * loading skeletons.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  CC.ui = CC.ui || {};

  /* ---------------------------------------------------------------- Toast */
  let region;
  const ICONS = { success: 'circle-check', error: 'circle-alert', info: 'info', default: 'sparkles' };

  function toast(title, opts) {
    const o = typeof opts === 'string' ? { message: opts } : (opts || {});
    if (!region) {
      region = U.el('<div class="toast-region" role="region" aria-label="Notifications"></div>');
      document.body.appendChild(region);
    }
    const type = o.type || 'success';
    const duration = o.duration || 4200;
    const node = U.el(
      '<div class="toast toast--' + type + '" role="' + (type === 'error' ? 'alert' : 'status') + '">' +
        '<span class="toast__icon">' + CC.icon(ICONS[type] || ICONS.default, { size: 20 }) + '</span>' +
        '<div><p class="toast__title">' + U.esc(title) + '</p>' + (o.message ? '<p class="toast__msg">' + U.esc(o.message) + '</p>' : '') +
        (o.action ? '<button class="btn btn--text btn--sm" type="button" data-toast-action>' + U.esc(o.action.label) + '</button>' : '') + '</div>' +
        '<button class="toast__close" type="button" aria-label="Dismiss">' + CC.icon('x', { size: 16 }) + '</button>' +
        '<span class="toast__timer" style="animation-duration:' + duration + 'ms"></span>' +
      '</div>');
    region.appendChild(node);
    let timer = setTimeout(dismiss, duration);
    node.addEventListener('mouseenter', () => { clearTimeout(timer); node.querySelector('.toast__timer').style.animationPlayState = 'paused'; });
    node.addEventListener('mouseleave', () => { timer = setTimeout(dismiss, 1500); node.querySelector('.toast__timer').style.animationPlayState = 'running'; });
    node.querySelector('.toast__close').addEventListener('click', dismiss);
    if (o.action) node.querySelector('[data-toast-action]').addEventListener('click', () => { o.action.onClick(); dismiss(); });
    function dismiss() {
      clearTimeout(timer);
      node.classList.add('is-leaving');
      setTimeout(() => node.remove(), 260);
    }
    // keep at most 4 on screen
    while (region.children.length > 4) region.firstElementChild.remove();
    return { dismiss: dismiss };
  }
  toast.error = (t, m) => toast(t, { type: 'error', message: m });
  toast.info = (t, m) => toast(t, { type: 'info', message: m });

  /* ---------------------------------------------------------------- Modal */
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const stack = [];

  /**
   * CC.ui.modal({ title, description, body (html|Node), footer (html), size: 'lg'|'xl',
   *               drawer: bool, icon, onOpen(root), onClose() }) -> { root, close }
   */
  function modal(o) {
    const id = U.uid('modal');
    const root = U.el(
      '<div class="modal-root' + (o.drawer ? ' modal-root--drawer' : '') + '">' +
        '<div class="modal-backdrop" data-close></div>' +
        '<div class="modal' + (o.size ? ' modal--' + o.size : '') + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '-t"' + (o.description ? ' aria-describedby="' + id + '-d"' : '') + '>' +
          '<div class="modal__head"><div>' +
            (o.icon ? '<div class="modal__icon' + (o.iconTone === 'accent' ? ' modal__icon--accent' : '') + '">' + CC.icon(o.icon, { size: 22 }) + '</div>' : '') +
            '<h2 class="modal__title" id="' + id + '-t">' + U.esc(o.title) + '</h2>' +
            (o.description ? '<p class="modal__desc" id="' + id + '-d">' + U.esc(o.description) + '</p>' : '') +
          '</div><button class="btn btn--ghost btn--icon" type="button" data-close aria-label="Close dialog">' + CC.icon('x') + '</button></div>' +
          '<div class="modal__body"></div>' +
          (o.footer ? '<div class="modal__foot">' + o.footer + '</div>' : '') +
        '</div>' +
      '</div>');
    const body = root.querySelector('.modal__body');
    if (typeof o.body === 'string') body.innerHTML = o.body; else if (o.body) body.appendChild(o.body);
    if (!o.body) body.remove();

    const previous = document.activeElement;
    document.body.appendChild(root);
    document.body.classList.add('has-modal');
    CC.icons.hydrate(root);

    function close(result) {
      if (root.classList.contains('is-closing')) return;
      root.classList.add('is-closing');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => {
        root.remove();
        stack.splice(stack.indexOf(api), 1);
        if (!stack.length) document.body.classList.remove('has-modal');
        if (previous && previous.focus) previous.focus();
        if (o.onClose) o.onClose(result);
      }, 230);
    }
    function onKey(e) {
      if (stack[stack.length - 1] !== api) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') {
        const f = Array.from(root.querySelectorAll(FOCUSABLE)).filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    }
    root.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);

    const api = { root: root, close: close };
    stack.push(api);
    requestAnimationFrame(() => {
      const first = root.querySelector('[autofocus]') || root.querySelector('.modal__body ' + FOCUSABLE) || root.querySelector(FOCUSABLE);
      if (first) first.focus();
    });
    if (o.onOpen) o.onOpen(root, api);
    return api;
  }

  /** Promise-based confirmation dialog. Resolves true on confirm. */
  function confirmDialog(o) {
    return new Promise((resolve) => {
      let ok = false;
      const m = modal({
        title: o.title, description: o.message, icon: o.icon || (o.danger ? 'circle-alert' : 'info'), iconTone: o.danger ? 'danger' : 'accent',
        footer: '<button class="btn btn--secondary" type="button" data-close>' + U.esc(o.cancelText || 'Cancel') + '</button>' +
                '<button class="btn ' + (o.danger ? 'btn--danger' : 'btn--primary') + '" type="button" data-confirm autofocus>' + U.esc(o.confirmText || 'Confirm') + '</button>',
        onClose: () => resolve(ok)
      });
      m.root.querySelector('[data-confirm]').addEventListener('click', () => { ok = true; m.close(); });
      setTimeout(() => m.root.querySelector('[data-confirm]').focus(), 30);
    });
  }

  /* ----------------------------------------------------------- Empty state */
  const ART = {
    search: '<svg viewBox="0 0 132 96" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="8" y="14" width="78" height="56" rx="4"/><line x1="8" y1="28" x2="86" y2="28"/><line x1="20" y1="42" x2="62" y2="42"/><line x1="20" y1="52" x2="50" y2="52"/><circle class="accent" cx="92" cy="58" r="20" stroke="currentColor" stroke-width="2"/><line class="accent" x1="106" y1="72" x2="122" y2="88" stroke-width="2.5" stroke-linecap="round"/></svg>',
    inbox: '<svg viewBox="0 0 132 96" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M16 50 L32 18 H100 L116 50 V82 H16 Z"/><path d="M16 50 H46 L52 62 H80 L86 50 H116"/><circle class="accent" cx="104" cy="20" r="8" fill="currentColor" stroke="none"/></svg>',
    folder: '<svg viewBox="0 0 132 96" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 22 H50 L58 32 H118 V84 H14 Z"/><line class="accent" x1="66" y1="46" x2="66" y2="72" stroke-width="2.5" stroke-linecap="round"/><line class="accent" x1="53" y1="59" x2="79" y2="59" stroke-width="2.5" stroke-linecap="round"/></svg>',
    people: '<svg viewBox="0 0 132 96" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="44" cy="36" r="14"/><path d="M18 84 C18 64 30 56 44 56 C58 56 70 64 70 84"/><circle class="accent" cx="92" cy="40" r="12" stroke-dasharray="4 4"/><path class="accent" d="M72 84 C72 68 82 60 92 60 C102 60 114 68 114 84" stroke-dasharray="4 4"/></svg>',
    bell: '<svg viewBox="0 0 132 96" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M46 70 V44 C46 30 54 20 66 20 C78 20 86 30 86 44 V70 L94 78 H38 Z"/><path d="M58 84 C60 90 72 90 74 84"/><path class="accent" d="M100 28 l6 -6 M104 40 h8 M30 28 l-6 -6 M28 40 h-8" stroke-width="2" stroke-linecap="round"/></svg>',
    chat: '<svg viewBox="0 0 132 96" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 18 H84 V58 H40 L26 70 V58 H14 Z"/><path class="accent" d="M48 40 H118 V78 H106 V90 L92 78 H48 Z" stroke-width="2"/></svg>'
  };

  /** CC.ui.emptyState({ art, title, message, action: {label, href|onClick, icon}, compact }) */
  function emptyState(o) {
    const action = o.action
      ? (o.action.href
        ? '<a class="btn btn--primary" href="' + o.action.href + '">' + (o.action.icon ? CC.icon(o.action.icon, { size: 18 }) : '') + U.esc(o.action.label) + '</a>'
        : '<button class="btn btn--secondary" type="button" data-empty-action>' + (o.action.icon ? CC.icon(o.action.icon, { size: 18 }) : '') + U.esc(o.action.label) + '</button>')
      : '';
    return '<div class="empty' + (o.compact ? ' empty--compact' : '') + '"><div class="empty__art">' + (ART[o.art] || ART.search) + '</div>' +
      '<h3 class="empty__title">' + U.esc(o.title) + '</h3>' + (o.message ? '<p class="empty__msg">' + U.esc(o.message) + '</p>' : '') + action + '</div>';
  }

  /* ------------------------------------------------------------- Loading */
  function skeletonCards(n) {
    return Array.from({ length: n || 3 }, () => '<div class="skeleton-card" aria-hidden="true"><div class="skeleton skeleton-line skeleton-line--sm"></div><div class="skeleton skeleton-line skeleton-line--lg"></div><div class="skeleton skeleton-line"></div><div class="skeleton skeleton-line" style="width:85%"></div><div class="skeleton skeleton-line skeleton-line--sm"></div></div>').join('');
  }
  function loading(label) { return '<div class="loading-block" role="status"><span class="spinner"></span><span>' + U.esc(label || 'Loading…') + '</span></div>'; }

  /** Put a button into its loading state while a promise runs. Until then it can't be pressed again, also not with the keyboard. */
  function busy(button, promise) {
    button.classList.add('is-loading'); button.setAttribute('aria-busy', 'true');
    return promise.finally(() => { button.classList.remove('is-loading'); button.removeAttribute('aria-busy'); });
  }

  /** Keeps a button in its loading state after a success, while the next page opens. */
  function hold(button) {
    button.classList.add('is-loading'); button.setAttribute('aria-busy', 'true');
    window.addEventListener('pageshow', (e) => { if (e.persisted) { button.classList.remove('is-loading'); button.removeAttribute('aria-busy'); } }, { once: true }); // they came back with the Back button
  }
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.btn.is-loading')) { e.preventDefault(); e.stopPropagation(); } }, true);

  CC.ui.toast = toast;
  CC.ui.modal = modal;
  CC.ui.confirm = confirmDialog;
  CC.ui.emptyState = emptyState;
  CC.ui.skeletonCards = skeletonCards;
  CC.ui.loading = loading;
  CC.ui.busy = busy;
  CC.ui.hold = hold;
})(window.CC = window.CC || {});
