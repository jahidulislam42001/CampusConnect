/**
 * Interactive controls: Dropdown, Tabs, Pagination, SearchBar, FilterPanel.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  CC.ui = CC.ui || {};

  /* ------------------------------------------------------------- Dropdown
     Markup: <div class="dropdown" data-dropdown>
               <button data-dropdown-trigger aria-expanded="false">…</button>
               <div class="dropdown__menu" role="menu">…[role=menuitem]…</div>
             </div>                                                             */
  function initDropdowns(root) {
    U.qsa('[data-dropdown]:not([data-ready])', root).forEach((dd) => {
      dd.dataset.ready = '1';
      const trigger = dd.querySelector('[data-dropdown-trigger]');
      const menu = dd.querySelector('.dropdown__menu');
      if (!menu.id) menu.id = U.uid('menu');
      trigger.setAttribute('aria-haspopup', 'true'); trigger.setAttribute('aria-controls', menu.id); trigger.setAttribute('aria-expanded', 'false');
      const items = () => U.qsa('[role="menuitem"], [role="menuitemradio"]', menu);
      function open(focusFirst) {
        closeAll(dd); dd.classList.add('is-open'); trigger.setAttribute('aria-expanded', 'true');
        if (focusFirst) { const i = items(); if (i[0]) i[0].focus(); }
      }
      function close(refocus) { dd.classList.remove('is-open'); trigger.setAttribute('aria-expanded', 'false'); if (refocus) trigger.focus(); }
      dd._close = close;
      trigger.addEventListener('click', (e) => { e.stopPropagation(); dd.classList.contains('is-open') ? close() : open(false); });
      trigger.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); open(true); } });
      menu.addEventListener('keydown', (e) => {
        const list = items(); const i = list.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
        if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
        if (e.key === 'Escape') { e.preventDefault(); close(true); }
        if (e.key === 'Tab') close();
      });
      menu.addEventListener('click', (e) => { if (e.target.closest('[role^="menuitem"]')) close(); });
    });
  }
  function closeAll(except) { U.qsa('[data-dropdown].is-open').forEach((d) => { if (d !== except && d._close) d._close(); }); }
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-dropdown]')) closeAll(); });

  /* ----------------------------------------------------------------- Tabs
     Markup: <div class="tabs" role="tablist" data-tabs> <button class="tab" role="tab" data-value="x"> …
     Emits 'tabchange' CustomEvent on the tablist with detail.value.            */
  function initTabs(tablist, onChange) {
    const tabs = U.qsa('[role="tab"]', tablist);
    let ink = tablist.querySelector('.tabs__ink');
    if (!ink) { ink = U.el('<span class="tabs__ink" aria-hidden="true"></span>'); tablist.appendChild(ink); }
    function moveInk(tab) { ink.style.width = tab.offsetWidth + 'px'; ink.style.transform = 'translateX(' + tab.offsetLeft + 'px)'; }
    function select(tab, silent) {
      tabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; const panel = t.getAttribute('aria-controls'); if (panel) document.getElementById(panel).hidden = !on; });
      moveInk(tab);
      if (!silent) { if (onChange) onChange(tab.dataset.value, tab); tablist.dispatchEvent(new CustomEvent('tabchange', { detail: { value: tab.dataset.value } })); }
    }
    tabs.forEach((t) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        const i = tabs.indexOf(t);
        if (e.key === 'ArrowRight') { e.preventDefault(); tabs[(i + 1) % tabs.length].focus(); select(tabs[(i + 1) % tabs.length]); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); tabs[(i - 1 + tabs.length) % tabs.length].focus(); select(tabs[(i - 1 + tabs.length) % tabs.length]); }
      });
    });
    const initial = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
    requestAnimationFrame(() => select(initial, true));
    window.addEventListener('resize', U.debounce(() => { const cur = tabs.find((t) => t.getAttribute('aria-selected') === 'true'); if (cur) moveInk(cur); }, 100));
    return { select: (value) => { const t = tabs.find((x) => x.dataset.value === value); if (t) select(t); } };
  }

  /* ----------------------------------------------------------- Pagination */
  /** Renders numbered pagination into `el`. onPage(n) is called on change. */
  function pagination(el, page, totalPages, onPage) {
    if (totalPages <= 1) { el.innerHTML = ''; return; }
    const pages = [];
    for (let i = 1; i <= totalPages; i++) { if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) pages.push(i); else if (pages[pages.length - 1] !== '…') pages.push('…'); }
    el.innerHTML = '<nav class="pagination" aria-label="Pagination">' +
      '<button type="button" data-page="' + (page - 1) + '" aria-label="Previous page"' + (page === 1 ? ' disabled' : '') + '>' + CC.icon('chevron-left', { size: 18 }) + '</button>' +
      pages.map((p) => p === '…' ? '<span class="pagination__gap">…</span>' : '<button type="button" data-page="' + p + '"' + (p === page ? ' aria-current="page"' : '') + ' aria-label="Page ' + p + '">' + p + '</button>').join('') +
      '<button type="button" data-page="' + (page + 1) + '" aria-label="Next page"' + (page === totalPages ? ' disabled' : '') + '>' + CC.icon('chevron-right', { size: 18 }) + '</button></nav>';
    el.querySelectorAll('[data-page]').forEach((b) => b.addEventListener('click', () => onPage(Number(b.dataset.page))));
  }

  /** Load-more control: shows progress through the list. */
  function loadMore(el, shown, total, onMore) {
    if (total <= shown) { el.innerHTML = total > 0 ? '<div class="load-more"><p class="caption">You’ve seen all ' + total + '</p></div>' : ''; return; }
    el.innerHTML = '<div class="load-more"><div class="load-more__meter"><span style="width:' + Math.round(shown / total * 100) + '%"></span></div>' +
      '<p class="caption">Showing ' + shown + ' of ' + total + '</p><button type="button" class="btn btn--secondary">Show more</button></div>';
    el.querySelector('button').addEventListener('click', onMore);
  }

  /* ------------------------------------------------------------ SearchBar */
  /** CC.ui.searchBar({ id, placeholder, value, label, size }) -> html; bind with bindSearch */
  function searchBar(o) {
    return '<div class="searchbar' + (o.size === 'sm' ? ' searchbar--sm' : '') + '" role="search">' +
      '<label class="visually-hidden" for="' + o.id + '">' + U.esc(o.label || 'Search') + '</label>' +
      CC.icon('search', { size: 18 }) +
      '<input id="' + o.id + '" type="search" autocomplete="off" placeholder="' + U.esc(o.placeholder || 'Search') + '" value="' + U.esc(o.value || '') + '">' +
      '<button type="button" class="searchbar__clear" aria-label="Clear search"' + (o.value ? '' : ' hidden') + '>' + CC.icon('x', { size: 16 }) + '</button></div>';
  }
  function bindSearch(root, onSearch, wait) {
    const input = root.querySelector('input'); const clear = root.querySelector('.searchbar__clear');
    const fire = U.debounce(() => onSearch(input.value.trim()), wait == null ? 220 : wait);
    input.addEventListener('input', () => { clear.hidden = !input.value; fire(); });
    clear.addEventListener('click', () => { input.value = ''; clear.hidden = true; onSearch(''); input.focus(); });
    return input;
  }

  /* ---------------------------------------------------------- FilterPanel
     groups: [{ key, title, type: 'checkbox'|'radio', options: [{value,label,count}] }]
     values: { key: [..] | 'x' }                                               */
  function filterPanel(groups, values) {
    return groups.map((g) => {
      const v = values[g.key];
      const opts = g.options.map((o) => {
        const checked = g.type === 'radio' ? v === o.value : (v || []).includes(o.value);
        return '<label class="check"><input type="' + (g.type || 'checkbox') + '" name="' + g.key + '" value="' + U.esc(o.value) + '"' + (checked ? ' checked' : '') + '>' + (g.key === 'categories' ? '<i class="cat-dot" data-cat="' + U.esc(o.value) + '"></i>' : '') + '<span>' + U.esc(o.label) + '</span>' +
          (o.count != null ? '<span class="filter-count">' + o.count + '</span>' : '') + '</label>';
      }).join('');
      return '<fieldset class="filter-group" style="border:0;padding:0"><legend class="filter-group__title" style="width:100%;margin-bottom:var(--space-3)">' + U.esc(g.title) + '</legend><div class="filter-group__opts">' + opts + '</div></fieldset>';
    }).join('');
  }
  function readFilters(form, groups) {
    const out = {};
    groups.forEach((g) => {
      const checked = U.qsa('input[name="' + g.key + '"]:checked', form).map((i) => i.value);
      out[g.key] = g.type === 'radio' ? (checked[0] || g.options[0].value) : checked;
    });
    return out;
  }

  /** Mobile drawer behaviour for a .filter-panel */
  function bindFilterDrawer(panel, openBtn) {
    let backdrop = document.querySelector('.filter-backdrop');
    if (!backdrop) { backdrop = U.el('<div class="filter-backdrop"></div>'); document.body.appendChild(backdrop); }
    const open = () => { panel.classList.add('is-open'); backdrop.classList.add('is-open'); openBtn.setAttribute('aria-expanded', 'true'); const f = panel.querySelector('button, input'); if (f) f.focus(); };
    const close = () => { panel.classList.remove('is-open'); backdrop.classList.remove('is-open'); openBtn.setAttribute('aria-expanded', 'false'); };
    openBtn.addEventListener('click', open);
    backdrop.addEventListener('click', close);
    panel.addEventListener('click', (e) => { if (e.target.closest('[data-filter-close]')) { close(); openBtn.focus(); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('is-open')) { close(); openBtn.focus(); } });
  }

  CC.ui.initDropdowns = initDropdowns;
  CC.ui.initTabs = initTabs;
  CC.ui.pagination = pagination;
  CC.ui.loadMore = loadMore;
  CC.ui.searchBar = searchBar;
  CC.ui.bindSearch = bindSearch;
  CC.ui.filterPanel = filterPanel;
  CC.ui.readFilters = readFilters;
  CC.ui.bindFilterDrawer = bindFilterDrawer;
})(window.CC = window.CC || {});
