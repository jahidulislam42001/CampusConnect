/**
 * Landing page: connection map (hero), sample stats, featured projects,
 * how-it-works progress rail, category index and featured students.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  CC.pages = CC.pages || {};

  /* ---------------------------------------------------------- Hero board
     A glass "Open projects" panel with a floating seat-fill card and
     glowing glyphs that drift around it. Rows light up one after another as if new applications arrive.   */
  function heroBoard(el, projects) {
    const ROWS = [
      ['p-01', 'Pathshala AI: adaptive practice', 'Personal project', 'open'],
      ['p-02', 'Bangla Sign Language dataset', 'Research', 'open'],
      ['p-03', 'Club event check-in with QR codes', 'Freelance gig', 'soon'],
      ['p-04', 'Dhaka flood early-warning dashboard', 'Academic project', 'open'],
      ['p-05', 'Brand identity for a campus café', 'Freelance gig', 'open']
    ].map((r, i) => { const p = projects.find((x) => x.id === r[0]) || projects[i]; const cat = p && CC.data.CATEGORIES.find((c) => c.id === p.category); return { title: p ? p.title : r[1], type: p ? (CC.data.PROJECT_TYPES.find((t) => t.id === p.projectType) || {}).name || r[2] : r[2], icon: cat ? cat.icon : 'folder', state: r[3] }; });
    // on the real site the card adds up the open projects' own seats; the demo keeps its sample figures
    const demo = CC.api.mode === 'demo';
    const total = projects.reduce((n, p) => n + p.seatsTotal, 0);
    const joined = demo ? 48 : projects.reduce((n, p) => n + p.seatsFilled, 0);
    const open = demo ? 13 : total - joined;
    const filled = demo ? 79 : Math.round(joined / (total || 1) * 100);
    el.innerHTML =
      '<span class="hboard__glyph hboard__glyph--a" aria-hidden="true">&lt;/&gt;</span>' +
      '<span class="hboard__glyph hboard__glyph--b" aria-hidden="true">∑</span>' +
      '<span class="hboard__glyph hboard__glyph--c" aria-hidden="true">{ }</span>' +
      (demo || total ? '<div class="hboard__stat"><div class="row-between"><span class="hboard__stat-label">' + (demo ? 'Seats filled this week' : 'Team seats filled') + '</span>' + CC.icon('circle-check', { size: 16 }) + '</div>' +
        '<strong class="hboard__stat-value"><span data-seat-pct>0</span>%</strong><span class="hboard__bar"><i data-seat-bar></i></span>' +
        '<span class="hboard__stat-foot"><i class="dot dot--ok"></i>' + joined + ' joined <i class="dot dot--warn"></i>' + open + ' open</span></div>' : '') +
      '<div class="hboard__panel"><div class="hboard__head"><span class="hboard__title"><i class="dot dot--ok dot--pulse"></i>Open projects</span><span class="hboard__filter">Filter by skill</span></div>' +
        '<ul class="hboard__rows" role="list">' + ROWS.map((r) =>
          '<li class="hboard__row"><span class="hboard__icon' + (r.state === 'soon' ? ' is-warn' : '') + '">' + CC.icon(r.icon, { size: 16 }) + '</span>' +
          '<span class="hboard__text"><strong>' + U.esc(r.title.split(':')[0]) + '</strong><span>' + U.esc(r.type) + '</span></span><i class="dot ' + (r.state === 'soon' ? 'dot--warn' : 'dot--ok') + '"></i></li>').join('') +
        '</ul></div>';

    // seat meter counts up once
    const pct = el.querySelector('[data-seat-pct]'); const bar = el.querySelector('[data-seat-bar]');
    if (pct) setTimeout(() => { U.countUp(pct, filled, 1400); bar.style.width = filled + '%'; }, U.reducedMotion() ? 0 : 700);
    if (U.reducedMotion()) return;

    // rows light up in turn
    const rows = U.qsa('.hboard__row', el);
    let i = 0, timer;
    function step() {
      rows.forEach((r, k) => r.classList.toggle('is-live', k === i));
      i = (i + 1) % rows.length; timer = setTimeout(step, 2600);
    }
    timer = setTimeout(step, 1400);
    document.addEventListener('visibilitychange', () => { clearTimeout(timer); if (!document.hidden) timer = setTimeout(step, 800); });
  }

  /* ---------------------------------------------------------- Stats */
  function stats(el, figures) {
    return figures.then((s) => {
      const demo = CC.api.mode === 'demo'; const plus = demo ? '+' : '';
      const items = [[s.students, plus, 'Active students', 'teal'], [s.projects, plus, 'Published projects', 'amber'], [s.collaborations, '', 'Completed collaborations', 'teal'], demo ? [3, '×', 'More invites with a portfolio', 'mint'] : [CC.data.UNIVERSITIES.length, '', 'Universities to choose from', 'mint']];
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
    return CC.api.projects.featured().then((list) => {
      if (!list.length) { el.innerHTML = CC.ui.emptyState({ art: 'folder', title: 'No open projects yet', message: 'Be the first to post one.', action: { label: 'Post a project', href: 'post-project.html' } }); return; }
      const [lead, ...rest] = list;
      el.innerHTML =
        '<div class="featured__lead reveal"><div class="art">' + CC.ui.art.thumb(lead.id, lead.category, lead.title) + '</div>' + CC.ui.projectCard(lead, { maxSkills: 5 }) + '</div>' +
        '<div class="featured__list" data-reveal-stagger>' + rest.slice(0, 4).map((p) => '<div class="reveal">' + CC.ui.projectCard(p, { variant: 'row' }) + '</div>').join('') + '</div>';
      CC.ui.bindBookmarks(el);
      CC.motion.reveal(el);
    });
  }

  /* ---------------------------------------------------------- Categories */
  function categories(el, counts) {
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
    return CC.api.students.list({ sort: 'projects' }).then((list) => {
      const pick = ['stu-uiu-01', 'stu-uiu-02', 'stu-01', 'stu-03'].map((id) => list.find((s) => s.id === id)).filter(Boolean);
      list.forEach((s) => { if (pick.length < 4 && !pick.includes(s)) pick.push(s); });
      el.innerHTML = pick.map((s) => '<div class="reveal">' + CC.ui.studentCard(s, { maxSkills: 3 }) + '</div>').join('');
      el.setAttribute('data-reveal-stagger', '');
      CC.motion.reveal(el);
    });
  }

  /** The two hero numbers: sample text in the demo, real counts on the real site. */
  function heroFigures(el, figures) {
    if (CC.api.mode === 'demo') return;
    el.style.visibility = 'hidden'; // keep the space, never show the sample numbers
    figures.then((f) => {
      el.querySelector('[data-fig="students"]').textContent = f.students.toLocaleString('en');
      el.querySelector('[data-fig="projects"]').textContent = Object.values(f.categories).reduce((a, b) => a + b, 0).toLocaleString('en');
      el.style.visibility = '';
    }, () => {});
  }

  /** Opened at index.html#about: the lists above it load late and push it down, so go there again once they are in. */
  function keepAnchor(drawn) {
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (!target) return;
    const moves = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    let moved = false; // never pull back someone who has started scrolling
    const onMove = () => { moved = true; };
    moves.forEach((m) => window.addEventListener(m, onMove, { passive: true }));
    const go = () => {
      if (!moved) target.scrollIntoView({ behavior: 'instant' });
      moves.forEach((m) => window.removeEventListener(m, onMove));
    };
    // two frames later, once the browser has settled its own scroll position around the new content
    Promise.allSettled(drawn).then(() => requestAnimationFrame(() => requestAnimationFrame(go)));
  }

  CC.pages.landing = function (main) {
    const figures = CC.api.platform.stats();
    heroFigures(main.querySelector('[data-hero-figures]'), figures);
    // decoration: falls back to its built-in titles when the list can't be loaded
    CC.api.projects.list({}).catch(() => []).then((list) => heroBoard(main.querySelector('[data-hboard]'), list));
    const drawn = [stats(main.querySelector('[data-stats]'), figures)];
    drawn.push(featured(main.querySelector('[data-featured]')));
    drawn.push(figures.then((f) => f.categories, () => ({})).then((counts) => categories(main.querySelector('[data-categories]'), counts)));
    drawn.push(students(main.querySelector('[data-students]')));
    keepAnchor(drawn);
    const author = CC.demoApi.students.getSync('stu-01'); // the sample quote's author
    main.querySelector('[data-proof-author]').innerHTML = CC.ui.avatar(author, 'md') + '<span><strong>' + U.esc(author.name) + '</strong><span>' + U.esc(author.department) + ', ' + U.esc(author.university) + '</span></span>';
  };
})(window.CC = window.CC || {});
