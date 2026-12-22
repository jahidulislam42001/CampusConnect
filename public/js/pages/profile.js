/**
 * Student profile & portfolio. Public view for anyone; the owner can edit
 * personal info, photo, introduction, skills, links, portfolio projects,
 * experience and achievements. Visitors can message or invite the student.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const D = CC.data;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  const LINKS = [['github', 'GitHub', 'https://github.com/username'], ['linkedin', 'LinkedIn', 'https://linkedin.com/in/username'], ['website', 'Website', 'https://yoursite.com'], ['dribbble', 'Dribbble', 'https://dribbble.com/username'], ['instagram', 'Instagram', 'https://instagram.com/username']];

  CC.pages.profile = function (main, ctx) {
    const meId = CC.api.auth.currentUserId();
    const id = U.param('id') || meId;
    const wrap = (html) => ctx.mode === 'public' ? '<div class="container">' + html + '</div>' : html;
    if (!id) { location.replace('login.html?next=profile.html'); return; }
    const isMe = id === meId;

    let memberOf = [];
    function load() {
      return Promise.all([CC.api.students.get(id), CC.api.projects.forMember(id)]).then(([s, projects]) => { memberOf = projects; render(s); return s; }).catch((err) => {
        if (err.isApi && err.status !== 404) throw err;
        main.innerHTML = wrap(ui.emptyState({ art: 'people', title: 'Student not found', message: 'This profile doesn’t exist or was removed.', action: { label: 'Discover students', href: 'students.html' } }));
      });
    }

    function render(s) {
      document.title = s.name + ' · CampusConnect';
      if (s.profileHidden === 'students') {
        main.innerHTML = wrap(ui.emptyState({ art: 'people', title: 'Log in to see this profile', message: s.name + ' only shows their profile to signed-in students.', action: { label: 'Log in', href: 'login.html?next=' + encodeURIComponent('profile.html?id=' + s.id) } }));
        return;
      }
      if (s.profileHidden) {
        main.innerHTML = wrap(ui.emptyState({ art: 'people', title: 'This profile is private', message: s.name + ' has chosen to hide their profile.', action: { label: 'Back to students', href: 'students.html' } }));
        return;
      }
      const portfolioHidden = s.portfolioHidden;
      const collabs = s.collaborations.map((c) => ({ title: c.title, role: c.role, year: c.year, status: c.status }))
        .concat(memberOf.filter((p) => !s.collaborations.some((c) => c.title === p.title)).map((p) => ({ title: p.title, role: p.teamMembers.find((m) => m.studentId === s.id).role, year: new Date(p.createdAt).getFullYear(), status: p.status, id: p.id })));
      const completion = isMe ? CC.api.students.profileCompletion(s) : null;

      const portfolio = portfolioHidden ? '<p class="text-secondary">' + U.esc(s.name.split(' ')[0]) + ' keeps their portfolio private.</p>' :
        '<div class="portfolio">' + s.portfolio.map((w) => workCard(w)).join('') +
        (isMe ? '<button type="button" class="work work--add" data-add-work>' + CC.icon('plus', { size: 24 }) + '<strong>Add a portfolio project</strong><span class="caption">Show what you built, with links</span></button>' : '') + '</div>' +
        (!s.portfolio.length && !isMe ? ui.emptyState({ art: 'folder', title: 'No portfolio projects yet', compact: true }) : '');

      function workCard(w) {
        const cat = D.findCategory(w.category);
        return '<article class="work">' +
          '<div class="work__thumb">' + (w.thumb ? '<img src="' + U.esc(w.thumb) + '" alt="Screenshot of ' + U.esc(w.title) + '" loading="lazy" onerror="this.replaceWith(document.createRange().createContextualFragment(CC.ui.art.thumb(\'' + w.id + '\',\'' + w.category + '\')))">' : ui.art.thumb(w.id, w.category, w.title)) + '</div>' +
          '<div class="work__body"><span class="work__cat">' + CC.icon(cat.icon, { size: 14 }) + U.esc(cat.name) + '</span><h3 class="work__title">' + U.esc(w.title) + '</h3><p class="work__desc">' + U.esc(w.description) + '</p>' +
            ui.skillList(w.tech || [], { label: 'Technologies used' }) +
            '<div class="work__links">' + (w.github ? '<a href="' + U.esc(w.github) + '" target="_blank" rel="noopener">' + CC.icon('github', { size: 16 }) + 'GitHub<span class="visually-hidden"> (opens in a new tab)</span></a>' : '') + (w.demo ? '<a href="' + U.esc(w.demo) + '" target="_blank" rel="noopener">' + CC.icon('external-link', { size: 16 }) + (/arxiv\.org|doi\.org|aclanthology\.org/.test(w.demo) ? 'Read paper' : 'Live demo') + '<span class="visually-hidden"> (opens in a new tab)</span></a>' : '') + (!w.github && !w.demo ? '<span class="is-missing">No public links</span>' : '') + '</div>' +
          '</div>' +
          (isMe ? '<div class="work__owner-actions"><button type="button" class="btn btn--secondary btn--icon btn--sm" data-edit-work="' + w.id + '" aria-label="Edit ' + U.esc(w.title) + '">' + CC.icon('pencil', { size: 15 }) + '</button><button type="button" class="btn btn--secondary btn--icon btn--sm" data-delete-work="' + w.id + '" aria-label="Delete ' + U.esc(w.title) + '">' + CC.icon('trash-2', { size: 15 }) + '</button></div>' : '') +
        '</article>';
      }

      const groupedSkills = Object.entries(D.SKILL_GROUPS).map(([g, list]) => [g, s.skills.filter((k) => list.includes(k))]).filter((g) => g[1].length);
      const other = s.skills.filter((k) => !D.ALL_SKILLS.includes(k));
      if (other.length) groupedSkills.push(['Other', other]);

      main.innerHTML = wrap(
        (ctx.mode === 'public' ? '' : '') +
        '<div class="page-enter">' + ui.profileHeader(s, { isMe: isMe, admin: !isMe && (CC.api.auth.currentUser() || {}).admin }) + '</div>' +
        '<div class="pf"><div class="pf__main">' +
          '<section aria-labelledby="about-title"><div class="pf-section__head"><h2 id="about-title">About</h2>' + (isMe ? '<button type="button" class="btn btn--text btn--sm" data-edit-profile data-focus="bio">Edit</button>' : '') + '</div>' +
            (s.bio ? '<p class="pf-intro">' + U.esc(s.bio) + '</p>' : '') +
            (s.about ? '<p class="pf-about">' + U.esc(s.about) + '</p>' : (isMe ? '<p class="text-secondary">Tell other students what you’re studying, what you’re good at and what kind of projects you want to join. <button type="button" class="btn btn--text" data-edit-profile data-focus="about">Write your introduction</button></p>' : '<p class="text-secondary">No introduction yet.</p>')) +
          '</section>' +
          '<section aria-labelledby="work-title"><div class="pf-section__head"><h2 id="work-title">Portfolio</h2><span class="caption">' + U.plural(s.portfolio.length, 'project') + '</span></div>' + portfolio + '</section>' +
          '<div class="pf__two">' +
            '<section aria-labelledby="exp-title"><div class="pf-section__head"><h2 id="exp-title">Experience</h2>' + (isMe ? '<button type="button" class="btn btn--text btn--sm" data-add-exp>' + CC.icon('plus', { size: 15 }) + 'Add</button>' : '') + '</div>' +
              (s.experience.length ? '<div class="ledger">' + s.experience.map((e) => '<div class="ledger__row" style="grid-template-columns:1fr auto"><div class="ledger__what"><strong>' + U.esc(e.role) + '</strong><span>' + U.esc(e.org) + ' · ' + U.esc(e.period) + '</span>' + (e.description ? '<p>' + U.esc(e.description) + '</p>' : '') + '</div>' + (isMe ? '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-delete-exp="' + e.id + '" aria-label="Delete ' + U.esc(e.role) + '">' + CC.icon('trash-2', { size: 15 }) + '</button>' : '') + '</div>').join('') + '</div>' : '<p class="text-secondary text-sm">No experience added yet.</p>') + '</section>' +
            '<section aria-labelledby="ach-title"><div class="pf-section__head"><h2 id="ach-title">Achievements</h2>' + (isMe ? '<button type="button" class="btn btn--text btn--sm" data-add-ach>' + CC.icon('plus', { size: 15 }) + 'Add</button>' : '') + '</div>' +
              (s.achievements.length ? '<div class="ledger">' + s.achievements.map((a) => '<div class="ledger__row" style="grid-template-columns:auto 1fr auto"><span class="ledger__icon">' + CC.icon('trophy', { size: 18 }) + '</span><div class="ledger__what"><strong>' + U.esc(a.title) + '</strong><span>' + U.esc(a.year) + (a.detail ? ' · ' + U.esc(a.detail) : '') + '</span>' +
                (a.photos && a.photos.length ? '<div class="ach-photos">' + a.photos.map((ph, k) => '<a href="' + U.esc(ph) + '" target="_blank" rel="noopener"><img src="' + U.esc(ph) + '" alt="' + U.esc(a.title) + ', photo ' + (k + 1) + '" loading="lazy"></a>').join('') + '</div>' : '') +
                (a.link ? '<a class="ach-link" href="' + U.esc(a.link) + '" target="_blank" rel="noopener">' + CC.icon('external-link', { size: 14 }) + 'View post<span class="visually-hidden"> (opens in a new tab)</span></a>' : '') + '</div>' + (isMe ? '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-delete-ach="' + a.id + '" aria-label="Delete ' + U.esc(a.title) + '">' + CC.icon('trash-2', { size: 15 }) + '</button>' : '') + '</div>').join('') + '</div>' : '<p class="text-secondary text-sm">No achievements added yet.</p>') + '</section>' +
          '</div>' +
          '<section aria-labelledby="col-title"><div class="pf-section__head"><h2 id="col-title">Collaboration history</h2><span class="caption">' + U.plural(collabs.length, 'collaboration') + '</span></div>' +
            (collabs.length ? '<div class="ledger">' + collabs.map((c) => '<div class="ledger__row"><span class="ledger__when">' + U.esc(c.year) + '</span><div class="ledger__what"><strong>' + (c.id ? '<a href="project.html?id=' + c.id + '">' + U.esc(c.title) + '</a>' : U.esc(c.title)) + '</strong><span>' + U.esc(c.role) + '</span></div>' + ui.badge(c.status === 'active' ? 'active' : 'completed', c.status === 'active' ? 'In progress' : 'Completed') + '</div>').join('') + '</div>'
              : '<p class="text-secondary text-sm">' + (isMe ? 'Projects you join will be listed here automatically.' : 'No collaborations yet.') + '</p>') +
          '</section>' +
        '</div>' +
        '<aside class="pf__aside">' +
          (isMe && completion.percent < 100 ? '<div class="panel"><div class="panel__body"><p class="text-sm" style="font-weight:600;margin-bottom:var(--space-3)">Profile ' + completion.percent + '% complete</p><div class="progress"><span style="--value:' + completion.percent + '%"></span></div><p class="caption" style="margin-top:var(--space-3)">Next: ' + U.esc(completion.missing[0].label.toLowerCase()) + '.</p></div></div>' : '') +
          '<div class="panel"><div class="panel__head"><h2 class="panel__title">Skills</h2>' + (isMe ? '<button type="button" class="btn btn--text btn--sm" data-edit-profile data-focus="skills">Edit</button>' : '') + '</div><div class="panel__body">' +
            (groupedSkills.length ? '<div class="skill-groups">' + groupedSkills.map((g) => '<div><h3>' + g[0] + '</h3>' + ui.skillList(g[1], { label: g[0] + ' skills' }) + '</div>').join('') + '</div>' : '<p class="text-secondary text-sm">No skills added yet.</p>') +
          '</div></div>' +
          '<div class="panel"><div class="panel__body"><div class="pf-numbers">' + ui.dashboardStat({ value: s.completedProjects, label: 'Completed projects' }) + ui.dashboardStat({ value: collabs.length, label: 'Collaborations' }) + '</div></div></div>' +
          '<div class="panel"><div class="panel__body"><dl class="facts-list">' +
            '<div><dt>University</dt><dd>' + U.esc(s.university) + '</dd></div><div><dt>Department</dt><dd>' + U.esc(s.department) + '</dd></div><div><dt>Year</dt><dd>' + U.esc(s.academicYear) + '</dd></div>' +
            '<div><dt>Availability</dt><dd>' + U.esc(D.findAvailability(s.availability).name) + '</dd></div><div><dt>Last active</dt><dd>' + U.timeAgo(s.lastActive) + '</dd></div>' +
          '</dl></div></div>' +
        '</aside></div>');
      CC.icons.hydrate(main);
      ui.animateStats(main);
    }

    /* ---- Owner actions ---- */
    function saveMe(patch, msg) {
      return CC.api.students.update(meId, patch).then((s) => { render(s); if (msg) ui.toast(msg); return s; }).catch((e) => { ui.toast.error('Couldn’t save', e.message); return null; }); // null: keep the form open
    }

    function editProfile(focus) {
      const s = CC.api.students.getSync(meId);
      let photo = s.avatar;
      const body = U.el('<form novalidate>' +
        '<div class="edit-section"><h3>Profile picture</h3><div class="photo-edit"><div class="photo-edit__preview" style="' + ui.avatarStyle(s.id) + '" data-photo-preview></div><div class="stack" style="--stack-gap:var(--space-2)"><div class="cluster"><span class="btn btn--secondary btn--sm file-btn">' + CC.icon('upload', { size: 16 }) + 'Upload photo<input type="file" accept="image/*" id="photo" aria-label="Upload profile photo"></span><button type="button" class="btn btn--ghost btn--sm" data-remove-photo>Remove</button></div><p class="caption">Square JPG or PNG, under 10 MB.</p></div></div></div>' +
        '<div class="edit-section"><h3>Personal information</h3>' +
          ui.field({ id: 'name', label: 'Full name', required: true, value: s.name, attrs: ' minlength="3"' }) +
          '<div class="form-2">' + ui.field({ id: 'university', label: 'University', type: 'select', required: true, value: s.university, options: D.UNIVERSITIES }) + ui.field({ id: 'department', label: 'Department', type: 'select', required: true, value: s.department, options: D.DEPARTMENTS }) + '</div>' +
          '<div class="form-2">' + ui.field({ id: 'academicYear', label: 'Academic year', type: 'select', required: true, value: s.academicYear, options: D.ACADEMIC_YEARS }) + ui.field({ id: 'availability', label: 'Availability', type: 'select', value: s.availability, options: D.AVAILABILITY.map((a) => ({ value: a.id, label: a.name })) }) + '</div>' +
        '</div>' +
        '<div class="edit-section"><h3>Introduction</h3>' +
          ui.field({ id: 'bio', label: 'One-line introduction', max: 120, value: s.bio, placeholder: 'e.g. Full-stack developer who likes turning campus problems into tidy web apps.' }) +
          ui.field({ id: 'about', label: 'About you', type: 'textarea', rows: 6, max: 1000, value: s.about, placeholder: 'What you study, what you’re good at, and the projects you want to join.' }) +
        '</div>' +
        '<div class="edit-section"><h3>Skills</h3><div class="field"><label class="field__label" for="edit-skills"><span>Your skills</span></label><div data-skills></div><p class="field__hint">Projects that need these skills will be recommended to you.</p></div></div>' +
        '<div class="edit-section"><h3>Links</h3>' + LINKS.map((l) => ui.field({ id: 'link-' + l[0], name: l[0], label: l[1], type: 'url', value: (s.links || {})[l[0]] || '', placeholder: l[2], icon: l[0] === 'website' ? 'globe' : l[0], attrs: ' data-pattern="^https?://" data-msg-pattern="Start the link with https://"' })).join('') + '</div>' +
      '</form>');
      const m = ui.modal({ title: 'Edit profile', drawer: true, body: body, footer: '<button type="button" class="btn btn--secondary" data-close>Cancel</button><button type="button" class="btn btn--primary" data-save>Save changes</button>' });
      const form = m.root.querySelector('form');
      const tags = ui.tagInput(form.querySelector('[data-skills]'), { id: 'edit-skills', values: s.skills, suggestions: D.ALL_SKILLS, max: 20, placeholder: 'Add a skill' });
      ui.bindForm(form); ui.initCounters(form);
      const prev = form.querySelector('[data-photo-preview]');
      const showPhoto = () => { prev.innerHTML = photo ? '<img src="' + photo + '" alt="New profile photo">' : U.esc(U.initials(s.name)); };
      showPhoto();
      form.querySelector('#photo').addEventListener('change', (e) => {
        const f = e.target.files[0]; if (!f) return;
        if (!f.type.startsWith('image/')) { ui.toast.error('That file isn’t an image', 'Choose a JPG, PNG or WebP file.'); return; }
        if (f.size > 10 * 1024 * 1024) { ui.toast.error('Image is too large', 'Choose an image under 10 MB.'); return; }
        U.readPhoto(f, 512).then((url) => { photo = url; showPhoto(); }, (err) => ui.toast.error('Couldn’t use that photo', err.message));
      });
      form.querySelector('[data-remove-photo]').addEventListener('click', () => { photo = null; showPhoto(); });
      if (focus) setTimeout(() => {
        const target = { photo: '#photo', bio: '#bio', about: '#about', skills: '#edit-skills', links: '#link-github' }[focus];
        const el = target && form.querySelector(target); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); }
      }, 400);
      m.root.querySelector('[data-save]').addEventListener('click', (e) => {
        if (!ui.validateForm(form)) return;
        const f = new FormData(form);
        const links = {}; LINKS.forEach((l) => { const v = String(f.get(l[0]) || '').trim(); if (v) links[l[0]] = v; });
        ui.busy(e.currentTarget, saveMe({ name: f.get('name').trim(), university: f.get('university'), department: f.get('department'), academicYear: f.get('academicYear'), availability: f.get('availability'), bio: f.get('bio').trim(), about: f.get('about').trim(), skills: tags.get(), links: links, avatar: photo }, 'Profile updated')).then((saved) => { if (saved) m.close(); });
      });
    }

    function editWork(workId) {
      const s = CC.api.students.getSync(meId);
      const w = s.portfolio.find((x) => x.id === workId) || { title: '', description: '', tech: [], category: 'web', github: '', demo: '', thumb: null };
      let thumb = w.thumb || null;
      const body = U.el('<form class="stack" style="--stack-gap:var(--space-4)" novalidate>' +
        ui.field({ id: 'w-title', label: 'Project title', required: true, max: 80, value: w.title }) +
        ui.field({ id: 'w-desc', label: 'Description', type: 'textarea', rows: 3, required: true, max: 300, value: w.description, placeholder: 'What it does and what you did on it.' }) +
        '<div class="form-2">' + ui.field({ id: 'w-cat', label: 'Category', type: 'select', value: w.category, options: D.CATEGORIES.map((c) => ({ value: c.id, label: c.name })) }) +
        '<div class="field"><span class="field__label"><span>Thumbnail</span></span><span class="btn btn--secondary file-btn">' + CC.icon('image', { size: 16 }) + '<span data-thumb-label>' + (thumb ? 'Replace image' : 'Upload image') + '</span><input type="file" accept="image/*" id="w-thumb" aria-label="Upload thumbnail"></span><p class="field__hint">Optional. We’ll draw one if you skip it.</p></div></div>' +
        '<div class="field"><label class="field__label" for="w-tech"><span>Technologies used</span></label><div data-tech></div></div>' +
        '<div class="form-2">' + ui.field({ id: 'w-github', label: 'GitHub link', type: 'url', value: w.github, placeholder: 'https://github.com/…', attrs: ' data-pattern="^https?://" data-msg-pattern="Start the link with https://"' }) + ui.field({ id: 'w-demo', label: 'Live demo link', type: 'url', value: w.demo, placeholder: 'https://…', attrs: ' data-pattern="^https?://" data-msg-pattern="Start the link with https://"' }) + '</div>' +
      '</form>');
      const m = ui.modal({ title: workId ? 'Edit portfolio project' : 'Add a portfolio project', size: 'lg', body: body, footer: '<button type="button" class="btn btn--secondary" data-close>Cancel</button><button type="button" class="btn btn--primary" data-save>' + (workId ? 'Save changes' : 'Add to portfolio') + '</button>' });
      const form = m.root.querySelector('form');
      const tech = ui.tagInput(form.querySelector('[data-tech]'), { id: 'w-tech', values: w.tech, suggestions: D.ALL_SKILLS, max: 8, noun: 'technology', placeholder: 'e.g. React' });
      ui.bindForm(form);
      form.querySelector('#w-thumb').addEventListener('change', (e) => {
        const f = e.target.files[0]; if (!f) return;
        if (!f.type.startsWith('image/') || f.size > 10 * 1024 * 1024) { ui.toast.error('Use an image under 10 MB'); return; }
        U.readPhoto(f, 1000).then((url) => { thumb = url; form.querySelector('[data-thumb-label]').textContent = f.name; }, (err) => ui.toast.error('Couldn’t use that image', err.message));
      });
      m.root.querySelector('[data-save]').addEventListener('click', (e) => {
        if (!ui.validateForm(form)) return;
        const f = new FormData(form);
        const item = { id: w.id || U.uid('pf'), title: f.get('w-title').trim(), description: f.get('w-desc').trim(), category: f.get('w-cat'), tech: tech.get(), github: f.get('w-github').trim(), demo: f.get('w-demo').trim(), thumb: thumb };
        const list = workId ? s.portfolio.map((x) => x.id === workId ? item : x) : s.portfolio.concat(item);
        ui.busy(e.currentTarget, saveMe({ portfolio: list }, workId ? 'Portfolio project updated' : 'Added to your portfolio')).then((saved) => { if (saved) m.close(); });
      });
    }

    function addEntry(kind) {
      const isExp = kind === 'exp';
      const body = U.el('<form class="stack" style="--stack-gap:var(--space-4)" novalidate>' +
        (isExp
          ? ui.field({ id: 'e-role', label: 'Role', required: true, placeholder: 'e.g. Frontend Intern' }) + '<div class="form-2">' + ui.field({ id: 'e-org', label: 'Organisation', required: true, placeholder: 'e.g. Shikho' }) + ui.field({ id: 'e-period', label: 'When', required: true, placeholder: 'e.g. Jun – Aug 2026' }) + '</div>' + ui.field({ id: 'e-desc', label: 'What you did', type: 'textarea', rows: 3, max: 240 })
          : ui.field({ id: 'e-role', label: 'Achievement', required: true, placeholder: 'e.g. Champion, BracU Hackathon' }) + '<div class="form-2">' + ui.field({ id: 'e-period', label: 'Year', required: true, placeholder: '2026' }) + ui.field({ id: 'e-desc', label: 'Detail (optional)', placeholder: 'e.g. Team of four' }) + '</div>') +
        '</form>');
      const m = ui.modal({ title: isExp ? 'Add experience' : 'Add an achievement', body: body, footer: '<button type="button" class="btn btn--secondary" data-close>Cancel</button><button type="button" class="btn btn--primary" data-save>Add</button>' });
      const form = m.root.querySelector('form'); ui.bindForm(form);
      m.root.querySelector('[data-save]').addEventListener('click', (e) => {
        if (!ui.validateForm(form)) return;
        const f = new FormData(form); const s = CC.api.students.getSync(meId);
        const patch = isExp
          ? { experience: s.experience.concat({ id: U.uid('ex'), role: f.get('e-role'), org: f.get('e-org'), period: f.get('e-period'), description: f.get('e-desc') }) }
          : { achievements: s.achievements.concat({ id: U.uid('ac'), title: f.get('e-role'), year: f.get('e-period'), detail: f.get('e-desc') }) };
        ui.busy(e.currentTarget, saveMe(patch, isExp ? 'Experience added' : 'Achievement added')).then((saved) => { if (saved) m.close(); });
      });
    }

    function invite() {
      Promise.all([CC.api.projects.byOwner(), CC.api.students.get(id)]).then(([mine, s]) => {
        const active = mine.filter((p) => p.status === 'active');
        if (!active.length) { ui.toast.info('Post a project first', 'You can invite students to projects you own.'); return; }
        const body = U.el('<form class="stack" style="--stack-gap:var(--space-4)" novalidate>' +
          ui.field({ id: 'i-project', label: 'Project', type: 'select', required: true, options: active.map((p) => ({ value: p.id, label: p.title })) }) +
          ui.field({ id: 'i-role', label: 'Role', required: true, placeholder: 'e.g. Frontend developer', value: (active[0].requiredRoles[0] || {}).title || '' }) +
          ui.field({ id: 'i-note', label: 'Personal note (optional)', type: 'textarea', rows: 3, max: 300, placeholder: 'Why you think they’d be a good fit.' }) + '</form>');
        const m = ui.modal({ title: 'Invite ' + s.name.split(' ')[0], description: 'They’ll get a notification with a link to your project.', body: body, footer: '<button type="button" class="btn btn--secondary" data-close>Cancel</button><button type="button" class="btn btn--primary" data-send>' + CC.icon('send', { size: 16 }) + 'Send invitation</button>' });
        const form = m.root.querySelector('form'); ui.bindForm(form);
        form.querySelector('#i-project').addEventListener('change', (e) => { const p = active.find((x) => x.id === e.target.value); form.querySelector('#i-role').value = (p.requiredRoles[0] || {}).title || ''; });
        m.root.querySelector('[data-send]').addEventListener('click', (e) => {
          if (!ui.validateForm(form)) return;
          ui.busy(e.currentTarget, CC.api.projects.invite(form.querySelector('#i-project').value, id, form.querySelector('#i-role').value.trim(), form.querySelector('#i-note').value.trim())).then(() => { m.close(); ui.toast('Invitation sent', s.name + ' will see it in their notifications.'); }).catch((err) => ui.toast.error('Couldn’t send the invitation', err.message));
        });
      });
    }

    U.on(main, 'click', '[data-edit-profile]', (e, b) => editProfile(b.dataset.focus));
    U.on(main, 'click', '[data-add-work]', () => editWork(null));
    U.on(main, 'click', '[data-edit-work]', (e, b) => editWork(b.dataset.editWork));
    U.on(main, 'click', '[data-delete-work]', (e, b) => {
      ui.confirm({ title: 'Delete this portfolio project?', message: 'It will be removed from your public profile. This can’t be undone.', confirmText: 'Delete', danger: true }).then((ok) => {
        if (!ok) return; const s = CC.api.students.getSync(meId); saveMe({ portfolio: s.portfolio.filter((w) => w.id !== b.dataset.deleteWork) }, 'Portfolio project deleted');
      });
    });
    U.on(main, 'click', '[data-add-exp]', () => addEntry('exp'));
    U.on(main, 'click', '[data-add-ach]', () => addEntry('ach'));
    U.on(main, 'click', '[data-delete-exp]', (e, b) => { const s = CC.api.students.getSync(meId); saveMe({ experience: s.experience.filter((x) => x.id !== b.dataset.deleteExp) }, 'Experience removed'); });
    U.on(main, 'click', '[data-delete-ach]', (e, b) => { const s = CC.api.students.getSync(meId); saveMe({ achievements: s.achievements.filter((x) => x.id !== b.dataset.deleteAch) }, 'Achievement removed'); });
    U.on(main, 'click', '[data-invite]', () => { if (!meId) { location.href = 'login.html?next=' + encodeURIComponent('profile.html?id=' + id); return; } invite(); });

    return load().then(() => {
      const edit = U.param('edit');
      if (isMe && edit) {
        if (edit === 'portfolio') editWork(null);
        else if (edit === 'experience') addEntry('exp');
        else editProfile(edit === '1' ? null : edit);
      }
    });
  };
})(window.CC = window.CC || {});
