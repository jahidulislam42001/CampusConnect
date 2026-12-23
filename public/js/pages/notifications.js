/**
 * Notifications: all/unread filter, grouped by day, mark one read/unread,
 * mark all as read, remove one, clear all (with confirmation).
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  CC.pages.notifications = function (main) {
    let items = [];
    let filter = 'all';
    main.innerHTML = '<div class="notif-wrap">' +
      '<header class="page-head has-scene page-enter">' + CC.ui.scene('bell') + '<div><h1 class="page-head__title">Notifications</h1><p class="page-head__sub" data-sub></p></div>' +
        '<div class="page-head__actions"><button type="button" class="btn btn--secondary" data-mark-all>' + CC.icon('check-check', { size: 18 }) + 'Mark all as read</button><button type="button" class="btn btn--ghost" data-clear>' + CC.icon('trash-2', { size: 18 }) + 'Clear all</button></div></header>' +
      '<div class="notif-toolbar"><div class="tabs" role="tablist" aria-label="Show" data-tabs style="flex:1"><button type="button" class="tab" role="tab" data-value="all" aria-selected="true">All<span class="tab__count" data-c="all">0</span></button><button type="button" class="tab" role="tab" data-value="unread">Unread<span class="tab__count" data-c="unread">0</span></button></div></div>' +
      '<div data-list>' + ui.loading() + '</div></div>';
    const list = main.querySelector('[data-list]');
    ui.initTabs(main.querySelector('[data-tabs]'), (v) => { filter = v; render(); });

    function render() {
      const unread = items.filter((n) => !n.read).length;
      main.querySelector('[data-c="all"]').textContent = items.length;
      main.querySelector('[data-c="unread"]').textContent = unread;
      main.querySelector('[data-sub]').textContent = unread ? 'You have ' + U.plural(unread, 'unread notification') + '.' : 'You’re all caught up.';
      main.querySelector('[data-mark-all]').disabled = !unread;
      main.querySelector('[data-clear]').disabled = !items.length;
      const rows = filter === 'unread' ? items.filter((n) => !n.read) : items;
      if (!rows.length) {
        list.innerHTML = ui.emptyState({ art: 'bell', title: filter === 'unread' ? 'No unread notifications' : 'No notifications', message: filter === 'unread' ? 'Nice. Everything has been read.' : 'Applications, invitations, deadlines and profile views will show up here.' });
        return;
      }
      const groups = {};
      rows.forEach((n) => { const g = U.dayGroup(n.createdAt); (groups[g] = groups[g] || []).push(n); });
      list.innerHTML = ['Today', 'Yesterday', 'This week', 'Earlier'].filter((g) => groups[g]).map((g) =>
        '<section class="notif-group"><h2 class="notif-group__title">' + g + '</h2><ul class="notif-list" role="list">' + groups[g].map(ui.notificationItem).join('') + '</ul></section>').join('');
      CC.shell.refreshCounts();
    }
    function load() { return CC.api.notifications.list().then((n) => { items = n; render(); }); }

    U.on(list, 'click', '[data-toggle-read]', (e, b) => {
      const id = b.closest('[data-id]').dataset.id; const n = items.find((x) => x.id === id);
      CC.api.notifications.markRead(id, !n.read).then(() => { n.read = !n.read; render(); });
    });
    U.on(list, 'click', '[data-remove-notif]', (e, b) => {
      const li = b.closest('[data-id]'); li.classList.add('is-removing');
      CC.api.notifications.remove(li.dataset.id).then(() => setTimeout(() => { items = items.filter((x) => x.id !== li.dataset.id); render(); }, 320)).catch((err) => { li.classList.remove('is-removing'); ui.toast.error('Couldn’t remove it', err.message); });
    });
    U.on(list, 'click', '[data-open-notif]', (e, a) => {
      const id = a.closest('[data-id]').dataset.id; const n = items.find((x) => x.id === id);
      if (!n.read) { e.preventDefault(); CC.api.notifications.markRead(id, true).then(() => { location.href = a.getAttribute('href'); }); }
    });
    main.querySelector('[data-mark-all]').addEventListener('click', (e) => {
      ui.busy(e.currentTarget, CC.api.notifications.markAllRead()).then(() => { items.forEach((n) => { n.read = true; }); render(); ui.toast('All caught up', { duration: 2200 }); });
    });
    main.querySelector('[data-clear]').addEventListener('click', () => {
      ui.confirm({ title: 'Clear all notifications?', message: 'This removes all ' + items.length + ' notifications. It can’t be undone.', confirmText: 'Clear all', danger: true }).then((ok) => {
        if (!ok) return; CC.api.notifications.clear().then(() => { items = []; render(); ui.toast('Notifications cleared', { type: 'info' }); });
      });
    });
    return load();
  };
})(window.CC = window.CC || {});
