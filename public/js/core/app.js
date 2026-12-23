/**
 * App bootstrap — runs last on every page.
 * Waits for connect.js to choose between the server and the demo, then:
 * 1. Guards pages that need a signed-in student.
 * 2. Mounts the page chrome (navbar/footer or sidebar/topbar).
 * 3. Runs the page's own script (CC.pages[name]).
 * 4. Hydrates icons, dropdowns and scroll reveals, then fades the page in.
 */
(function (CC) {
  'use strict';
  const root = document.getElementById('app-root');
  const page = root.dataset.page;
  const shell = root.dataset.shell;

  const STUDENT_PAGES = ['dashboard', 'my-projects', 'applications', 'team', 'post-project', 'messages', 'notifications'];

  function start() {
    const me = CC.api.auth.currentUserId();
    if (shell === 'app' && !me) {
      const here = location.pathname.split('/').pop() + location.search;
      location.replace('login.html?next=' + encodeURIComponent(here));
      return;
    }
    const admin = !!me && !!CC.api.auth.currentUser().admin;
    if (root.dataset.guest != null && me) { location.replace(admin ? 'admin.html' : 'dashboard.html'); return; }
    // someone logged in as an admin has the admin dashboard instead of the student pages
    if (admin && (STUDENT_PAGES.includes(page) || (page === 'profile' && !CC.utils.param('id')))) { location.replace('admin.html'); return; }
    if (me && CC.api.mode === 'demo') CC.api.auth.touch(); // the server does this itself

    CC.background.mount();
    const mode = CC.shell.mount(root);
    document.body.dataset.mode = mode;

    // a page may return a Promise when it has to load something before it can draw
    try {
      const drawn = CC.pages && CC.pages[page] && CC.pages[page](document.getElementById('main'), { mode: mode });
      if (drawn && drawn.then) drawn.then(enhance, (err) => { enhance(); loadFailed(err); });
    } catch (err) {
      console.error(err);
      CC.ui.toast.error('Something went wrong on this page', CC.api.mode === 'demo' ? 'Reload to try again. If it keeps happening, reset the demo data in Settings.' : 'Reload to try again.');
    }
    show();
  }

  /** Icons, dropdowns and reveals for whatever is on the page now. Safe to run again. */
  function enhance() {
    CC.icons.hydrate(document);
    CC.ui.initDropdowns(document);
    CC.motion.reveal(document);
  }
  function show() {
    enhance();
    CC.theme.sync();
    document.documentElement.classList.remove('is-booting');
    CC.motion.spotlight();
    CC.motion.transitions();
  }

  function retryScreen(title, message) {
    return CC.ui.emptyState({ art: 'folder', title: title, message: message, action: { label: 'Try again', icon: 'refresh-cw' } });
  }
  function bindRetry(el) { const b = el.querySelector('[data-empty-action]'); if (b) b.addEventListener('click', () => location.reload()); }
  function loadFailed(err) {
    console.error(err);
    const main = document.getElementById('main');
    main.innerHTML = '<div class="container">' + retryScreen('This page didn’t load', err.isApi ? err.message : 'Reload to try again.') + '</div>';
    bindRetry(main);
  }

  // Any request that fails without its own error handling still tells the student.
  window.addEventListener('unhandledrejection', (e) => {
    if (e.reason && e.reason.isApi && e.reason.code !== 'not_signed_in' && e.reason.code !== 'not_configured') { e.preventDefault(); CC.ui.toast.error('That didn’t work', e.reason.message); }
  });

  // A slow first connection: say so instead of showing an empty page.
  const waiting = setTimeout(() => {
    const el = document.createElement('div');
    el.className = 'boot-wait'; el.setAttribute('role', 'status'); el.innerHTML = CC.ui.loading('Connecting to CampusConnect…');
    document.body.appendChild(el);
  }, 900);
  const stopWaiting = () => { clearTimeout(waiting); const el = document.querySelector('.boot-wait'); if (el) el.remove(); };

  CC.ready.then(() => { stopWaiting(); start(); }, (err) => {
    stopWaiting();
    console.error(err);
    CC.background.mount();
    root.innerHTML = '<main id="main" class="boot-error" tabindex="-1">' + retryScreen('We can’t reach CampusConnect', err.message) + '</main>';
    bindRetry(root);
    show();
  });
})(window.CC = window.CC || {});
