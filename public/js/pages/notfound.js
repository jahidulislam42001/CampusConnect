/**
 * Shown for an address that doesn't exist. Vercel and server/app.js both serve 404.html,
 * at any depth, so the page has <base href="/">.
 */
(function (CC) {
  'use strict';
  CC.pages = CC.pages || {};
  CC.pages.notfound = function (main) {
    main.innerHTML = '<div class="container"><header class="page-head has-scene page-enter">' + CC.ui.scene('gate') +
      '<div><h1 class="page-head__title">Page not found</h1><p class="page-head__sub">This page doesn’t exist or has moved. Check the address, or start from here.</p></div>' +
      '<div class="cluster"><a class="btn btn--primary" href="explore.html">Explore projects</a><a class="btn btn--secondary" href="index.html">Go to the home page</a></div></header></div>';
  };
})(window.CC = window.CC || {});
