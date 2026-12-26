/**
 * Project details: overview, requirements, deliverables, skills, team seat map,
 * fact sheet with countdown, and the application form (with success state).
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const D = CC.data;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  function seatMap(p) {
    const members = p.teamMembers.map((m) => Object.assign({}, m, { student: CC.api.students.getSync(m.studentId) })).filter((m) => m.student);
    const leader = members.find((m) => m.isLeader);
    const taken = members.filter((m) => !m.isLeader);
    const usedIds = new Set();
    const rows = p.requiredRoles.map((r) => {
      const inRole = taken.filter((m) => !usedIds.has(m.studentId) && m.role.toLowerCase() === r.title.toLowerCase()).slice(0, r.count);
      inRole.forEach((m) => usedIds.add(m.studentId));
      return { role: r, filled: inRole, open: Math.max(0, r.count - inRole.length) };
    });
    const extras = taken.filter((m) => !usedIds.has(m.studentId));
    const openTotal = rows.reduce((n, r) => n + r.open, 0);
    const total = rows.reduce((n, r) => n + r.role.count, 0);
    const person = (m, lead) => '<span class="seat">' + ui.avatar(m.student, 'md') + '<span>' + (lead ? '<span class="seat__lead">Team leader</span>' : '') + '<a href="profile.html?id=' + m.studentId + '">' + U.esc(m.student.name) + '</a><span class="caption" style="display:block">' + U.esc(m.role) + '</span></span></span>';
    const openSeat = (role) => '<button type="button" class="seat seat--open" data-apply-role="' + U.esc(role) + '"' + (p.status !== 'active' || p.sample || p.banned || (CC.api.auth.currentUser() || {}).admin ? ' disabled' : '') + '><span class="seat__plus">' + CC.icon('plus', { size: 16 }) + '</span>Open seat</button>';
    return '<div class="seatmap">' +
      '<div class="seatmap__summary"><span><strong style="color:var(--color-text)">' + (total - openTotal) + ' of ' + total + '</strong> seats filled</span><div class="progress"><span style="--value:' + (total ? Math.round((total - openTotal) / total * 100) : 0) + '%"></span></div>' +
        (openTotal ? '<span>Still needed: ' + rows.filter((r) => r.open).map((r) => U.esc(r.role.title) + (r.open > 1 ? ' ×' + r.open : '')).join(', ') + '</span>' : '<span class="text-success">Team is complete</span>') + '</div>' +
      (leader ? '<div class="seatmap__role"><p class="seatmap__role-name">Leader<span>Posted the project</span></p><div class="seatmap__seats">' + person(leader, true) + '</div></div>' : '') +
      rows.map((r) => '<div class="seatmap__role"><p class="seatmap__role-name">' + U.esc(r.role.title) + '<span>' + r.filled.length + ' of ' + r.role.count + ' filled</span></p><div class="seatmap__seats">' +
        r.filled.map((m) => person(m)).join('') + Array.from({ length: r.open }, () => openSeat(r.role.title)).join('') + '</div></div>').join('') +
      (extras.length ? '<div class="seatmap__role"><p class="seatmap__role-name">Other members</p><div class="seatmap__seats">' + extras.map((m) => person(m)).join('') + '</div></div>' : '') +
    '</div>';
  }

  /** Tells the owner why their project is hidden, and gives admins a way to the panel. */
  function adminNotice(p, me) {
    if (p.banned) return '<div class="ban-note" role="note">' + CC.icon('circle-alert', { size: 20 }) + '<div><strong>An admin banned this project</strong><p>Other students can’t see it.' + (p.banned.reason ? ' Reason: ' + U.esc(p.banned.reason) : '') + '</p></div>' + (me && me.admin ? adminLink('projects', p.id) : '') + '</div>';
    return '';
  }
  const adminLink = (tab, id) => '<a class="btn btn--secondary btn--sm" href="admin.html?tab=' + tab + '&q=' + encodeURIComponent(id) + '">' + CC.icon('shield', { size: 16 }) + 'Manage as admin</a>';

  function applySection(p, me) {
    if (p.banned || (me && me.admin)) return ''; // admins look after projects, they don't join them
    if (p.sample) return '<section class="apply" id="apply"><div class="apply__head"><div><h2>This is a sample project</h2><p>It shows how CampusConnect works, so you can’t apply to it. Look for projects without the “Sample” label, or post your own.</p></div><a class="btn btn--primary" href="post-project.html">Post a project</a></div></section>';
    if (p.status !== 'active') return '<section class="apply"><div class="apply__head"><div><h2>Applications are closed</h2><p>This project is ' + (p.status === 'completed' ? 'completed' : 'not published yet') + '.</p></div></div></section>';
    if (!me) return '<section class="apply" id="apply"><div class="apply__head"><div><h2>Apply to join</h2><p>Log in or create a free account to send a proposal to ' + U.esc(p.owner.name.split(' ')[0]) + '.</p></div><div class="cluster"><a class="btn btn--primary" href="login.html?next=' + encodeURIComponent('project.html?id=' + p.id) + '">Log in to apply</a><a class="btn btn--secondary" href="register.html">Sign up</a></div></div></section>';
    if (p.ownerId === me.id) return '<section class="apply" id="apply"><div class="apply__head"><div><h2>This is your project</h2><p>' + U.plural(p.applicants, 'student') + ' have shown interest. Review proposals and build your team.</p></div><div class="cluster"><a class="btn btn--primary" href="my-projects.html?project=' + p.id + '">Review applicants</a><a class="btn btn--secondary" href="post-project.html?edit=' + p.id + '">Edit project</a></div></div></section>';
    if (p.teamMembers.some((m) => m.studentId === me.id)) return '<section class="apply" id="apply"><div class="apply__head"><div><h2>You’re on this team</h2><p>See milestones, members and activity on your team page.</p></div><a class="btn btn--primary" href="team.html?project=' + p.id + '">Open team page</a></div></section>';
    const existing = CC.api.applications.existing(p.id);
    if (existing) return appliedCard(existing);

    if (U.daysUntil(p.deadline) < 0) return '<section class="apply" id="apply"><div class="apply__head"><div><h2>Applications are closed</h2><p>The deadline was ' + U.formatDate(p.deadline) + '.</p></div></div></section>';

    const openRoles = p.requiredRoles.map((r) => r.title);
    const mine = me.skills.filter((s) => p.requiredSkills.map((x) => x.toLowerCase()).includes(s.toLowerCase()));
    return '<section class="apply" id="apply" aria-labelledby="apply-title"><div class="apply__head"><div><h2 id="apply-title">Apply to join</h2><p>Your proposal goes to ' + U.esc(p.owner.name) + ' along with your profile and portfolio.</p></div>' +
      '<span class="cluster">' + ui.avatar(me, 'sm') + '<span class="text-sm">Applying as <strong>' + U.esc(me.name) + '</strong></span></span></div>' +
      '<form data-apply novalidate>' +
        '<div class="apply__grid">' +
          ui.field({ id: 'role', label: 'Role you’re applying for', type: 'select', required: true, placeholder: 'Choose a role', options: openRoles }) +
          '<div class="field"><label class="field__label" for="skills-input"><span>Relevant skills<span class="req" aria-hidden="true">*</span></span></label><div data-skills></div><p class="field__error" id="skills-error">' + CC.icon('circle-alert', { size: 14 }) + '<span></span></p></div>' +
        '</div>' +
        ui.field({ id: 'introduction', label: 'Short introduction', type: 'textarea', rows: 3, required: true, max: 400, placeholder: 'Who you are, what you study and what you’re good at.', attrs: ' minlength="30"' }) +
        ui.field({ id: 'experience', label: 'Previous experience', type: 'textarea', rows: 3, required: true, max: 600, placeholder: 'Projects, internships or coursework that show you can do this role. Link to your work if you can.', attrs: ' minlength="20"' }) +
        '<div class="apply__grid">' +
          ui.field({ id: 'contribution', label: 'Expected contribution', type: 'textarea', rows: 4, required: true, max: 500, placeholder: 'What will you take on, and how many hours a week can you give?', attrs: ' minlength="20"' }) +
          ui.field({ id: 'motivation', label: 'Why you want to join', type: 'textarea', rows: 4, required: true, max: 500, placeholder: 'What draws you to this project?', attrs: ' minlength="20"' }) +
        '</div>' +
        '<div class="apply__actions"><span class="caption">Your skills that match this project are pre-filled.</span><button type="submit" class="btn btn--primary btn--lg">' + CC.icon('send', { size: 18 }) + 'Submit proposal</button></div>' +
      '</form><span hidden data-prefill="' + U.esc(JSON.stringify(mine)) + '"></span></section>';
  }

  function appliedCard(a) {
    return '<section class="apply" id="apply"><div class="applied-card"><span class="sent__icon" style="width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:var(--color-accent-soft);color:var(--color-accent)">' + CC.icon('file-text', { size: 24 }) + '</span>' +
      '<div><h2 style="font-size:1.75rem">You applied as ' + U.esc(a.role) + '</h2><p class="text-secondary text-sm" style="margin-top:4px">Sent ' + U.formatDate(a.createdAt) + ' · ' + ui.badge(a.status) + '</p></div>' +
      '<div class="cluster"><a class="btn btn--secondary" href="applications.html">My applications</a>' + (a.status === 'pending' ? '<button type="button" class="btn btn--danger-ghost" data-withdraw="' + a.id + '">Withdraw</button>' : '') + '</div></div></section>';
  }

  function countdown(iso) {
    const ms = new Date(iso) - Date.now();
    if (ms <= 0) return '';
    const d = Math.floor(ms / 86400000), h = Math.floor(ms % 86400000 / 3600000), m = Math.floor(ms % 3600000 / 60000);
    return '<div class="countdown" aria-label="Time left until the deadline"><div><strong>' + d + '</strong><span>days</span></div><div><strong>' + h + '</strong><span>hours</span></div><div><strong>' + m + '</strong><span>minutes</span></div></div>';
  }

  CC.pages.project = function (main, ctx) {
    const id = U.param('id');
    const me = CC.api.auth.currentUser();
    const wrap = (html) => ctx.mode === 'public' ? '<div class="container">' + html + '</div>' : html;
    if (!id) { location.replace('explore.html'); return; }

    return CC.api.projects.get(id).then((p) => {
      const type = D.findType(p.projectType), cat = D.findCategory(p.category);
      document.title = p.title + ' · CampusConnect';
      const canApply = p.status === 'active' && !p.banned && !(me && me.admin) && !p.sample && U.daysUntil(p.deadline) >= 0 && (!me || p.ownerId !== me.id);
      const paras = p.description.split(/\n+/).map((t) => '<p>' + U.esc(t) + '</p>').join('');
      main.innerHTML = wrap(
        '<a class="back-link" href="explore.html">' + CC.icon('arrow-left', { size: 16 }) + 'Back to projects</a>' + adminNotice(p, me) +
        '<header class="pd-head has-scene page-enter">' + ui.sceneFor(p.id) + '<div>' +
          '<div class="pd-head__kicker"><span class="type-label" data-type="' + p.projectType + '">' + type.name + '</span><span>' + CC.icon(cat.icon, { size: 16 }) + U.esc(cat.name) + '</span>' + (p.status !== 'active' ? ui.badge(p.status) : '') + '<span>' + CC.icon('calendar', { size: 16 }) + 'Posted ' + U.timeAgo(p.createdAt) + '</span></div>' +
          '<h1 class="pd-head__title">' + U.esc(p.title) + '</h1>' +
          '<p class="pd-head__owner">' + ui.avatar(p.owner, 'sm') + '<span>Posted by <a href="profile.html?id=' + p.ownerId + '">' + U.esc(p.owner.name) + '</a> · ' + U.esc(p.owner.department) + ', ' + U.esc(p.owner.university) + '</span></p>' +
        '</div><div class="pd-head__actions">' + (me && me.admin && !p.banned && p.status !== 'draft' ? adminLink('projects', p.id) : '') +
          (me && !me.admin && !p.banned ? '<button type="button" class="icon-toggle" style="width:48px;height:48px" data-bookmark="' + p.id + '" aria-pressed="' + p.bookmarked + '" aria-label="Bookmark this project">' + CC.icon('bookmark', { size: 20 }) + '</button>' : '') +
          '<button type="button" class="btn btn--secondary" data-share>' + CC.icon('share-2', { size: 18 }) + 'Share</button>' +
          (canApply ? '<a class="btn btn--primary" href="#apply" data-goto-apply>Apply to join</a>' : '') +
        '</div></header>' +
        '<div class="pd"><div class="pd__main">' +
          '<section class="pd__section"><h2>About the project</h2><div class="pd__lead">' + ui.projectPicture(p) + '<p>' + U.esc(p.summary) + '</p></div><div class="pd__prose">' + paras + '</div></section>' +
          '<section class="pd__section"><h2>Required skills</h2>' + ui.skillList(p.requiredSkills, { mine: me ? me.skills : [], size: 'lg' }) + (me ? '<p class="caption" style="margin-top:var(--space-3)">Highlighted skills are ones on your profile.</p>' : '') + '</section>' +
          '<div class="pd__two">' +
            '<section class="pd__section"><h2>What the owner expects</h2>' + (p.requirements && p.requirements.length ? '<ul class="pd__list" role="list">' + p.requirements.map((r) => '<li>' + CC.icon('check', { size: 16 }) + '<span>' + U.esc(r) + '</span></li>').join('') + '</ul>' : '<p class="text-secondary">No specific requirements beyond the skills above.</p>') + '</section>' +
            '<section class="pd__section"><h2>Deliverables</h2><ul class="pd__list" role="list">' + (p.deliverables || []).map((r) => '<li>' + CC.icon('target', { size: 16 }) + '<span>' + U.esc(r) + '</span></li>').join('') + '</ul></section>' +
          '</div>' +
          '<section class="pd__section" aria-labelledby="team-title"><h2 id="team-title">Team composition</h2>' + seatMap(p) + '</section>' +
          '<div data-apply-wrap>' + applySection(p, me) + '</div>' +
        '</div>' +
        '<aside class="facts" aria-label="Project facts"><div class="facts__sheet">' +
          '<p class="facts__budget">' + U.formatBudget(p.budget) + '</p><p class="facts__budget-note">' + (p.budget && p.budget.amount ? (p.budget.unit === 'month' ? 'Paid monthly. Agreed directly with the owner.' : 'Fixed budget. Agreed directly with the owner.') : 'Unpaid. Credit and portfolio experience.') + '</p>' +
          countdown(p.deadline) +
          '<dl>' +
            '<div><dt>' + CC.icon('calendar', { size: 15 }) + 'Deadline</dt><dd>' + U.formatDate(p.deadline) + '</dd></div>' +
            '<div><dt>' + CC.icon('timer', { size: 15 }) + 'Duration</dt><dd>' + U.esc(p.duration) + '</dd></div>' +
            '<div><dt>' + CC.icon('award', { size: 15 }) + 'Level</dt><dd>' + U.esc(p.experienceLevel) + '</dd></div>' +
            '<div><dt>' + CC.icon('map-pin', { size: 15 }) + 'Works</dt><dd>' + U.esc(p.collabMethod) + '</dd></div>' +
            '<div><dt>' + CC.icon('users', { size: 15 }) + 'Team</dt><dd>' + p.seatsFilled + ' of ' + p.seatsTotal + ' seats</dd></div>' +
            '<div><dt>' + CC.icon('file-text', { size: 15 }) + 'Applicants</dt><dd>' + p.applicants + '</dd></div>' +
          '</dl>' +
          (canApply ? '<a class="btn btn--primary btn--block" href="#apply" data-goto-apply>Apply to join</a>' : '') +
        '</div>' +
        '<div class="owner-card">' + ui.avatar(p.owner, 'md') + '<div><a class="name" href="profile.html?id=' + p.ownerId + '">' + U.esc(p.owner.name) + '</a><p>' + U.esc(p.owner.university) + '</p></div>' +
          (me && !me.admin && me.id !== p.ownerId && !p.sample ? '<div class="cluster"><a class="btn btn--secondary btn--sm" href="messages.html?to=' + p.ownerId + '">' + CC.icon('message-square', { size: 16 }) + 'Message</a><a class="btn btn--ghost btn--sm" href="profile.html?id=' + p.ownerId + '">View profile</a></div>' : '') + '</div>' +
        '</aside></div>');

      ui.bindBookmarks(main);
      bindApply(main, p, me);

      U.on(main, 'click', '[data-share]', () => {
        const url = location.href;
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => ui.toast('Link copied', 'Share it with someone who fits the team.'), () => ui.toast.info('Copy this link', url));
      });
      U.on(main, 'click', '[data-goto-apply]', (e) => { e.preventDefault(); goToApply(main); });
      U.on(main, 'click', '[data-apply-role]', (e, b) => {
        if (!me) { location.href = 'login.html?next=' + encodeURIComponent('project.html?id=' + p.id); return; }
        const sel = main.querySelector('#role'); if (sel) { sel.value = b.dataset.applyRole; ui.validateField(sel); }
        goToApply(main);
      });
      if (location.hash === '#apply') setTimeout(() => goToApply(main), 300);
    }).catch((err) => {
      main.innerHTML = wrap(ui.emptyState({ art: 'folder', title: 'Project not found', message: err.message, action: { label: 'Explore projects', href: 'explore.html' } }));
    });
  };

  function goToApply(main) {
    const el = main.querySelector('#apply'); if (!el) return;
    el.scrollIntoView({ behavior: U.reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    const f = el.querySelector('select, textarea, input, a.btn'); if (f) setTimeout(() => f.focus({ preventScroll: true }), 400);
  }

  function bindApply(main, p, me) {
    const wrap = main.querySelector('[data-apply-wrap]');
    U.on(wrap, 'click', '[data-withdraw]', (e, b) => {
      ui.confirm({ title: 'Withdraw this application?', message: 'The owner will no longer see your proposal. You can apply again later.', confirmText: 'Withdraw', danger: true }).then((ok) => {
        if (!ok) return;
        CC.api.applications.withdraw(b.dataset.withdraw).then(() => { ui.toast('Application withdrawn', { type: 'info' }); wrap.innerHTML = applySection(p, me); setupForm(); CC.icons.hydrate(wrap); }).catch((err) => ui.toast.error('Couldn’t withdraw your application', err.message));
      });
    });
    function setupForm() {
      const form = wrap.querySelector('[data-apply]'); if (!form) return;
      const prefill = JSON.parse(wrap.querySelector('[data-prefill]').dataset.prefill || '[]');
      const tags = ui.tagInput(form.querySelector('[data-skills]'), { id: 'skills-input', values: prefill, suggestions: D.ALL_SKILLS, required: true, noun: 'skill', max: 10, placeholder: 'Add a skill' });
      ui.bindForm(form, (data) => {
        const btn = form.querySelector('[type="submit"]');
        ui.busy(btn, CC.api.applications.create({
          projectId: p.id, role: data.get('role'), relevantSkills: tags.get(),
          introduction: data.get('introduction'), experience: data.get('experience'), contribution: data.get('contribution'), motivation: data.get('motivation')
        })).then((app) => {
          wrap.querySelector('.apply').innerHTML = '<div class="success" role="status" tabindex="-1"><svg class="success__mark" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="38"/><path d="M26 43 l11 11 l21 -23"/></svg>' +
            '<h3>Proposal sent</h3><p>' + U.esc(p.owner.name) + ' will review your application for <strong>' + U.esc(app.role) + '</strong>. We’ll notify you when they accept or decline.</p>' +
            '<div class="cluster" style="justify-content:center"><a class="btn btn--primary" href="applications.html">Track my applications</a><a class="btn btn--secondary" href="explore.html">Keep exploring</a></div></div>';
          wrap.querySelector('.success').focus();
          ui.toast('Proposal sent', 'Your application for ' + p.title + ' was submitted.');
        }).catch((err) => ui.toast.error('Couldn’t send your proposal', err.message));
      });
    }
    setupForm();
  }
})(window.CC = window.CC || {});
