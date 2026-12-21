/**
 * Landing page: connection map (hero), sample stats, featured projects,
 * how-it-works progress rail, category index and featured students.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  CC.pages = CC.pages || {};

  /* ---------------------------------------------------------- Hero board
     A glass "Open projects" panel with a floating seat-fill card, a person
     chip whose activity line cycles, and glowing glyphs that drift around
     it. Rows light up one after another as if new applications arrive.   */
  function heroBoard(el) {
    const S = (id) => CC.api.students.getSync(id);
    const ROWS = [
      ['p-01', 'Pathshala AI: adaptive practice', 'Personal project', 'open'],
      ['p-02', 'Bangla Sign Language dataset', 'Research', 'open'],
      ['p-03', 'Club event check-in with QR codes', 'Freelance gig', 'soon'],
      ['p-04', 'Dhaka flood early-warning dashboard', 'Academic project', 'open'],
      ['p-05', 'Brand identity for a campus café', 'Freelance gig', 'open']
    ].map((r) => { const p = CC.api.projects && CC.store.get('projects').find((x) => x.id === r[0]); const cat = p && CC.data.CATEGORIES.find((c) => c.id === p.category); return { title: p ? p.title : r[1], type: p ? (CC.data.PROJECT_TYPES.find((t) => t.id === p.projectType) || {}).name || r[2] : r[2], icon: cat ? cat.icon : 'folder', state: r[3] }; });
    const labiba = S('stu-11');
    el.innerHTML =
      '<span class="hboard__glyph hboard__glyph--a" aria-hidden="true">&lt;/&gt;</span>' +
      '<span class="hboard__glyph hboard__glyph--b" aria-hidden="true">∑</span>' +
      '<span class="hboard__glyph hboard__glyph--c" aria-hidden="true">{ }</span>' +
      '<div class="hboard__stat"><div class="row-between"><span class="hboard__stat-label">Seats filled this week</span>' + CC.icon('circle-check', { size: 16 }) + '</div>' +
        '<strong class="hboard__stat-value"><span data-seat-pct>0</span>%</strong><span class="hboard__bar"><i data-seat-bar></i></span>' +
        '<span class="hboard__stat-foot"><i class="dot dot--ok"></i>48 joined <i class="dot dot--warn"></i>13 open</span></div>' +
      '<div class="hboard__panel"><div class="hboard__head"><span class="hboard__title"><i class="dot dot--ok dot--pulse"></i>Open projects</span><span class="hboard__filter">Filter by skill</span></div>' +
        '<ul class="hboard__rows" role="list">' + ROWS.map((r) =>
          '<li class="hboard__row"><span class="hboard__icon' + (r.state === 'soon' ? ' is-warn' : '') + '">' + CC.icon(r.icon, { size: 16 }) + '</span>' +
          '<span class="hboard__text"><strong>' + U.esc(r.title.split(':')[0]) + '</strong><span>' + U.esc(r.type) + '</span></span><i class="dot ' + (r.state === 'soon' ? 'dot--warn' : 'dot--ok') + '"></i></li>').join('') +
        '</ul></div>' +
      '<div class="hboard__person">' + CC.ui.avatar(labiba, 'md') + '<span><strong>' + U.esc(labiba.name) + '</strong><span data-person-line>Joined Pathshala AI</span></span></div>';

    // seat meter counts up once
    const pct = el.querySelector('[data-seat-pct]'); const bar = el.querySelector('[data-seat-bar]');
    setTimeout(() => { U.countUp(pct, 79, 1400); bar.style.width = '79%'; }, U.reducedMotion() ? 0 : 700);
    if (U.reducedMotion()) return;

    // rows light up in turn; the person chip's line changes with them
    const rows = U.qsa('.hboard__row', el); const line = el.querySelector('[data-person-line]');
    const short = (t) => t.split(':')[0].split(' ').slice(0, 3).join(' ');
    const VERBS = ['Joined', 'Applied to', 'Bookmarked', 'Was invited to', 'Messaged the owner of'];
    const LINES = ROWS.map((r, k) => VERBS[k] + ' ' + short(r.title));
    let i = 0, timer;
    function step() {
      rows.forEach((r, k) => r.classList.toggle('is-live', k === i));
      line.style.opacity = 0; setTimeout(() => { line.textContent = LINES[i]; line.style.opacity = 1; }, 200);
      i = (i + 1) % rows.length; timer = setTimeout(step, 2600);
    }
    timer = setTimeout(step, 1400);
    document.addEventListener('visibilitychange', () => { clearTimeout(timer); if (!document.hidden) timer = setTimeout(step, 800); });
  }

  /* ---------------------------------------------------------- Stats */
  function stats(el) {
    CC.api.platform.stats().then((s) => {
      const items = [[s.students, '+', 'Active students', 'teal'], [s.projects, '+', 'Published projects', 'amber'], [s.collaborations, '', 'Completed collaborations', 'teal'], [3, '×', 'More invites with a portfolio', 'mint']];
      el.innerHTML = items.map((it) => '<div class="stat-tile stat-tile--' + it[3] + ' reveal"><strong><span data-to="' + it[0] + '">0</span>' + it[1] + '</strong><span>' + it[2] + '</span></div>').join('');
      el.setAttribute('data-reveal-stagger', '');
      CC.motion.reveal(el);
      const io = new IntersectionObserver((entries) => {
        if (!entries[0].isIntersecting) return;
        U.qsa('[data-to]', el).forEach((n) => U.countUp(n, Number(n.dataset.to), 1600));
        io.disconnect();
      }, { threshold: 0.4 });
      io.observe(el);
    });
  }

  /* ---------------------------------------------------------- Featured projects */
  function featured(el) {
    CC.api.projects.featured().then((list) => {
      const [lead, ...rest] = list;
      el.innerHTML =
        '<div class="featured__lead reveal"><div class="art">' + CC.ui.art.thumb(lead.id, lead.category, lead.title) + '</div>' + CC.ui.projectCard(lead, { maxSkills: 5 }) + '</div>' +
        '<div class="featured__list" data-reveal-stagger>' + rest.slice(0, 4).map((p) => '<div class="reveal">' + CC.ui.projectCard(p, { variant: 'row' }) + '</div>').join('') + '</div>';
      CC.ui.bindBookmarks(el);
      CC.motion.reveal(el);
    });
  }

  /* ---------------------------------------------------------- Categories */
  function categories(el) {
    const counts = CC.api.platform.categoryCounts();
    el.innerHTML = CC.data.CATEGORIES.map((c) => {
      const n = counts[c.id] || 0;
      return '<a class="cat-card reveal" href="explore.html?category=' + c.id + '">' +
        '<span class="cat-card__icon">' + CC.icon(c.icon, { size: 20 }) + '</span>' +
        '<span class="cat-card__name">' + U.esc(c.name) + '</span>' +
        '<span class="cat-card__blurb">' + U.esc(c.blurb) + '</span>' +
        '<span class="cat-card__count">' + (n ? U.plural(n, 'open project') : 'Be the first to post') + CC.icon('arrow-up-right', { size: 16 }) + '</span></a>';
    }).join('');
    CC.motion.reveal(el);
  }

  /* ---------------------------------------------------------- Students */
  function students(el) {
    CC.api.students.list({ sort: 'projects' }).then((list) => {
      const pick = ['stu-01', 'stu-03', 'stu-02', 'stu-09'].map((id) => list.find((s) => s.id === id)).filter(Boolean);
      el.innerHTML = pick.map((s) => '<div class="reveal">' + CC.ui.studentCard(s, { maxSkills: 3 }) + '</div>').join('');
      el.setAttribute('data-reveal-stagger', '');
      CC.motion.reveal(el);
    });
  }

  CC.pages.landing = function (main) {
    heroBoard(main.querySelector('[data-hboard]'));
    stats(main.querySelector('[data-stats]'));
    featured(main.querySelector('[data-featured]'));
    categories(main.querySelector('[data-categories]'));
    students(main.querySelector('[data-students]'));
    const author = CC.api.students.getSync('stu-01');
    main.querySelector('[data-proof-author]').innerHTML = CC.ui.avatar(author, 'md') + '<span><strong>' + U.esc(author.name) + '</strong><span>' + U.esc(author.department) + ', ' + U.esc(author.university) + '</span></span>';
  };
})(window.CC = window.CC || {});
