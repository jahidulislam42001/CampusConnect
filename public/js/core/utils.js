/**
 * Small DOM, formatting and helper utilities shared by every script.
 * The site uses classic scripts (no modules) so it runs from file:// too;
 * everything hangs off the single global namespace `CC`.
 */
(function (CC) {
  'use strict';

  const DAY = 86400000;

  const utils = {
    qs: (sel, root) => (root || document).querySelector(sel),
    qsa: (sel, root) => Array.from((root || document).querySelectorAll(sel)),

    /** Escape a value for safe interpolation into HTML strings. */
    esc(value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },

    /** Parse an HTML string into a single element (or fragment if several). */
    el(html) {
      const t = document.createElement('template');
      t.innerHTML = html.trim();
      return t.content.childElementCount === 1 ? t.content.firstElementChild : t.content;
    },

    /** Delegated event listener: on(root, 'click', '[data-x]', handler) */
    on(root, type, selector, handler) {
      root.addEventListener(type, function (e) {
        const target = e.target.closest(selector);
        if (target && root.contains(target)) handler(e, target);
      });
    },

    debounce(fn, wait) {
      let t;
      return function () { const args = arguments, ctx = this; clearTimeout(t); t = setTimeout(() => fn.apply(ctx, args), wait); };
    },

    uid(prefix) { return (prefix || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },

    param(name) { return new URLSearchParams(location.search).get(name); },

    /** ISO date offset from today — used by sample data so the demo never goes stale. */
    daysFromNow(n, hour) {
      const d = new Date(); d.setHours(hour == null ? 12 : hour, 0, 0, 0); d.setTime(d.getTime() + n * DAY);
      return d.toISOString();
    },
    minutesAgo(n) { return new Date(Date.now() - n * 60000).toISOString(); },

    daysUntil(iso) {
      const a = new Date(); a.setHours(0, 0, 0, 0);
      const b = new Date(iso); b.setHours(0, 0, 0, 0);
      return Math.round((b - a) / DAY);
    },

    formatDate(iso, opts) {
      if (!iso) return '—';
      return new Date(iso).toLocaleDateString('en-GB', opts || { day: 'numeric', month: 'short', year: 'numeric' });
    },
    formatShortDate(iso) { return utils.formatDate(iso, { day: 'numeric', month: 'short' }); },
    formatTime(iso) { return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); },

    /** "in 5 days", "tomorrow", "2 days ago" */
    deadlineText(iso) {
      const n = utils.daysUntil(iso);
      if (n < 0) return 'Closed ' + utils.formatShortDate(iso);
      if (n === 0) return 'Due today';
      if (n === 1) return 'Due tomorrow';
      if (n <= 30) return n + ' days left';
      return 'Due ' + utils.formatShortDate(iso);
    },

    /** "just now", "12 min ago", "3 h ago", "Yesterday", "4 Jan" */
    timeAgo(iso) {
      const diff = (Date.now() - new Date(iso).getTime()) / 1000;
      if (diff < 60) return 'just now';
      if (diff < 3600) return Math.floor(diff / 60) + ' min ago';
      if (diff < 86400) return Math.floor(diff / 3600) + ' h ago';
      if (diff < 172800) return 'Yesterday';
      if (diff < 604800) return Math.floor(diff / 86400) + ' days ago';
      return utils.formatShortDate(iso);
    },

    /** Bucket label for grouping lists by day. */
    dayGroup(iso) {
      const n = -utils.daysUntil(iso);
      if (n <= 0) return 'Today';
      if (n === 1) return 'Yesterday';
      if (n < 7) return 'This week';
      return 'Earlier';
    },

    formatBudget(budget) {
      if (!budget || !budget.amount) return 'Unpaid';
      return '৳' + Number(budget.amount).toLocaleString('en-IN') + (budget.unit === 'month' ? '/mo' : '');
    },

    plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); },

    initials(name) {
      return String(name || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
    },

    /** Deterministic number from a string — used to pick avatar colours and art. */
    hash(str) {
      let h = 2166136261;
      for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619); }
      return Math.abs(h);
    },

    clamp: (n, min, max) => Math.min(max, Math.max(min, n)),

    reducedMotion: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,

    /** Animate a number counting up inside an element. */
    countUp(el, to, duration) {
      if (utils.reducedMotion()) { el.textContent = to.toLocaleString('en-IN'); return; }
      const start = performance.now(); const d = duration || 1200;
      function tick(now) {
        const p = Math.min(1, (now - start) / d); const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = Math.round(to * eased).toLocaleString('en-IN');
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },

    /** Read a File as a data URL (used for profile pictures / thumbnails). */
    readFile(file) {
      return new Promise((resolve, reject) => {
        const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(file);
      });
    },

    /** Read a photo and shrink it so its longest side is at most `max` pixels. Resolves to a JPEG data URL. */
    readPhoto(file, max) {
      return utils.readFile(file).then((src) => new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.85));
        };
        img.onerror = () => reject(new Error('This image can’t be opened. Try a JPG or PNG.'));
        img.src = src;
      }));
    }
  };

  CC.utils = utils;
})(window.CC = window.CC || {});
