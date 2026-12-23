/**
 * Content components: SkillTag, StatusBadge, ProjectCard, StudentCard (ID card),
 * NotificationItem, DashboardStat, ProfileHeader.
 * Each returns an HTML string; pages insert them and bind events by delegation.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const D = CC.data;
  CC.ui = CC.ui || {};

  /* ------------------------------------------------------------- SkillTag */
  function skillTag(name, o) {
    o = o || {};
    const cls = 'tag' + (o.match ? ' tag--accent tag--match' : '') + (o.accent ? ' tag--accent' : '') + (o.size === 'lg' ? ' tag--lg' : '');
    return '<span class="' + cls + '"' + (o.match ? ' title="You have this skill"' : '') + '>' + U.esc(name) + '</span>';
  }
  /** List of tags, highlighting the ones the viewer has; collapses after `max`. */
  function skillList(skills, o) {
    o = o || {};
    const mine = (o.mine || []).map((s) => s.toLowerCase());
    const max = o.max || skills.length;
    const shown = skills.slice(0, max).map((s) => skillTag(s, { match: mine.includes(s.toLowerCase()), size: o.size })).join('');
    const more = skills.length > max ? '<span class="tag-more">+' + (skills.length - max) + ' more</span>' : '';
    return '<div class="tags"' + (o.label ? ' aria-label="' + U.esc(o.label) + '"' : '') + '>' + shown + more + '</div>';
  }

  /* ---------------------------------------------------------- StatusBadge */
  const STATUS_LABEL = { pending: 'Pending', accepted: 'Accepted', rejected: 'Rejected', withdrawn: 'Withdrawn', active: 'Active', draft: 'Draft', completed: 'Completed', available: 'Open to projects', limited: 'Limited time', busy: 'Not available', banned: 'Banned' };
  function badge(status, label) { return '<span class="badge badge--' + status + '">' + U.esc(label || STATUS_LABEL[status] || status) + '</span>'; }

  /** Marks made-up records on the live site, so nobody waits for a reply from them. */
  const SAMPLE = '<span class="badge badge--draft" title="Made-up content that shows how the site works">Sample</span>';

  function seats(filled, total) {
    const n = Math.min(total, 8);
    let out = '<span class="seats" aria-hidden="true">';
    for (let i = 0; i < n; i++) out += '<i' + (i < filled ? ' class="is-filled"' : '') + '></i>';
    return out + '</span>';
  }

  /* ---------------------------------------------------------- ProjectCard
     variant: 'card' (default) | 'row'                                          */
  function projectCard(p, o) {
    o = o || {};
    const me = CC.api.auth.currentUser();
    const type = D.findType(p.projectType);
    const cat = D.findCategory(p.category);
    const days = U.daysUntil(p.deadline);
    const soon = days >= 0 && days <= 7;
    const open = Math.max(0, p.seatsTotal - p.seatsFilled);
    const link = 'project.html?id=' + encodeURIComponent(p.id);
    const bookmark = me && !me.admin ? '<button type="button" class="icon-toggle" data-bookmark="' + p.id + '" aria-pressed="' + !!p.bookmarked + '" aria-label="' + (p.bookmarked ? 'Remove bookmark' : 'Bookmark') + ' ' + U.esc(p.title) + '">' + CC.icon('bookmark', { size: 17 }) + '</button>' : '';

    const ledger =
      '<div class="project-card__ledger">' +
        '<span title="Team seats filled">' + seats(p.seatsFilled, p.seatsTotal) + '<strong>' + open + '</strong> open</span>' +
        '<span>' + CC.icon('users', { size: 15 }) + '<strong>' + p.applicants + '</strong> applied</span>' +
        '<span>' + CC.icon('banknote', { size: 15 }) + '<strong>' + U.formatBudget(p.budget) + '</strong></span>' +
        (o.variant === 'row' ? '' : '<span class="project-card__actions">' + bookmark + '<a class="btn btn--secondary btn--sm" href="' + link + '" tabindex="-1" aria-hidden="true">View details</a></span>') +
      '</div>';

    const head = '<div class="project-card__head"><span class="type-label" data-type="' + p.projectType + '">' + U.esc(type.name) + '</span>' + (p.sample ? SAMPLE : '') +
      '<span class="project-card__deadline' + (soon ? ' is-soon' : '') + '">' + CC.icon('clock', { size: 14 }) + U.esc(U.deadlineText(p.deadline)) + '</span></div>';
    const owner = p.owner ? '<div class="project-card__owner">' + CC.ui.avatar(p.owner, 'xs') + '<span><strong>' + U.esc(p.owner.name) + '</strong> · ' + U.esc(p.owner.university) + '</span></div>' : '';
    const match = (o.showMatch && p.match != null) ? '<span class="tag tag--accent" title="Share of required skills you have">' + p.match + '% match</span>' : '';

    if (o.variant === 'row') {
      return '<div class="cq"><article class="project-card project-card--row">' +
        '<div class="project-card__main">' + head +
          '<h3 class="project-card__title"><a href="' + link + '">' + U.esc(p.title) + '</a></h3>' +
          '<div class="cluster" style="--cluster-gap:var(--space-3)">' + owner + '<span class="project-card__category">' + U.esc(cat.name) + '</span>' + match + '</div>' +
        '</div>' + ledger.replace('</div>', '<span class="project-card__actions">' + bookmark + '</span></div>') +
      '</article></div>';
    }
    return '<article class="project-card">' + head +
      '<div class="stack" style="--stack-gap:var(--space-2)"><h3 class="project-card__title"><a href="' + link + '">' + U.esc(p.title) + '</a></h3>' +
      '<p class="project-card__desc">' + U.esc(p.summary) + '</p></div>' +
      '<div class="cluster" style="--cluster-gap:var(--space-3)">' + owner + '</div>' +
      '<div class="cluster" style="--cluster-gap:var(--space-2)"><span class="project-card__category">' + CC.icon(cat.icon, { size: 14 }) + ' ' + U.esc(cat.name) + '</span>' + match + '</div>' +
      skillList(p.requiredSkills, { max: o.maxSkills || 4, mine: me ? me.skills : [], label: 'Required skills' }) +
      ledger + '</article>';
  }

  /** Delegated bookmark handling for any container of project cards. */
  function bindBookmarks(root, onChange) {
    U.on(root, 'click', '[data-bookmark]', (e, btn) => {
      e.preventDefault();
      if (!CC.api.auth.currentUserId()) { location.href = 'login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search); return; }
      const id = btn.dataset.bookmark;
      const nowOn = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', nowOn); btn.classList.remove('is-bumped'); void btn.offsetWidth; btn.classList.add('is-bumped');
      CC.api.projects.toggleBookmark(id, nowOn).then((on) => {
        CC.ui.toast(on ? 'Saved to bookmarks' : 'Removed from bookmarks', { type: on ? 'success' : 'info', duration: 2200 });
        if (onChange) onChange(id, on);
      }).catch((err) => { btn.setAttribute('aria-pressed', !nowOn); CC.ui.toast.error('Couldn’t update your bookmarks', err.message); });
    });
  }

  /* ------------------------------------------------------- StudentCard (ID) */
  function studentCard(s, o) {
    o = o || {};
    const me = CC.api.auth.currentUser();
    const avail = D.findAvailability(s.availability);
    const photo = s.avatar ? '<img src="' + U.esc(s.avatar) + '" alt="" loading="lazy">' : U.esc(U.initials(s.name));
    const shortUni = s.university.replace('University', 'Univ.');
    return '<article class="id-card">' +
      '<div class="id-card__issuer"><span>CampusConnect</span><span>' + U.esc(shortUni) + '</span></div>' +
      '<div class="id-card__body">' +
        '<div class="id-card__photo" style="' + CC.ui.avatarStyle(s.id) + '" aria-hidden="true">' + photo + '</div>' +
        '<div><h3 class="id-card__name"><a href="profile.html?id=' + encodeURIComponent(s.id) + '">' + U.esc(s.name) + '</a></h3>' +
          '<dl class="id-card__meta"><div><dt>Dept </dt><dd>' + U.esc(s.department) + '</dd></div><div><dt>Year </dt><dd>' + U.esc(s.academicYear) + '</dd></div>' + (me && s.studentId ? '<div><dt>ID </dt><dd class="tabular">' + U.esc(s.studentId) + '</dd></div>' : '') + '</dl>' +
        '</div>' +
      '</div>' +
      '<p class="id-card__bio">' + U.esc(s.bio) + '</p>' +
      '<div class="id-card__skills">' + skillList(s.skills, { max: o.maxSkills || 4, mine: o.highlight ? o.highlight : [], label: 'Skills' }) + '</div>' +
      '<div class="id-card__foot"><span><strong>' + s.completedProjects + '</strong> projects completed</span>' + (s.sample ? SAMPLE : badge(s.availability, avail.name)) + '</div>' +
      '<div class="id-card__strip" aria-hidden="true"></div>' +
    '</article>';
  }

  /* ------------------------------------------------------ NotificationItem */
  const N_ICON = { application: 'file-text', accepted: 'circle-check', rejected: 'circle-x', invitation: 'user-plus', profile: 'eye', deadline: 'hourglass', match: 'sparkles', message: 'message-square', admin: 'shield' };
  function notificationItem(n) {
    return '<li class="notif' + (n.read ? '' : ' is-unread') + '" data-id="' + n.id + '">' +
      '<span class="notif__icon" data-type="' + n.type + '">' + CC.icon(N_ICON[n.type] || 'bell', { size: 18 }) + '</span>' +
      '<div><p class="notif__title">' + (n.link ? '<a href="' + U.esc(n.link) + '" data-open-notif>' + U.esc(n.title) + '</a>' : U.esc(n.title)) + (n.read ? '' : '<span class="visually-hidden"> (unread)</span>') + '</p>' +
        '<p class="notif__desc">' + U.esc(n.description) + '</p><p class="notif__time"><time datetime="' + n.createdAt + '">' + U.timeAgo(n.createdAt) + '</time></p></div>' +
      '<div class="notif__actions">' +
        '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-toggle-read data-tip="' + (n.read ? 'Mark as unread' : 'Mark as read') + '" aria-label="' + (n.read ? 'Mark as unread' : 'Mark as read') + '">' + CC.icon(n.read ? 'bell' : 'check', { size: 16 }) + '</button>' +
        '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-remove-notif data-tip="Remove" aria-label="Remove notification">' + CC.icon('x', { size: 16 }) + '</button>' +
      '</div></li>';
  }

  /* --------------------------------------------------------- DashboardStat */
  function dashboardStat(o) {
    return '<div class="stat"><span class="stat__value" data-count="' + o.value + '">0</span>' +
      '<span class="stat__label">' + (o.icon ? CC.icon(o.icon, { size: 16 }) : '') + U.esc(o.label) + '</span>' +
      (o.note ? '<span class="stat__delta">' + U.esc(o.note) + '</span>' : '') + '</div>';
  }
  function animateStats(root) { U.qsa('[data-count]', root).forEach((el) => U.countUp(el, Number(el.dataset.count), 1000)); }

  /* --------------------------------------------------------- ProfileHeader */
  function profileHeader(s, o) {
    o = o || {};
    const photo = s.avatar ? '<img src="' + U.esc(s.avatar) + '" alt="Profile photo of ' + U.esc(s.name) + '">' : '<span aria-hidden="true">' + U.esc(U.initials(s.name)) + '</span>';
    const links = s.links || {};
    const LINK_ICON = { github: 'github', linkedin: 'linkedin', website: 'globe', dribbble: 'dribbble', instagram: 'instagram' };
    const LINK_NAME = { github: 'GitHub', linkedin: 'LinkedIn', website: 'Website', dribbble: 'Dribbble', instagram: 'Instagram' };
    const social = Object.keys(links).filter((k) => links[k]).map((k) => '<a class="btn btn--secondary btn--icon" href="' + U.esc(links[k]) + '" target="_blank" rel="noopener" aria-label="' + LINK_NAME[k] + ' (opens in a new tab)" data-tip="' + LINK_NAME[k] + '">' + CC.icon(LINK_ICON[k] || 'link', { size: 18 }) + '</a>').join('');
    const actions = s.sample ? SAMPLE : o.admin ? '' : o.isMe
      ? '<button type="button" class="btn btn--primary" data-edit-profile>' + CC.icon('pencil', { size: 18 }) + 'Edit profile</button>'
      : s.unclaimed ? badge('draft', 'Can’t get messages yet')
      : '<a class="btn btn--primary" href="messages.html?to=' + s.id + '">' + CC.icon('message-square', { size: 18 }) + 'Message</a><button type="button" class="btn btn--secondary" data-invite>' + CC.icon('user-plus', { size: 18 }) + 'Invite to project</button>';
    const admin = o.admin ? '<a class="btn btn--secondary" href="admin.html?tab=students&q=' + encodeURIComponent(s.id) + '">' + CC.icon('shield', { size: 18 }) + 'Manage as admin</a>' : '';
    return '<header class="profile-header">' +
      '<div class="profile-header__banner">' + CC.ui.sceneFor(s.id, { clear: 0 }) + '</div>' +
      '<div class="profile-header__inner">' +
        '<div class="profile-header__photo" style="' + CC.ui.avatarStyle(s.id) + '">' + photo + '</div>' +
        '<div><h1 class="profile-header__name">' + U.esc(s.name) + '</h1>' +
          '<div class="profile-header__meta"><span>' + CC.icon('building-2', { size: 16 }) + U.esc(s.university) + '</span><span>' + CC.icon('graduation-cap', { size: 16 }) + U.esc(s.department) + ', ' + U.esc(s.academicYear) + '</span>' + badge(s.availability, D.findAvailability(s.availability).name) + '</div>' +
        '</div>' +
        '<div class="profile-header__actions">' + social + actions + admin + '</div>' +
      '</div></header>';
  }

  CC.ui.skillTag = skillTag;
  CC.ui.skillList = skillList;
  CC.ui.badge = badge;
  CC.ui.seats = seats;
  CC.ui.projectCard = projectCard;
  CC.ui.bindBookmarks = bindBookmarks;
  CC.ui.studentCard = studentCard;
  CC.ui.notificationItem = notificationItem;
  CC.ui.dashboardStat = dashboardStat;
  CC.ui.animateStats = animateStats;
  CC.ui.profileHeader = profileHeader;
  CC.ui.STATUS_LABEL = STATUS_LABEL;
})(window.CC = window.CC || {});
