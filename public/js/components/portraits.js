/**
 * Portraits: the picture of a person. Their own photo when they have one,
 * otherwise a drawn student in the style of the campus scenes.
 *
 *   CC.ui.portrait(person)         markup for any box that holds a person's picture
 *   CC.ui.portrait(person, alt)    the same, described for screen readers
 *   CC.ui.portrait(null)           a plain outline, for someone we don't know yet
 *
 * The drawing is picked from the person's id, so it is the same on every page
 * and every visit. It must never suggest anything about the person that they
 * didn't tell us: keep hair, headwear and clothes ones that anybody could wear.
 *
 * Drawn on a 100 x 100 canvas. Colours are the --av-* variables in
 * css/components.css and are the same in both themes.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  CC.ui = CC.ui || {};

  const fill = (c) => 'fill="var(--av-' + c + ')"';
  const shape = (d, c, more) => '<path d="' + d + '" ' + fill(c) + (more ? ' ' + more : '') + '/>';
  const dot = (x, y, r, c, more) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" ' + fill(c) + (more ? ' ' + more : '') + '/>';
  const box = (x, y, w, h, c, r, more) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 0) + '" ' + fill(c) + (more ? ' ' + more : '') + '/>';
  const line = (d, c, w, more) => '<path d="' + d + '" fill="none" stroke="var(--av-' + c + ')" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (more ? ' ' + more : '') + '/>';

  /** Each backdrop with the clothes that stand out on it. */
  const BACKS = [
    ['teal', ['gold', 'cream', 'mint']],
    ['mint', ['deep', 'amber', 'teal']],
    ['gold', ['deep', 'teal', 'cream']],
    ['aqua', ['deep', 'amber', 'cream']],
    ['pale', ['teal', 'amber', 'deep']]
  ];
  const SKINS = ['skin-a', 'skin-b', 'skin-c'];
  const HAIRS = ['hair-a', 'hair-b'];

  const BODY = 'M12 101c0-19 13-27 38-27s38 8 38 27z';
  const SWEEP = 'M29.5 47c-4-19 6-29 21-29 14 0 23 10 20 29-2-6-4-10-7-12-10 3-21 2-28-3-2 4-4 9-6 15z';

  /** Hair down to the ears, behind the face. */
  const FULL = 'M27.5 45c-1-20 9-29 22.5-29s23.5 9 22.5 29c0 5-.5 9-3 12-2 1-4 1-6 0h-27c-2 1-4 1-6 0-2.5-3-3-7-3-12z';

  /** What is on the head: `back` goes behind the face, `front` over it. */
  const HEADS = {
    sweep: (o) => ({ back: shape(FULL, o.hair), front: shape(SWEEP, o.hair) }),
    fringe: (o) => ({ back: shape(FULL, o.hair), front: shape('M29 49c-4-20 6-31 21-31s25 11 21 31c-1-5-2-8-4-10-3 1-6 0-8-2-3 3-7 3-10 0-3 3-7 3-9 1-3 2-5 2-7 1-2 3-3 6-4 10z', o.hair) }),
    curls: (o) => ({ front: [[29.5, 46, 6], [70.5, 46, 6], [32, 37, 7], [36, 27, 8], [45, 21, 8.5], [56, 21, 8.5], [65, 28, 8], [68.5, 38, 6.5], [50, 28, 10]].map((c) => dot(c[0], c[1], c[2], o.hair)).join('') }),
    beanie: (o) => ({ back: shape(FULL, o.hair), front: shape(SWEEP, o.hair) + shape('M28 37c-1-16 9-23 22-23s23 7 22 23z', o.extra) + box(26, 32, 48, 9, o.extra, 4.5) + box(26, 32, 48, 9, 'ink', 4.5, 'opacity=".18"') }),
    graduate: (o) => ({ back: shape(FULL, o.hair), front: shape(SWEEP, o.hair) + shape('M31 24h38v11c-11-5-27-5-38 0z', 'ink') + shape('M50 8l33 13-33 12-33-12z', 'ink') + line('M50 21l25 4v14', 'amber', 2) + dot(75, 41, 3, 'amber') }),
    hood: (o) => ({ back: shape('M50 12c-20 0-28 15-27 34 0 14 5 24 11 32h32c6-8 11-18 11-32 1-19-7-34-27-34z', o.top) + shape('M50 19c-15 0-21 11-21 27 0 13 6 23 21 28 15-5 21-15 21-28 0-16-6-27-21-27z', 'ink', 'opacity=".45"'), front: shape('M31 42c-1-13 7-20 19-20s20 7 19 20c-4-8-9-10-15-9-9 1-18 1-23 9z', o.hair) })
  };

  /** What they wear or carry. */
  const WEAR = {
    tee: () => line('M39 75q11 9 22 0', 'ink', 2.5, 'opacity=".25"'),
    shirt: () => shape('M38 74l12 12-9 6-8-15zM62 74L50 86l9 6 8-15z', 'cream', 'stroke="var(--av-ink)" stroke-opacity=".2"') + line('M50 87v14', 'ink', 1.5, 'opacity=".3"'),
    backpack: () => line('M39 75q11 9 22 0', 'ink', 2.5, 'opacity=".25"') + line('M29 78l3 24M71 78l-3 24', 'strap', 7),
    idCard: () => line('M37 75l13 16 13-16', 'ink', 2.5) + box(43, 88, 14, 14, 'cream', 2) + box(46, 91, 8, 4, 'teal', 1),
    strings: (top) => shape('M33 76q17 16 34 0l2 5q-19 17-38 0z', 'ink', 'opacity=".22"') + line('M43 86v9M57 86v9', top === 'cream' ? 'teal' : 'cream', 2)
  };

  const GLASSES = line('M43.5 47.5h0M47 48q3-2 6 0M35 47l-4-1M65 47l4-1', 'ink', 1.8) + ['41', '59'].map((x) => '<circle cx="' + x + '" cy="48" r="6.2" fill="var(--av-cream)" fill-opacity=".25" stroke="var(--av-ink)" stroke-width="1.8"/>').join('');
  const HEADPHONES = (c) => line('M29 46C26 8 74 8 71 46', 'ink', 4) + box(24, 41, 9, 16, c, 4) + box(67, 41, 9, 16, c, 4);

  function draw(seed) {
    let s = (U.hash(seed) % 2147483646) + 1;
    const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const pick = (list) => list[Math.floor(next() * list.length)];
    next();
    const back = pick(BACKS);
    const top = pick(back[1]);
    const skin = pick(SKINS);
    const kind = pick(Object.keys(HEADS));
    const head = HEADS[kind]({ hair: pick(HAIRS), top: top, extra: pick(back[1].filter((c) => c !== top)) });
    const wear = kind === 'hood' ? 'strings' : pick(Object.keys(WEAR));
    const add = next();
    return svg(box(0, 0, 100, 100, back[0]) + dot(50, 54, 40, 'cream', 'opacity=".16"') + (head.back || '') +
      shape(BODY, top) + shape('M42 60h16v14q-8 9-16 0z', skin) + shape('M42 64q8 7 16 0v4q-8 7-16 0z', 'ink', 'opacity=".14"') +
      WEAR[wear](top) +
      shape('M31 42c0-26 38-26 38 0 0 15-7 25-19 25S31 57 31 42z', skin) +
      dot(42, 48, 2, 'ink') + dot(58, 48, 2, 'ink') + line('M44 56.5q6 5 12 0', 'ink', 2) +
      (head.front || '') + (add < 0.3 ? GLASSES : '') + (add > 0.72 && !['hood', 'graduate', 'beanie'].includes(kind) ? HEADPHONES(top) : ''));
  }

  const OUTLINE = () => svg(box(0, 0, 100, 100, 'blank') + dot(50, 43, 19, 'blank-figure') + shape(BODY, 'blank-figure'));
  const svg = (inner) => '<svg class="portrait" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">' + inner + '</svg>';

  function portrait(person, alt) {
    if (!person) return OUTLINE();
    if (!person.avatar) return draw(person.id);
    return '<img src="' + U.esc(person.avatar) + '" alt="' + U.esc(alt || '') + '" loading="lazy" data-person="' + U.esc(person.id) + '" onerror="CC.ui.photoFailed(this)">';
  }

  CC.ui.portrait = portrait;
  /** A photo that doesn't load gives way to the drawing. */
  CC.ui.photoFailed = (img) => { img.outerHTML = draw(img.dataset.person); };
})(window.CC = window.CC || {});
