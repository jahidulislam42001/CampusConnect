/**
 * Explore projects: search, type chips, filter panel (category, skills,
 * compensation, deadline, department), sorting, grid/list view, pagination,
 * bookmarks, URL-synced state and an empty state.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const D = CC.data;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  const PER_PAGE = 9;
  const SORTS = [
    { value: 'newest', label: 'Newest first' }, { value: 'deadline', label: 'Deadline soonest' },
    { value: 'match', label: 'Best match for me' }, { value: 'applicants', label: 'Fewest applicants' }, { value: 'budget', label: 'Highest budget' }
  ];

  CC.pages.explore = function (main, ctx) {
    main.innerHTML = ui.loading('Loading projects…');
    return CC.api.projects.list({}).then((all) => draw(main, ctx, all));
  };

  /** allProjects: every open project, for the numbers next to each filter. */
  function draw(main, ctx, allProjects) {
    const me = CC.api.auth.currentUser();
    const count = (fn) => allProjects.filter(fn).length;
    const popularSkills = Object.entries(allProjects.flatMap((p) => p.requiredSkills).reduce((m, s) => { m[s] = (m[s] || 0) + 1; return m; }, {}))
      .sort((a, b) => b[1] - a[1]).map((e) => e[0]).slice(0, 16);

    const state = {
      q: U.param('q') || '',
      types: (U.param('type') || '').split(',').filter(Boolean),
      categories: (U.param('category') || '').split(',').filter(Boolean),
      skills: (U.param('skills') || '').split(',').filter(Boolean),
      paid: U.param('paid') || 'all',
      deadline: U.param('deadline') || 'any',
      departments: [],
      bookmarked: U.param('saved') === '1',
      sort: U.param('sort') || (me ? 'newest' : 'newest'),
      view: localStorage.getItem('cc:view:explore') || 'grid',
      page: 1
    };
    if (state.sort === 'match' && !me) state.sort = 'newest';

    const groups = [
      { key: 'categories', title: 'Category', options: D.CATEGORIES.map((c) => ({ value: c.id, label: c.name, count: count((p) => p.category === c.id) })) },
      { key: 'paid', title: 'Compensation', type: 'radio', options: [{ value: 'all', label: 'Paid and unpaid' }, { value: 'paid', label: 'Paid only', count: count((p) => p.budget && p.budget.amount) }, { value: 'unpaid', label: 'Unpaid only', count: count((p) => !p.budget || !p.budget.amount) }] },
      { key: 'deadline', title: 'Deadline', type: 'radio', options: [{ value: 'any', label: 'Any time' }, { value: '7', label: 'Within 7 days' }, { value: '14', label: 'Within 14 days' }, { value: '30', label: 'Within 30 days' }] },
      { key: 'departments', title: 'Owner’s department', options: D.DEPARTMENTS.map((d) => ({ value: d, label: d, count: count((p) => p.owner && p.owner.department === d) })).filter((o) => o.count) }
    ];

    const wrapOpen = ctx.mode === 'public' ? '<div class="container">' : '';
    const wrapClose = ctx.mode === 'public' ? '</div>' : '';
    main.innerHTML = wrapOpen +
      '<header class="dir-head has-scene page-enter">' + CC.ui.scene('board') + '<div><h1 class="dir-head__title">Explore projects</h1><p class="dir-head__sub">Freelance gigs, side projects, coursework and research looking for collaborators.' + (me ? ' Open a project to see which of its skills you have.' : '') + '</p></div>' +
        '<div class="dir-head__count" aria-live="polite"><strong data-total>' + allProjects.length + '</strong><span>open projects</span></div></header>' +
      '<div class="dir-bar">' + ui.searchBar({ id: 'project-search', placeholder: 'Search by title, skill or owner', value: state.q, label: 'Search projects' }) +
        '<label class="visually-hidden" for="sort">Sort projects</label><select class="select" id="sort">' + SORTS.filter((s) => me || s.value !== 'match').map((s) => '<option value="' + s.value + '"' + (s.value === state.sort ? ' selected' : '') + '>' + s.label + '</option>').join('') + '</select>' +
        '<div class="view-toggle" role="group" aria-label="Layout"><button type="button" data-view="grid" aria-label="Grid view">' + CC.icon('layout-grid', { size: 18 }) + '</button><button type="button" data-view="list" aria-label="List view">' + CC.icon('list', { size: 18 }) + '</button></div>' +
        '<button type="button" class="btn btn--secondary filter-open-btn" aria-controls="filters" aria-expanded="false">' + CC.icon('sliders-horizontal', { size: 18 }) + 'Filters</button>' +
      '</div>' +
      '<div class="type-chips" role="group" aria-label="Project type">' +
        '<button type="button" class="chip" data-type-chip="">All types<span class="chip__count">' + allProjects.length + '</span></button>' +
        D.PROJECT_TYPES.map((t) => '<button type="button" class="chip" data-type-chip="' + t.id + '">' + t.name + '<span class="chip__count">' + count((p) => p.projectType === t.id) + '</span></button>').join('') +
        (me ? '<button type="button" class="chip" data-saved-chip>' + CC.icon('bookmark', { size: 16 }) + 'Saved</button>' : '') +
      '</div>' +
      '<div class="filter-layout">' +
        '<form class="filter-panel" id="filters" aria-label="Filters" onsubmit="return false">' +
          '<div class="filter-panel__head"><h2 class="h5">Filters</h2><button type="button" class="btn btn--ghost btn--icon" data-filter-close aria-label="Close filters">' + CC.icon('x') + '</button></div>' +
          ui.filterPanel(groups.slice(0, 1), state) +
          '<fieldset class="filter-group" style="border:0;padding:0"><legend class="filter-group__title" style="width:100%;margin-bottom:var(--space-3)">Skills</legend><div class="skill-filter">' +
            popularSkills.map((s) => '<button type="button" class="tag" data-skill="' + U.esc(s) + '" aria-pressed="' + state.skills.includes(s) + '">' + U.esc(s) + '</button>').join('') + '</div></fieldset>' +
          ui.filterPanel(groups.slice(1), state) +
          '<button type="button" class="btn btn--secondary btn--block" data-clear-all>Clear all filters</button>' +
        '</form>' +
        '<section aria-label="Results"><div class="active-filters" data-active></div><div data-results class="results">' + ui.skeletonCards(6) + '</div><div class="results-foot" data-pager></div></section>' +
      '</div>' + wrapClose;

    const results = main.querySelector('[data-results]');
    const form = main.querySelector('#filters');
    ui.bindFilterDrawer(form, main.querySelector('.filter-open-btn'));
    ui.bindBookmarks(results, (id, on) => { if (state.bookmarked && !on) run(); });

    function syncUrl() {
      const p = new URLSearchParams();
      if (state.q) p.set('q', state.q);
      if (state.types.length) p.set('type', state.types.join(','));
      if (state.categories.length) p.set('category', state.categories.join(','));
      if (state.skills.length) p.set('skills', state.skills.join(','));
      if (state.paid !== 'all') p.set('paid', state.paid);
      if (state.deadline !== 'any') p.set('deadline', state.deadline);
      if (state.bookmarked) p.set('saved', '1');
      if (state.sort !== 'newest') p.set('sort', state.sort);
      history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
    }

    function renderChips() {
      U.qsa('[data-type-chip]', main).forEach((c) => c.setAttribute('aria-pressed', c.dataset.typeChip ? state.types.includes(c.dataset.typeChip) : !state.types.length));
      const saved = main.querySelector('[data-saved-chip]'); if (saved) saved.setAttribute('aria-pressed', state.bookmarked);
      U.qsa('.view-toggle button', main).forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === state.view));
      const active = [];
      if (state.q) active.push(['q', state.q, 'Search: “' + state.q + '”']);
      state.types.forEach((t) => active.push(['types', t, D.findType(t).name]));
      state.categories.forEach((c) => active.push(['categories', c, D.findCategory(c).name]));
      state.skills.forEach((s) => active.push(['skills', s, s]));
      if (state.paid !== 'all') active.push(['paid', 'all', state.paid === 'paid' ? 'Paid only' : 'Unpaid only']);
      if (state.deadline !== 'any') active.push(['deadline', 'any', 'Due within ' + state.deadline + ' days']);
      state.departments.forEach((d) => active.push(['departments', d, d]));
      if (state.bookmarked) active.push(['bookmarked', false, 'Saved projects']);
      main.querySelector('[data-active]').innerHTML = active.map((a) => '<button type="button" class="chip chip--remove" data-remove-filter="' + a[0] + '" data-value="' + U.esc(a[1]) + '" aria-label="Remove filter ' + U.esc(a[2]) + '">' + U.esc(a[2]) + CC.icon('x', { size: 14 }) + '</button>').join('') +
        (active.length > 1 ? '<button type="button" class="btn btn--text btn--sm" data-clear-all>Clear all</button>' : '');
    }

    let token = 0;
    function run(keepPage) {
      if (!keepPage) state.page = 1;
      renderChips(); syncUrl();
      results.classList.add('is-loading');
      const t = ++token;
      CC.api.projects.list(state).then((list) => {
        if (t !== token) return;
        results.classList.remove('is-loading');
        main.querySelector('[data-total]').textContent = list.length;
        main.querySelector('[data-total]').nextElementSibling.textContent = list.length === 1 ? 'matching project' : 'matching projects';
        const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
        state.page = Math.min(state.page, pages);
        const slice = list.slice((state.page - 1) * PER_PAGE, state.page * PER_PAGE);
        results.className = 'results ' + (state.view === 'list' ? 'is-list' : 'grid-cards');
        if (!list.length) {
          results.className = 'results';
          results.innerHTML = ui.emptyState({ art: 'search', title: state.bookmarked ? 'No saved projects match' : 'No projects match these filters', message: 'Try removing a filter or searching for a broader skill. New projects are posted every day.', action: { label: 'Clear all filters', icon: 'refresh-cw' } });
          const b = results.querySelector('[data-empty-action]'); if (b) b.addEventListener('click', clearAll);
        } else {
          results.innerHTML = slice.map((p) => ui.projectCard(p, { variant: state.view === 'list' ? 'row' : 'card', showMatch: !!me && state.sort === 'match' })).join('');
        }
        ui.pagination(main.querySelector('[data-pager]'), state.page, pages, (n) => { state.page = n; run(true); main.querySelector('.dir-bar').scrollIntoView({ behavior: U.reducedMotion() ? 'auto' : 'smooth', block: 'start' }); });
      });
    }

    function clearAll() {
      Object.assign(state, { q: '', types: [], categories: [], skills: [], paid: 'all', deadline: 'any', departments: [], bookmarked: false });
      main.querySelector('#project-search').value = ''; main.querySelector('.searchbar__clear').hidden = true;
      U.qsa('input', form).forEach((i) => { i.checked = i.type === 'radio' && (i.value === 'all' || i.value === 'any'); });
      U.qsa('[data-skill]', form).forEach((b) => b.setAttribute('aria-pressed', 'false'));
      run();
    }

    ui.bindSearch(main.querySelector('.dir-bar .searchbar'), (q) => { state.q = q; run(); });
    main.querySelector('#sort').addEventListener('change', (e) => { state.sort = e.target.value; run(); });
    U.on(main, 'click', '[data-view]', (e, b) => { state.view = b.dataset.view; localStorage.setItem('cc:view:explore', state.view); run(true); });
    U.on(main, 'click', '[data-type-chip]', (e, c) => {
      const t = c.dataset.typeChip;
      if (!t) state.types = []; else state.types = state.types.includes(t) ? state.types.filter((x) => x !== t) : state.types.concat(t);
      run();
    });
    U.on(main, 'click', '[data-saved-chip]', () => { state.bookmarked = !state.bookmarked; run(); });
    U.on(form, 'click', '[data-skill]', (e, b) => {
      const s = b.dataset.skill; const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on); state.skills = on ? state.skills.concat(s) : state.skills.filter((x) => x !== s); run();
    });
    form.addEventListener('change', () => { const v = ui.readFilters(form, groups); state.categories = v.categories; state.paid = v.paid; state.deadline = v.deadline; state.departments = v.departments; run(); });
    U.on(main, 'click', '[data-clear-all]', clearAll);
    U.on(main, 'click', '[data-remove-filter]', (e, b) => {
      const k = b.dataset.removeFilter, v = b.dataset.value;
      if (k === 'q') { state.q = ''; main.querySelector('#project-search').value = ''; main.querySelector('.searchbar__clear').hidden = true; }
      else if (k === 'paid' || k === 'deadline') { state[k] = v; const r = form.querySelector('input[name="' + k + '"][value="' + v + '"]'); if (r) r.checked = true; }
      else if (k === 'bookmarked') state.bookmarked = false;
      else { state[k] = state[k].filter((x) => x !== v); const box = form.querySelector('input[name="' + k + '"][value="' + CSS.escape(v) + '"]'); if (box) box.checked = false; const sk = form.querySelector('[data-skill="' + CSS.escape(v) + '"]'); if (sk) sk.setAttribute('aria-pressed', 'false'); }
      run();
    });

    run();
  }
})(window.CC = window.CC || {});
