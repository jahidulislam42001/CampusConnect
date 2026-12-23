/**
 * Dashboard overview: welcome, stats, recommended projects, recent activity,
 * profile completion, upcoming deadlines, quick actions.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  const FEED_ICON = { application: 'file-text', accepted: 'circle-check', rejected: 'circle-x', invitation: 'user-plus', profile: 'eye', deadline: 'hourglass', match: 'sparkles', message: 'message-square' };

  function completion(el, me) {
    const c = CC.api.students.profileCompletion(me);
    const r = 46, circ = 2 * Math.PI * r;
    el.innerHTML = '<div class="block-head"><h2 class="block-head__title">Your profile</h2><a class="block-head__link" href="profile.html">View</a></div>' +
      '<div class="panel"><div class="panel__body">' +
        '<div class="completion"><div class="ring" style="--size:112px"><svg width="112" height="112" viewBox="0 0 112 112"><circle class="ring__track" cx="56" cy="56" r="' + r + '"/><circle class="ring__value" cx="56" cy="56" r="' + r + '" stroke-dasharray="' + circ + '" stroke-dashoffset="' + circ + '"/></svg><div class="ring__label"><strong>' + c.percent + '%</strong></div></div>' +
        '<div><p style="font-weight:600">' + (c.percent === 100 ? 'Your profile is complete' : 'Profile ' + c.percent + '% complete') + '</p><p class="text-sm text-secondary">' + (c.percent === 100 ? 'Project owners can see everything they need.' : 'Complete profiles get about three times more invitations.') + '</p></div></div>' +
        (c.missing.length ? '<div class="completion__list">' + c.missing.slice(0, 4).map((m) => '<a href="profile.html?edit=' + m.field + '">' + CC.icon('plus', { size: 16 }) + U.esc(m.label) + CC.icon('chevron-right', { size: 16 }) + '</a>').join('') + '</div>' : '') +
      '</div></div>';
    requestAnimationFrame(() => requestAnimationFrame(() => { el.querySelector('.ring__value').style.strokeDashoffset = circ * (1 - c.percent / 100); }));
  }

  function deadlines(el, owned, member) {
    const items = [];
    const seen = new Set();
    owned.concat(member).forEach((p) => {
      if (seen.has(p.id) || p.status !== 'active') return; seen.add(p.id);
      (p.milestones || []).filter((m) => !m.done && U.daysUntil(m.date) >= 0).forEach((m) => items.push({ date: m.date, title: m.title, meta: p.title, href: 'team.html?project=' + p.id }));
      if (U.daysUntil(p.deadline) >= 0) items.push({ date: p.deadline, title: 'Project deadline', meta: p.title, href: 'project.html?id=' + p.id });
    });
    items.sort((a, b) => new Date(a.date) - new Date(b.date));
    el.innerHTML = '<div class="block-head"><h2 class="block-head__title">Upcoming deadlines</h2><a class="block-head__link" href="team.html">My team</a></div><div class="panel"><div class="panel__body">' +
      (items.length ? '<ol class="timeline" role="list">' + items.slice(0, 5).map((it) => {
        const d = new Date(it.date); const days = U.daysUntil(it.date);
        return '<li class="timeline__item' + (days <= 7 ? ' is-urgent' : '') + '"><div class="timeline__date"><strong>' + d.getDate() + '</strong><span>' + d.toLocaleDateString('en-GB', { month: 'short' }) + '</span></div>' +
          '<div><p class="timeline__title"><a href="' + it.href + '">' + U.esc(it.title) + '</a></p><p class="timeline__meta">' + U.esc(it.meta) + ' · ' + (days === 0 ? 'today' : days === 1 ? 'tomorrow' : 'in ' + days + ' days') + '</p></div></li>';
      }).join('') + '</ol>'
        : ui.emptyState({ art: 'folder', title: 'No deadlines yet', message: 'Join or post a project and its milestones will show up here.', compact: true })) +
      '</div></div>';
  }

  function feed(el, notes) {
    el.innerHTML = '<div class="block-head"><h2 class="block-head__title">Recent activity</h2><a class="block-head__link" href="notifications.html">All notifications</a></div>' +
      '<div class="panel"><div class="panel__body">' + (notes.length ? '<ol class="feed" role="list">' + notes.slice(0, 6).map((n) =>
        '<li class="feed__item"><span class="feed__icon" data-type="' + n.type + '">' + CC.icon(FEED_ICON[n.type] || 'bell', { size: 18 }) + '</span>' +
        '<div class="feed__text"><a href="' + U.esc(n.link || 'notifications.html') + '"><strong>' + U.esc(n.title) + '</strong></a><p>' + U.esc(n.description) + '</p></div>' +
        '<time class="feed__time" datetime="' + n.createdAt + '">' + U.timeAgo(n.createdAt) + '</time></li>').join('') + '</ol>'
        : ui.emptyState({ art: 'bell', title: 'Nothing yet', message: 'Applications, invitations and matches will appear here.', compact: true })) +
      '</div></div>';
  }

  CC.pages.dashboard = function (main) {
    const me = CC.api.auth.currentUser();
    const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    main.innerHTML =
      (U.param('welcome') ? '<section class="onboard page-enter"><div><h2>Your account is ready</h2><p>Add skills and a first portfolio project so the right teams can find you.</p></div><a class="btn btn--primary" href="profile.html?edit=1">Set up my profile</a></section>' : '') +
      '<section class="welcome has-scene page-enter">' + ui.scene('library', { w: 1130, c: 885, clear: 0.2, seed: 11 }) + '<div><p class="welcome__date">' + today + ' · ' + U.esc(me.name) + '</p><h1 class="welcome__title">Welcome back!</h1>' +
        '<p class="welcome__sub">Discover new opportunities and continue building something meaningful.</p></div>' +
        '<nav class="quick-actions" aria-label="Quick actions">' +
          '<a class="btn btn--primary" href="post-project.html">' + CC.icon('plus', { size: 18 }) + 'Post a project</a>' +
          '<a class="btn btn--secondary" href="explore.html">' + CC.icon('compass', { size: 18 }) + 'Explore projects</a>' +
          '<a class="btn btn--secondary" href="students.html">' + CC.icon('users', { size: 18 }) + 'Discover students</a>' +
          '<a class="btn btn--secondary" href="profile.html?edit=1">' + CC.icon('pencil', { size: 18 }) + 'Edit portfolio</a>' +
        '</nav></section>' +
      '<section class="stat-strip" aria-label="Your numbers" data-stats>' + Array.from({ length: 4 }, () => '<div><div class="skeleton" style="height:48px;width:60%"></div><div class="skeleton skeleton-line" style="margin-top:12px;width:70%"></div></div>').join('') + '</section>' +
      '<div class="dash-grid"><div class="dash-grid__main">' +
        '<section aria-labelledby="rec-title"><div class="block-head"><h2 class="block-head__title" id="rec-title">Recommended for you</h2><a class="block-head__link" href="explore.html?sort=match">See all matches</a></div><div class="stack-list" data-recommended>' + ui.skeletonCards(3) + '</div></section>' +
        '<section data-feed></section>' +
      '</div><div class="dash-grid__side"><section data-completion></section><section data-deadlines></section></div></div>';

    return Promise.all([CC.api.projects.byOwner(), CC.api.projects.forMember(), CC.api.applications.mine(), CC.api.notifications.list(), CC.api.projects.recommended(4)]).then(([owned, member, apps, notes, rec]) => {
      const collabs = member.filter((p) => p.ownerId !== me.id);
      // the server already counts projects finished on CampusConnect
      const completed = me.completedProjects + (CC.api.mode === 'demo' ? owned.filter((p) => p.status === 'completed').length : 0);
      main.querySelector('[data-stats]').innerHTML =
        ui.dashboardStat({ value: owned.length, label: 'Projects posted', icon: 'folder-kanban' }) +
        ui.dashboardStat({ value: apps.filter((a) => a.status === 'pending').length, label: 'Active applications', icon: 'file-text' }) +
        ui.dashboardStat({ value: collabs.length, label: 'Collaborations', icon: 'users' }) +
        ui.dashboardStat({ value: completed, label: 'Completed projects', icon: 'trophy' });
      ui.animateStats(main.querySelector('[data-stats]'));

      const recEl = main.querySelector('[data-recommended]');
      recEl.innerHTML = rec.length
        ? rec.map((p) => ui.projectCard(p, { variant: 'row', showMatch: true })).join('')
        : ui.emptyState({ art: 'search', title: 'No matches yet', message: 'Add skills to your profile and we’ll suggest projects that fit.', action: { label: 'Add skills', href: 'profile.html?edit=skills' }, compact: true });
      ui.bindBookmarks(recEl);

      feed(main.querySelector('[data-feed]'), notes);
      completion(main.querySelector('[data-completion]'), me);
      deadlines(main.querySelector('[data-deadlines]'), owned, member);
      CC.icons.hydrate(main);
    });
  };
})(window.CC = window.CC || {});
