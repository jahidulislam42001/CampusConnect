/**
 * My projects: active / draft / completed tabs; per project: view applicants
 * (accept/reject), manage team, edit, change status, delete (with confirmation).
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const D = CC.data;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  const TABS = [['active', 'Active'], ['draft', 'Drafts'], ['completed', 'Completed']];

  CC.pages['my-projects'] = function (main) {
    let projects = [];
    let apps = {};
    let tab = U.param('tab') || 'active';

    main.innerHTML =
      '<header class="page-head has-scene page-enter">' + CC.ui.scene('crane') + '<div><h1 class="page-head__title">My projects</h1><p class="page-head__sub">Projects you’ve posted. Review applicants, build your team and keep the status up to date.</p></div>' +
        '<div class="page-head__actions"><a class="btn btn--primary" href="post-project.html">' + CC.icon('plus', { size: 18 }) + 'Post a project</a></div></header>' +
      '<div class="tabs" role="tablist" aria-label="Project status" data-tabs>' + TABS.map((t) => '<button type="button" class="tab" role="tab" data-value="' + t[0] + '" aria-selected="' + (t[0] === tab) + '">' + t[1] + '<span class="tab__count" data-count="' + t[0] + '">0</span></button>').join('') + '</div>' +
      '<div class="mp-list" style="margin-top:var(--space-5)" data-list role="tabpanel">' + ui.skeletonCards(2) + '</div>';
    const list = main.querySelector('[data-list]');
    const tabs = ui.initTabs(main.querySelector('[data-tabs]'), (v) => { tab = v; render(); });

    function load() {
      return CC.api.projects.byOwner().then((ps) => {
        projects = ps;
        return Promise.all(ps.map((p) => CC.api.applications.forProject(p.id))).then((all) => { ps.forEach((p, i) => { apps[p.id] = all[i]; }); });
      }).then(() => {
        TABS.forEach((t) => { main.querySelector('[data-count="' + t[0] + '"]').textContent = projects.filter((p) => p.status === t[0]).length; });
        render();
      });
    }

    function row(p) {
      const a = apps[p.id] || [];
      const pending = a.filter((x) => x.status === 'pending').length;
      const type = D.findType(p.projectType);
      return '<article class="mp" data-id="' + p.id + '">' +
        '<div><div class="mp__top"><span class="type-label" data-type="' + p.projectType + '">' + type.name + '</span>' + ui.badge(p.banned ? 'banned' : p.status) + '<span>' + CC.icon('clock', { size: 14 }) + ' ' + (p.status === 'completed' ? 'Ended ' + U.formatDate(p.deadline) : U.deadlineText(p.deadline)) + '</span><span>Posted ' + U.formatDate(p.createdAt) + '</span></div>' +
          '<h2 class="mp__title"><a href="project.html?id=' + p.id + '">' + U.esc(p.title) + '</a></h2>' +
          '<div class="mp__stats"><span>' + ui.seats(p.seatsFilled, p.seatsTotal) + '<strong>' + p.seatsFilled + '/' + p.seatsTotal + '</strong> team seats filled</span>' +
            '<span>' + CC.icon('file-text', { size: 15 }) + '<strong>' + a.length + '</strong> application' + (a.length === 1 ? '' : 's') + '</span>' +
            (pending ? '<span class="mp__pending">' + CC.icon('circle-alert', { size: 15 }) + '<strong>' + pending + '</strong> waiting for review</span>' : '') +
            '<span>' + CC.icon('banknote', { size: 15 }) + U.formatBudget(p.budget) + '</span></div>' +
          (p.banned ? '<p class="mp__banned">An admin banned this project, so other students can’t see it. Reason: ' + U.esc(p.banned.reason) + '</p>' : '') +
        '</div>' +
        (p.banned ? '<div class="mp__actions"><button type="button" class="btn btn--danger-ghost btn--sm" data-delete="' + p.id + '">' + CC.icon('trash-2', { size: 16 }) + 'Delete project</button></div></article>' :
        '<div class="mp__actions">' +
          '<button type="button" class="btn btn--' + (pending ? 'primary' : 'secondary') + ' btn--sm" data-applicants="' + p.id + '">' + CC.icon('users', { size: 16 }) + 'Applicants' + (pending ? ' (' + pending + ')' : '') + '</button>' +
          (p.status !== 'draft' ? '<a class="btn btn--secondary btn--sm" href="team.html?project=' + p.id + '">' + CC.icon('layers', { size: 16 }) + 'Manage team</a>' : '') +
          '<a class="btn btn--secondary btn--sm" href="post-project.html?edit=' + p.id + '">' + CC.icon('pencil', { size: 16 }) + 'Edit</a>' +
          '<div class="dropdown" data-dropdown><button type="button" class="btn btn--ghost btn--icon btn--sm" data-dropdown-trigger aria-label="More actions for ' + U.esc(p.title) + '">' + CC.icon('ellipsis', { size: 18 }) + '</button>' +
            '<div class="dropdown__menu" role="menu"><p class="caption" style="padding:var(--space-2) var(--space-3)">Set status</p>' +
              TABS.map((t) => '<button type="button" class="dropdown__item" role="menuitemradio" aria-checked="' + (p.status === t[0]) + '" data-status="' + t[0] + '" data-id="' + p.id + '">' + CC.icon(t[0] === 'active' ? 'zap' : t[0] === 'draft' ? 'file-text' : 'circle-check', { size: 16 }) + (t[0] === 'draft' ? 'Draft' : t[1]) + (p.status === t[0] ? CC.icon('check', { size: 14, className: 'text-accent' }) : '') + '</button>').join('') +
              '<div class="dropdown__sep"></div><button type="button" class="dropdown__item dropdown__item--danger" role="menuitem" data-delete="' + p.id + '">' + CC.icon('trash-2', { size: 16 }) + 'Delete project</button>' +
            '</div></div>' +
        '</div></article>');
    }

    function render() {
      const rows = projects.filter((p) => p.status === tab);
      list.innerHTML = rows.length ? rows.map(row).join('') : ui.emptyState({
        art: 'folder', title: tab === 'draft' ? 'No drafts' : tab === 'completed' ? 'No completed projects yet' : 'No active projects',
        message: tab === 'draft' ? 'Save a project as a draft to finish it later.' : tab === 'completed' ? 'Mark a project as completed when the work is done. It will appear on your team members’ portfolios.' : 'Post a project to start receiving applications.',
        action: tab === 'completed' ? null : { label: 'Post a project', href: 'post-project.html' }
      });
      ui.initDropdowns(list);
    }

    /* ---- Applicants drawer ---- */
    function openApplicants(pid) {
      const p = projects.find((x) => x.id === pid);
      const m = ui.modal({ title: 'Applicants', description: p.title, drawer: true, size: 'lg', body: '<div data-applicants-body>' + ui.loading() + '</div>', footer: '<a class="btn btn--secondary" href="team.html?project=' + p.id + '">Manage team</a><button type="button" class="btn btn--primary" data-close>Done</button>' });
      const body = m.root.querySelector('[data-applicants-body]');
      function draw() {
        CC.api.applications.forProject(pid).then((list) => {
          apps[pid] = list;
          if (!list.length) { body.innerHTML = ui.emptyState({ art: 'people', title: 'No applications yet', message: 'Share your project or invite students from their profiles.', compact: true, action: { label: 'Discover students', href: 'students.html' } }); return; }
          const order = { pending: 0, accepted: 1, rejected: 2, withdrawn: 3 };
          list.sort((a, b) => order[a.status] - order[b.status]);
          body.innerHTML = list.map((a) => {
            const s = a.applicant;
            return '<article class="applicant" data-app="' + a.id + '"><div class="applicant__head">' + ui.avatar(s, 'md') +
              '<div><p class="applicant__name"><a href="profile.html?id=' + s.id + '">' + U.esc(s.name) + '</a></p><p class="applicant__meta">' + U.esc(s.department) + ' · ' + U.esc(s.university) + ' · applied ' + U.timeAgo(a.createdAt) + '</p></div>' + ui.badge(a.status) + '</div>' +
              '<p class="applicant__intro"><strong style="color:var(--color-text)">' + U.esc(a.role) + '.</strong> ' + U.esc(a.introduction) + '</p>' +
              ui.skillList(a.relevantSkills || [], { mine: p.requiredSkills, max: 6 }) +
              '<details><summary>Read full proposal' + CC.icon('chevron-down', { size: 14 }) + '</summary><div class="proposal">' +
                [['Previous experience', a.experience], ['Expected contribution', a.contribution], ['Why they want to join', a.motivation]].filter((x) => x[1]).map((x) => '<div><h3>' + x[0] + '</h3><p>' + U.esc(x[1]) + '</p></div>').join('') + '</div></details>' +
              (a.status === 'pending' ? '<div class="applicant__actions"><button type="button" class="btn btn--success-ghost btn--sm" data-accept="' + a.id + '">' + CC.icon('check', { size: 16 }) + 'Accept</button><button type="button" class="btn btn--danger-ghost btn--sm" data-reject="' + a.id + '">' + CC.icon('x', { size: 16 }) + 'Reject</button><a class="btn btn--ghost btn--sm" href="messages.html?to=' + s.id + '">' + CC.icon('message-square', { size: 16 }) + 'Message</a></div>' : '') +
            '</article>';
          }).join('');
        });
      }
      U.on(body, 'click', '[data-accept]', (e, b) => {
        const a = apps[pid].find((x) => x.id === b.dataset.accept);
        ui.busy(b, CC.api.applications.setStatus(a.id, 'accepted')).then(() => { ui.toast(a.applicant.name + ' joined the team', 'Added as ' + a.role + '.'); draw(); load(); }).catch((err) => { ui.toast.error('Couldn’t accept this application', err.message); draw(); });
      });
      U.on(body, 'click', '[data-reject]', (e, b) => {
        const a = apps[pid].find((x) => x.id === b.dataset.reject);
        ui.confirm({ title: 'Reject ' + a.applicant.name.split(' ')[0] + '’s application?', message: 'They’ll be notified that they weren’t selected for ' + a.role + '.', confirmText: 'Reject', danger: true }).then((ok) => {
          if (!ok) return;
          CC.api.applications.setStatus(a.id, 'rejected').then(() => { ui.toast('Application rejected', { type: 'info', message: a.applicant.name + ' has been notified.' }); draw(); load(); }).catch((err) => { ui.toast.error('Couldn’t reject this application', err.message); draw(); });
        });
      });
      draw();
    }

    U.on(list, 'click', '[data-applicants]', (e, b) => openApplicants(b.dataset.applicants));
    U.on(list, 'click', '[data-status]', (e, b) => {
      const p = projects.find((x) => x.id === b.dataset.id); const st = b.dataset.status;
      if (p.status === st) return;
      const go = () => CC.api.projects.update(p.id, { status: st }).then(() => { ui.toast('Status updated', p.title + ' is now ' + (st === 'draft' ? 'a draft' : st) + '.'); load().then(() => tabs.select(st)); }).catch((err) => ui.toast.error('Couldn’t change the status', err.message));
      if (st === 'completed') ui.confirm({ title: 'Mark as completed?', message: 'Applications will close and the project will appear in your team’s collaboration history.', confirmText: 'Mark completed', icon: 'circle-check' }).then((ok) => { if (ok) go(); });
      else go();
    });
    U.on(list, 'click', '[data-delete]', (e, b) => {
      const p = projects.find((x) => x.id === b.dataset.delete);
      ui.confirm({ title: 'Delete “' + p.title + '”?', message: 'The project and its ' + U.plural((apps[p.id] || []).length, 'application') + ' will be removed for everyone. This can’t be undone.', confirmText: 'Delete project', danger: true }).then((ok) => {
        if (!ok) return;
        const card = list.querySelector('[data-id="' + p.id + '"]'); if (card) card.classList.add('is-removing');
        CC.api.projects.remove(p.id).then(() => { ui.toast('Project deleted', { type: 'info', message: p.title }); load(); }).catch((err) => { if (card) card.classList.remove('is-removing'); ui.toast.error('Couldn’t delete the project', err.message); });
      });
    });

    return load().then(() => { const open = U.param('project'); if (open && projects.some((p) => p.id === open)) { const p = projects.find((x) => x.id === open); tabs.select(p.status); openApplicants(open); } });
  };
})(window.CC = window.CC || {});
