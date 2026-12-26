/** Terms, community guidelines and privacy. When what the site stores or shows changes, change it here too. */
(function (CC) {
  'use strict';
  const U = CC.utils;
  CC.pages = CC.pages || {};

  const list = (items) => '<ul>' + items.map((x) => '<li>' + x + '</li>').join('') + '</ul>';
  const MAIL = '<a href="mailto:jahidulislam42001@gmail.com">jahidulislam42001@gmail.com</a>';

  /** [id, title, html] */
  const sections = () => [
    ['guidelines', 'Community guidelines', '<p>These are the rules you agree to when you join.</p>' + list(CC.data.RULES.map(U.esc)) +
      '<p>If someone breaks them, write to ' + MAIL + '. Admins can ban a project or an account, and always give a reason.</p>'],
    ['account', 'Your account', list([
      'You need to be a university student and sign up with your own university email.',
      'Keep your password to yourself. What happens through your account is your responsibility.',
      'Some students and projects are samples that show how the site works. They are marked “Sample”, and nobody reads messages sent to them.'
    ])],
    ['projects', 'Projects and payment', list([
      'CampusConnect helps students find each other. It isn’t part of the agreement between you and doesn’t check people or projects for you.',
      'CampusConnect doesn’t handle money. Agree on the work, the price and the dates in writing before you start, and never pay to join a project.',
      'What you post stays yours. By posting it, you let CampusConnect show it on the site.',
      'Only upload pictures and work that you made or are allowed to share.'
    ])],
    ['privacy', 'Privacy', '<p>What CampusConnect keeps, and who can see it:</p>' + list([
      '<strong>Your profile and projects</strong> are public. You can limit who sees your profile and portfolio in Settings. Your name, picture and university still show next to projects you are part of.',
      '<strong>Your student ID</strong> is only shown to people who are logged in, following your profile setting.',
      '<strong>Your email address</strong> is only shown to you and the admins.',
      '<strong>Your gender</strong> is used to draw your avatar and isn’t written on your profile. Admins can see it.',
      '<strong>Your messages</strong> are for you and the person you write to. The admin panel doesn’t show their text.',
      '<strong>Your password</strong> is stored in a scrambled form that nobody can read back.'
    ]) + '<p>The site uses one cookie to keep you logged in, and remembers your light or dark choice in your browser. It runs on Vercel, keeps its data in MongoDB Atlas, sends its emails through Gmail and loads its font from Google.</p>'],
    ['delete', 'Changing or deleting your data', '<p>You can change your profile at any time. To have your account and everything in it deleted, write to ' + MAIL + ' from the email address you signed up with.</p>'],
    ['limits', 'Good to know', '<p>CampusConnect is a student project and is offered as it is. It can have mistakes or be offline at times, so keep your own copy of important work. If these terms change, the new version appears on this page with a new date.</p>']
  ];

  CC.pages.terms = function (main) {
    const all = sections();
    main.innerHTML = '<div class="container"><header class="page-head has-scene page-enter">' + CC.ui.scene('library') +
        '<div><h1 class="page-head__title">Terms and privacy</h1><p class="page-head__sub">The rules of the community, and what happens with your data. Last changed 27 December 2026.</p></div></header>' +
      '<div class="terms"><nav class="terms__nav" aria-label="On this page"><ul role="list">' + all.map((s) => '<li><a href="terms.html#' + s[0] + '">' + s[1] + '</a></li>').join('') + '</ul></nav>' +
      '<div class="terms__body">' + all.map((s) => '<section class="terms__section" id="' + s[0] + '" aria-labelledby="t-' + s[0] + '"><h2 id="t-' + s[0] + '">' + s[1] + '</h2>' + s[2] + '</section>').join('') + '</div></div></div>';
    const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (target) requestAnimationFrame(() => target.scrollIntoView());
  };
})(window.CC = window.CC || {});
