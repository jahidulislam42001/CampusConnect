/**
 * An admin's own profile: photo, role, contact details, introduction and links.
 * Opens at profile.html like a student's, but only they and the other admins ever see it.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const D = CC.data;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  /** key: [name, icon, example] */
  const LINKS = { linkedin: ['LinkedIn', 'linkedin', 'https://linkedin.com/in/username'], github: ['GitHub', 'github', 'https://github.com/username'], website: ['Website', 'globe', 'https://yoursite.dev'] };

  CC.pages.adminProfile = function (main) {
    document.title = 'My profile · CampusConnect';

    function render(me) {
      const photo = me.avatar ? '<img src="' + U.esc(me.avatar) + '" alt="Your profile photo">' : '<span aria-hidden="true">' + U.esc(U.initials(me.name)) + '</span>';
      const social = Object.keys(LINKS).filter((k) => me.links[k]).map((k) => '<a class="btn btn--secondary btn--icon" href="' + U.esc(me.links[k]) + '" target="_blank" rel="noopener" aria-label="' + LINKS[k][0] + ' (opens in a new tab)" data-tip="' + LINKS[k][0] + '">' + CC.icon(LINKS[k][1], { size: 18 }) + '</a>').join('');
      const meta = (icon, text) => (text ? '<span>' + CC.icon(icon, { size: 16 }) + U.esc(text) + '</span>' : '');
      const fact = (label, value) => '<div><dt>' + label + '</dt><dd>' + (value ? U.esc(value) : '<span class="text-muted">Not added yet</span>') + '</dd></div>';
      main.innerHTML = '<div class="page-enter"><header class="profile-header"><div class="profile-header__banner">' + ui.sceneFor(me.id, { clear: 0 }) + '</div><div class="profile-header__inner">' +
          '<div class="profile-header__photo" style="' + ui.avatarStyle(me.id) + '">' + photo + '</div>' +
          '<div><h1 class="profile-header__name">' + U.esc(me.name) + '</h1><div class="profile-header__meta">' + meta('shield', me.jobTitle || 'Admin') + meta('building-2', me.university) + '</div></div>' +
          '<div class="profile-header__actions">' + social + '<button type="button" class="btn btn--primary" data-edit>' + CC.icon('pencil', { size: 18 }) + 'Edit profile</button></div>' +
        '</div></header></div>' +
        '<div class="admin-profile"><section class="panel" aria-labelledby="ap-about"><div class="panel__head"><h2 class="panel__title" id="ap-about">About</h2></div><div class="panel__body stack">' +
          (me.bio || me.about ? (me.bio ? '<p><strong>' + U.esc(me.bio) + '</strong></p>' : '') + (me.about ? '<p class="text-secondary" style="white-space:pre-line">' + U.esc(me.about) + '</p>' : '') : '<p class="text-secondary">Tell the other admins what you look after.</p>') + '</div></section>' +
        '<section class="panel" aria-labelledby="ap-details"><div class="panel__head"><h2 class="panel__title" id="ap-details">Details</h2></div><div class="panel__body"><dl class="admin-profile__facts">' +
          fact('Role', me.jobTitle) + fact('Email', me.email) + fact('Phone', me.phone) + fact('University', me.university) + fact('Department', me.department) + '</dl></div></section>' +
        '<p class="text-sm text-muted admin-profile__note">Only you and the other admins can see this. Change your password in <a href="settings.html#security">Settings</a>.</p></div>';
      main.querySelector('[data-edit]').addEventListener('click', edit);
      U.qsa('.sidebar__me .avatar, .topbar__me .avatar').forEach((a) => { a.outerHTML = ui.avatar(me, 'sm'); });
      document.querySelector('.sidebar__me-name').textContent = me.name; document.querySelector('.sidebar__me-dept').textContent = me.jobTitle || 'Logged in as admin';
      document.querySelector('.topbar__me-name').textContent = me.name.split(' ')[0];
    }

    function edit() {
      const me = CC.api.auth.currentUser();
      const optional = (id, label, value, options) => ui.field({ id: id, label: label, type: 'select', value: value, options: [{ value: '', label: 'Not set' }].concat(options.map((o) => ({ value: o, label: o }))) });
      const m = ui.modal({
        title: 'Edit profile', drawer: true,
        body: '<form novalidate><div class="edit-section"><h3>Profile picture</h3>' + ui.photoField(me) + '</div>' +
          '<div class="edit-section"><h3>Personal information</h3>' +
            ui.field({ id: 'name', label: 'Full name', required: true, value: me.name, attrs: ' minlength="3"', autocomplete: 'name' }) +
            ui.field({ id: 'jobTitle', label: 'Role', max: 80, value: me.jobTitle, placeholder: 'e.g. Community manager' }) +
            ui.field({ id: 'phone', label: 'Phone', type: 'tel', value: me.phone, placeholder: '+880 1712 345678', autocomplete: 'tel', attrs: ' data-pattern="^\\+?[\\d\\s()\\-]{6,20}$" data-msg-pattern="Enter a phone number like +880 1712 345678."' }) +
            '<div class="form-2">' + optional('university', 'University', me.university, D.UNIVERSITIES) + optional('department', 'Department', me.department, D.DEPARTMENTS) + '</div></div>' +
          '<div class="edit-section"><h3>Introduction</h3>' +
            ui.field({ id: 'bio', label: 'One-line introduction', max: 120, value: me.bio, placeholder: 'e.g. I look after new students and their questions.' }) +
            ui.field({ id: 'about', label: 'About you', type: 'textarea', rows: 5, max: 1000, value: me.about }) + '</div>' +
          '<div class="edit-section"><h3>Links</h3>' + Object.keys(LINKS).map((k) => ui.field({ id: 'link-' + k, name: k, label: LINKS[k][0], type: 'url', value: me.links[k] || '', placeholder: LINKS[k][2], icon: LINKS[k][1], attrs: ' data-pattern="^https?://" data-msg-pattern="Start the link with https://"' })).join('') + '</div></form>',
        footer: '<button type="button" class="btn btn--secondary" data-close>Cancel</button><button type="button" class="btn btn--primary" data-save>Save changes</button>'
      });
      const form = m.root.querySelector('form'), photo = ui.bindPhoto(form, me), save = m.root.querySelector('[data-save]');
      ui.bindForm(form, () => save.click());
      save.addEventListener('click', () => {
        if (!ui.validateForm(form)) return;
        const f = new FormData(form), text = (k) => String(f.get(k) || '').trim();
        const changes = { avatar: photo(), links: {} };
        ['name', 'jobTitle', 'phone', 'university', 'department', 'bio', 'about'].forEach((k) => { changes[k] = text(k); });
        Object.keys(LINKS).forEach((k) => { if (text(k)) changes.links[k] = text(k); });
        ui.busy(save, CC.api.admin.updateProfile(changes)).then((saved) => { m.close(); render(saved); ui.toast('Profile updated'); }).catch((err) => ui.toast.error('Couldn’t save', err.message));
      });
    }

    render(CC.api.auth.currentUser());
    if (U.param('edit')) edit();
  };
})(window.CC = window.CC || {});
