/**
 * Messaging: conversation list with search, thread with day separators and
 * timestamps, and composer (Enter to send, Shift+Enter for a new line).
 * With the server, new messages arrive live, and the page checks every few
 * seconds whenever the live connection is off;
 * in the demo a simulated reply keeps the conversation alive.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  CC.pages.messages = function (main) {
    const meId = CC.api.auth.currentUserId();
    let convos = [];
    let active = U.param('to');
    let query = '';
    let live = null;   // the server's live connection
    let open = null;   // the conversation on screen: { receive, catchUp }

    main.innerHTML = '<div class="chat page-enter" data-chat>' +
      '<section class="chat__list" aria-label="Conversations"><div class="chat__list-head has-scene">' + ui.scene('table', { w: 760, c: 390, clear: 0, seed: 4 }) + '<h1>Messages</h1>' + ui.searchBar({ id: 'convo-search', placeholder: 'Search conversations', size: 'sm', label: 'Search conversations' }) + '</div><div class="convos" data-convos role="list">' + ui.loading() + '</div></section>' +
      '<section class="thread" aria-label="Conversation" data-thread><div class="thread__empty has-scene">' + ui.scene('table', { w: 900, c: 520, clear: 0 }) + ui.emptyState({ art: 'chat', title: 'Pick a conversation', message: 'Or message someone from their profile or a project page.', compact: true }) + '</div></section>' +
    '</div>';
    const chat = main.querySelector('[data-chat]');
    const listEl = main.querySelector('[data-convos]');
    const threadEl = main.querySelector('[data-thread]');

    function drawList() {
      const q = query.toLowerCase();
      const rows = convos.filter((c) => !q || c.partner.name.toLowerCase().includes(q) || (c.last && c.last.content.toLowerCase().includes(q)));
      listEl.innerHTML = rows.length ? rows.map((c) =>
        '<button type="button" role="listitem" class="convo' + (c.unread ? ' is-unread' : '') + '" data-partner="' + c.partner.id + '" aria-current="' + (c.partner.id === active) + '">' + ui.avatar(c.partner, 'md', { status: true }) +
        '<span style="min-width:0"><span class="convo__name" style="display:block">' + U.esc(c.partner.name) + '</span><span class="convo__last" style="display:block">' + (c.last ? (c.last.senderId === meId ? 'You: ' : '') + U.esc(c.last.content) : 'New conversation') + '</span></span>' +
        '<span class="convo__side">' + (c.last ? '<time datetime="' + c.last.timestamp + '">' + U.timeAgo(c.last.timestamp).replace(' ago', '') + '</time>' : '') + (c.unread ? '<span class="convo__unread" aria-label="' + c.unread + ' unread">' + c.unread + '</span>' : '') + '</span></button>').join('')
        : '<div style="padding:var(--space-5)">' + ui.emptyState({ art: 'chat', title: query ? 'No conversations match' : 'No conversations yet', compact: true }) + '</div>';
    }

    let newPartner = null; // someone from ?to= with no messages yet

    function loadList() {
      return CC.api.messages.conversations().then((list) => {
        convos = list;
        const known = (id) => convos.some((c) => c.partner.id === id);
        if (newPartner && known(newPartner.id)) newPartner = null;
        if (newPartner) convos.unshift({ partner: newPartner, last: null, unread: 0 });
        if (!active || known(active)) return;
        const wanted = active; active = null;
        if (wanted === meId) return;
        return CC.api.students.get(wanted).then((p) => { newPartner = p; active = wanted; convos.unshift({ partner: p, last: null, unread: 0 }); }, () => ui.toast.error('Student not found'));
      }).then(() => { drawList(); CC.shell.refreshCounts(); });
    }

    function bubble(m, isNew) {
      return '<div class="bubble' + (m.senderId === meId ? ' is-mine' : '') + (isNew ? ' is-new' : '') + '">' + U.esc(m.content) + '<time datetime="' + m.timestamp + '">' + U.formatTime(m.timestamp) + '</time></div>';
    }
    function dayLabel(iso) { const n = -U.daysUntil(iso); return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : U.formatDate(iso, { weekday: 'long', day: 'numeric', month: 'short' }); }

    function openThread(pid, focus) {
      active = pid; open = null;
      U.qsa('.convo', listEl).forEach((b) => b.setAttribute('aria-current', b.dataset.partner === pid));
      const partner = convos.find((c) => c.partner.id === pid).partner;
      chat.classList.add('show-thread');
      history.replaceState(null, '', '?to=' + pid);
      threadEl.innerHTML = '<header class="thread__head"><button type="button" class="btn btn--ghost btn--icon thread__back" data-back aria-label="Back to conversations">' + CC.icon('arrow-left') + '</button>' + ui.avatar(partner, 'md', { status: true }) +
        '<div class="thread__who"><strong>' + U.esc(partner.name) + '</strong><span>' + U.esc(partner.department) + ' · ' + U.esc(partner.university) + '</span></div><a class="btn btn--secondary btn--sm" href="profile.html?id=' + pid + '">View profile</a></header>' +
        '<div class="thread__body" data-body aria-live="polite">' + ui.loading() + '</div>' +
        '<form class="composer" data-composer><label class="visually-hidden" for="msg-input">Message ' + U.esc(partner.name) + '</label><textarea class="textarea" id="msg-input" rows="1" placeholder="Write a message…" maxlength="2000"></textarea><button type="submit" class="btn btn--primary" aria-label="Send message">' + CC.icon('send', { size: 18 }) + '</button></form>';
      const body = threadEl.querySelector('[data-body]');
      const shown = new Set(); let latest = new Date(0).toISOString(); // what is on screen, for poll()
      const note = (m) => { shown.add(m.id); if (m.timestamp > latest) latest = m.timestamp; };
      CC.api.messages.thread(pid).then((msgs) => {
        if (!body.isConnected) return; // another conversation was opened meanwhile
        msgs.forEach(note);
        let last = '';
        body.innerHTML = msgs.length ? msgs.map((m) => { const d = dayLabel(m.timestamp); const sep = d !== last ? '<p class="day-sep">' + d + '</p>' : ''; last = d; return sep + bubble(m); }).join('') : '<p class="day-sep">Say hello to ' + U.esc(partner.name.split(' ')[0]) + '</p>';
        body.dataset.lastDay = last;
        body.scrollTop = body.scrollHeight;
        loadList();
        open = { receive: receive, catchUp: catchUp };
        if (CC.api.mode === 'server') poll();
      }).catch((err) => { if (!body.isConnected) return; body.innerHTML = '<p class="day-sep">' + U.esc(err.message) + '</p>'; });
      const form = threadEl.querySelector('[data-composer]');
      const input = form.querySelector('textarea');
      const autosize = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 160) + 'px'; };
      input.addEventListener('input', autosize);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = input.value.trim(); if (!text) { input.focus(); return; }
        input.value = ''; autosize();
        CC.api.messages.send(pid, text).then((m) => {
          append(m);
          if (CC.api.mode === 'server') { loadList(); return; }
          // SIMULATED: show typing, then a canned reply
          const typing = U.el('<div class="typing" aria-label="' + U.esc(partner.name) + ' is typing"><i></i><i></i><i></i></div>');
          setTimeout(() => { if (active !== pid) return; body.appendChild(typing); body.scrollTop = body.scrollHeight; }, 600);
          CC.api.messages.simulateReply(pid).then((r) => { typing.remove(); if (active === pid) append(r); loadList(); });
          loadList();
        }).catch((err) => { ui.toast.error('Couldn’t send your message', err.message); if (!input.value) { input.value = text; autosize(); } });
      });

      /** Shows messages that are new here, and marks them read. */
      function receive(msgs) {
        if (!body.isConnected) return;
        const fresh = msgs.filter((m) => !shown.has(m.id));
        fresh.forEach(append);
        if (fresh.some((m) => m.senderId === pid)) return CC.api.messages.markRead(pid).then(loadList);
      }
      function catchUp() { return CC.api.messages.since(pid, latest).then(receive); }
      /** Backup for when the live connection is off. */
      function poll() {
        setTimeout(() => {
          if (!body.isConnected) return;
          if (document.hidden || live.isLive()) { poll(); return; }
          catchUp().catch(() => { /* offline for a moment: the next check catches up */ }).then(poll);
        }, 5000);
      }
      function append(m) {
        if (shown.has(m.id)) return;
        note(m);
        const d = dayLabel(m.timestamp);
        if (body.dataset.lastDay !== d) { body.insertAdjacentHTML('beforeend', '<p class="day-sep">' + d + '</p>'); body.dataset.lastDay = d; }
        body.insertAdjacentHTML('beforeend', bubble(m, true));
        body.scrollTop = body.scrollHeight;
      }
      if (focus !== false) setTimeout(() => input.focus(), 50);
    }

    // conversations other than the open one
    if (CC.api.mode === 'server') {
      const quiet = () => { /* offline for a moment: the next check catches up */ };
      live = CC.api.messages.listen({
        open() { loadList().catch(quiet); if (open) open.catchUp().catch(quiet); },
        message(m) {
          const partner = m.senderId === meId ? m.receiverId : m.senderId;
          Promise.resolve(open && partner === active ? open.receive([m]) : loadList()).catch(quiet);
        }
      });
      setInterval(() => { if (!document.hidden && !live.isLive()) loadList().catch(quiet); }, 20000);
    }

    U.on(listEl, 'click', '[data-partner]', (e, b) => openThread(b.dataset.partner));
    U.on(threadEl, 'click', '[data-back]', () => { chat.classList.remove('show-thread'); active = null; open = null; history.replaceState(null, '', location.pathname); drawList(); });
    ui.bindSearch(main.querySelector('.chat__list .searchbar'), (q) => { query = q; drawList(); }, 100);

    return loadList().then(() => {
      if (active) openThread(active);
      else if (convos.length && window.innerWidth > 860) openThread(convos[0].partner.id, false);
    });
  };
})(window.CC = window.CC || {});
