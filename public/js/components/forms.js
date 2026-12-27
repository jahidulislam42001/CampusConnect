/**
 * Forms: FormInput renderer, validation engine, character counters,
 * password visibility + strength, and the dynamic TagInput (skills).
 *
 * Validation is declarative. Put these on inputs:
 *   required, type="email", minlength, maxlength, data-match="otherInputId",
 *   data-uni-email (must be a university address), data-future (a date after
 *   today; its value is a saved date that may stay as it is), data-msg-<rule>="custom text"
 * Each input lives in a .field with a .field__error element.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  CC.ui = CC.ui || {};

  /* ------------------------------------------------------------ FormInput */
  /** CC.ui.field({ id, label, type, name, value, placeholder, required, hint, options[], rows, attrs, max }) */
  function field(o) {
    const req = o.required ? ' required' : '';
    const attrs = (o.attrs || '') + (o.max ? ' maxlength="' + o.max + '" data-counter' : '') + (o.autocomplete ? ' autocomplete="' + o.autocomplete + '"' : '');
    const val = o.value == null ? '' : o.value;
    let control;
    if (o.type === 'textarea') control = '<textarea class="textarea" id="' + o.id + '" name="' + (o.name || o.id) + '" rows="' + (o.rows || 4) + '" placeholder="' + U.esc(o.placeholder || '') + '"' + req + attrs + '>' + U.esc(val) + '</textarea>';
    else if (o.type === 'select') control = '<select class="select" id="' + o.id + '" name="' + (o.name || o.id) + '"' + req + attrs + '>' + (o.placeholder ? '<option value="">' + U.esc(o.placeholder) + '</option>' : '') +
      o.options.map((opt) => { const v = typeof opt === 'string' ? opt : opt.value; const l = typeof opt === 'string' ? opt : opt.label; return '<option value="' + U.esc(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + U.esc(l) + '</option>'; }).join('') + '</select>';
    else if (o.type === 'password') control = '<div class="input-group"><input class="input" id="' + o.id + '" name="' + (o.name || o.id) + '" type="password" placeholder="' + U.esc(o.placeholder || '') + '"' + req + attrs + '>' +
      '<button type="button" class="input-group__action" data-toggle-password="' + o.id + '" aria-label="Show password" aria-pressed="false">' + CC.icon('eye', { size: 18 }) + '</button></div>';
    else control = (o.icon ? '<div class="input-group"><span class="input-group__lead">' + CC.icon(o.icon, { size: 18 }) + '</span>' : '') +
      '<input class="input" id="' + o.id + '" name="' + (o.name || o.id) + '" type="' + (o.type || 'text') + '" value="' + U.esc(val) + '" placeholder="' + U.esc(o.placeholder || '') + '"' + req + attrs + '>' + (o.icon ? '</div>' : '');
    return '<div class="field' + (o.className ? ' ' + o.className : '') + '">' +
      '<label class="field__label" for="' + o.id + '"><span>' + U.esc(o.label) + (o.required ? '<span class="req" aria-hidden="true">*</span>' : '') + '</span>' + (o.max ? '<span class="field__count" data-count-for="' + o.id + '">0/' + o.max + '</span>' : '') + (o.labelExtra || '') + '</label>' +
      control +
      (o.hint ? '<p class="field__hint" id="' + o.id + '-hint">' + U.esc(o.hint) + '</p>' : '') +
      '<p class="field__error" id="' + o.id + '-error" aria-live="polite">' + CC.icon('circle-alert', { size: 14 }) + '<span></span></p>' +
    '</div>';
  }

  /* ----------------------------------------------------------- Validation */
  const UNI_EMAIL = /@([a-z0-9-]+\.)*(ac\.bd|edu\.bd|edu|ac\.uk|edu\.[a-z]{2})$/i;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function messageFor(input, rule, fallback) { return input.dataset['msg' + rule.charAt(0).toUpperCase() + rule.slice(1)] || fallback; }

  function validateInput(input) {
    const v = (input.value || '').trim();
    const label = (input.closest('.field') && input.closest('.field').querySelector('.field__label span') || {}).textContent || 'This field';
    const name = label.replace('*', '').trim();
    if (input.dataset.tagInput != null) {
      const n = Number(input.dataset.count || 0);
      if (input.dataset.required != null && n === 0) return messageFor(input, 'required', 'Add at least one ' + (input.dataset.noun || 'item') + '.');
      return '';
    }
    if (input.required && input.type === 'checkbox' && !input.checked) return messageFor(input, 'required', 'Please confirm to continue.');
    if (input.required && !v) return messageFor(input, 'required', name + ' is required.');
    if (!v) return '';
    if (input.type === 'email' && !EMAIL.test(v)) return messageFor(input, 'email', 'Enter an email like name@university.edu.');
    if (input.dataset.uniEmail != null && !UNI_EMAIL.test(v)) return messageFor(input, 'uniEmail', 'Use your university email (ending in .edu or .ac.bd).');
    if (input.minLength > 0 && v.length < input.minLength) return messageFor(input, 'minlength', name + ' needs at least ' + input.minLength + ' characters.');
    if (input.maxLength > 0 && v.length > input.maxLength) return messageFor(input, 'maxlength', name + ' must be ' + input.maxLength + ' characters or fewer.');
    if (input.dataset.pattern && !new RegExp(input.dataset.pattern).test(v)) return messageFor(input, 'pattern', name + ' isn’t in the right format.');
    if (input.type === 'number' && input.min !== '' && Number(v) < Number(input.min)) return name + ' must be at least ' + input.min + '.';
    if (input.type === 'number' && input.max !== '' && Number(v) > Number(input.max)) return name + ' must be ' + input.max + ' or fewer.';
    if (input.type === 'number' && !Number.isInteger(Number(v))) return name + ' must be a whole number.';
    if (input.type === 'date' && input.dataset.future != null && v !== input.dataset.future && U.daysUntil(v) < 1) return messageFor(input, 'future', 'Pick a date after today.');
    if (input.dataset.match) { const other = document.getElementById(input.dataset.match); if (other && other.value !== input.value) return messageFor(input, 'match', 'Passwords don’t match.'); }
    if (input.dataset.strong != null && passwordScore(v) < 2) return messageFor(input, 'strong', 'Use 8+ characters with a mix of letters, numbers or symbols.');
    return '';
  }

  function showError(input, msg) {
    const f = input.closest('.field'); if (!f) return;
    const err = f.querySelector('.field__error');
    f.classList.toggle('is-invalid', !!msg);
    f.classList.toggle('is-valid', !msg && !!input.value && input.type !== 'checkbox');
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) {
      err.querySelector('span').textContent = msg || '';
      const ids = new Set((input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean));
      ids.add(err.id); const hint = f.querySelector('.field__hint'); if (hint && hint.id) ids.add(hint.id);
      input.setAttribute('aria-describedby', Array.from(ids).join(' '));
    }
  }

  function validateField(input) { const msg = validateInput(input); showError(input, msg); return !msg; }

  function validateForm(form, scope) {
    const inputs = U.qsa('input, select, textarea', scope || form).filter((i) => i.closest('.field') && !i.closest('[hidden]') && i.type !== 'hidden' || i.dataset.tagInput != null);
    let first = null;
    inputs.forEach((i) => { if (!validateField(i) && !first) first = i; });
    if (first) { (first.dataset.tagInput != null ? first.closest('.field').querySelector('input:not([type=hidden])') || first : first).focus(); }
    return !first;
  }

  /** Already being sent, or in a dialog that is closing after it was: pressing Enter again must not send it twice. */
  const isSending = (form) => Array.from(form.elements).some((el) => el.classList.contains('is-loading')) || !!form.closest('.is-closing');

  /**
   * Validate on blur, re-validate live once a field has shown an error. Without onSubmit, Enter presses the
   * dialog's own button ([data-save] or [data-send]); left to the browser it would reload the page.
   */
  function bindForm(form, onSubmit) {
    form.noValidate = true;
    form.addEventListener('focusout', (e) => { const t = e.target; if (t.matches('input, select, textarea') && t.closest('.field') && (t.value || t.dataset.touched)) { t.dataset.touched = '1'; validateField(t); } });
    form.addEventListener('input', (e) => {
      const t = e.target;
      if (t.closest('.field.is-invalid')) validateField(t);
      if (t.id) U.qsa('[data-match="' + t.id + '"]', form).forEach((m) => { if (m.value) validateField(m); });
    });
    form.addEventListener('change', (e) => { if (e.target.type === 'checkbox' && e.target.closest('.field')) validateField(e.target); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (isSending(form)) return;
      if (onSubmit) { if (validateForm(form)) onSubmit(new FormData(form), form); return; }
      const button = form.closest('.modal') && form.closest('.modal').querySelector('[data-save], [data-send]');
      if (button) button.click();
    });
    initCounters(form); initPasswordToggles(form);
  }

  /* ---------------------------------------------------- Character counters */
  function initCounters(root) {
    U.qsa('[data-counter]', root).forEach((input) => {
      const out = root.querySelector('[data-count-for="' + input.id + '"]'); if (!out) return;
      const max = Number(input.getAttribute('maxlength'));
      const update = () => { const n = input.value.length; out.textContent = n + '/' + max; out.classList.toggle('is-over', n >= max); };
      input.addEventListener('input', update); update();
    });
  }

  /* --------------------------------------------- Password toggle + strength */
  function initPasswordToggles(root) {
    U.qsa('[data-toggle-password]:not([data-ready])', root).forEach((btn) => {
      btn.dataset.ready = '1';
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.togglePassword);
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.setAttribute('aria-pressed', show); btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        btn.innerHTML = CC.icon(show ? 'eye-off' : 'eye', { size: 18 });
      });
    });
  }

  function passwordScore(pw) {
    if (!pw) return 0;
    let s = 0;
    if (pw.length >= 8) s++;
    if (pw.length >= 12) s++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
    if (/\d/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return Math.max(1, Math.min(4, s - (pw.length < 8 ? 1 : 0)));
  }
  const STRENGTH = ['', 'Too weak', 'Could be stronger', 'Good password', 'Strong password'];
  function bindStrength(input, meter) {
    const update = () => {
      const lvl = input.value ? passwordScore(input.value) : 0;
      meter.dataset.level = lvl;
      meter.querySelector('.strength__text').textContent = lvl ? STRENGTH[lvl] : 'Use 8 or more characters with letters, numbers and a symbol.';
    };
    input.addEventListener('input', update); update();
  }
  function strengthMeter() { return '<div class="strength" data-level="0" aria-live="polite"><div class="strength__bars" aria-hidden="true"><span></span><span></span><span></span><span></span></div><p class="strength__text"></p></div>'; }

  /* -------------------------------------------------------------- TagInput
     CC.ui.tagInput(container, { values, suggestions, placeholder, max, noun, required, onChange })
     Renders a tag field with autocomplete. Enter or comma adds; Backspace removes last. */
  function tagInput(container, o) {
    let values = (o.values || []).slice();
    const id = o.id || U.uid('tags');
    container.innerHTML = '<div class="tag-input" data-tag-root><input id="' + id + '" type="text" autocomplete="off" placeholder="' + U.esc(o.placeholder || 'Type and press Enter') + '" aria-autocomplete="list" role="combobox" aria-expanded="false"></div>' +
      '<input type="hidden" data-tag-input ' + (o.required ? 'data-required ' : '') + 'data-noun="' + U.esc(o.noun || 'skill') + '" data-count="0">';
    const root = container.querySelector('[data-tag-root]');
    const input = root.querySelector('input');
    const hidden = container.querySelector('[data-tag-input]');
    let suggest = null; let active = -1;

    function render() {
      U.qsa('.tag', root).forEach((t) => t.remove());
      values.forEach((v) => {
        input.insertAdjacentHTML('beforebegin', '<span class="tag tag--accent">' + U.esc(v) + '<button type="button" class="tag__remove" data-remove="' + U.esc(v) + '" aria-label="Remove ' + U.esc(v) + '">' + CC.icon('x', { size: 12 }) + '</button></span>');
      });
      hidden.dataset.count = values.length; hidden.value = values.join(',');
      input.placeholder = values.length ? '' : (o.placeholder || 'Type and press Enter');
      if (o.onChange) o.onChange(values.slice());
    }
    function add(v) {
      v = v.trim().replace(/,$/, '');
      if (!v) return;
      const canonical = (o.suggestions || []).find((s) => s.toLowerCase() === v.toLowerCase()) || v;
      if (values.some((x) => x.toLowerCase() === canonical.toLowerCase())) { CC.ui.toast.info(canonical + ' is already added'); input.value = ''; closeSuggest(); return; }
      if (o.max && values.length >= o.max) { CC.ui.toast.info('You can add up to ' + o.max + ' ' + (o.noun || 'skill') + 's'); return; }
      values.push(canonical); input.value = ''; render(); closeSuggest();
      const f = container.closest('.field'); if (f && f.classList.contains('is-invalid')) CC.ui.validateField(hidden);
    }
    function remove(v) { values = values.filter((x) => x !== v); render(); input.focus(); }
    function closeSuggest() { if (suggest) { suggest.remove(); suggest = null; } active = -1; input.setAttribute('aria-expanded', 'false'); }
    function openSuggest() {
      const q = input.value.trim().toLowerCase();
      const list = (o.suggestions || []).filter((s) => !values.includes(s) && (!q || s.toLowerCase().includes(q))).slice(0, 8);
      closeSuggest(); if (!list.length || !q) return;
      suggest = U.el('<div class="suggest" role="listbox">' + list.map((s, i) => '<button type="button" role="option" data-add="' + U.esc(s) + '" id="' + id + '-opt' + i + '">' + U.esc(s) + '</button>').join('') + '</div>');
      root.appendChild(suggest); input.setAttribute('aria-expanded', 'true');
    }

    root.addEventListener('click', (e) => {
      const r = e.target.closest('[data-remove]'); if (r) { remove(r.dataset.remove); return; }
      const a = e.target.closest('[data-add]'); if (a) { add(a.dataset.add); input.focus(); return; }
      input.focus();
    });
    input.addEventListener('input', () => { if (input.value.includes(',')) { input.value.split(',').forEach((p, i, arr) => { if (i < arr.length - 1) add(p); else input.value = p; }); } openSuggest(); });
    input.addEventListener('keydown', (e) => {
      const opts = suggest ? U.qsa('button', suggest) : [];
      if (e.key === 'ArrowDown' && opts.length) { e.preventDefault(); active = (active + 1) % opts.length; }
      else if (e.key === 'ArrowUp' && opts.length) { e.preventDefault(); active = (active - 1 + opts.length) % opts.length; }
      else if (e.key === 'Enter') { e.preventDefault(); if (active >= 0 && opts[active]) add(opts[active].dataset.add); else add(input.value); return; }
      else if (e.key === 'Backspace' && !input.value && values.length) { remove(values[values.length - 1]); return; }
      else if (e.key === 'Escape') { closeSuggest(); return; }
      else return;
      opts.forEach((b, i) => b.classList.toggle('is-active', i === active));
      if (opts[active]) input.setAttribute('aria-activedescendant', opts[active].id);
    });
    root.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); }); // picking a suggestion keeps the focus, so it doesn't count as leaving
    input.addEventListener('blur', () => { if (document.hasFocus()) add(input.value); closeSuggest(); }); // typed, but Enter wasn't pressed: keep it
    render();
    return { get: () => values.slice(), set: (v) => { values = v.slice(); render(); }, add: add, input: input };
  }

  CC.ui.field = field;
  CC.ui.validateField = validateField;
  CC.ui.validateForm = validateForm;
  /* --------------------------------------------------------- Profile photo */
  /** Preview with Upload and Remove. bindPhoto(root, person) returns a function that gives the chosen photo: a URL or null. */
  function photoField(person) {
    return '<div class="photo-edit"><div class="photo-edit__preview" data-photo-preview></div><div class="stack" style="--stack-gap:var(--space-2)"><div class="cluster"><span class="btn btn--secondary btn--sm file-btn">' + CC.icon('upload', { size: 16 }) + 'Upload photo<input type="file" accept="image/*" id="photo" aria-label="Upload profile photo"></span><button type="button" class="btn btn--ghost btn--sm" data-remove-photo>Remove</button></div><p class="caption">Square JPG or PNG, under 10 MB. Without a photo, people see your drawn avatar.</p></div></div>';
  }
  function bindPhoto(root, person) {
    let photo = person.avatar;
    const prev = root.querySelector('[data-photo-preview]');
    const value = (sel, saved) => { const el = root.querySelector(sel); return el ? el.value : saved; };
    const show = () => { prev.innerHTML = CC.ui.portrait({ name: value('#name', person.name), gender: value('#gender', person.gender), avatar: photo }, 'New profile photo'); };
    show();
    root.addEventListener('change', (e) => { if (e.target.matches('#name, #gender')) show(); });
    root.querySelector('#photo').addEventListener('change', (e) => {
      const f = e.target.files[0]; e.target.value = ''; // so the same photo can be chosen again
      if (!f) return;
      if (!f.type.startsWith('image/')) { CC.ui.toast.error('That file isn’t an image', 'Choose a JPG, PNG or WebP file.'); return; }
      if (f.size > 10 * 1024 * 1024) { CC.ui.toast.error('Image is too large', 'Choose an image under 10 MB.'); return; }
      U.readPhoto(f, 512).then((url) => { photo = url; show(); }, (err) => CC.ui.toast.error('Couldn’t use that photo', err.message));
    });
    root.querySelector('[data-remove-photo]').addEventListener('click', () => { photo = null; show(); });
    return () => photo;
  }

  CC.ui.photoField = photoField;
  CC.ui.bindPhoto = bindPhoto;
  CC.ui.bindForm = bindForm;
  CC.ui.initCounters = initCounters;
  CC.ui.initPasswordToggles = initPasswordToggles;
  CC.ui.passwordScore = passwordScore;
  CC.ui.bindStrength = bindStrength;
  CC.ui.strengthMeter = strengthMeter;
  CC.ui.tagInput = tagInput;
})(window.CC = window.CC || {});
