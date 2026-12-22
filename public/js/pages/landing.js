/**
 * Landing page: hanging ID cards (hero), sample stats, featured projects,
 * how-it-works progress rail, category index and featured students.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  CC.pages = CC.pages || {};

  /** The students shown first: the two UIU profiles, then samples, topped up from the list. */
  function pickStudents(list, ids) {
    const pick = ids.map((id) => list.find((s) => s.id === id)).filter(Boolean);
    list.forEach((s) => { if (pick.length < ids.length && !pick.includes(s)) pick.push(s); });
    return pick;
  }

  /* ---------------------------------------------------------- Hero: ID cards hanging from straps */
  function heroCards(el, list) {
    el.innerHTML = pickStudents(list, ['stu-uiu-01', 'stu-uiu-02', 'stu-03']).map(CC.ui.hangingCard).join('');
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
        '<div class="featured__lead reveal">' + CC.ui.projectCard(lead, { maxSkills: 5 }) + '</div>' +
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
        '<span class="cat-card__icon" data-cat="' + c.id + '">' + CC.icon(c.icon, { size: 20 }) + '</span>' +
        '<span class="cat-card__name">' + U.esc(c.name) + '</span>' +
        '<span class="cat-card__blurb">' + U.esc(c.blurb) + '</span>' +
        '<span class="cat-card__count">' + (n ? U.plural(n, 'open project') : 'Be the first to post') + CC.icon('arrow-up-right', { size: 16 }) + '</span></a>';
    }).join('');
    CC.motion.reveal(el);
  }

  /* ---------------------------------------------------------- Students */
  function students(el, loaded) {
    return loaded.then((list) => {
      const pick = pickStudents(list, ['stu-uiu-01', 'stu-uiu-02', 'stu-01', 'stu-03']);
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
    const people = CC.api.students.list({ sort: 'projects' });
    people.then((list) => heroCards(main.querySelector('[data-hero-cards]'), list), () => {}); // the hero still works without them
    const drawn = [stats(main.querySelector('[data-stats]'), figures)];
    drawn.push(featured(main.querySelector('[data-featured]')));
    drawn.push(figures.then((f) => f.categories, () => ({})).then((counts) => categories(main.querySelector('[data-categories]'), counts)));
    drawn.push(students(main.querySelector('[data-students]'), people));
    keepAnchor(drawn);
    const author = CC.demoApi.students.getSync('stu-01'); // the sample quote's author
    main.querySelector('[data-proof-author]').innerHTML = CC.ui.avatar(author, 'md') + '<span><strong>' + U.esc(author.name) + '</strong><span>' + U.esc(author.department) + ', ' + U.esc(author.university) + '</span></span>';
  };
})(window.CC = window.CC || {});
