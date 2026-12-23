/**
 * My applications: status tabs (all / pending / accepted / rejected / withdrawn),
 * table of applications, proposal drawer, withdraw.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  const TABS = [['all', 'All'], ['pending', 'Pending'], ['accepted', 'Accepted'], ['rejected', 'Rejected'], ['withdrawn', 'Withdrawn']];
  const TYPE_COLOR = { freelance: 'var(--amber-500)', personal: 'var(--muted-200)', academic: 'var(--green-500)', research: 'var(--amber-300)' };

  CC.pages.applications = function (main) {
    let apps = [];
    let filter = U.param('status') || 'all';

    main.innerHTML =
      '<header class="page-head has-scene page-enter">' + CC.ui.scene('post') + '<div><h1 class="page-head__title">My applications</h1><p class="page-head__sub">Every proposal you’ve sent and where it stands.</p><div class="summary-line" data-summary></div></div>' +
        '<div class="page-head__actions"><a class="btn btn--primary" href="explore.html">' + CC.icon('compass', { size: 18 }) + 'Find more projects</a></div></header>' +
      '<div class="tabs" role="tablist" aria-label="Filter by status" data-tabs>' + TABS.map((t) => '<button type="button" class="tab" role="tab" data-value="' + t[0] + '" aria-selected="' + (t[0] === filter) + '">' + t[1] + '<span class="tab__count" data-count="' + t[0] + '">0</span></button>').join('') + '</div>' +
      '<div style="margin-top:var(--space-5)" data-list role="tabpanel">' + ui.loading('Loading your applications…') + '</div>';

    const list = main.querySelector('[data-list]');
    ui.initTabs(main.querySelector('[data-tabs]'), (v) => { filter = v; render(); history.replaceState(null, '', v === 'all' ? location.pathname : '?status=' + v); });

    function counts() {
      TABS.forEach((t) => { main.querySelector('[data-count="' + t[0] + '"]').textContent = t[0] === 'all' ? apps.length : apps.filter((a) => a.status === t[0]).length; });
      const pending = apps.filter((a) => a.status === 'pending').length, accepted = apps.filter((a) => a.status === 'accepted').length;
      main.querySelector('[data-summary]').innerHTML = '<span><strong>' + apps.length + '</strong> sent</span><span><strong>' + pending + '</strong> waiting for a reply</span><span><strong>' + accepted + '</strong> accepted</span>';
    }

    function render() {
      const rows = filter === 'all' ? apps : apps.filter((a) => a.status === filter);
      if (!rows.length) {
        list.innerHTML = ui.emptyState({ art: 'inbox', title: filter === 'all' ? 'No applications yet' : 'Nothing ' + (filter === 'rejected' ? 'here' : filter) + ' right now', message: filter === 'all' ? 'When you apply to a project, you can follow its status here.' : 'Applications with this status will show up here.', action: filter === 'all' ? { label: 'Explore projects', href: 'explore.html' } : null });
        return;
      }
      list.innerHTML = '<div class="table-wrap"><table class="table table--stack"><caption class="visually-hidden">Your applications</caption><thead><tr><th scope="col">Project</th><th scope="col">Owner</th><th scope="col">Role</th><th scope="col">Applied</th><th scope="col">Status</th><th scope="col"><span class="visually-hidden">Actions</span></th></tr></thead><tbody>' +
        rows.map((a) => '<tr>' +
          '<td class="cell-primary"><div class="app-project"><span class="app-project__dot" style="--type-color:' + TYPE_COLOR[a.project.projectType] + '" title="' + CC.data.findType(a.project.projectType).name + '"></span><a class="table__primary" href="project.html?id=' + a.projectId + '">' + U.esc(a.project.title) + '</a></div></td>' +
          '<td data-label="Owner"><span class="cluster" style="flex-wrap:nowrap">' + ui.avatar(a.project.owner, 'xs') + U.esc(a.project.owner.name) + '</span></td>' +
          '<td data-label="Role">' + U.esc(a.role) + '</td>' +
          '<td data-label="Applied" class="tabular">' + U.formatDate(a.createdAt) + '</td>' +
          '<td>' + ui.badge(a.status) + '</td>' +
          '<td class="cell-actions"><button type="button" class="btn btn--ghost btn--sm" data-view="' + a.id + '">Proposal</button><a class="btn btn--secondary btn--sm" href="project.html?id=' + a.projectId + '">View project</a>' + (a.status === 'pending' ? '<button type="button" class="btn btn--danger-ghost btn--sm" data-withdraw="' + a.id + '">Withdraw</button>' : '') + '</td>' +
        '</tr>').join('') + '</tbody></table></div>';
    }

    function load() { return CC.api.applications.mine().then((a) => { apps = a; counts(); render(); }); }

    U.on(list, 'click', '[data-view]', (e, b) => {
      const a = apps.find((x) => x.id === b.dataset.view);
      ui.modal({
        title: a.project.title, description: 'Your proposal for ' + a.role + ', sent ' + U.formatDate(a.createdAt) + '.', drawer: true,
        body: '<div class="proposal"><div>' + ui.badge(a.status) + '</div>' +
          [['Introduction', a.introduction], ['Previous experience', a.experience], ['Expected contribution', a.contribution], ['Why you want to join', a.motivation]].filter((x) => x[1]).map((x) => '<div><h3>' + x[0] + '</h3><p>' + U.esc(x[1]) + '</p></div>').join('') +
          '<div><h3>Relevant skills</h3>' + ui.skillList(a.relevantSkills || []) + '</div></div>',
        footer: '<a class="btn btn--secondary" href="project.html?id=' + a.projectId + '">View project</a><button type="button" class="btn btn--primary" data-close>Done</button>'
      });
    });
    U.on(list, 'click', '[data-withdraw]', (e, b) => {
      const a = apps.find((x) => x.id === b.dataset.withdraw);
      ui.confirm({ title: 'Withdraw your application?', message: a.project.owner.name + ' will no longer see your proposal for ' + a.project.title + '.', confirmText: 'Withdraw', danger: true }).then((ok) => {
        if (!ok) return;
        CC.api.applications.withdraw(a.id).then(() => { ui.toast('Application withdrawn', { type: 'info', message: a.project.title }); load(); }).catch((err) => { ui.toast.error('Couldn’t withdraw your application', err.message); load(); });
      });
    });
    return load();
  };
})(window.CC = window.CC || {});
