/**
 * Discover students: search by name/skill, filter by department, interest
 * category, availability and skills; sort; load more.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const D = CC.data;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  const BATCH = 8;
  const SORTS = [{ value: 'recent', label: 'Recently active' }, { value: 'experienced', label: 'Most experienced' }, { value: 'projects', label: 'Most projects' }];

  CC.pages.students = function (main, ctx) {
    main.innerHTML = ui.loading('Loading students…');
    return CC.api.students.list({}).then((all) => draw(main, ctx, all));
  };

  function draw(main, ctx, all) {
    const count = (fn) => all.filter(fn).length;
    const popular = Object.entries(all.flatMap((s) => s.skills).reduce((m, s) => { m[s] = (m[s] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]).map((e) => e[0]).slice(0, 18);
    const state = { q: U.param('q') || '', skills: (U.param('skills') || '').split(',').filter(Boolean), departments: [], categories: [], availability: [], sort: U.param('sort') || 'recent', shown: BATCH };

    const groups = [
      { key: 'availability', title: 'Availability', options: D.AVAILABILITY.map((a) => ({ value: a.id, label: a.name, count: count((s) => s.availability === a.id) })) },
      { key: 'categories', title: 'Interested in', options: D.CATEGORIES.map((c) => ({ value: c.id, label: c.name, count: count((s) => s.interests.includes(c.id)) })).filter((o) => o.count) },
      { key: 'departments', title: 'Department', options: D.DEPARTMENTS.map((d) => ({ value: d, label: d, count: count((s) => s.department === d) })).filter((o) => o.count) }
    ];

    const open = ctx.mode === 'public' ? '<div class="container">' : '';
    const close = ctx.mode === 'public' ? '</div>' : '';
    main.innerHTML = open +
      '<header class="dir-head has-scene page-enter">' + CC.ui.scene('lawn') + '<div><h1 class="dir-head__title">Discover students</h1><p class="dir-head__sub">Find collaborators by what they can do. Search a skill like “Figma” or “Python”, or a department.</p></div>' +
        '<div class="dir-head__count" aria-live="polite"><strong data-total>' + all.length + '</strong><span>students</span></div></header>' +
      '<div class="dir-bar">' + ui.searchBar({ id: 'student-search', placeholder: 'Search by name, skill or department', value: state.q, label: 'Search students' }) +
        '<label class="visually-hidden" for="sort">Sort students</label><select class="select" id="sort">' + SORTS.map((s) => '<option value="' + s.value + '"' + (s.value === state.sort ? ' selected' : '') + '>' + s.label + '</option>').join('') + '</select>' +
        '<span></span><button type="button" class="btn btn--secondary filter-open-btn" aria-controls="filters" aria-expanded="false">' + CC.icon('sliders-horizontal', { size: 18 }) + 'Filters</button></div>' +
      '<div class="filter-layout" style="margin-top:var(--space-6)">' +
        '<form class="filter-panel" id="filters" aria-label="Filters" onsubmit="return false">' +
          '<div class="filter-panel__head"><h2 class="h5">Filters</h2><button type="button" class="btn btn--ghost btn--icon" data-filter-close aria-label="Close filters">' + CC.icon('x') + '</button></div>' +
          '<fieldset class="filter-group" style="border:0;padding:0"><legend class="filter-group__title" style="width:100%;margin-bottom:var(--space-3)">Skills</legend><div class="skill-filter">' +
            popular.map((s) => '<button type="button" class="tag" data-skill="' + U.esc(s) + '" aria-pressed="' + state.skills.includes(s) + '">' + U.esc(s) + '</button>').join('') + '</div></fieldset>' +
          ui.filterPanel(groups, state) +
          '<button type="button" class="btn btn--secondary btn--block" data-clear-all>Clear all filters</button>' +
        '</form>' +
        '<section aria-label="Students"><div class="active-filters" data-active></div><div class="grid-ids" data-results>' + ui.skeletonCards(4) + '</div><div data-more></div></section>' +
      '</div>' + close;

    const results = main.querySelector('[data-results]');
    const form = main.querySelector('#filters');
    ui.bindFilterDrawer(form, main.querySelector('.filter-open-btn'));

    function renderActive() {
      const a = [];
      if (state.q) a.push(['q', '', 'Search: “' + state.q + '”']);
      state.skills.forEach((s) => a.push(['skills', s, s]));
      ['availability', 'categories', 'departments'].forEach((k) => state[k].forEach((v) => a.push([k, v, k === 'availability' ? D.findAvailability(v).name : k === 'categories' ? D.findCategory(v).name : v])));
      main.querySelector('[data-active]').innerHTML = a.map((x) => '<button type="button" class="chip chip--remove" data-remove-filter="' + x[0] + '" data-value="' + U.esc(x[1]) + '" aria-label="Remove filter ' + U.esc(x[2]) + '">' + U.esc(x[2]) + CC.icon('x', { size: 14 }) + '</button>').join('') + (a.length > 1 ? '<button type="button" class="btn btn--text btn--sm" data-clear-all>Clear all</button>' : '');
    }

    let token = 0;
    function run(keep) {
      if (!keep) state.shown = BATCH;
      renderActive();
      const t = ++token;
      CC.api.students.list(state).then((list) => {
        if (t !== token) return;
        main.querySelector('[data-total]').textContent = list.length;
        main.querySelector('[data-total]').nextElementSibling.textContent = list.length === 1 ? 'student' : 'students';
        const highlight = state.skills.concat(state.q ? [state.q] : []);
        if (!list.length) {
          results.innerHTML = '<div style="grid-column:1/-1">' + ui.emptyState({ art: 'people', title: 'No students match yet', message: 'Try fewer filters or a broader skill. You can also post a project and let people come to you.', action: { label: 'Clear all filters', icon: 'refresh-cw' } }) + '</div>';
          results.querySelector('[data-empty-action]').addEventListener('click', clearAll);
        } else {
          const prev = results.children.length;
          results.innerHTML = list.slice(0, state.shown).map((s, i) => '<div class="' + (keep && i >= prev ? 'page-enter' : '') + '">' + ui.studentCard(s, { highlight: highlight }) + '</div>').join('');
        }
        ui.loadMore(main.querySelector('[data-more]'), Math.min(state.shown, list.length), list.length, () => { state.shown += BATCH; run(true); });
      });
    }
    function clearAll() {
      Object.assign(state, { q: '', skills: [], departments: [], categories: [], availability: [] });
      main.querySelector('#student-search').value = ''; main.querySelector('.searchbar__clear').hidden = true;
      U.qsa('input', form).forEach((i) => { i.checked = false; });
      U.qsa('[data-skill]', form).forEach((b) => b.setAttribute('aria-pressed', 'false'));
      run();
    }

    ui.bindSearch(main.querySelector('.dir-bar .searchbar'), (q) => { state.q = q; run(); });
    main.querySelector('#sort').addEventListener('change', (e) => { state.sort = e.target.value; run(); });
    form.addEventListener('change', () => { Object.assign(state, ui.readFilters(form, groups)); run(); });
    U.on(form, 'click', '[data-skill]', (e, b) => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); state.skills = on ? state.skills.concat(b.dataset.skill) : state.skills.filter((x) => x !== b.dataset.skill); run(); });
    U.on(main, 'click', '[data-clear-all]', clearAll);
    U.on(main, 'click', '[data-remove-filter]', (e, b) => {
      const k = b.dataset.removeFilter, v = b.dataset.value;
      if (k === 'q') { state.q = ''; main.querySelector('#student-search').value = ''; main.querySelector('.searchbar__clear').hidden = true; }
      else {
        state[k] = state[k].filter((x) => x !== v);
        const box = form.querySelector('input[name="' + k + '"][value="' + CSS.escape(v) + '"]'); if (box) box.checked = false;
        const sk = form.querySelector('[data-skill="' + CSS.escape(v) + '"]'); if (sk) sk.setAttribute('aria-pressed', 'false');
      }
      run();
    });
    run();
  }
})(window.CC = window.CC || {});
