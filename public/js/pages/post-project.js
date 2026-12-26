/**
 * Post a project (also used to edit one: post-project.html?edit=<id>).
 * Sectioned form with step navigation, dynamic skill tags, add/remove roles,
 * character counters, validation, live preview, draft saving and publishing.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const D = CC.data;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  const TYPE_HINT = { freelance: ['briefcase', 'A paid or unpaid task with a clear deliverable'], personal: ['lightbulb', 'Your own idea, looking for a team'], academic: ['graduation-cap', 'Coursework, thesis or a lab project'], research: ['flask-conical', 'A study, dataset or paper'] };
  const SECTIONS = [['basics', 'Basic information'], ['requirements', 'Requirements'], ['details', 'Project details'], ['extra', 'Additional information']];

  CC.pages['post-project'] = function (main) {
    const editId = U.param('edit');
    if (!editId) return draw(main, null);
    main.innerHTML = ui.loading('Loading your project…');
    return CC.api.projects.get(editId).catch((err) => { if (err.isApi && err.status !== 404) throw err; return null; }).then((p) => {
      const mine = p && p.ownerId === CC.api.auth.currentUserId();
      if (!mine) ui.toast.error('You can only edit your own projects');
      draw(main, mine ? p : null);
    });
  };

  /** editing: the project being edited, or null for a new one. */
  function draw(main, editing) {
    const p = editing || { title: '', summary: '', description: '', category: '', projectType: 'personal', requiredSkills: [], requiredRoles: [{ id: 'r1', title: '', count: 1 }], experienceLevel: 'Intermediate', budget: null, deadline: '', duration: '', deliverables: [], requirements: [], collabMethod: 'Hybrid', notes: '' };
    const deadlineValue = p.deadline ? p.deadline.slice(0, 10) : '';

    main.innerHTML =
      '<a class="back-link" href="' + (editing ? 'my-projects.html' : 'dashboard.html') + '">' + CC.icon('arrow-left', { size: 16 }) + (editing ? 'Back to my projects' : 'Back to overview') + '</a>' +
      '<header class="page-head has-scene page-enter">' + CC.ui.scene('billboard') + '<div><h1 class="page-head__title">' + (editing ? 'Edit project' : 'Post a project') + '</h1><p class="page-head__sub">' + (editing ? 'Changes are visible to applicants as soon as you save.' : 'Describe what you’re building and who you need. It takes about five minutes.') + '</p></div></header>' +
      '<div class="post">' +
        '<nav class="post__nav" aria-label="Form sections">' + SECTIONS.map((s, i) => '<a href="#sec-' + s[0] + '" data-step="' + s[0] + '"><span class="step">' + (i + 1) + '</span>' + s[1] + '</a>').join('') + '</nav>' +
        '<form class="post__form" data-post novalidate>' +
          section('basics', 'Basic information', 'What is it, and what kind of collaboration is it?',
            ui.field({ id: 'title', label: 'Project title', required: true, max: 90, value: p.title, placeholder: 'e.g. Bangla voice assistant for farmers', attrs: ' minlength="10"' }) +
            ui.field({ id: 'summary', label: 'One-line summary', required: true, max: 140, value: p.summary, placeholder: 'Shown on project cards in search results', attrs: ' minlength="20"' }) +
            ui.field({ id: 'description', label: 'Project description', type: 'textarea', rows: 7, required: true, max: 1500, value: p.description, placeholder: 'The problem, what exists already, what you want to build and why it matters.', attrs: ' minlength="80" data-msg-minlength="Write at least 80 characters so students understand the project."' }) +
            '<div class="form-grid">' + ui.field({ id: 'category', label: 'Category', type: 'select', required: true, placeholder: 'Choose a category', value: p.category, options: D.CATEGORIES.map((c) => ({ value: c.id, label: c.name })) }) + '<div></div></div>' +
            '<fieldset class="field" style="border:0;padding:0"><legend class="field__label" style="margin-bottom:var(--space-2)"><span>Project type<span class="req" aria-hidden="true">*</span></span></legend><div class="type-cards">' +
              D.PROJECT_TYPES.map((t) => '<label class="type-card"><input type="radio" name="projectType" value="' + t.id + '"' + (p.projectType === t.id ? ' checked' : '') + '>' + CC.icon(TYPE_HINT[t.id][0], { size: 20 }) + '<span><strong>' + t.name + '</strong><span>' + TYPE_HINT[t.id][1] + '</span></span></label>').join('') + '</div></fieldset>' +
            '<div class="field"><span class="field__label" id="picture-label"><span>Project picture</span></span><div class="post__picture" role="group" aria-labelledby="picture-label"><div data-picture></div><div>' +
              '<p class="text-sm" data-picture-note></p><div class="cluster"><span class="btn btn--secondary btn--sm file-btn">' + CC.icon('upload', { size: 16 }) + '<span data-picture-action></span><input type="file" accept="image/*" id="picture" aria-label="Upload a project picture"></span>' +
              '<button type="button" class="btn btn--ghost btn--sm" data-picture-auto>Use the automatic picture</button></div><p class="field__hint">Wide photos fit best. JPG, PNG or WebP, under 10 MB.</p></div></div></div>') +

          section('requirements', 'Requirements', 'The skills and people the project needs.',
            '<div class="field"><label class="field__label" for="skills-input"><span>Required skills<span class="req" aria-hidden="true">*</span></span><span class="field__count" data-skill-count></span></label><div data-skills></div><p class="field__hint" id="skills-hint">Type a skill and press Enter. Up to 12.</p><p class="field__error" id="skills-error">' + CC.icon('circle-alert', { size: 14 }) + '<span></span></p></div>' +
            '<div class="field"><span class="field__label"><span>Roles you need<span class="req" aria-hidden="true">*</span></span></span><div class="roles" data-roles></div><button type="button" class="btn btn--ghost btn--sm" style="justify-self:start" data-add-role>' + CC.icon('plus', { size: 16 }) + 'Add a role</button></div>' +
            '<div class="form-grid">' +
              ui.field({ id: 'collaborators', label: 'Number of collaborators', type: 'number', required: true, value: p.requiredRoles.reduce((n, r) => n + Number(r.count || 0), 0) || 1, attrs: ' min="1" max="80"', hint: 'Updates as you add roles. Not counting you.' }) +
              '<div class="field"><span class="field__label"><span>Experience level</span></span><div class="segmented" role="radiogroup" aria-label="Experience level">' + D.EXPERIENCE_LEVELS.map((l) => '<label><input type="radio" name="experienceLevel" value="' + l + '"' + (p.experienceLevel === l ? ' checked' : '') + '><span>' + l + '</span></label>').join('') + '</div></div>' +
            '</div>') +

          section('details', 'Project details', 'Timeline, budget and what should exist at the end.',
            '<div class="paid-toggle"><div><strong class="text-sm">This is a paid project</strong><p>Payment is agreed directly between students. CampusConnect doesn’t process payments.</p></div><label class="switch"><input type="checkbox" name="paid" aria-label="This is a paid project"' + (p.budget && p.budget.amount ? ' checked' : '') + '></label></div>' +
            '<div class="budget-fields" data-budget' + (p.budget && p.budget.amount ? '' : ' hidden') + '>' +
              ui.field({ id: 'budgetAmount', label: 'Budget (BDT)', type: 'number', value: p.budget ? p.budget.amount : '', placeholder: 'e.g. 10000', attrs: ' min="500" max="10000000" data-msg-required="Enter a budget or switch off paid."' }) +
              ui.field({ id: 'budgetUnit', label: 'Paid as', type: 'select', value: p.budget ? p.budget.unit : 'fixed', options: [{ value: 'fixed', label: 'One fixed amount' }, { value: 'month', label: 'Monthly' }] }) +
            '</div>' +
            '<div class="form-grid">' +
              ui.field({ id: 'deadline', label: 'Application deadline', type: 'date', required: true, value: deadlineValue, attrs: ' data-future="' + (editing && editing.status !== 'draft' ? deadlineValue : '') + '" min="' + new Date(Date.now() + 86400000).toISOString().slice(0, 10) + '"' }) +
              ui.field({ id: 'duration', label: 'Expected duration', type: 'select', required: true, value: p.duration, placeholder: 'How long will it run?', options: ['1 week', '2 weeks', '1 month', '2 months', '3 months', '4 months', '6 months', 'One semester'].concat(p.duration && !['1 week', '2 weeks', '1 month', '2 months', '3 months', '4 months', '6 months', 'One semester'].includes(p.duration) ? [p.duration] : []) }) +
            '</div>' +
            ui.field({ id: 'deliverables', label: 'Expected deliverables', type: 'textarea', rows: 4, required: true, max: 600, value: (p.deliverables || []).join('\n'), placeholder: 'One per line, e.g.\nWorking Android app\nUser testing report', hint: 'Put each deliverable on its own line.' })) +

          section('extra', 'Additional information', 'How you’ll work together and anything else applicants should know.',
            '<div class="field"><span class="field__label"><span>Preferred collaboration method</span></span><div class="segmented" role="radiogroup" aria-label="Collaboration method">' + D.COLLAB_METHODS.map((m) => '<label><input type="radio" name="collabMethod" value="' + m + '"' + (p.collabMethod === m ? ' checked' : '') + '><span>' + CC.icon(m === 'Remote' ? 'globe' : m === 'On campus' ? 'building-2' : 'refresh-cw', { size: 15 }) + m + '</span></label>').join('') + '</div></div>' +
            ui.field({ id: 'requirements', label: 'What you expect from collaborators', type: 'textarea', rows: 3, max: 500, value: (p.requirements || []).join('\n'), placeholder: 'One per line, e.g. 6 hours a week, weekly call on Sundays' }) +
            ui.field({ id: 'notes', label: 'Additional notes', type: 'textarea', rows: 3, max: 500, value: p.notes || '', placeholder: 'Links to a doc, prototype or repo, or anything else.' })) +

          '<div class="post__actions"><span class="caption" data-save-state>' + (editing ? 'Editing “' + U.esc(p.title) + '”' : 'Not published yet') + '</span>' +
            '<button type="button" class="btn btn--ghost" data-draft>' + (editing && editing.status !== 'draft' ? 'Move to drafts' : 'Save draft') + '</button>' +
            '<button type="button" class="btn btn--secondary" data-preview>' + CC.icon('eye', { size: 18 }) + 'Preview project</button>' +
            '<button type="submit" class="btn btn--primary">' + CC.icon('send', { size: 18 }) + (editing && editing.status !== 'draft' ? 'Save changes' : 'Publish project') + '</button></div>' +
        '</form>' +
        '<aside class="post__preview" aria-label="Live preview"><p class="post__preview-label"><span>Live preview</span><span class="caption">How it appears in search</span></p><div data-live></div></aside>' +
      '</div>';

    const form = main.querySelector('[data-post]');

    /* Skills */
    const skills = ui.tagInput(form.querySelector('[data-skills]'), {
      id: 'skills-input', values: p.requiredSkills, suggestions: D.ALL_SKILLS, required: true, noun: 'skill', max: 12, placeholder: 'e.g. React, Figma, Data Analysis',
      onChange: (v) => { const c = form.querySelector('[data-skill-count]'); if (c) c.textContent = v.length + '/12'; setTimeout(() => preview(), 0); }
    });

    /* Roles: add / remove */
    const rolesEl = form.querySelector('[data-roles]');
    function roleRow(r) {
      const id = U.uid('role');
      return '<div class="role-row" data-role-row>' +
        ui.field({ id: id + '-t', name: 'roleTitle', label: 'Role', value: r.title, required: true, placeholder: 'e.g. Frontend developer', attrs: ' data-msg-required="Name the role or remove this row."' }) +
        ui.field({ id: id + '-c', name: 'roleCount', label: 'People', type: 'number', value: r.count || 1, required: true, attrs: ' min="1" max="10"' }) +
        '<button type="button" class="btn btn--ghost btn--icon" data-remove-role aria-label="Remove this role">' + CC.icon('trash-2', { size: 18 }) + '</button></div>';
    }
    rolesEl.innerHTML = p.requiredRoles.map(roleRow).join('');
    function syncCollaborators() {
      const total = U.qsa('[name="roleCount"]', rolesEl).reduce((n, i) => n + (Number(i.value) || 0), 0);
      form.querySelector('#collaborators').value = Math.max(1, total);
      U.qsa('[data-remove-role]', rolesEl).forEach((b) => { b.disabled = rolesEl.children.length === 1; });
    }
    form.querySelector('[data-add-role]').addEventListener('click', () => {
      if (rolesEl.children.length >= 8) { ui.toast.info('That’s a lot of roles', 'You can add up to 8.'); return; }
      rolesEl.insertAdjacentHTML('beforeend', roleRow({ title: '', count: 1 }));
      rolesEl.lastElementChild.querySelector('input').focus(); syncCollaborators(); preview();
    });
    U.on(rolesEl, 'click', '[data-remove-role]', (e, b) => {
      const row = b.closest('[data-role-row]'); if (rolesEl.children.length === 1) return;
      row.classList.add('is-removing');
      setTimeout(() => { row.remove(); syncCollaborators(); preview(); const f = rolesEl.querySelector('input'); if (f) f.focus(); }, 220);
    });
    rolesEl.addEventListener('input', (e) => { if (e.target.name === 'roleCount') syncCollaborators(); });
    syncCollaborators();

    /* Paid toggle */
    const paid = form.querySelector('[name="paid"]');
    const budgetBox = form.querySelector('[data-budget]');
    paid.addEventListener('change', () => {
      budgetBox.hidden = !paid.checked;
      form.querySelector('#budgetAmount').required = paid.checked;
      if (paid.checked) form.querySelector('#budgetAmount').focus();
      preview();
    });
    form.querySelector('#budgetAmount').required = paid.checked;

    /* Picture: the site draws one from the text until the owner uploads a photo */
    let picture = p.picture || null;
    function showPicture(d) {
      form.querySelector('[data-picture]').innerHTML = ui.projectPicture(d);
      form.querySelector('[data-picture-note]').textContent = picture ? 'This is your own photo.' : 'Picked automatically from your title, summary and skills. You can use your own photo instead.';
      form.querySelector('[data-picture-action]').textContent = picture ? 'Replace photo' : 'Upload a photo';
      form.querySelector('[data-picture-auto]').hidden = !picture;
    }
    form.querySelector('#picture').addEventListener('change', (e) => {
      const f = e.target.files[0]; e.target.value = ''; // so the same file can be chosen again
      if (!f) return;
      if (!f.type.startsWith('image/')) { ui.toast.error('That file isn’t an image', 'Choose a JPG, PNG or WebP file.'); return; }
      if (f.size > 10 * 1024 * 1024) { ui.toast.error('Image is too large', 'Choose an image under 10 MB.'); return; }
      U.readPhoto(f, 1200).then((url) => { picture = url; preview(); }, (err) => ui.toast.error('Couldn’t use that photo', err.message));
    });
    form.querySelector('[data-picture-auto]').addEventListener('click', () => { picture = null; preview(); form.querySelector('#picture').focus(); });

    /* Collect form values into a Project object */
    function collect(status) {
      const f = new FormData(form);
      const lines = (k) => String(f.get(k) || '').split('\n').map((s) => s.trim()).filter(Boolean);
      const titles = f.getAll('roleTitle'), counts = f.getAll('roleCount');
      return {
        title: String(f.get('title') || '').trim(), summary: String(f.get('summary') || '').trim(), description: String(f.get('description') || '').trim(),
        category: f.get('category') || 'web', projectType: f.get('projectType') || 'personal',
        requiredSkills: skills.get(),
        requiredRoles: titles.map((t, i) => ({ id: 'r' + (i + 1), title: String(t).trim(), count: Number(counts[i]) || 1 })).filter((r) => r.title),
        experienceLevel: f.get('experienceLevel'), collabMethod: f.get('collabMethod'),
        budget: paid.checked && Number(f.get('budgetAmount')) ? { amount: Number(f.get('budgetAmount')), unit: f.get('budgetUnit') } : null,
        deadline: f.get('deadline') ? new Date(f.get('deadline') + 'T12:00:00').toISOString() : U.daysFromNow(30),
        duration: f.get('duration') || 'To be agreed', deliverables: lines('deliverables'), requirements: lines('requirements'), notes: String(f.get('notes') || ''), picture: picture,
        status: status
      };
    }

    /* Live preview */
    const live = main.querySelector('[data-live]');
    const me = CC.api.auth.currentUser();
    function previewProject() {
      const d = collect('active');
      return Object.assign({ id: 'preview', owner: me, ownerId: me.id, createdAt: new Date().toISOString(), teamMembers: [], applicants: 0, seatsFilled: 0, seatsTotal: d.requiredRoles.reduce((n, r) => n + r.count, 0) || 1, bookmarked: false }, d, {
        title: d.title || 'Your project title', summary: d.summary || 'Your one-line summary appears here.', requiredSkills: d.requiredSkills.length ? d.requiredSkills : ['Skills appear here']
      });
    }
    const preview = U.debounce(() => { const d = previewProject(); live.innerHTML = ui.projectCard(d); showPicture(d); }, 120);
    form.addEventListener('input', preview); form.addEventListener('change', preview); preview();

    /* Step navigation: highlight the section in view, mark completed ones */
    const nav = main.querySelector('.post__nav');
    function sectionValid(id) {
      const sec = form.querySelector('#sec-' + id);
      const inputs = U.qsa('input, select, textarea', sec);
      if (!inputs.some((i) => i.required || i.dataset.required != null)) return inputs.some((i) => (i.tagName === 'TEXTAREA' || i.type === 'text') && i.value.trim());
      return inputs.every((i) => {
        if (i.dataset.tagInput != null) return i.dataset.required == null || Number(i.dataset.count) > 0;
        if (!i.required || i.type === 'radio' || i.closest('[hidden]')) return true;
        return !!i.value.trim() && (!i.minLength || i.minLength < 0 || i.value.trim().length >= i.minLength);
      });
    }
    function updateSteps() { SECTIONS.forEach((s) => nav.querySelector('[data-step="' + s[0] + '"]').classList.toggle('is-done', sectionValid(s[0]))); }
    form.addEventListener('input', U.debounce(updateSteps, 200)); form.addEventListener('change', updateSteps); updateSteps();
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { U.qsa('a', nav).forEach((a) => a.classList.toggle('is-current', 'sec-' + a.dataset.step === en.target.id)); } }), { rootMargin: '-30% 0px -60% 0px' });
      SECTIONS.forEach((s) => io.observe(form.querySelector('#sec-' + s[0])));
    }
    U.on(nav, 'click', 'a', (e, a) => { e.preventDefault(); form.querySelector(a.getAttribute('href')).scrollIntoView({ behavior: U.reducedMotion() ? 'auto' : 'smooth' }); });

    /* Preview modal */
    form.querySelector('[data-preview]').addEventListener('click', () => {
      const d = previewProject();
      ui.modal({
        title: 'Preview', description: 'This is how your project appears in search results and at the top of its page.', size: 'lg',
        body: '<div class="stack" style="--stack-gap:var(--space-5)">' + ui.projectCard(d) +
          '<div class="panel"><div class="panel__body stack"><h3 class="h5">About the project</h3><div class="text-secondary text-sm">' + (d.description ? d.description.split(/\n+/).map((t) => '<p>' + U.esc(t) + '</p>').join('') : '<p>No description yet.</p>') + '</div>' +
          '<h3 class="h6" style="margin-top:var(--space-5)">Required skills</h3>' + ui.skillList(d.requiredSkills) +
          '<h3 class="h6" style="margin-top:var(--space-5)">Roles</h3><ul class="text-sm text-secondary" style="padding-left:1.2em">' + d.requiredRoles.map((r) => '<li>' + U.esc(r.title) + ' × ' + r.count + '</li>').join('') + '</ul>' +
          '<h3 class="h6" style="margin-top:var(--space-5)">Deliverables</h3><ul class="text-sm text-secondary" style="padding-left:1.2em">' + d.deliverables.map((r) => '<li>' + U.esc(r) + '</li>').join('') + '</ul></div></div></div>',
        footer: '<button type="button" class="btn btn--secondary" data-close>Keep editing</button><button type="button" class="btn btn--primary" data-publish-now>' + CC.icon('send', { size: 18 }) + 'Publish project</button>',
        onOpen: (root, m) => root.querySelector('[data-publish-now]').addEventListener('click', () => { m.close(); setTimeout(() => form.requestSubmit(), 250); })
      });
    });

    /* Save as draft (minimal validation: a title) */
    form.querySelector('[data-draft]').addEventListener('click', (e) => {
      const title = form.querySelector('#title');
      if (!title.value.trim()) { ui.validateField(title); title.focus(); return; }
      save('draft', e.currentTarget);
    });

    /* Publish */
    ui.bindForm(form, () => {
      const anyRole = U.qsa('[name="roleTitle"]', rolesEl).some((i) => i.value.trim());
      if (!anyRole) { ui.toast.error('Add at least one role'); return; }
      save(editing && editing.status === 'completed' ? 'completed' : 'active', form.querySelector('[type="submit"]'));
    });
    form.addEventListener('submit', () => setTimeout(() => {
      updateSteps(); SECTIONS.forEach((s) => nav.querySelector('[data-step="' + s[0] + '"]').classList.toggle('has-error', !!form.querySelector('#sec-' + s[0] + ' .field.is-invalid')));
    }, 0));

    function save(status, btn) {
      if (form.querySelector('.btn.is-loading')) return; // the other button is already saving
      const data = collect(status);
      const req = editing ? CC.api.projects.update(editing.id, data) : CC.api.projects.create(data);
      ui.busy(btn, req).then((proj) => {
        ui.hold(btn);
        if (status === 'draft') {
          ui.toast('Draft saved', 'Find it under My Projects › Drafts.');
          setTimeout(() => { location.href = 'my-projects.html?tab=draft'; }, 700);
        } else {
          ui.toast(editing ? 'Changes saved' : 'Project published', editing ? 'Applicants see the update now.' : 'Students can now find and apply to it.');
          setTimeout(() => { location.href = 'project.html?id=' + proj.id; }, 800);
        }
      }).catch((err) => ui.toast.error('Couldn’t save the project', err.message));
    }
  }

  function section(id, title, sub, inner) {
    return '<section class="form-section" id="sec-' + id + '" aria-labelledby="sec-' + id + '-title"><div class="form-section__head"><h2 id="sec-' + id + '-title">' + title + '</h2><p>' + sub + '</p></div>' + inner + '</section>';
  }
})(window.CC = window.CC || {});
