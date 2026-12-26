/**
 * Portraits: the picture of a person. Their own photo when they have one,
 * otherwise a drawn student in the style of the campus scenes.
 *
 *   CC.ui.portrait(person)         markup for any box that holds a person's picture
 *   CC.ui.portrait(person, alt)    the same, described for screen readers
 *   CC.ui.portrait(null)           a plain outline, for someone we don't know yet
 *
 * The drawing wears formal clothes and is picked from the person's name and
 * their answer to the gender question (D.GENDERS), so it is the same on every
 * page and every visit. It must never suggest anything else about the person:
 * no headscarves, beards or other signs of faith that they didn't tell us about.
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

  /** Each backdrop with the jackets that stand out on it. */
  const BACKS = [
    ['mint', ['deep', 'navy', 'brown']],
    ['gold', ['deep', 'navy', 'slate']],
    ['aqua', ['navy', 'brown', 'deep']],
    ['pale', ['deep', 'slate', 'brown', 'navy']],
    ['teal', ['navy', 'sand']]
  ];
  const TIES = ['amber', 'red', 'teal', 'plum'];
  const SKINS = ['skin-a', 'skin-b', 'skin-c'];
  const HAIRS = ['hair-a', 'hair-b'];

  const BODY = 'M10 101c0-19 13-26 40-26s40 7 40 26z';
  const TOP = 'M29.5 46c-4-19 6-29 21-29 14 0 23 10 20 29-2-6-4-10-7-12-10 3-21 2-28-3-2 4-4 9-6 15z';
  const EARS = (skin) => dot(30.5, 48, 4, skin) + dot(69.5, 48, 4, skin);
  const STUDS = dot(30.6, 53, 1.6, 'gold') + dot(69.4, 53, 1.6, 'gold');
  const CAP = shape('M31 24h38v11c-11-5-27-5-38 0z', 'ink') + shape('M50 8l33 13-33 12-33-12z', 'ink') + line('M50 21l25 4v14', 'amber', 2) + dot(75, 41, 3, 'amber');
  const LONG = 'M26 44c0-19 9-29 24-29s24 10 24 29c0 14 2 25 5 35-6 4-13 5-19 4H40c-6 1-13 0-19-4 3-10 5-21 5-35z';
  const BOB = 'M26 46c-1-21 9-31 24-31s25 10 24 31c0 7 1 12 2 17-5 3-11 3-15 1H39c-4 2-10 2-15-1 1-5 2-10 2-17z';
  const EVEN = 'M27.5 45c-1-20 9-29 22.5-29s23.5 9 22.5 29c0 5-.5 9-3 12-2 1-4 1-6 0h-27c-2 1-4 1-6 0-2.5-3-3-7-3-12z'; // to the ears
  const MIDDLE = 'M29 48c-4-20 6-32 21-32s25 12 21 32c-2-9-9-14-20-22-11 8-20 13-22 22z';
  const BANGS = 'M29 47c-4-20 6-31 21-31s25 11 21 31c-1-5-2-8-4-10-10 2-24 2-34 0-2 2-3 5-4 10z';

  /**
   * Hair for each answer to the gender question; `any` is for people who didn't
   * answer, so keep those ones that suit anybody. `back` goes behind the face,
   * `front` over it.
   */
  const HAIR = {
    male: [
      (h, skin) => ({ back: EARS(skin), front: shape(TOP, h) }),
      (h, skin) => ({ back: EARS(skin), front: shape('M30 44c-3-14 0-22 8-25 9-5 24-4 29 4 5 5 5 13 3 21-1-5-3-9-6-11-9 1-19 1-28 0-3 2-5 6-6 11z', h) }),
      (h, skin) => ({ back: EARS(skin), front: shape('M30 45c-4-11-2-20 5-23 3-7 15-9 23-6 11 1 16 13 12 29-1-5-3-10-6-12-5-1-9-4-12-7-3 5-10 8-16 8-3 2-5 6-6 11z', h) }),
      (h, skin) => ({ back: EARS(skin), front: [[33, 34, 5.5], [37, 26, 6.5], [45, 21, 7], [55, 21, 7], [63, 26, 6.5], [67, 34, 5.5], [50, 26, 8]].map((c) => dot(c[0], c[1], c[2], h)).join('') }),
      (h, skin) => ({ back: EARS(skin), front: shape(TOP, h) + CAP })
    ],
    female: [
      (h) => ({ back: shape(LONG, h), front: shape(MIDDLE, h) }),
      (h) => ({ back: shape(LONG, h), front: shape(TOP, h) }),
      (h) => ({ back: shape(BOB, h), front: shape(BANGS, h) }),
      (h, skin) => ({ back: dot(50, 14, 9.5, h) + EARS(skin) + STUDS, front: shape(MIDDLE, h) }),
      (h, skin) => ({ back: shape('M60 22c17-3 22 12 19 27-1 11 2 18-3 27-8-3-11-14-9-25z', h) + EARS(skin) + STUDS, front: shape(TOP, h) }),
      (h) => ({ back: shape(LONG, h), front: shape(TOP, h) + CAP })
    ],
    any: [
      (h) => ({ back: shape(EVEN, h), front: shape(TOP, h) }),
      (h) => ({ back: shape(EVEN, h), front: shape(BANGS, h) }),
      (h) => ({ back: shape(EVEN, h), front: shape(TOP, h) + CAP })
    ]
  };

  const SHIRT = shape('M38 75l12 26 12-26-4-3H42z', 'cream');
  const COLLAR = shape('M41 71l9 10-8 6-6-12zM59 71l-9 10 8 6 6-12z', 'cream', 'stroke="var(--av-ink)" stroke-opacity=".18"');
  const LAPELS = shape('M37 74l-7 8 5 3-2 4 16 12zM63 74l7 8-5 3 2 4-16 12z', 'ink', 'opacity=".28"');
  const TIE = (c) => shape('M47 81h6l1.5 4-2 2.5 3 13.5H44.5l3-13.5-2-2.5z', c);
  const NECK = (skin) => shape('M42 60h16v13q-8 12-16 0z', skin) + shape('M42 64q8 7 16 0v4q-8 7-16 0z', 'ink', 'opacity=".14"');

  /** What they wear, over the jacket-coloured body. */
  const SUIT = (skin, c) => SHIRT + NECK(skin) + TIE(c) + COLLAR + LAPELS;
  const OPEN = (skin) => SHIRT + NECK(skin) + COLLAR + LAPELS;
  const BLOUSE = (skin, c) => shape('M37 74l13 27 13-27z', c) + shape('M41 70l9 17 9-17z', skin) + NECK(skin) + LAPELS;
  const VEST = (skin, c) => shape(BODY, 'cream') + shape('M33 77l17 17 17-17 5 2v22H28V79z', 'jacket') + NECK(skin) + TIE(c) + COLLAR;
  const WEAR = { male: [SUIT, SUIT, VEST], female: [BLOUSE, BLOUSE, OPEN], any: [OPEN] };

  const GLASSES = line('M47 48q3-2 6 0M35 47l-4-1M65 47l4-1', 'ink', 1.8) + ['41', '59'].map((x) => '<circle cx="' + x + '" cy="48" r="6.2" fill="var(--av-cream)" fill-opacity=".25" stroke="var(--av-ink)" stroke-width="1.8"/>').join('');

  function draw(name, gender) {
    const kind = { Male: 'male', Female: 'female' }[gender] || 'any';
    let s = (U.hash(String(name || '').trim().toLowerCase()) % 2147483646) + 1;
    const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const pick = (list) => list[Math.floor(next() * list.length)];
    next();
    const back = pick(BACKS), jacket = pick(back[1]), skin = pick(SKINS);
    const hair = pick(HAIR[kind])(pick(HAIRS), skin);
    const wear = pick(WEAR[kind])(skin, pick(TIES)).replace('var(--av-jacket)', 'var(--av-' + jacket + ')');
    return svg(box(0, 0, 100, 100, back[0]) + dot(50, 54, 40, 'cream', 'opacity=".16"') + (hair.back || '') +
      shape(BODY, jacket) + wear +
      shape('M31 42c0-26 38-26 38 0 0 15-7 25-19 25S31 57 31 42z', skin) +
      line('M38.5 41.5q3.5-2 6.5-.5M55 41q3-1.5 6.5.5', 'ink', 1.4, 'opacity=".7"') + dot(42, 48, 2, 'ink') + dot(58, 48, 2, 'ink') + line('M45.5 57.5q4.5 3 9 0', 'ink', 1.8) +
      hair.front + (next() < 0.3 ? GLASSES : ''));
  }

  const OUTLINE = () => svg(box(0, 0, 100, 100, 'blank') + dot(50, 43, 19, 'blank-figure') + shape(BODY, 'blank-figure'));
  const svg = (inner) => '<svg class="portrait" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">' + inner + '</svg>';

  function portrait(person, alt) {
    if (!person) return OUTLINE();
    if (!person.avatar) return draw(person.name, person.gender);
    return '<img src="' + U.esc(person.avatar) + '" alt="' + U.esc(alt || '') + '" loading="lazy" data-name="' + U.esc(person.name) + '" data-gender="' + U.esc(person.gender || '') + '" onerror="CC.ui.photoFailed(this)">';
  }

  CC.ui.portrait = portrait;
  /** A photo that doesn't load gives way to the drawing. */
  CC.ui.photoFailed = (img) => { img.outerHTML = draw(img.dataset.name, img.dataset.gender); };
})(window.CC = window.CC || {});
