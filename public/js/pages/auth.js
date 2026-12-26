/**
 * Authentication pages: register, login, forgot password, and the pages
 * that emailed links open (choose a new password, confirm an email, decide
 * about a new admin).
 * All three go through CC.api.auth (the server, or the in-browser demo).
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const D = CC.data;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  function showFormError(form, msg) {
    const box = form.querySelector('[data-form-error]');
    box.querySelector('span').textContent = msg;
    box.classList.remove('is-shown'); void box.offsetWidth; box.classList.add('is-shown');
  }
  function hideFormError(form) { const b = form.querySelector('[data-form-error]'); if (b) b.classList.remove('is-shown'); }

  /** A password to choose, with a strength meter: call ui.bindStrength on it. */
  const passwordField = (id, label) => '<div class="field"><label class="field__label" for="' + id + '"><span>' + label + '<span class="req" aria-hidden="true">*</span></span></label>' +
    '<div class="input-group"><input class="input" id="' + id + '" name="' + id + '" type="password" required autocomplete="new-password" minlength="8" data-strong placeholder="At least 8 characters">' +
    '<button type="button" class="input-group__action" data-toggle-password="' + id + '" aria-label="Show password" aria-pressed="false">' + CC.icon('eye', { size: 18 }) + '</button></div>' +
    ui.strengthMeter() +
    '<p class="field__error" id="' + id + '-error">' + CC.icon('circle-alert', { size: 14 }) + '<span></span></p></div>';

  /** Keep the ID card on the stage in sync with the form. */
  function bindCard(form) {
    const card = document.querySelector('[data-auth-card]'); if (!card) return () => {};
    function set(key, value) {
      U.qsa('[data-bind="' + key + '"]', card).forEach((el) => {
        const v = (value || '').trim();
        el.textContent = v || el.dataset.empty; el.classList.toggle('is-placeholder', !v);
      });
    }
    function update() {
      const f = new FormData(form);
      const name = f.get('name') || '';
      set('name', name); set('sig', name.split(' ')[0]);
      set('university', (f.get('university') || '').replace('University', 'Univ.'));
      set('department', f.get('department')); set('academicYear', f.get('academicYear')); set('studentId', f.get('studentId'));
    }
    // an avatar as soon as a gender is picked, and their own once the name is there too; not on every key, or it would keep changing
    function face() {
      const f = new FormData(form), name = (f.get('name') || '').trim(), gender = f.get('gender');
      card.querySelector('[data-bind-photo]').innerHTML = CC.ui.portrait(gender ? { name: name, gender: gender } : null);
    }
    form.addEventListener('change', face); face();
    form.addEventListener('input', update); form.addEventListener('change', update); update();
    return update;
  }

  function brand(main) {
    const b = main.querySelector("[data-brand]"); if (b) b.outerHTML = CC.shell.brand();
    const top = main.querySelector(".auth__top p"); if (top && !main.querySelector("[data-theme-toggle]")) top.insertAdjacentHTML("afterend", CC.theme.button("theme-toggle--icon"));
  }

  /** The ID card on the stage: students have a department, year and ID, admins don't. */
  function cardRole(admin) {
    const card = document.querySelector('[data-auth-card]');
    card.classList.toggle('is-admin', admin); card.querySelector('[data-card-role]').textContent = admin ? 'Site admin' : 'Valid student';
    U.qsa('[data-bind="university"]', card).forEach((el) => { el.dataset.empty = admin ? 'Admin' : 'Your university'; if (el.classList.contains('is-placeholder') || admin) el.textContent = el.dataset.empty; });
  }
  /** Replaces a form with "check your inbox". `send` runs again from the button. */
  function showSent(wrap, message, back, send) {
    const env = document.querySelector('[data-envelope]'); if (env) env.classList.add('is-sent');
    wrap.innerHTML =
      '<div class="sent" role="status"><span class="sent__icon">' + CC.icon('mail', { size: 28 }) + '</span>' +
      '<h1 class="auth__title">Check your inbox</h1><p class="auth__sub">' + message + '</p>' +
      '<p class="text-sm text-muted">Nothing there after a few minutes? Check your spam folder or send it again.</p>' +
      '<div class="cluster" style="--cluster-gap:var(--space-3)"><a class="btn btn--primary" href="' + back + '">Back to log in</a><button type="button" class="btn btn--secondary" data-resend>Send again</button></div></div>';
    wrap.querySelector('[data-resend]').addEventListener('click', (e) => { ui.busy(e.currentTarget, send()).then(() => ui.toast('Sent again')).catch((err) => ui.toast.error('Couldn’t send it', err.message)); });
    wrap.querySelector('h1').setAttribute('tabindex', '-1'); wrap.querySelector('h1').focus();
  }
  const strong = (email) => '<strong style="color:var(--color-text)">' + U.esc(email) + '</strong>';

  /* ---- Waiting for an admin account to be approved ---- */
  /** Remembered in this browser, so the answer also shows when they come back later. */
  const WAIT_KEY = 'cc:admin-request';
  const waiting = {
    get() { try { return JSON.parse(localStorage.getItem(WAIT_KEY)); } catch (e) { return null; } },
    set(w) { try { if (w) localStorage.setItem(WAIT_KEY, JSON.stringify(w)); else localStorage.removeItem(WAIT_KEY); } catch (e) { /* storage is off: the emails still arrive */ } }
  };
  /** Asks for the decision now, on returning to the tab, and every now and then for an hour. */
  function watchRequest(w, decided) {
    let timer = 0, pause = 8000, over = false; const started = Date.now();
    function check() {
      clearTimeout(timer); if (over || document.hidden) return;
      CC.serverApi.auth.adminStatus(w.ticket).then((r) => { if (r.status !== 'pending' && !over) { over = true; decided(r.status); } }).catch(() => {}).then(() => {
        clearTimeout(timer); pause = Math.min(pause * 1.1, 60000);
        if (!over && Date.now() - started < 3600000) timer = setTimeout(check, pause);
      });
    }
    document.addEventListener('visibilitychange', check); check();
    return () => { over = true; clearTimeout(timer); };
  }
  /** Approved before admins chose a password while signing up, so they have none yet. `more`: another button. */
  const approved = (w, more) => '<p class="auth__sub">Your admin account for ' + strong(w.email) + ' has no password yet, so you can’t log in with one. Choose it now. We’ll email you a code to check that it’s you.</p>' +
    '<div class="cluster" style="--cluster-gap:var(--space-3)"><button type="button" class="btn btn--primary" data-choose>Choose my password</button>' + (more || '') + '</div>';
  const bindChoose = (root) => U.on(root, 'click', '[data-choose]', () => { waiting.set(null); location.href = 'register.html?as=admin'; });
  const LOG_IN = '<a class="btn btn--primary" href="login.html?as=admin">Log in as admin</a>';

  /** After the sign-up form: the code from the email, then the request goes to the CampusConnect team. `send` emails another code. */
  function showCode(wrap, email, ticket, send, back) {
    const view = U.el('<div class="auth__form-wrap"><div class="sent"><span class="sent__icon">' + CC.icon('mail', { size: 28 }) + '</span><h1 class="auth__title" tabindex="-1">Enter your code</h1>' +
      '<p class="auth__sub">We emailed a 6-digit code to ' + strong(email) + '. It shows that the address is yours.</p>' +
      '<form class="auth__form" style="width:100%" novalidate><div class="auth__error" role="alert" data-form-error>' + CC.icon('circle-alert', { size: 18 }) + '<span></span></div>' +
      ui.field({ id: 'code', label: '6-digit code', required: true, autocomplete: 'one-time-code', attrs: ' inputmode="numeric" maxlength="6" data-pattern="^\\d{6}$" data-msg-pattern="The code has 6 digits." data-msg-required="Enter the code from the email."' }) +
      '<button class="btn btn--primary btn--lg btn--block" type="submit">Confirm and ask for approval</button></form>' +
      '<p class="text-sm text-muted">Nothing there? Check your spam folder. The code works for 30 minutes.</p>' +
      '<div class="cluster" style="--cluster-gap:var(--space-3)"><button type="button" class="btn btn--secondary" data-resend>Send a new code</button><button type="button" class="btn btn--ghost" data-back>Change my details</button></div></div></div>');
    wrap.hidden = true; wrap.after(view);
    const form = view.querySelector('form'); form.querySelector('#code').focus();
    view.querySelector('[data-back]').addEventListener('click', () => { view.remove(); wrap.hidden = false; back(); });
    view.querySelector('[data-resend]').addEventListener('click', (e) => { ui.busy(e.currentTarget, send()).then((r) => { ticket = r.ticket; hideFormError(form); form.reset(); ui.toast('New code sent', 'Use the code in the newest email.'); }).catch((err) => ui.toast.error('Couldn’t send it', err.message)); });
    ui.bindForm(form, (data) => {
      hideFormError(form);
      ui.busy(form.querySelector('[type="submit"]'), CC.serverApi.auth.confirmAdminCode(ticket, data.get('code').trim())).then((r) => {
        const w = { ticket: r.ticket, email: email };
        view.remove(); wrap.hidden = false;
        if (r.status === 'pending') waiting.set(w);
        showRequest(wrap, w, r.status);
      }).catch((err) => { showFormError(form, err.message); form.querySelector('#code').select(); });
    });
  }

  /** The sign-up page after asking for an admin account: waits, then shows the answer. `known`: the answer, when there already is one. */
  function showRequest(wrap, w, known) {
    function draw(icon, title, body) {
      wrap.innerHTML = '<div class="sent" role="status"><span class="sent__icon">' + CC.icon(icon, { size: 28 }) + '</span><h1 class="auth__title" tabindex="-1">' + title + '</h1>' + body + '</div>';
      wrap.querySelector('h1').focus();
    }
    function answer(status) {
      if (status !== 'approved') waiting.set(null);
      if (status === 'exists') return draw('info', 'You already have an admin account', '<p class="auth__sub">Log in with ' + strong(w.email) + ' and your password. The new password you typed wasn’t saved.</p><div class="cluster" style="--cluster-gap:var(--space-3)">' + LOG_IN + '<a class="btn btn--secondary" href="forgot-password.html?as=admin">Forgot password?</a></div>');
      if (status === 'rejected') {
        document.title = 'Request not approved · CampusConnect';
        return draw('circle-x', 'Your request wasn’t approved', '<p class="auth__sub">The CampusConnect team didn’t approve an admin account for ' + strong(w.email) + '. You can still join as a student.</p><a class="btn btn--primary" href="register.html">Sign up as a student</a>');
      }
      const card = document.querySelector('[data-auth-card]'); if (card) card.classList.add('is-verified');
      document.title = 'You’re approved! · CampusConnect';
      draw('circle-check', 'You’re approved!', status === 'done' ? '<p class="auth__sub">Your admin account is ready. Log in with ' + strong(w.email) + ' and the password you chose.</p>' + LOG_IN : approved(w));
    }
    bindChoose(wrap);
    if (known && known !== 'pending') { answer(known); return; }
    draw('hourglass', 'Waiting for approval', '<p class="auth__sub">Your email and password are saved. We told the CampusConnect team that ' + strong(w.email) + ' would like an admin account.</p>' +
      '<p class="text-sm text-muted">Once they approve it, log in with that password. You can keep this page open, it shows the answer by itself. You’ll also get an email.</p>' +
      '<button type="button" class="btn btn--secondary" data-again>Ask with another email</button>');
    const stop = watchRequest(w, answer);
    U.on(wrap, 'click', '[data-again]', () => { stop(); waiting.set(null); location.href = 'register.html?as=admin'; });
  }

  /* ------------------------------------------------------------- Register */
  CC.pages.register = function (main) {
    brand(main);
    const form = main.querySelector('[data-register]');
    form.querySelector('[data-fields]').outerHTML =
      ui.field({ id: 'name', label: 'Full name', required: true, placeholder: 'e.g. Nafisa Rahman', autocomplete: 'name', attrs: ' minlength="3" data-msg-minlength="Enter your full name."' }) +
      '<div class="auth__row">' +
        ui.field({ id: 'studentId', label: 'Student ID', required: true, placeholder: 'e.g. 21101347', attrs: ' data-pattern="^[A-Za-z0-9-]{5,16}$" data-msg-pattern="Student IDs are 5–16 letters, numbers or dashes."' }) +
        ui.field({ id: 'academicYear', label: 'Academic year', type: 'select', required: true, placeholder: 'Select year', options: D.ACADEMIC_YEARS }) +
      '</div>' +
      ui.field({ id: 'gender', label: 'Gender', type: 'select', required: true, placeholder: 'Select your gender', options: D.GENDERS, hint: 'We use it to draw your avatar. It isn’t written on your profile.', attrs: ' data-msg-required="Choose one, or “Prefer not to say”."' }) +
      ui.field({ id: 'university', label: 'University', type: 'select', required: true, placeholder: 'Select your university', options: D.UNIVERSITIES }) +
      ui.field({ id: 'department', label: 'Department', type: 'select', required: true, placeholder: 'Select your department', options: D.DEPARTMENTS }) +
      '<p class="auth__section-label">Sign-in details</p>' +
      ui.field({ id: 'email', label: 'University email', type: 'email', required: true, placeholder: 'you@university.edu', autocomplete: 'email', hint: 'Must end in .edu or .ac.bd, for example name@g.bracu.ac.bd', attrs: ' data-uni-email' }) +
      passwordField('password', 'Password') +
      ui.field({ id: 'confirm', label: 'Confirm password', type: 'password', required: true, autocomplete: 'new-password', attrs: ' data-match="password"', placeholder: 'Type it again' }) +
      '<div class="field"><label class="check"><input type="checkbox" name="terms" id="terms" required data-msg-required="Please accept the terms to create your account."><span>I agree to the <a href="#" data-terms>terms and community guidelines</a>, and confirm I’m a current university student.</span></label>' +
        '<p class="field__error" id="terms-error">' + CC.icon('circle-alert', { size: 14 }) + '<span></span></p></div>';

    ui.bindStrength(form.querySelector('#password'), form.querySelector('.strength'));
    bindCard(form);

    /* Admins: no student details. The CampusConnect team decides by email; they choose their password here and confirm their email with a code first. */
    const wrap = main.querySelector('[data-signup-wrap]'), adminForm = main.querySelector('[data-admin-signup]');
    adminForm.querySelector('[data-fields]').outerHTML =
      ui.field({ id: 'admin-name', label: 'Full name', required: true, autocomplete: 'name', attrs: ' minlength="3" data-msg-minlength="Enter your full name."' }) +
      ui.field({ id: 'admin-email', label: 'Email', type: 'email', required: true, placeholder: 'you@example.com', autocomplete: 'email', hint: 'Any email works. We’ll send a code here to check it’s yours.' }) +
      passwordField('admin-password', 'Password') +
      ui.field({ id: 'admin-confirm', label: 'Confirm password', type: 'password', required: true, autocomplete: 'new-password', attrs: ' data-match="admin-password"', placeholder: 'Type it again' });
    ui.bindStrength(adminForm.querySelector('#admin-password'), adminForm.querySelector('.strength'));
    function showRole() {
      const admin = main.querySelector('[name="as"]:checked').value === 'admin';
      form.hidden = admin; adminForm.hidden = !admin; cardRole(admin);
      wrap.querySelector('.auth__title').textContent = admin ? 'Create your admin account' : 'Create your student account';
      wrap.querySelector('[data-sub]').textContent = admin ? 'You don’t need a student ID. Choose your password now, and use it once the CampusConnect team approves you.' : 'Use your university email so other students know you’re one of them.';
    }
    U.on(main, 'change', '[name="as"]', showRole);
    if (U.param('as') === 'admin') main.querySelector('[name="as"][value="admin"]').checked = true;
    showRole();
    if (U.param('as') === 'admin' && waiting.get()) { showRequest(wrap, waiting.get()); return; } // they came back to see the answer
    ui.bindForm(adminForm, (data) => {
      hideFormError(adminForm);
      const send = () => CC.api.auth.adminSignUp(data.get('admin-name').trim(), data.get('admin-email').trim(), data.get('admin-password'));
      ui.busy(adminForm.querySelector('[type="submit"]'), send()).then((r) => showCode(wrap, data.get('admin-email').trim(), r.ticket, send, () => adminForm.querySelector('#admin-email').focus())).catch((err) => showFormError(adminForm, err.message));
    });
    form.querySelector('[data-terms]').addEventListener('click', (e) => {
      e.preventDefault();
      ui.modal({
        title: 'Terms and community guidelines', size: 'lg',
        body: '<div class="stack text-secondary" style="--stack-gap:var(--space-4)"><p>CampusConnect is a student community. By joining you agree to:</p><ul style="padding-left:1.2em;display:grid;gap:var(--space-2)"><li>Use your real name and a university email you control.</li><li>Describe projects honestly, including whether they are paid.</li><li>Credit collaborators fairly when you showcase shared work.</li><li>Keep messages respectful; harassment leads to removal.</li><li>Agree payment terms directly with other students. CampusConnect does not process payments.</li></ul><p class="caption">This is placeholder text.</p></div>',
        footer: '<button type="button" class="btn btn--primary" data-accept>I agree</button>',
        onOpen: (root, m) => root.querySelector('[data-accept]').addEventListener('click', () => { const t = form.querySelector('#terms'); t.checked = true; ui.validateField(t); m.close(); })
      });
    });

    ui.bindForm(form, (data) => {
      hideFormError(form);
      const btn = form.querySelector('[type="submit"]');
      const payload = Object.fromEntries(data.entries());
      ui.busy(btn, CC.api.auth.register(payload)).then((user) => {
        const card = document.querySelector('[data-auth-card]'); if (card) card.classList.add('is-verified');
        ui.toast('Account created', 'Welcome to CampusConnect, ' + user.name.split(' ')[0] + '.');
        setTimeout(() => { location.href = 'dashboard.html?welcome=1'; }, 900);
      }).catch((err) => showFormError(form, err.message));
    });
  };

  /* ---------------------------------------------------------------- Login */
  CC.pages.login = function (main) {
    brand(main);
    const form = main.querySelector('[data-login]');
    form.querySelector('[data-fields]').outerHTML =
      ui.field({ id: 'email', label: 'University email', type: 'email', required: true, placeholder: 'you@university.edu', autocomplete: 'username' }) +
      ui.field({ id: 'password', label: 'Password', type: 'password', required: true, autocomplete: 'current-password', placeholder: 'Your password' });

    const next = U.param('next') || '', forAdmin = /^admin\.html/.test(next);
    const role = () => form.querySelector('[name="as"]:checked').value;
    const text = (sel, t) => { form.closest('.auth__form-wrap').querySelector(sel).textContent = t; };
    function showRole() {
      const admin = role() === 'admin';
      text('[data-sub]', admin ? 'Log in to look after the students and projects on CampusConnect.' : 'Log in to pick up your projects, applications and messages.');
      text('[type="submit"]', admin ? 'Log in as admin' : 'Log in');
      text('[data-demo-text]', admin ? 'Look around the admin dashboard with sample students and projects. The demo stays in your browser.' : 'Log in as Nafisa, a CSE student with projects, applications and messages already set up. The demo stays in your browser.');
      form.querySelector('[data-signup]').href = admin ? 'register.html?as=admin' : 'register.html';
      form.querySelector('[data-forgot-link]').href = admin ? 'forgot-password.html?as=admin' : 'forgot-password.html';
      form.querySelector('label[for="email"] span').firstChild.textContent = admin ? 'Email' : 'University email';
      form.querySelector('#email').placeholder = admin ? 'you@example.com' : 'you@university.edu';
      cardRole(admin);
      hideFormError(form);
    }
    U.on(form, 'change', '[name="as"]', showRole);
    if (forAdmin || U.param('as') === 'admin') form.querySelector('[name="as"][value="admin"]').checked = true;
    showRole();

    // The stage card shows the demo student once their email is typed
    const card = document.querySelector('[data-auth-card]');
    function preview() {
      const email = form.querySelector('#email').value.trim().toLowerCase();
      const s = CC.api.auth.previewByEmail(email);
      const set = (k, v) => U.qsa('[data-bind="' + k + '"]', card).forEach((el) => { el.textContent = v || el.dataset.empty; el.classList.toggle('is-placeholder', !v); });
      set('name', s && s.name); set('sig', s && s.name.split(' ')[0]); set('university', s && s.university.replace('University', 'Univ.'));
      set('department', s && s.department); set('academicYear', s && s.academicYear); set('studentId', s && s.studentId);
      card.querySelector('[data-bind-photo]').innerHTML = CC.ui.portrait(s);
    }
    form.querySelector('#email').addEventListener('input', U.debounce(preview, 150)); preview();

    form.querySelector('[data-demo]').addEventListener('click', () => {
      form.querySelector('#email').value = role() === 'admin' ? 'admin.demo@campusconnect.example' : 'nafisa.rahman@g.bracu.ac.bd';
      form.querySelector('#password').value = 'campus123';
      U.qsa('input', form).forEach((i) => { if (i.closest('.field')) ui.validateField(i); });
      preview(); card.classList.remove('is-flip'); void card.offsetWidth; card.classList.add('is-flip');
      form.querySelector('[type="submit"]').focus();
    });

    if (U.param('loggedout')) ui.toast('You’ve logged out', { type: 'info', message: 'See you soon.' });
    if (U.param('reset')) ui.toast('Password saved', 'Log in with your new password.');
    if (next) ui.toast.info('Log in to continue', forAdmin ? 'That page is only available to admins.' : 'That page is only available to signed-in students.');

    /** In front of the admin form when this browser asked for an account that is approved but has no password yet. */
    function choosePasswordFirst(w) {
      const wrap = form.closest('.auth__form-wrap'), view = document.createElement('div');
      view.className = 'auth__form-wrap'; view.setAttribute('role', 'status');
      view.innerHTML = '<div class="sent"><span class="sent__icon">' + CC.icon('key-round', { size: 28 }) + '</span><h1 class="auth__title">Choose your password first</h1>' + approved(w, '<button type="button" class="btn btn--ghost" data-other>Use another account</button>') + '</div>';
      wrap.after(view); bindChoose(view);
      let other = false;
      const place = () => { const first = role() === 'admin' && !other; wrap.hidden = first; view.hidden = !first; };
      view.querySelector('[data-other]').addEventListener('click', () => { other = true; place(); form.querySelector('#email').focus(); });
      U.on(form, 'change', '[name="as"]', place); place();
    }

    const w = waiting.get();
    if (w) CC.serverApi.auth.adminStatus(w.ticket).then((r) => {
      if (r.status === 'approved') choosePasswordFirst(w);
      if (r.status === 'done') { waiting.set(null); ui.toast('You’re approved as an admin', { message: 'Log in with ' + w.email + ' and the password you chose.', duration: 12000 }); }
      if (r.status === 'rejected') waiting.set(null);
    }).catch(() => {});

    ui.bindForm(form, (data) => {
      hideFormError(form);
      const btn = form.querySelector('[type="submit"]');
      ui.busy(btn, CC.api.auth.login(data.get('email'), data.get('password'), !!data.get('remember'), role())).then(() => {
        card.classList.add('is-verified');
        const admin = role() === 'admin';
        setTimeout(() => { location.href = /^[a-z-]+\.html/.test(next) && forAdmin === admin ? next : admin ? 'admin.html' : 'dashboard.html'; }, 600);
      }).catch((err) => { showFormError(form, err.message); form.querySelector('#password').select(); });
    });
  };

  /* ------------------------------------------------------- Forgot password */
  CC.pages.forgot = function (main) {
    brand(main);
    const wrap = main.querySelector('[data-forgot-wrap]');
    const form = main.querySelector('[data-forgot]');
    const admin = U.param('as') === 'admin', back = admin ? 'login.html?as=admin' : 'login.html';
    if (admin) { U.qsa('a[href="login.html"]', main).forEach((a) => { a.href = back; }); wrap.querySelector('[data-sub]').textContent = 'Enter the email of your admin account. We’ll send a link to choose a new password.'; }
    form.querySelector('[data-fields]').outerHTML = ui.field({ id: 'email', label: admin ? 'Email' : 'University email', type: 'email', required: true, placeholder: admin ? 'you@example.com' : 'you@university.edu', autocomplete: 'email' });
    ui.bindForm(form, (data) => {
      const email = data.get('email');
      hideFormError(form);
      const send = () => (admin ? CC.api.auth.requestAdminAccess(email) : CC.api.auth.requestPasswordReset(email));
      ui.busy(form.querySelector('[type="submit"]'), send()).then(() => showSent(wrap, admin ? 'If ' + strong(email) + ' has an admin account, a link to choose a password is on its way. It works for 24 hours.' : 'If an account exists for ' + strong(email) + ', a reset link is on its way. It expires in 30 minutes.', back, send))
        .catch((err) => showFormError(form, err.message));
    });
  };

  /* --------------------------------------------- Pages opened from an email */
  /** The token after the #. Removed from the address bar, so it isn't left in the history. */
  function takeToken() {
    const token = location.hash.slice(1);
    if (token) history.replaceState(null, '', location.pathname);
    return token;
  }
  // These always use the server, also when this browser was trying the demo.

  CC.pages.reset = function (main) {
    brand(main);
    const admin = U.param('as') === 'admin'; // takeToken clears the address
    const token = takeToken();
    const form = main.querySelector('[data-reset]');
    if (admin) { U.qsa('a[href="login.html"], a[href="forgot-password.html"]', main).forEach((a) => { a.href = a.getAttribute('href') + '?as=admin'; }); main.querySelector('.auth__title').textContent = 'Choose your admin password'; main.querySelector('.auth__sub').textContent = 'You’ll use it with your email to log in as an admin.'; form.querySelector('[type="submit"]').textContent = 'Save and open the dashboard'; }
    form.querySelector('[data-fields]').outerHTML =
      passwordField('password', 'New password') +
      ui.field({ id: 'confirm', label: 'Confirm password', type: 'password', required: true, autocomplete: 'new-password', attrs: ' data-match="password"', placeholder: 'Type it again' });
    ui.bindStrength(form.querySelector('#password'), form.querySelector('.strength'));
    ui.bindForm(form, (data) => {
      hideFormError(form);
      ui.busy(form.querySelector('[type="submit"]'), CC.serverApi.auth.resetPassword(token, data.get('password'), admin ? 'admin' : 'student'))
        .then(() => { CC.leaveDemo(); if (admin) waiting.set(null); location.href = admin ? 'admin.html?welcome=1' : 'login.html?reset=1'; })
        .catch((err) => showFormError(form, err.message));
    });
  };

  CC.pages.confirm = function (main) {
    brand(main);
    const token = takeToken();
    const wrap = main.querySelector('[data-confirm-wrap]');
    const form = main.querySelector('[data-confirm]');
    // a button rather than automatic: some mail scanners open every link they see
    ui.bindForm(form, () => {
      hideFormError(form);
      ui.busy(form.querySelector('[type="submit"]'), CC.serverApi.auth.confirmEmail(token)).then(() => {
        CC.leaveDemo();
        const env = document.querySelector('[data-envelope]'); if (env) env.classList.add('is-sent');
        wrap.innerHTML = '<div class="sent" role="status"><span class="sent__icon">' + CC.icon('circle-check', { size: 28 }) + '</span><h1 class="auth__title" tabindex="-1">Email confirmed</h1>' +
          '<p class="auth__sub">You can now post projects, apply and message other students.</p><a class="btn btn--primary" href="dashboard.html">Go to CampusConnect</a></div>';
        wrap.querySelector('h1').focus();
      }).catch((err) => showFormError(form, err.message));
    });
  };

  /** Opened from the site's own inbox. Nothing changes until a button here is pressed, because some mail scanners open every link. */
  CC.pages.request = function (main) {
    brand(main);
    const wrap = main.querySelector('[data-request-wrap]'), box = wrap.querySelector('[data-request]'), title = wrap.querySelector('.auth__title');
    const reject = U.param('do') === 'reject', token = takeToken(); // takeToken clears the address
    const CHOICES = { pending: reject ? ['reject', 'approve'] : ['approve', 'reject'], approved: ['reject'], rejected: ['approve'] };
    function draw(r, decided) {
      const env = document.querySelector('[data-envelope]'); if (env && decided) env.classList.add('is-sent');
      const buttons = CHOICES[r.status];
      const label = { approve: 'Approve', reject: r.status === 'approved' ? 'Remove access' : 'Reject' };
      title.textContent = r.status === 'pending' ? (reject ? 'Reject this admin?' : 'Approve this admin?') : r.status === 'approved' ? 'Approved' : 'Not an admin';
      box.innerHTML = '<p class="auth__sub">' + (r.status === 'pending' ? 'Asked on ' + U.formatDate(r.createdAt) + '. An admin can ban and delete students and projects.'
          : r.status === 'approved' ? 'This person can be an admin. We emailed them a link to choose their password.' : 'This person has no admin access.') + '</p>' +
        '<dl class="request-card"><div><dt>Name</dt><dd>' + U.esc(r.name) + '</dd></div><div><dt>Email</dt><dd>' + U.esc(r.email) + '</dd></div></dl>' +
        '<div class="auth__form"><div class="auth__error" role="alert" data-form-error>' + CC.icon('circle-alert', { size: 18 }) + '<span></span></div>' +
        buttons.map((b, i) => '<button type="button" class="btn btn--lg btn--block ' + (b === 'reject' ? (i || r.status === 'approved' ? 'btn--danger-ghost' : 'btn--danger') : i || r.status === 'rejected' ? 'btn--secondary' : 'btn--primary') + '" data-decide="' + b + '">' + label[b] + '</button>').join('') + '</div>';
      if (decided) { title.setAttribute('tabindex', '-1'); title.focus(); }
    }
    U.on(box, 'click', '[data-decide]', (e, b) => {
      hideFormError(box);
      ui.busy(b, CC.serverApi.auth.decideAdmin(token, b.dataset.decide === 'approve')).then((r) => draw(r, true)).catch((err) => showFormError(box, err.message));
    });
    box.innerHTML = ui.loading();
    CC.serverApi.auth.adminRequest(token).then((r) => draw(r)).catch((err) => { box.innerHTML = '<p class="auth__sub">' + U.esc(err.message) + '</p>'; });
  };
})(window.CC = window.CC || {});
