/**
 * App bootstrap — runs last on every page.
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
  const me = CC.api.auth.currentUserId();

  if (shell === 'app' && !me) {
    const here = location.pathname.split('/').pop() + location.search;
    location.replace('login.html?next=' + encodeURIComponent(here));
    return;
  }
  if (root.dataset.guest != null && me) { location.replace('dashboard.html'); return; }

  // keep the signed-in student's "last active" fresh (BACKEND: handled server-side)
  if (me) { const list = CC.store.get('students'); const s = list.find((x) => x.id === me); if (s) { s.lastActive = new Date().toISOString(); CC.store.set('students', list); } }

  CC.background.mount();
  const mode = CC.shell.mount(root);
  document.body.dataset.mode = mode;

  try {
    if (CC.pages && CC.pages[page]) CC.pages[page](document.getElementById('main'), { mode: mode });
  } catch (err) {
    console.error(err);
    CC.ui.toast.error('Something went wrong on this page', 'Reload to try again. If it keeps happening, reset the demo data in Settings.');
  }

  CC.icons.hydrate(document);
  CC.ui.initDropdowns(document);
  CC.theme.sync();
  document.documentElement.classList.remove('is-booting');
  CC.motion.reveal(document);
  CC.motion.spotlight();
  CC.motion.transitions();
})(window.CC = window.CC || {});
