/**
 * Settings: account details, profile & portfolio visibility, notification
 * preferences, security (change password, log out), and demo data reset.
 * The demo data section only appears in the in-browser demo.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  const NAV = [['account', 'Account', 'user'], ['appearance', 'Appearance', 'sun'], ['profile-vis', 'Profile', 'eye'], ['notify', 'Notifications', 'bell'], ['security', 'Security', 'lock'], ['demo', 'Demo data', 'database']];

  CC.pages.settings = function (main) {
    const me = CC.api.auth.currentUser();
    const demo = CC.api.mode === 'demo', admin = !!me.admin; // an admin's profile is never public, and they get no notifications
    const nav = NAV.filter((n) => (demo || n[0] !== 'demo') && !(admin && ['profile-vis', 'notify'].includes(n[0])));
    return (admin ? Promise.resolve({}) : CC.api.settings.get()).then((st) => {
      main.innerHTML =
        '<header class="page-head has-scene page-enter">' + CC.ui.scene('observatory') + '<div><h1 class="page-head__title">Settings</h1><p class="page-head__sub">' + (admin ? 'Manage your admin account.' : 'Manage your account, who can see your profile and what we notify you about.') + '</p></div></header>' +
        '<div class="settings"><nav class="settings__nav" aria-label="Settings sections">' + nav.map((n, i) => '<a href="#' + n[0] + '"' + (i === 0 ? ' class="is-current"' : '') + '>' + CC.icon(n[2], { size: 18 }) + n[1] + '</a>').join('') + '</nav>' +
        '<div class="settings__body">' +

          card('account', 'Account', admin ? 'Your name appears in the activity log. Your photo and other details are in <a href="profile.html">My profile</a>.' : 'Your name and student details. Your email is used to sign in.',
            '<form data-account novalidate>' +
              ui.field({ id: 'name', label: 'Full name', required: true, value: me.name, attrs: ' minlength="3"', autocomplete: 'name' }) +
              (admin ? '<p class="text-sm text-secondary">You log in with <strong>' + U.esc(me.email) + '</strong>. An admin’s email can’t be changed here.</p>' :
              '<div class="form-2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:var(--space-4)">' +
                ui.field({ id: 'email', label: 'University email', type: 'email', required: true, value: me.email, attrs: ' data-uni-email', autocomplete: 'email' }) +
                ui.field({ id: 'studentId', label: 'Student ID', required: true, value: me.studentId, attrs: ' data-pattern="^[A-Za-z0-9-]{5,16}$" data-msg-pattern="Student IDs are 5–16 letters, numbers or dashes."' }) +
              '</div>') +
              '<div class="settings-card__foot"><button type="reset" class="btn btn--ghost">Cancel</button><button type="submit" class="btn btn--primary">Save account</button></div>' +
            '</form>') +

          card('appearance', 'Appearance', 'Pick light or dark mode. Your choice is saved on this device.',
            '<fieldset style="border:0;padding:0" class="field"><legend class="visually-hidden">Theme</legend><div class="choice-list choice-list--theme">' +
              themeChoice('dark', 'Dark', 'Midnight teal with a starfield background.') +
              themeChoice('light', 'Light', 'Soft mint-white, easier in bright rooms.') +
            '</div></fieldset>') +

          (admin ? '' : card('profile-vis', 'Profile visibility', 'Choose who can see your profile and portfolio.',
            '<form data-visibility><fieldset style="border:0;padding:0" class="field"><legend class="field__label" style="margin-bottom:var(--space-2)"><span>Profile</span></legend><div class="choice-list">' +
              choice('profileVisibility', 'public', 'Everyone', 'Anyone with the link, including people who aren’t signed in.', st.profileVisibility) +
              choice('profileVisibility', 'students', 'Signed-in students only', 'Hidden from search engines and visitors.', st.profileVisibility) +
              choice('profileVisibility', 'private', 'Only me', 'You won’t appear in Discover Students.', st.profileVisibility) +
            '</div></fieldset>' +
            '<div class="setting-row" style="margin-top:var(--space-5);border-top:var(--border);padding-top:var(--space-5)"><div><strong>Show my portfolio projects</strong><span>Turn off to keep your About and skills visible but hide portfolio items.</span></div><label class="switch"><input type="checkbox" name="portfolioVisibility" aria-label="Show my portfolio projects"' + (st.portfolioVisibility !== 'private' ? ' checked' : '') + '></label></div></form>') +

          card('notify', 'Notifications', 'Choose what you want to hear about. Changes save automatically.',
            '<div data-notify>' +
              toggle('notifyApplications', 'Applications', 'When someone applies to your project, or your application is accepted or rejected.', st.notifyApplications) +
              toggle('notifyProjects', 'Project matches', 'New projects that match your skills.', st.notifyProjects) +
              toggle('notifyInvites', 'Team invitations', 'When a project owner invites you to join.', st.notifyInvites) +
              toggle('notifyMessages', 'Messages', 'New direct messages from other students.', st.notifyMessages) +
              (demo ? toggle('emailDigest', 'Weekly email digest', 'A Monday summary of new projects in your categories.', st.emailDigest) : '') +
            '</div>')) +

          card('security', 'Security', 'Change your password or sign out of this device.',
            '<form data-password novalidate>' +
              ui.field({ id: 'current', label: 'Current password', type: 'password', required: true, autocomplete: 'current-password' }) +
              '<div class="field"><label class="field__label" for="next"><span>New password<span class="req" aria-hidden="true">*</span></span></label><div class="input-group"><input class="input" id="next" name="next" type="password" required minlength="8" data-strong autocomplete="new-password"><button type="button" class="input-group__action" data-toggle-password="next" aria-label="Show password" aria-pressed="false">' + CC.icon('eye', { size: 18 }) + '</button></div>' + ui.strengthMeter() + '<p class="field__error" id="next-error">' + CC.icon('circle-alert', { size: 14 }) + '<span></span></p></div>' +
              ui.field({ id: 'confirm', label: 'Confirm new password', type: 'password', required: true, attrs: ' data-match="next"', autocomplete: 'new-password' }) +
              '<div class="settings-card__foot" style="justify-content:space-between"><button type="button" class="btn btn--danger-ghost" data-logout>' + CC.icon('log-out', { size: 18 }) + 'Log out</button><button type="submit" class="btn btn--primary">Update password</button></div>' +
            '</form>') +

          (demo ? card('demo', 'Demo data', 'This front end stores everything in your browser. Reset to start again with the sample data.',
            '<div class="callout" style="margin-bottom:var(--space-5)">' + CC.icon('info', { size: 18 }) + '<span>Resetting deletes projects, applications, messages and accounts you created in this browser, and signs you out.</span></div>' +
            '<button type="button" class="btn btn--danger" data-reset>' + CC.icon('refresh-cw', { size: 18 }) + 'Reset demo data</button>', 'danger-zone') : '') +

        '</div></div>';

      /* Account */
      const acc = main.querySelector('[data-account]');
      /** What Cancel goes back to, and the name in the menu, follow what was saved. */
      const saved = (s) => {
        Object.assign(me, s);
        ['name', 'email', 'studentId'].forEach((k) => { const el = acc.querySelector('#' + k); if (el) el.defaultValue = el.value = s[k]; });
        U.qsa('.sidebar__me-name').forEach((el) => { el.textContent = s.name; }); U.qsa('.topbar__me-name').forEach((el) => { el.textContent = s.name.split(' ')[0]; });
      };
      ui.bindForm(acc, (data) => {
        if (admin) { ui.busy(acc.querySelector('[type="submit"]'), CC.api.admin.updateProfile({ name: data.get('name').trim() })).then((s) => { saved(s); ui.toast('Account saved'); }).catch((err) => ui.toast.error('Couldn’t save your account', err.message)); return; }
        const email = data.get('email').trim(), before = me.email;
        ui.busy(acc.querySelector('[type="submit"]'), CC.api.students.update(me.id, { name: data.get('name').trim(), email: email, studentId: data.get('studentId').trim() })).then((s) => { saved(s); if (s.emailUnconfirmed && email !== before) ui.toast('Account saved', 'We sent a link to ' + email + '. Open it to confirm the new address.'); else ui.toast('Account saved'); }).catch((err) => ui.toast.error('Couldn’t save your account', err.message));
      });
      acc.addEventListener('reset', () => setTimeout(() => U.qsa('.field', acc).forEach((f) => f.classList.remove('is-invalid', 'is-valid')), 0));

      if (!admin) {
      /* Visibility */
      main.querySelector('[data-visibility]').addEventListener('change', (e) => {
        const f = e.currentTarget;
        CC.api.settings.save({ profileVisibility: f.querySelector('[name="profileVisibility"]:checked').value, portfolioVisibility: f.querySelector('[name="portfolioVisibility"]').checked ? 'public' : 'private' }).then(() => ui.toast('Visibility updated', { duration: 2200 })).catch((err) => ui.toast.error('Couldn’t update your visibility', err.message));
      });

      /* Notifications */
      main.querySelector('[data-notify]').addEventListener('change', (e) => {
        const patch = {}; patch[e.target.name] = e.target.checked;
        CC.api.settings.save(patch).then(() => ui.toast(e.target.checked ? 'Turned on' : 'Turned off', { type: 'info', message: e.target.closest('.setting-row').querySelector('strong').textContent, duration: 2000 })).catch((err) => { e.target.checked = !e.target.checked; ui.toast.error('Couldn’t save that', err.message); });
      });
      }

      /* Password */
      const pw = main.querySelector('[data-password]');
      ui.bindStrength(pw.querySelector('#next'), pw.querySelector('.strength'));
      ui.bindForm(pw, (data) => {
        ui.busy(pw.querySelector('[type="submit"]'), CC.api.auth.changePassword(data.get('current'), data.get('next'))).then(() => {
          pw.reset(); pw.querySelector('.strength').dataset.level = 0; U.qsa('.field', pw).forEach((f) => f.classList.remove('is-valid'));
          ui.toast('Password updated', 'Use your new password next time you log in.');
        }).catch((err) => { const f = pw.querySelector('#current'); if (err.isApi && err.status !== 400) { ui.toast.error('Couldn’t change your password', err.message); return; } f.closest('.field').classList.add('is-invalid'); f.closest('.field').querySelector('.field__error span').textContent = err.message; f.focus(); });
      });

      /* Reset */
      if (demo) main.querySelector('[data-reset]').addEventListener('click', () => {
        ui.confirm({ title: 'Reset all demo data?', message: 'Everything you created in this browser will be deleted and you’ll be signed out.', confirmText: 'Reset demo data', danger: true }).then((ok) => {
          if (!ok) return; CC.store.reset(); if (CC.demoByChoice) CC.leaveDemo(); location.href = 'index.html';
        });
      });

      /* Section nav highlight */
      const links = U.qsa('.settings__nav a', main);
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) links.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id)); }), { rootMargin: '-25% 0px -65% 0px' });
        nav.forEach((n) => io.observe(main.querySelector('#' + n[0])));
      }
      CC.icons.hydrate(main);
    });
  };

  function card(id, title, sub, inner, extra) {
    return '<section class="settings-card ' + (extra || '') + '" id="' + id + '" aria-labelledby="' + id + '-t"><div class="settings-card__head"><h2 id="' + id + '-t">' + title + '</h2><p>' + sub + '</p></div>' + inner + '</section>';
  }
  function themeChoice(value, title, desc) {
    return '<label class="choice choice--theme"><span class="check"><input type="radio" name="theme" value="' + value + '" data-theme-choice' + (CC.theme.get() === value ? ' checked' : '') + '></span>' +
      '<span class="theme-swatch theme-swatch--' + value + '" aria-hidden="true"><i></i><i></i><i></i></span><span><strong>' + title + '</strong><span>' + desc + '</span></span></label>';
  }

  function choice(name, value, title, sub, current) {
    return '<label class="choice"><span class="check"><input type="radio" name="' + name + '" value="' + value + '"' + (current === value ? ' checked' : '') + '></span><span><strong>' + title + '</strong><span>' + sub + '</span></span></label>';
  }
  function toggle(name, title, sub, on) {
    return '<div class="setting-row"><div><strong id="' + name + '-l">' + title + '</strong><span>' + sub + '</span></div><label class="switch"><input type="checkbox" name="' + name + '" aria-labelledby="' + name + '-l"' + (on ? ' checked' : '') + '></label></div>';
  }
})(window.CC = window.CC || {});
