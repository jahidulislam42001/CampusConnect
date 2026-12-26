/**
 * Script loader. Each HTML page includes only this file:
 *   <script src="js/boot.js" data-page="explore"></script>
 * It loads shared scripts in order, then the page script, then the bootstrap.
 * Classic scripts are used (not ES modules) so the site also works when
 * index.html is opened straight from disk.
 */
(function () {
  'use strict';
  var me = document.currentScript;
  var base = me.src.replace(/boot\.js(\?.*)?$/, '');
  // cache-busting: boot.js?v=X passes ?v=X on to every file it loads
  var ver = (me.src.match(/\?v=([^&#]+)/) || [])[1];
  var q = ver ? '?v=' + ver : '';
  var page = me.dataset.page;
  var files = [
    'core/icons.js', 'core/utils.js',
    'data/constants.js', 'data/students.js', 'data/projects.js', 'data/activity.js',
    'services/store.js', 'services/api.js', 'services/server-api.js', 'services/connect.js',
    'components/portraits.js', 'components/avatar.js', 'components/scene.js', 'components/pictures.js', 'components/feedback.js', 'components/controls.js', 'components/forms.js', 'components/cards.js', 'components/shell.js',
    'core/motion.js', 'core/theme.js', 'core/background.js'
  ];
  // pages that share one script
  var SHARED = { register: 'auth', login: 'auth', forgot: 'auth', reset: 'auth', confirm: 'auth', request: 'auth' };
  if (page === 'profile') files.push('pages/admin-profile.js'); // an admin's own profile opens at the same address
  if (page === 'admin') files.push('pages/admin-database.js');
  if (page) files.push('pages/' + (SHARED[page] || page) + '.js');
  files.push('core/app.js');
  files.forEach(function (f) {
    var s = document.createElement('script');
    s.src = base + f + q; s.async = false;
    s.onerror = function () { console.error('[boot] failed to load ' + f); document.documentElement.classList.remove('is-booting'); };
    document.head.appendChild(s);
  });
})();
