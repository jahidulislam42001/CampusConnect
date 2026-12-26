/**
 * Page chrome: Brand, Navbar (public), MobileMenu, Footer, Sidebar + Topbar (app).
 * CC.shell.mount() wraps each page's <main> in the right frame.
 *
 *   data-shell="public"  → navbar + footer
 *   data-shell="app"     → sidebar + topbar (sign-in required)
 *   data-shell="auto"    → app frame when signed in, public frame otherwise
 *   data-shell="bare"    → nothing (auth screens draw their own)
 */
(function (CC) {
  'use strict';
  const U = CC.utils;

  const brandMark = '<span class="brand__tile" aria-hidden="true"><svg class="brand__mark" viewBox="0 0 34 34" fill="none"><circle class="ring-b" cx="20.5" cy="17" r="8" stroke-width="2.6"/><circle class="ring-a" cx="13.5" cy="17" r="8" stroke-width="2.6" stroke-dasharray="40 10"/></svg></span>';
  function brand(href) { return '<a class="brand" href="' + (href || 'index.html') + '" aria-label="CampusConnect home">' + brandMark + '<span class="brand__word">CampusConnect</span></a>'; }

  const PUBLIC_LINKS = [
    { href: 'index.html', label: 'Home', page: 'landing' },
    { href: 'explore.html', label: 'Explore Projects', page: 'explore' },
    { href: 'students.html', label: 'Discover Students', page: 'students' },
    { href: 'index.html#how-it-works', label: 'How It Works', page: 'how' },
    { href: 'index.html#about', label: 'About Us', page: 'about' }
  ];

  /* --------------------------------------------------------------- Navbar */
  function navbar(page, overlay) {
    const me = CC.api.auth.currentUser();
    const links = PUBLIC_LINKS.map((l) => '<a class="navbar__link" href="' + l.href + '"' + (l.page === page ? ' aria-current="page"' : '') + '>' + l.label + '</a>').join('');
    const actions = me && me.admin ? '<a class="btn btn--primary" href="admin.html">' + CC.icon('shield', { size: 18 }) + 'Admin dashboard</a>' : me
      ? '<a class="btn btn--ghost" href="dashboard.html">Dashboard</a><a class="btn btn--primary" href="post-project.html">' + CC.icon('plus', { size: 18 }) + 'Post a project</a>'
      : '<a class="btn btn--ghost" href="login.html">Log in</a><a class="btn btn--primary" href="register.html">Sign up</a>';
    return '<header class="navbar' + (overlay ? ' is-overlay' : '') + '" data-navbar><div class="container navbar__inner">' + brand() +
      '<nav class="navbar__links" aria-label="Main">' + links + '<span class="navbar__indicator" aria-hidden="true"></span></nav>' +
      '<div class="navbar__actions">' + CC.theme.button('theme-toggle--icon') + actions + '</div>' +
      CC.theme.button('theme-toggle--icon navbar__theme-mobile') +
      '<button type="button" class="burger navbar__toggle" aria-expanded="false" aria-controls="mobile-menu" aria-label="Open menu"><span></span></button>' +
      '</div></header>' +
      '<div class="mobile-menu" id="mobile-menu" aria-label="Menu" hidden><nav class="mobile-menu__links" aria-label="Mobile">' +
        PUBLIC_LINKS.map((l, i) => '<a href="' + l.href + '" style="transition-delay:' + (60 + i * 50) + 'ms">' + l.label + '</a>').join('') +
      '</nav><div class="mobile-menu__foot">' + (me
        ? '<a class="btn btn--primary btn--lg" href="' + (me.admin ? 'admin.html' : 'dashboard.html') + '">Go to dashboard</a>'
        : '<a class="btn btn--primary btn--lg" href="register.html">Sign up</a><a class="btn btn--secondary btn--lg" href="login.html">Log in</a>') +
      '</div></div>';
  }

  function bindNavbar(root) {
    const nav = root.querySelector('[data-navbar]');
    const toggle = nav.querySelector('.navbar__toggle');
    const menu = root.querySelector('#mobile-menu');
    // sliding indicator that follows hover/focus and rests on the current page
    const linksWrap = nav.querySelector('.navbar__links');
    const ind = nav.querySelector('.navbar__indicator');
    const current = linksWrap.querySelector('[aria-current="page"]');
    function moveTo(a) {
      if (!a) { ind.style.opacity = 0; return; }
      ind.style.opacity = 1; ind.style.width = (a.offsetWidth - 32) + 'px'; ind.style.transform = 'translateX(' + (a.offsetLeft + 16) + 'px)';
    }
    linksWrap.addEventListener('mouseover', (e) => { const a = e.target.closest('a'); if (a) moveTo(a); });
    linksWrap.addEventListener('focusin', (e) => moveTo(e.target.closest('a')));
    linksWrap.addEventListener('mouseleave', () => moveTo(current));
    requestAnimationFrame(() => moveTo(current));

    function setMenu(open) {
      toggle.setAttribute('aria-expanded', open); toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('menu-open', open);
      if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('is-open')); document.body.style.overflow = 'hidden'; }
      else { menu.classList.remove('is-open'); document.body.style.overflow = ''; setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 260); }
    }
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); toggle.focus(); } });
    window.addEventListener('resize', U.debounce(() => { if (window.innerWidth > 1239) setMenu(false); moveTo(current); }, 150));

    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  /* --------------------------------------------------------------- Footer */
  function footer() {
    const cats = CC.data.CATEGORIES.slice(0, 5).map((c) => '<li><a href="explore.html?category=' + c.id + '">' + c.name + '</a></li>').join('');
    return '<footer class="footer">' + CC.ui.scene('library', { w: 1600, c: 1180, clear: 0, seed: 23, className: 'footer__scene' }) + '<div class="container">' +
      '<div class="footer__grid">' +
        '<div class="footer__about">' + brand() + '<p>A community where university students find collaborators, take on freelance work and build portfolios from real projects.</p>' +
          '<div class="footer__social">' +
            [['github', 'GitHub', 'https://github.com/jahidulislam42001'], ['linkedin', 'LinkedIn', 'https://www.linkedin.com/in/jahidul-islam-097949378']].map((s) => '<a href="' + s[2] + '" target="_blank" rel="noopener" aria-label="Jahidul Islam on ' + s[1] + ' (opens in a new tab)">' + CC.icon(s[0], { size: 18 }) + '</a>').join('') +
          '</div></div>' +
        '<div><p class="footer__title">Platform</p><ul class="footer__list" role="list"><li><a href="index.html">Home</a></li><li><a href="explore.html">Explore projects</a></li><li><a href="students.html">Discover students</a></li><li><a href="index.html#how-it-works">How it works</a></li><li><a href="index.html#about">About us</a></li><li><a href="terms.html">Terms and privacy</a></li><li><a href="post-project.html">Post a project</a></li></ul></div>' +
        '<div><p class="footer__title">Explore</p><ul class="footer__list" role="list">' + cats + '</ul></div>' +
        '<div><p class="footer__title">Contact</p><ul class="footer__list" role="list"><li>' + CC.icon('mail', { size: 16 }) + '<a href="mailto:jahidulislam42001@gmail.com">jahidulislam42001@gmail.com</a></li><li>' + CC.icon('phone', { size: 16 }) + '<a href="tel:+8801609545219">+880 1609-545219</a></li><li>' + CC.icon('map-pin', { size: 16 }) + '<span>Dhaka, Bangladesh</span></li></ul></div>' +
      '</div>' +
      '</div><div class="footer__bottom container"><span>© ' + new Date().getFullYear() + ' CampusConnect. A student project.</span><span data-demo-only>Front-end demo: data is stored in your browser only.</span></div></footer>';
  }

  /* ------------------------------------------------------ Sidebar + Topbar */
  const APP_NAV = [
    { group: 'Workspace', items: [
      { page: 'dashboard', href: 'dashboard.html', icon: 'layout-dashboard', label: 'Overview' },
      { page: 'explore', href: 'explore.html', icon: 'compass', label: 'Explore Projects' },
      { page: 'students', href: 'students.html', icon: 'users', label: 'Discover Students' }
    ] },
    { group: 'My work', items: [
      { page: 'my-projects', href: 'my-projects.html', icon: 'folder-kanban', label: 'My Projects' },
      { page: 'applications', href: 'applications.html', icon: 'file-text', label: 'My Applications' },
      { page: 'team', href: 'team.html', icon: 'layers', label: 'My Team' }
    ] },
    { group: 'Inbox', items: [
      { page: 'messages', href: 'messages.html', icon: 'message-square', label: 'Messages', count: 'messages' },
      { page: 'notifications', href: 'notifications.html', icon: 'bell', label: 'Notifications', count: 'notifications' }
    ] },
    { group: 'Account', items: [
      { page: 'profile', href: 'profile.html', icon: 'user', label: 'My Portfolio' },
      { page: 'settings', href: 'settings.html', icon: 'settings', label: 'Settings' }
    ] }
  ];

  /** The menu for someone who logged in as an admin. */
  const ADMIN_NAV = [
    { group: 'Manage', items: [
      { page: 'admin', section: 'overview', href: 'admin.html', icon: 'layout-dashboard', label: 'Dashboard' },
      { page: 'admin', section: 'students', href: 'admin.html?tab=students', icon: 'users', label: 'Students' },
      { page: 'admin', section: 'projects', href: 'admin.html?tab=projects', icon: 'folder-kanban', label: 'Projects' },
      { page: 'admin', section: 'database', href: 'admin.html?tab=database', icon: 'database', label: 'Database' },
      { page: 'admin', section: 'log', href: 'admin.html?tab=log', icon: 'activity', label: 'Activity log' }
    ] },
    { group: 'See the site', items: [
      { page: 'explore', href: 'explore.html', icon: 'compass', label: 'Explore Projects' },
      { page: 'students', href: 'students.html', icon: 'graduation-cap', label: 'Discover Students' }
    ] },
    { group: 'Account', items: [
      { page: 'profile', href: 'profile.html', icon: 'user', label: 'My profile' },
      { page: 'settings', href: 'settings.html', icon: 'settings', label: 'Settings' }
    ] }
  ];

  function counts() { return { messages: CC.api.messages.unreadTotal(), notifications: CC.api.notifications.unreadCount() }; }

  function sidebar(page, me) {
    const c = counts();
    const groups = (me.admin ? ADMIN_NAV : APP_NAV).map((g) => '<div class="sidebar__group"><p class="sidebar__heading">' + g.group + '</p>' +
      g.items.map((it) => {
        const n = it.count ? c[it.count] : null;
        const current = it.page === page && (!it.section || it.section === (U.param('tab') || 'overview')) && !(page === 'profile' && CC.utils.param('id') && CC.utils.param('id') !== me.id);
        return '<a class="sidebar__link" href="' + it.href + '"' + (current ? ' aria-current="page"' : '') + (n != null ? ' data-count="' + n + '"' : '') + ' data-tip-side="' + it.label + '">' +
          CC.icon(it.icon, { size: 19 }) + '<span>' + it.label + '</span>' + (n ? '<span class="sidebar__count" data-count-of="' + it.count + '">' + n + '</span>' : '') + '</a>';
      }).join('') + '</div>').join('');
    return '<aside class="sidebar" id="app-sidebar" aria-label="App navigation">' +
      '<div class="sidebar__brand">' + brand(me.admin ? 'admin.html' : 'dashboard.html') + '</div>' +
      '<nav style="display:grid;gap:var(--space-5)" aria-label="Sections">' + groups + '</nav>' +
      '<div class="sidebar__foot">' +
        '<a class="sidebar__me" href="profile.html">' + CC.ui.avatar(me, 'sm', { status: !me.admin }) + '<div><p class="sidebar__me-name">' + U.esc(me.name) + '</p><p class="sidebar__me-dept">' + (me.admin ? U.esc(me.jobTitle || 'Logged in as admin') : U.esc(me.university)) + '</p></div></a>' +
        '<button type="button" class="sidebar__link" data-logout>' + CC.icon('log-out', { size: 19 }) + '<span>Log out</span></button>' +
      '</div></aside><div class="sidebar-backdrop" data-sidebar-close></div>';
  }

  function topbar(me) {
    const unread = CC.api.notifications.unreadCount();
    return '<header class="topbar">' +
      '<button type="button" class="burger topbar__menu" aria-controls="app-sidebar" aria-expanded="false" aria-label="Open navigation"><span></span></button>' +
      '<form class="topbar__search" action="' + (me.admin ? 'admin.html' : 'explore.html') + '" role="search">' + (me.admin ? '<input type="hidden" name="tab" value="students">' : '') + CC.ui.searchBar({ id: 'global-search', placeholder: me.admin ? 'Find a student' : 'Search projects and skills', size: 'sm', label: me.admin ? 'Find a student' : 'Search projects' }).replace('<input ', '<input name="q" ') + '</form>' +
      '<div class="topbar__actions">' + CC.theme.button('theme-toggle--icon') +
        (me.admin ? '' : '<a class="btn btn--primary btn--sm topbar__post" href="post-project.html" aria-label="Post a project">' + CC.icon('plus', { size: 18 }) + '<span>Post a project</span></a>' +
        '<a class="btn btn--ghost btn--icon topbar__bell" href="notifications.html" aria-label="Notifications' + (unread ? ', ' + unread + ' unread' : '') + '">' + CC.icon('bell', { size: 20 }) + (unread ? '<span class="dot"></span>' : '') + '</a>') +
        '<div class="dropdown" data-dropdown><button type="button" class="topbar__me" data-dropdown-trigger aria-label="Account menu">' + CC.ui.avatar(me, 'sm') + '<span class="topbar__me-name text-sm">' + U.esc(me.name.split(' ')[0]) + '</span>' + CC.icon('chevron-down', { size: 16 }) + '</button>' +
          '<div class="dropdown__menu" role="menu"><div class="dropdown__head"><p class="text-sm" style="font-weight:600">' + U.esc(me.name) + '</p><p class="caption">' + U.esc(me.email) + '</p></div>' +
            (me.admin ? '<a class="dropdown__item" role="menuitem" href="admin.html">' + CC.icon('layout-dashboard', { size: 16 }) + 'Admin dashboard</a><a class="dropdown__item" role="menuitem" href="profile.html">' + CC.icon('user', { size: 16 }) + 'My profile</a>' :
            '<a class="dropdown__item" role="menuitem" href="profile.html">' + CC.icon('user', { size: 16 }) + 'View my portfolio</a>' +
            '<a class="dropdown__item" role="menuitem" href="profile.html?edit=1">' + CC.icon('pencil', { size: 16 }) + 'Edit profile</a>') +
            '<a class="dropdown__item" role="menuitem" href="settings.html">' + CC.icon('settings', { size: 16 }) + 'Settings</a>' +
            '<a class="dropdown__item" role="menuitem" href="index.html">' + CC.icon('globe', { size: 16 }) + 'Public site</a>' +
            '<div class="dropdown__sep"></div><button type="button" class="dropdown__item dropdown__item--danger" role="menuitem" data-logout>' + CC.icon('log-out', { size: 16 }) + 'Log out</button>' +
          '</div></div>' +
      '</div></header>';
  }

  /** Shown when a visitor is trying the demo account on the real site. */
  function demoBar() {
    return CC.demoByChoice ? '<div class="demo-bar" role="note"><span>You’re using the demo account. Everything here is sample data saved in this browser only.</span><a class="btn btn--text btn--sm" href="register.html" data-leave-demo>Create a real account</a></div>' : '';
  }

  /** Until the emailed link has been opened, posting, applying and messaging are closed. */
  function confirmBar(me) {
    return me && me.emailUnconfirmed ? '<div class="demo-bar" role="note" data-confirm-bar><span>Confirm your email to post, apply and send messages. Open the link in your inbox at <strong>' + U.esc(me.email) + '</strong>. Not there? Check spam, or <a href="settings.html">correct the address</a>.</span><button type="button" class="btn btn--text btn--sm" data-send-confirm>Send a new link</button></div>' : '';
  }
  function bindConfirmBar(root) {
    const btn = root.querySelector('[data-send-confirm]'); if (!btn) return;
    btn.addEventListener('click', () => CC.ui.busy(btn, CC.api.auth.sendConfirmation()).then(() => CC.ui.toast('Link sent', 'Check your inbox. It works for 24 hours.')).catch((err) => CC.ui.toast.error('Couldn’t send the link', err.message)));
  }

  function bindApp(root) {
    const sb = root.querySelector('.sidebar'); const bd = root.querySelector('.sidebar-backdrop'); const btn = root.querySelector('.topbar__menu');
    function set(open) { sb.classList.toggle('is-open', open); bd.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', open); if (open) sb.querySelector('a').focus(); }
    btn.addEventListener('click', () => set(!sb.classList.contains('is-open')));
    bd.addEventListener('click', () => set(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sb.classList.contains('is-open')) { set(false); btn.focus(); } });
    // collapsed rail tooltips
    U.qsa('.sidebar__link[data-tip-side]', root).forEach((a) => { if (window.matchMedia('(max-width: 1180px) and (min-width: 861px)').matches) a.setAttribute('aria-label', a.dataset.tipSide); });
  }

  /** Update unread badges after an action (used by messages/notifications pages). */
  function refreshCounts() {
    const c = counts();
    ['messages', 'notifications'].forEach((k) => {
      const link = document.querySelector('.sidebar__link[href="' + k + '.html"]'); if (!link) return;
      link.dataset.count = c[k];
      let el = link.querySelector('.sidebar__count');
      if (!c[k]) { if (el) el.remove(); return; }
      if (!el) { el = U.el('<span class="sidebar__count"></span>'); link.appendChild(el); }
      el.textContent = c[k];
    });
    const bell = document.querySelector('.topbar__bell');
    if (bell) { const dot = bell.querySelector('.dot'); if (!c.notifications && dot) dot.remove(); if (c.notifications && !dot) bell.insertAdjacentHTML('beforeend', '<span class="dot"></span>'); bell.setAttribute('aria-label', 'Notifications' + (c.notifications ? ', ' + c.notifications + ' unread' : '')); }
  }

  /* ---------------------------------------------------------------- Mount */
  function mount(root) {
    const page = root.dataset.page;
    let mode = root.dataset.shell || 'public';
    const me = CC.api.auth.currentUser();
    if (mode === 'auto') mode = me ? 'app' : 'public';
    const main = root.querySelector('main');
    const stage = main.querySelector('.auth__stage');
    if (stage) stage.insertAdjacentHTML('afterbegin', CC.ui.scene({ login: 'gate', register: 'gate', request: 'hall' }[page] || 'post', { w: 640, c: 320, clear: 0 }));
    const skip = '<a class="skip-link" href="#main">Skip to content</a>';

    if (mode === 'app') {
      main.classList.add('app__content');
      const frame = U.el('<div class="app">' + sidebar(page, me) + '<div class="app__main">' + topbar(me) + demoBar() + confirmBar(me.admin ? null : me) + '</div></div>');
      frame.querySelector('.app__main').appendChild(main);
      root.innerHTML = skip; root.appendChild(frame);
      bindApp(root);
      bindConfirmBar(root);
    } else if (mode === 'public') {
      const overlay = root.dataset.overlay != null;
      root.insertAdjacentHTML('afterbegin', skip + navbar(page, overlay));
      if (!overlay) main.classList.add('public-main');
      root.insertAdjacentHTML('beforeend', footer());
      bindNavbar(root);
    } else {
      root.insertAdjacentHTML('afterbegin', skip);
    }
    root.dataset.mode = mode;

    U.on(document, 'click', '[data-logout]', (e) => {
      e.preventDefault();
      CC.api.auth.logout().then(() => { if (CC.demoByChoice) CC.leaveDemo(); location.href = 'login.html?loggedout=1'; });
    });
    U.on(document, 'click', '[data-leave-demo]', () => CC.leaveDemo());
    return mode;
  }

  CC.shell = { mount: mount, brand: brand, refreshCounts: refreshCounts };
})(window.CC = window.CC || {});
