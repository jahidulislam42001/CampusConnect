/**
 * Project pictures: every project has one that shows what it is about. The owner
 * can upload a photo (project.picture); without one the site draws a picture.
 *
 *   CC.ui.projectPicture(project)     <div class="pic"> with the photo or drawing
 *
 * The drawing is picked from the project's own words: TOPICS lists the words
 * each one stands for. A word in the title counts most, then the summary, then
 * the skills. When nothing fits, the project's category has a drawing of its own.
 *
 * To add a topic, add an entry to TOPICS: words, a label for screen readers, a
 * backdrop (1 to 4) and a function that draws on a 400 x 225 canvas with the
 * ground at y = 190. Colours are the --pc-* variables in css/pictures.css.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  CC.ui = CC.ui || {};

  const GROUND = 190;
  const extra = (more) => (more ? ' ' + more : '');
  const rect = (x, y, w, h, c, r, more) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 0) + '" fill="var(--pc-' + c + ')"' + extra(more) + '/>';
  const dot = (x, y, r, c, more) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="var(--pc-' + c + ')"' + extra(more) + '/>';
  const oval = (x, y, rx, ry, c, more) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="var(--pc-' + c + ')"' + extra(more) + '/>';
  const shape = (d, c, more) => '<path d="' + d + '" fill="var(--pc-' + c + ')"' + extra(more) + '/>';
  const line = (d, c, w, more) => '<path d="' + d + '" fill="none" stroke="var(--pc-' + c + ')" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + extra(more) + '/>';
  const text = (x, y, size, c, words) => '<text x="' + x + '" y="' + y + '" font-size="' + size + '" font-weight="700" text-anchor="middle" fill="var(--pc-' + c + ')">' + words + '</text>';
  const turn = (a, x, y, inner) => '<g transform="rotate(' + a + ' ' + x + ' ' + y + ')">' + inner + '</g>';
  const move = (x, y, inner, k) => '<g transform="translate(' + x + ' ' + y + ')' + (k ? ' scale(' + k + ')' : '') + '">' + inner + '</g>';
  const row = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const person = (x, k, look) => move(0, GROUND, CC.ui.sceneParts.person(x, k, Object.assign({ y: 0 }, look)));

  /* ---- Things that appear in several drawings ---- */
  const phone = (x, y, w, h, inner) => rect(x, y, w, h, 'ink', 13) + rect(x + 6, y + 6, w - 12, h - 12, 'paper', 8) + rect(x + w / 2 - 11, y + 9, 22, 4, 'ink', 2) + (inner || '');
  const browser = (x, y, w, h, inner) => rect(x, y, w, h, 'paper', 9) + shape('M' + x + ' ' + (y + 20) + 'v-11a9 9 0 0 1 9-9h' + (w - 18) + 'a9 9 0 0 1 9 9v11z', 'ink') + dot(x + 13, y + 10, 3.2, 'red') + dot(x + 24, y + 10, 3.2, 'gold') + dot(x + 35, y + 10, 3.2, 'mint') + (inner || '');
  const laptop = (x, y, w, h, inner) => rect(x, y, w, h, 'ink', 8) + rect(x + 7, y + 7, w - 14, h - 14, 'paper', 3) + (inner || '') + shape('M' + (x - 20) + ' ' + (y + h) + 'h' + (w + 40) + 'l-8 11h-' + (w + 24) + 'z', 'steel');
  const board = (x, y, w, h, inner) => rect(x, y, w, h, 'wood', 6) + rect(x + 8, y + 8, w - 16, h - 16, 'deep', 3) + (inner || '');
  const pin = (x, y, k, c) => move(x, y, shape('M0 0C-17-21-16-42 0-42S17-21 0 0z', c || 'red') + dot(0, -27, 6, 'paper'), k);
  const cloud = (x, y, k, c) => move(x, y, dot(-20, 0, 15, c) + dot(2, -9, 21, c) + dot(24, 0, 14, c) + rect(-22, -2, 48, 17, c, 8), k);
  const tick = (x, y, k, c) => move(x, y, line('M-7 0l5 6 10-12', c || 'paper', 4), k);
  const lens = (x, y, r) => line('M' + (x + r * 0.7) + ' ' + (y + r * 0.7) + 'l' + r * 0.85 + ' ' + r * 0.85, 'wood', 10) + dot(x, y, r, 'glass') + '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="var(--pc-ink)" stroke-width="6"/>';
  const book = (x, y, w, h, c) => rect(x, y, w, h, c, 3) + rect(x + 10, y, 5, h, 'paper', 0, 'opacity=".55"') + rect(x + w - 18, y, 5, h, 'paper', 0, 'opacity=".55"');
  const bars = (x, base, heights, w, gap) => heights.map((h, i) => rect(x + i * (w + gap), base - h, w, h, ['teal', 'mint', 'amber', 'red'][i % 4], 2)).join('');
  const spark = (x, y, k, c) => move(x, y, shape('M0-10Q1.5-1.5 10 0Q1.5 1.5 0 10Q-1.5 1.5-10 0Q-1.5-1.5 0-10z', c || 'gold'), k);
  const robot = (x, y, k) => move(x, y, line('M0-62v-14', 'ink', 4) + dot(0, -80, 6, 'amber') + rect(-40, -62, 80, 56, 'paper', 16) + rect(-30, -50, 60, 32, 'ink', 11) + dot(-13, -34, 6, 'mint') + dot(13, -34, 6, 'mint') + rect(-48, -44, 9, 20, 'amber', 4) + rect(39, -44, 9, 20, 'amber', 4) +
    rect(-30, 0, 60, 46, 'paper', 12) + rect(-15, 10, 30, 16, 'teal', 4) + line('M-32 10l-16 20', 'line', 9) + line('M32 10l22-14', 'line', 9), k);

  const PUPIL = { top: 'top-a', bag: 'left' };
  const FRIEND = { top: 'top-b', hair: 'scarf', scarf: 'top-d', skin: 'skin-b' };

  /** A QR code: three corner squares and a steady pattern between them. */
  function qr(x, y, u) {
    const corner = (a, b) => rect(x + a * u, y + b * u, 3 * u, 3 * u, 'ink') + rect(x + (a + 0.6) * u, y + (b + 0.6) * u, 1.8 * u, 1.8 * u, 'paper') + rect(x + (a + 1) * u, y + (b + 1) * u, u, u, 'ink');
    const cells = ['4,0', '4,2', '5,1', '0,4', '2,4', '3,5', '4,4', '5,5', '6,4', '8,4', '7,5', '4,7', '5,8', '6,6', '8,6', '7,7', '6,8', '8,8', '1,5', '4,6'];
    return corner(0, 0) + corner(6, 0) + corner(0, 6) + cells.map((c) => { const [a, b] = c.split(','); return rect(x + a * u, y + b * u, u, u, 'ink'); }).join('');
  }

  /* ---- What projects are about ---- */
  const TOPICS = [
    { words: 'qr|check ?in|tickets?|attendance|events?|scan(?:ner|ning)?', label: 'A phone scanning a ticket with a QR code', back: 1, draw: () =>
      turn(-7, 130, 115, rect(48, 62, 176, 106, 'paper', 10) + rect(48, 62, 42, 106, 'amber', 10) + rect(80, 62, 12, 106, 'amber') + line('M98 72v88', 'line', 3, 'stroke-dasharray="1 9"') + qr(116, 76, 8.6) + dot(66, 88, 7, 'paper') + rect(61, 104, 10, 46, 'paper', 4)) +
      turn(9, 290, 115, phone(238, 32, 96, 166, rect(250, 54, 72, 82, 'mint', 6) + qr(259, 68, 6) + line('M246 98h80', 'red', 4) + dot(286, 164, 15, 'teal') + tick(285, 164, 1.1))) },
    { words: 'coffee|caf[eé]|tea stall|espresso|bakery', label: 'A coffee cart with a striped awning and a cup of coffee', back: 2, draw: () =>
      rect(92, 72, 7, 84, 'wood-lo') + rect(249, 72, 7, 84, 'wood-lo') + rect(82, 116, 184, 56, 'teal', 6) + rect(76, 110, 196, 11, 'wood', 4) + dot(120, 178, 17, 'ink') + dot(120, 178, 7, 'steel') + dot(228, 178, 17, 'ink') + dot(228, 178, 7, 'steel') +
      row(7, (i) => shape('M' + (74 + i * 28.6) + ' 44h28.6v30a14.3 13 0 0 1-28.6 0z', i % 2 ? 'paper' : 'red')) + rect(74, 38, 200, 9, 'ink', 4) +
      dot(174, 146, 17, 'paper') + shape('M165 141h17v7a8 8 0 0 1-17 0z', 'wood') + line('M182 143q7 0 1 7', 'wood', 2.5) + rect(104, 88, 26, 22, 'steel', 4) + rect(110, 80, 14, 9, 'ink', 2) + rect(208, 96, 12, 14, 'paper', 2) + rect(224, 96, 12, 14, 'paper', 2) +
      shape('M296 112h58l-8 78h-42z', 'paper') + shape('M299 134h52l-4 32h-44z', 'wood') + rect(291, 102, 68, 12, 'ink', 5) + dot(325, 150, 9, 'gold') + line('M314 90q-8-11 0-20t0-20M336 90q-8-11 0-20t0-20', 'paper', 5, 'opacity=".9"') },
    { words: 'meals?|foods?|hostel|restaurants?|canteens?|recipes?|dining|cooking|kitchens?', label: 'A plate of rice and curry with a meal token', back: 2, draw: () =>
      oval(178, 178, 130, 13, 'shade') + dot(172, 112, 78, 'paper') + dot(172, 112, 60, 'line') + shape('M122 112c0-40 62-58 84-20 8 22-8 30-28 30-24 0-34 14-56-10z', 'paper') + row(9, (i) => rect(134 + (i % 5) * 13, 92 + (i % 3) * 9, 8, 3, 'line', 1.5)) +
      shape('M140 142c12-24 70-26 84-8 0 20-22 34-46 34-18 0-34-8-38-26z', 'amber') + dot(170, 146, 9, 'wood') + dot(194, 142, 10, 'wood') + dot(184, 158, 6, 'red') + shape('M206 88q18-14 24 6-10 14-24-6z', 'leaf') + shape('M200 106q22-6 22 10-12 8-22-10z', 'leaf') +
      line('M62 64v96M50 64v24q0 10 12 10t12-10V64', 'steel', 6) + turn(8, 312, 112, rect(268, 74, 92, 84, 'teal', 9) + dot(268, 116, 9, 'back') + dot(360, 116, 9, 'back') + text(314, 110, 17, 'paper', 'MEAL') + rect(290, 120, 48, 5, 'mint', 2) + rect(298, 132, 32, 5, 'mint', 2)) },
    { words: 'photos?|photography|cameras?|gallery|photowalks?', label: 'A camera with photographs hanging on a string', back: 3, draw: () =>
      line('M10 26Q200 74 390 22', 'ink', 3) + [[40, 40, -5], [112, 52, 3], [262, 50, -3], [330, 38, 5]].map((p, i) => turn(p[2], p[0] + 26, p[1], rect(p[0], p[1], 54, 60, 'paper', 3) + rect(p[0] + 5, p[1] + 5, 44, 38, ['gold', 'mint', 'teal', 'amber'][i]) + (i % 2 ? dot(p[0] + 36, p[1] + 16, 6, 'paper') + shape('M' + (p[0] + 5) + ' ' + (p[1] + 43) + 'l15-20 12 12 7-7 10 15z', 'deep') : dot(p[0] + 27, p[1] + 24, 9, 'paper') + shape('M' + (p[0] + 12) + ' ' + (p[1] + 43) + 'q15-18 30 0z', 'ink')) + rect(p[0] + 23, p[1] - 7, 7, 14, 'wood', 2))).join('') +
      rect(120, 104, 160, 92, 'ink', 14) + rect(160, 88, 62, 24, 'ink', 7) + rect(120, 122, 160, 14, 'teal') + rect(238, 95, 26, 12, 'red', 4) + dot(200, 150, 38, 'steel') + dot(200, 150, 29, 'deep') + dot(200, 150, 17, 'ink') + dot(191, 141, 7, 'mint') + rect(136, 108, 22, 10, 'gold', 3) },
    { words: 'registration|courses?|schedules?|routines?|timetables?|calendars?|enrol\\w*|booking', label: 'A student choosing courses on a big calendar', back: 1, draw: () =>
      rect(138, 34, 214, 156, 'paper', 11) + shape('M138 64V45a11 11 0 0 1 11-11h192a11 11 0 0 1 11 11v19z', 'red') + row(4, (i) => rect(168 + i * 48, 24, 8, 22, 'ink', 4)) +
      row(15, (i) => { const x = 152 + (i % 5) * 38, y = 74 + Math.floor(i / 5) * 37, on = [1, 5, 8, 12].includes(i); return rect(x, y, 32, 30, on ? ['teal', 'amber', 'deep'][i % 3] : 'line', 5) + (on ? tick(x + 15, y + 15, 0.9) : ''); }) +
      person(90, 2.3, { top: 'top-a', bag: 'left', pose: 'reach' }) },
    { words: 'physics|animations?|animated|videos?|youtube|films?|motion|explainers?', label: 'A video about a ball flying through the air', back: 4, draw: () =>
      rect(66, 26, 268, 158, 'ink', 13) + rect(76, 36, 248, 122, 'paper', 5) + line('M96 142h210M96 142V52', 'steel', 3) + line('M104 136Q184-12 288 136', 'teal', 4, 'stroke-dasharray="2 10"') + dot(104, 136, 7, 'mint') + dot(150, 80, 8, 'mint') + dot(196, 62, 12, 'red') + line('M210 62h36m-9-7 9 7-9 7', 'amber', 5) + line('M196 78v24m-6-8 6 8 6-8', 'deep', 4) +
      rect(116, 168, 196, 6, 'steel', 3) + rect(116, 168, 86, 6, 'red', 3) + dot(202, 171, 7, 'red') + shape('M86 164l14 7-14 8z', 'paper') + dot(322, 52, 27, 'red') + shape('M313 38l24 14-24 14z', 'paper') + rect(170, 184, 60, 8, 'steel') },
    { words: 'maths?|mathematics|tutor\\w*|exams?|practi[cs]e|quiz\\w*|study|studying|learning platform|schools?|pathshala|education\\w*|lessons?|teach\\w*', label: 'A friendly robot teaching maths at a blackboard', back: 2, draw: () =>
      board(46, 26, 222, 138, shape('M76 138V72l62 66z', 'gold') + line('M76 126h12v12', 'deep', 3) + line('M160 66h70M160 84h48', 'mint', 4) + '<g>' + text(188, 124, 18, 'paper', 'a²+b²=c²') + '</g>') + rect(62, 164, 7, 28, 'wood-lo') + rect(245, 164, 7, 28, 'wood-lo') + robot(325, 134, 1.08) + rect(309, 183, 12, 9, 'ink', 3) + rect(329, 183, 12, 9, 'ink', 3) },
    { words: 'bus|buses|shuttles?|transport\\w*|routes?|traffic|rides?|vehicles?|parking', label: 'A university bus following a route between two stops', back: 3, draw: () =>
      line('M44 78C90 20 150 92 206 48S316 26 352 72', 'red', 4, 'stroke-dasharray="2 11"') + pin(44, 82, 1, 'red') + pin(352, 76, 1, 'teal') + dot(206, 48, 7, 'amber') + rect(0, 176, 400, 49, 'ink') + row(6, (i) => rect(14 + i * 70, 200, 38, 5, 'paper', 2, 'opacity=".7"')) +
      rect(92, 84, 218, 96, 'amber', 16) + rect(92, 142, 218, 12, 'paper') + row(4, (i) => rect(106 + i * 41, 98, 34, 34, 'glass', 5)) + shape('M274 98h22q10 4 12 34h-34z', 'glass') + rect(300, 156, 14, 10, 'gold', 4) + dot(140, 180, 19, 'ink') + dot(140, 180, 8, 'steel') + dot(262, 180, 19, 'ink') + dot(262, 180, 8, 'steel') + '<circle cx="140" cy="180" r="19" fill="none" stroke="var(--pc-steel)" stroke-width="2"/><circle cx="262" cy="180" r="19" fill="none" stroke="var(--pc-steel)" stroke-width="2"/>' },
    { words: 'vendors?|street|shops?|stores?|market\\w*|e ?commerce|sell\\w*|grocer\\w*|retail|econom\\w*', label: 'A street stall selling fruit', back: 2, draw: () =>
      rect(80, 70, 7, 120, 'wood-lo') + rect(257, 70, 7, 120, 'wood-lo') + person(172, 1.72, { top: 'top-b', skin: 'skin-b' }) + row(6, (i) => shape('M' + (66 + i * 35.4) + ' 34h35.4v36a17.7 14 0 0 1-35.4 0z', i % 2 ? 'paper' : 'teal')) + rect(66, 28, 212, 9, 'ink', 4) +
      row(4, (i) => dot(100 + i * 13, 131, 9, 'amber')) + row(3, (i) => dot(106 + i * 13, 119, 9, 'amber')) + row(4, (i) => dot(200 + i * 13, 131, 9, 'red')) + row(3, (i) => dot(206 + i * 13, 119, 9, 'red')) + rect(72, 138, 200, 12, 'wood', 3) + rect(80, 150, 184, 40, 'wood-lo', 2) + row(5, (i) => rect(88 + i * 36, 156, 28, 28, 'wood', 2)) +
      person(320, 2.1, { top: 'top-a', bag: 'right', flip: true, pose: 'reach' }) },
    { words: 'books?|textbooks?|library|novels?|reading|bookshop|shelf', label: 'Books on a shelf inside a phone', back: 4, draw: () =>
      phone(136, 14, 128, 198, rect(142, 30, 116, 26, 'teal') + rect(154, 40, 60, 7, 'paper', 3) + [[152, 74, 14, 52, 'red'], [168, 82, 12, 44, 'teal'], [182, 70, 16, 56, 'amber'], [200, 80, 12, 46, 'deep'], [214, 74, 14, 52, 'mint'], [232, 82, 14, 44, 'red'], [152, 146, 16, 44, 'deep'], [170, 138, 13, 52, 'amber'], [186, 148, 12, 42, 'red'], [200, 140, 16, 50, 'teal']].map((b) => rect(b[0], b[1], b[2], b[3], b[4], 2) + rect(b[0], b[1] + 8, b[2], 4, 'paper', 0, 'opacity=".6"')).join('') + rect(146, 126, 108, 6, 'wood', 2) + rect(146, 190, 108, 6, 'wood', 2) + dot(236, 170, 12, 'gold') + text(236, 176, 16, 'ink', '৳')) +
      book(26, 170, 92, 20, 'red') + book(34, 150, 80, 20, 'gold') + book(28, 130, 88, 20, 'teal') + shape('M286 128q24-14 46 0 22-14 46 0v56q-24-12-46 0-22-12-46 0z', 'paper') + line('M332 128v56', 'line', 3) + line('M296 140q14-6 26 0M296 154q14-6 26 0M342 140q14-6 26 0M342 154q14-6 26 0', 'steel', 3) },
    { words: 'proteins?|dna|genes?|genetic\\w*|genom\\w*|biolog\\w*|biotech\\w*|cells?|pathogens?|virus\\w*', label: 'A DNA strand next to a microscope', back: 1, draw: () => {
      let a = '', b = '', rungs = '';
      for (let i = 0; i <= 24; i++) {
        const y = 14 + i * 8.2, s = Math.sin(i * 0.52) * 38;
        a += (i ? 'L' : 'M') + (108 + s).toFixed(1) + ' ' + y.toFixed(1); b += (i ? 'L' : 'M') + (108 - s).toFixed(1) + ' ' + y.toFixed(1);
        if (i % 2 && Math.abs(s) > 9) rungs += line('M' + (108 + s).toFixed(1) + ' ' + y.toFixed(1) + 'H' + (108 - s).toFixed(1), ['amber', 'red', 'gold', 'mint'][(i >> 1) % 4], 5);
      }
      return rungs + line(a, 'teal', 8) + line(b, 'ink', 8) + rect(214, 178, 128, 14, 'ink', 6) + line('M306 180C362 150 346 86 300 84', 'ink', 13) + rect(222, 146, 84, 9, 'steel', 3) + turn(24, 270, 90, rect(254, 34, 32, 74, 'paper', 6) + rect(260, 20, 20, 18, 'ink', 4) + rect(254, 78, 32, 9, 'teal') + rect(261, 106, 18, 18, 'steel', 3)) + oval(256, 143, 15, 4, 'red') + dot(352, 52, 15, 'mint') + dot(370, 66, 12, 'amber') + dot(350, 74, 12, 'teal') + dot(368, 44, 9, 'red'); } },
    { words: 'sign language|gestures?|deaf|hands?', label: 'A hand making a sign while a camera reads its joints', back: 3, draw: () => {
      const tips = [[142, 62], [176, 34], [206, 32], [236, 48]], base = [[168, 122], [186, 114], [206, 114], [224, 120]];
      return rect(168, 150, 64, 60, 'teal', 8) + tips.map((t, i) => line('M' + base[i].join(' ') + 'L' + t.join(' '), 'hand', 21)).join('') + rect(158, 104, 78, 66, 'hand', 26) + line('M226 146L268 104', 'hand', 21) +
        tips.map((t, i) => { const m = [(t[0] + base[i][0]) / 2, (t[1] + base[i][1]) / 2]; return line('M198 156L' + base[i].join(' ') + 'L' + t.join(' '), 'ink', 2.5) + dot(t[0], t[1], 5.5, 'red') + dot(m[0], m[1], 4.5, 'gold') + dot(base[i][0], base[i][1], 4.5, 'gold'); }).join('') + line('M198 156L230 142L268 104', 'ink', 2.5) + dot(230, 142, 4.5, 'gold') + dot(268, 104, 5.5, 'red') + dot(198, 156, 6, 'red') +
        line('M106 42V16h28M294 42V16h-28M106 180v26h28M294 180v26h-28', 'ink', 6) + rect(312, 82, 64, 44, 'paper', 11) + shape('M318 120l-14 12 4-22z', 'paper') + rect(324, 95, 40, 6, 'teal', 3) + rect(324, 108, 26, 6, 'steel', 3) + rect(22, 82, 64, 44, 'ink', 9) + shape('M84 96l16-10v36l-16-10z', 'ink') + dot(40, 98, 6, 'red'); } },
    { words: 'floods?|weather|rain\\w*|rivers?|climate|disasters?|cyclones?|storms?|water', label: 'Rain falling on houses standing in flood water, with a warning sign', back: 4, draw: () =>
      cloud(96, 48, 1.25, 'steel') + cloud(258, 50, 1.4, 'paper') + row(12, (i) => line('M' + (62 + i * 25) + ' ' + (72 + (i % 3) * 13) + 'l-6 17', 'rain', 4)) +
      rect(66, 116, 74, 84, 'paper') + shape('M54 120l49-38 49 38z', 'red') + rect(92, 130, 22, 24, 'gold', 2) + rect(166, 98, 62, 100, 'gold') + shape('M156 102l41-32 41 32z', 'teal') + rect(180, 114, 14, 18, 'deep', 2) + rect(202, 114, 14, 18, 'deep', 2) + rect(302, 126, 7, 74, 'wood-lo') + shape('M305 76l42 66h-84z', 'gold') + line('M305 76l42 66h-84z', 'ink', 5) + line('M305 98v20', 'ink', 7) + dot(305, 131, 4.5, 'ink') +
      shape('M0 164q20-13 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0v61H0z', 'water') + shape('M0 188q20-11 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0v37H0z', 'teal', 'opacity=".75"') },
    { words: 'medic\\w*|pills?|patients?|health\\w*|clinic\\w*|hospitals?|doctors?|pharma\\w*|disease|blood|mental', label: 'A phone reminder next to a bottle of medicine', back: 1, draw: () =>
      phone(76, 18, 112, 190, rect(82, 36, 100, 60, 'teal') + '<circle cx="132" cy="66" r="21" fill="var(--pc-paper)"/>' + line('M132 53v13l9 6', 'ink', 4) + line('M112 46l-7 7M152 46l7 7', 'gold', 6) + row(3, (i) => rect(92, 108 + i * 28, 80, 21, 'line', 6) + dot(105, 118.5 + i * 28, 6.5, ['teal', 'teal', 'amber'][i]) + (i < 2 ? tick(104.5, 118.5 + i * 28, 0.55) : '') + rect(118, 115.5 + i * 28, 42 - i * 7, 6, 'steel', 3))) +
      rect(226, 84, 84, 106, 'amber', 11) + rect(218, 62, 100, 28, 'paper', 6) + row(7, (i) => rect(228 + i * 13, 66, 4, 20, 'line', 2)) + rect(226, 112, 84, 50, 'paper') + rect(261, 120, 14, 34, 'red', 2) + rect(251, 130, 34, 14, 'red', 2) +
      turn(-28, 346, 176, rect(322, 166, 52, 21, 'red', 10) + shape('M348 166h15.5a10.5 10.5 0 0 1 0 21H348z', 'paper')) + dot(338, 142, 11, 'paper') + line('M331 142h14', 'line', 3) },
    { words: 'lost|found|missing|claim\\w*', label: 'A box of lost things and a magnifying glass', back: 2, draw: () =>
      line('M128 122L104 44', 'wood', 7) + shape('M56 66C54 22 128 0 154 40q-13-3-22 6-13-9-26 0-13-3-24 10-14-1-26 10z', 'red') + rect(176, 72, 44, 60, 'teal', 7) + rect(184, 60, 28, 16, 'deep', 5) + rect(184, 96, 28, 20, 'mint', 4) + line('M246 116V88', 'gold', 7) + '<circle cx="246" cy="74" r="14" fill="none" stroke="var(--pc-gold)" stroke-width="8"/>' +
      shape('M72 118h204l-14 74H86z', 'wood') + rect(64, 110, 220, 18, 'wood-lo', 4) + rect(120, 142, 108, 30, 'paper', 5) + text(174, 163, 17, 'ink', 'LOST?') + lens(326, 108, 30) },
    { words: 'code|coding|programming|git|api|backend|software|debug\\w*|compiler', label: 'Two students looking at code on a big screen', back: 4, draw: () =>
      rect(92, 24, 216, 134, 'ink', 11) + rect(101, 33, 198, 108, 'deep', 4) + [[112, 46, 44, 'gold'], [162, 46, 60, 'mint'], [126, 64, 78, 'paper'], [210, 64, 32, 'amber'], [126, 82, 40, 'mint'], [172, 82, 56, 'paper'], [140, 100, 60, 'gold'], [112, 118, 52, 'mint']].map((l) => rect(l[0], l[1], l[2], 8, l[3], 4)).join('') + rect(178, 158, 44, 22, 'steel') + rect(152, 180, 96, 10, 'steel', 4) + dot(268, 112, 19, 'teal') + tick(267, 112, 1.3) + person(60, 2.2, PUPIL) + person(340, 2.2, Object.assign({ flip: true }, FRIEND)) },
    { words: 'careers?|jobs?|paths?|roadmaps?|guidance|guide|intern\\w*|cv|resumes?|mentor\\w*|counsel\\w*', label: 'A student at a signpost where the road splits', back: 1, draw: () =>
      dot(330, 48, 21, 'gold') + shape('M0 190Q90 126 200 156T400 134v91H0z', 'leaf') + shape('M168 225C176 184 150 164 62 148l8-7c112 14 128 26 134 44 8-26 40-44 126-52l8 8c-92 12-104 40-98 84z', 'path') +
      rect(196, 44, 10, 122, 'wood-lo', 3) + shape('M206 52h84l18 16-18 16h-84z', 'amber') + shape('M196 90h-84l-18 16 18 16h84z', 'teal') + rect(222, 65, 50, 6, 'paper', 3) + rect(124, 103, 50, 6, 'paper', 3) + dot(201, 40, 8, 'red') +
      shape('M318 128v-34l22-14 22 14v34z', 'paper') + rect(334, 108, 12, 20, 'deep') + shape('M40 138v-46h32v46z', 'red') + row(4, (i) => rect(46 + (i % 2) * 13, 100 + Math.floor(i / 2) * 15, 8, 9, 'gold')) + move(0, 16, person(248, 1.75, { top: 'top-a', bag: 'left' })) },
    { words: 'robot\\w*|arduino|iot|sensors?|drones?|embedded|circuits?|electronics?|automation|smart home', label: 'A robot with a circuit board', back: 3, draw: () =>
      robot(128, 127, 1.32) + rect(106, 186, 14, 6, 'ink', 2) + rect(136, 186, 14, 6, 'ink', 2) + rect(236, 62, 132, 104, 'teal', 9) + rect(278, 92, 48, 44, 'ink', 5) + row(4, (i) => rect(284 + i * 10, 84, 5, 9, 'steel') + rect(284 + i * 10, 135, 5, 9, 'steel')) + line('M278 104h-24v-24M278 124h-18v24M326 104h26V80M326 124h20v24', 'gold', 3) + [[254, 78], [260, 150], [352, 78], [346, 150]].map((p) => dot(p[0], p[1], 5.5, 'gold')).join('') + dot(302, 114, 8, 'mint') },
    { words: 'farm\\w*|agri\\w*|plants?|crops?|garden\\w*|trees?|environment\\w*|recycl\\w*|eco|soil', label: 'Young plants growing in a sunny field', back: 1, draw: () =>
      dot(318, 56, 27, 'gold') + shape('M0 150Q100 112 214 142T400 130v95H0z', 'leaf') + shape('M0 178Q200 148 400 178v47H0z', 'wood') + line('M0 200Q200 172 400 200', 'wood-lo', 5) + [[70, 172, 0.9], [150, 166, 1.35], [246, 167, 1], [330, 172, 1.2]].map((p) => move(p[0], p[1], line('M0 6V-44', 'deep', 5) + shape('M0-22C-34-22-38-44-36-52-10-54 0-42 0-22z', 'teal') + shape('M0-34C32-34 38-56 36-66 10-66 0-54 0-34z', 'leaf-hi'), p[2])).join('') },
    { words: 'financ\\w*|budget\\w*|bank\\w*|payments?|expenses?|money|savings?|invest\\w*|bkash|account\\w*', label: 'Stacks of coins growing taller', back: 3, draw: () =>
      [2, 4, 6, 8].map((n, i) => row(n, (j) => rect(66 + i * 72, 178 - j * 15, 56, 13, j % 2 ? 'gold' : 'amber', 6))).join('') + line('M84 122L160 92 232 62 306 24m-20 2 20-2-4 20', 'red', 7) + dot(94, 70, 26, 'gold') + dot(94, 70, 20, 'amber') + text(94, 80, 28, 'paper', '৳') },
    { words: 'chats?|social|communit\\w*|network\\w*|messag\\w*|forums?|friends?|clubs?|volunteer\\w*', label: 'Students talking to each other', back: 2, draw: () =>
      person(84, 2.4, PUPIL) + person(200, 2.4, FRIEND) + person(316, 2.4, { top: 'top-c', hair: 'long', flip: true, bag: 'right' }) + rect(50, 14, 84, 32, 'paper', 12) + shape('M78 44h18l-10 12z', 'paper') + rect(64, 23, 56, 5, 'steel', 2) + rect(64, 33, 34, 5, 'steel', 2) + rect(170, 14, 60, 32, 'teal', 12) + shape('M191 44h18l-10 12z', 'teal') + row(3, (i) => dot(185 + i * 15, 30, 4, 'paper')) + rect(276, 14, 84, 32, 'paper', 12) + shape('M306 44h18l-10 12z', 'paper') + tick(317, 30, 1.2, 'teal') },
    { words: 'games?|gaming|puzzles?|chess|unity|esports?', label: 'A game controller', back: 4, draw: () =>
      line('M200 66V40q0-16 18-16h40', 'ink', 6) + shape('M112 64h176c46 0 66 104 48 124-18 18-44-10-62-34H126c-18 24-44 52-62 34-18-20 2-124 48-124z', 'paper') + rect(108, 92, 48, 16, 'ink', 4) + rect(124, 76, 16, 48, 'ink', 4) + dot(268, 82, 10, 'red') + dot(268, 118, 10, 'teal') + dot(250, 100, 10, 'amber') + dot(286, 100, 10, 'mint') + rect(180, 92, 16, 8, 'steel', 4) + rect(204, 92, 16, 8, 'steel', 4) + spark(52, 44, 1.4) + spark(348, 40, 1.8) },
    { words: 'music\\w*|songs?|audio|podcasts?|sounds?|bands?', label: 'Headphones with music notes', back: 2, draw: () =>
      line('M118 136V116a82 78 0 0 1 164 0v20', 'ink', 14) + rect(94, 118, 40, 72, 'teal', 15) + rect(266, 118, 40, 72, 'teal', 15) + rect(128, 126, 14, 56, 'ink', 6) + rect(258, 126, 14, 56, 'ink', 6) + line('M186 158V98l44-10v58', 'red', 7) + oval(177, 160, 13, 9.5, 'red') + oval(221, 148, 13, 9.5, 'red') + line('M52 92V56l22-5', 'paper', 5) + oval(46, 93, 9, 7, 'paper') + line('M352 84V46l-20 5', 'paper', 5) + oval(346, 86, 9, 7, 'paper') },
    { words: 'sports?|cricket|football|fitness|gym|workout\\w*|tournaments?|badminton', label: 'A football, a cricket bat and stumps on a pitch', back: 1, draw: () =>
      shape('M0 158h400v67H0z', 'leaf') + shape('M0 190h400v35H0z', 'leaf-hi') + row(3, (i) => rect(284 + i * 18, 72, 8, 116, 'wood', 3)) + rect(284, 66, 21, 6, 'wood-lo', 3) + rect(307, 66, 21, 6, 'wood-lo', 3) + turn(24, 222, 120, rect(208, 84, 30, 104, 'gold', 8) + rect(217, 40, 12, 48, 'ink', 5)) + dot(262, 176, 13, 'red') + dot(110, 142, 48, 'paper') + shape('M110 120l21 15-8 25H97l-8-25z', 'ink') + line('M110 120V96M131 135l24-8M123 160l14 22M97 160l-14 22M89 135l-24-8', 'ink', 4) },
    { words: 'travel\\w*|tours?|touris\\w*|trips?|hotels?|maps?|location|navigation', label: 'A map with a marked route', back: 4, draw: () =>
      shape('M50 52l100-22v140L50 192z', 'paper') + shape('M150 30l100 24v138l-100-22z', 'line') + shape('M250 54l100-24v140l-100 22z', 'paper') + shape('M50 134q40-28 100-8v44L50 192z', 'leaf-hi') + shape('M250 54l100-24v42q-50 34-100 6z', 'water') + line('M88 148Q130 92 184 122T296 100', 'red', 5, 'stroke-dasharray="3 11"') + dot(88, 148, 8, 'teal') + pin(298, 102, 1.5) },
    { words: 'houses?|housing|rent\\w*|flats?|roommates?|real estate|architect\\w*|buildings?|interior', label: 'A house with a key', back: 3, draw: () =>
      rect(92, 100, 150, 90, 'paper') + shape('M74 106l93-72 93 72z', 'red') + rect(208, 42, 18, 36, 'wood-lo') + rect(148, 132, 38, 58, 'teal', 3) + dot(178, 162, 3.5, 'gold') + rect(106, 120, 30, 28, 'glass', 3) + rect(198, 120, 30, 28, 'glass', 3) + '<circle cx="318" cy="92" r="21" fill="none" stroke="var(--pc-amber)" stroke-width="13"/>' + line('M318 118v62M318 178h20M318 156h15', 'amber', 11) }
  ];

  /* ---- One for each category, when the words don't point to a topic ---- */
  const CATEGORIES = {
    web: { label: 'A website on a laptop', back: 1, draw: () => laptop(92, 34, 216, 146, rect(99, 41, 202, 18, 'teal') + dot(110, 50, 3, 'paper') + dot(120, 50, 3, 'paper') + rect(112, 72, 76, 10, 'ink', 4) + rect(112, 90, 62, 6, 'steel', 3) + rect(112, 102, 68, 6, 'steel', 3) + rect(112, 118, 42, 15, 'amber', 7) + rect(204, 70, 84, 64, 'mint', 5) + dot(266, 88, 8, 'gold') + shape('M204 134l28-34 20 20 12-12 24 26z', 'deep') + row(3, (i) => rect(112 + i * 61, 144, 53, 20, 'line', 4))) },
    ai: { label: 'A friendly robot with ideas', back: 4, draw: () => line('M94 60L158 94M88 122h64M100 176l58-34M306 60l-64 34M312 122h-64M300 176l-58-34', 'mint', 3) + [[86, 56, 13, 'amber'], [78, 122, 10, 'mint'], [92, 180, 13, 'teal'], [314, 56, 13, 'teal'], [322, 122, 10, 'gold'], [308, 180, 13, 'red']].map((p) => dot(p[0], p[1], p[2], p[3])).join('') + robot(200, 124, 1.4) + spark(140, 30, 1.2) + spark(262, 28, 1.5) },
    data: { label: 'Charts on a dashboard', back: 1, draw: () => browser(64, 26, 272, 164, rect(78, 58, 116, 118, 'line', 6) + bars(90, 168, [34, 56, 46, 84, 72], 14, 6) + rect(206, 58, 116, 54, 'line', 6) + line('M216 100l22-18 20 10 24-24 28 8', 'red', 5) + dot(238, 148, 25, 'teal') + shape('M238 148V123a25 25 0 0 1 24 32z', 'amber') + rect(276, 130, 44, 6, 'steel', 3) + rect(276, 144, 34, 6, 'steel', 3) + rect(276, 158, 40, 6, 'steel', 3)) },
    app: { label: 'A phone full of apps', back: 3, draw: () => phone(142, 12, 116, 200, row(9, (i) => rect(156 + (i % 3) * 31, 40 + Math.floor(i / 3) * 34, 24, 24, ['teal', 'amber', 'red', 'mint', 'deep', 'gold', 'amber', 'teal', 'deep'][i], 7)) + rect(154, 150, 92, 42, 'line', 9) + rect(164, 160, 46, 6, 'steel', 3) + rect(164, 173, 30, 6, 'steel', 3) + dot(230, 171, 11, 'teal') + tick(229.5, 171, 0.8)) + rect(36, 62, 86, 44, 'paper', 12) + dot(58, 84, 12, 'amber') + rect(77, 74, 34, 6, 'steel', 3) + rect(77, 87, 24, 6, 'line', 3) + rect(280, 112, 86, 44, 'paper', 12) + dot(302, 134, 12, 'red') + rect(321, 124, 34, 6, 'steel', 3) + rect(321, 137, 24, 6, 'line', 3) },
    uiux: { label: 'Screen designs joined by arrows, with a pen', back: 2, draw: () => row(3, (i) => rect(46 + i * 88, 44, 66, 128, 'paper', 9) + (i === 1 ? dot(167, 80, 17, 'mint') + rect(146, 106, 42, 6, 'steel', 3) + rect(146, 119, 30, 6, 'line', 3) : rect(54 + i * 88, 56, 50, 34, i ? 'gold' : 'teal', 5) + rect(54 + i * 88, 100, 50, 6, 'steel', 3) + rect(54 + i * 88, 113, 34, 6, 'line', 3)) + rect(54 + i * 88, 144, 50, 16, i === 2 ? 'teal' : 'amber', 8)) + line('M114 108h16m-6-6 6 6-6 6M202 108h16m-6-6 6 6-6 6', 'ink', 4) + turn(28, 332, 116, rect(320, 42, 24, 98, 'red', 4) + rect(320, 42, 24, 18, 'steel', 4) + shape('M320 140h24l-12 30z', 'gold') + shape('M327.5 158h9l-4.5 12z', 'ink')) },
    research: { label: 'Glass flasks in a laboratory', back: 1, draw: () => shape('M172 36h46v52l48 88q6 16-12 16H136q-18 0-12-16l48-88z', 'paper') + shape('M154 122h82l28 54q4 10-8 10H134q-12 0-8-10z', 'teal') + rect(164, 26, 62, 13, 'ink', 5) + dot(172, 154, 8, 'mint') + dot(206, 166, 6, 'paper') + dot(214, 142, 7, 'mint') + dot(196, 68, 7, 'teal') + rect(290, 84, 26, 104, 'paper', 13) + rect(290, 126, 26, 62, 'amber', 13) + rect(284, 78, 38, 9, 'ink', 4) + rect(334, 84, 26, 104, 'paper', 13) + rect(334, 104, 26, 84, 'red', 13) + rect(328, 78, 38, 9, 'ink', 4) + rect(278, 140, 94, 10, 'wood', 4) + rect(36, 116, 72, 74, 'paper', 5) + rect(48, 130, 46, 6, 'steel', 3) + rect(48, 144, 34, 6, 'line', 3) + rect(48, 158, 42, 6, 'line', 3) },
    graphic: { label: 'A paint palette with brushes', back: 3, draw: () => shape('M176 38c74-6 124 34 116 82-6 34-42 26-58 26-22 0-14 20-24 34-16 20-120 12-128-60-6-50 40-78 94-82z', 'wood') + '<circle cx="190" cy="146" r="13" fill="var(--pc-back)"/>' + dot(122, 96, 15, 'red') + dot(158, 70, 15, 'gold') + dot(204, 66, 15, 'teal') + dot(246, 88, 15, 'mint') + dot(120, 136, 15, 'deep') + turn(20, 320, 110, rect(312, 74, 15, 118, 'amber', 6) + rect(310, 62, 19, 22, 'steel', 2) + shape('M310 64c-4-26 9-28 10-46 5 18 13 24 9 46z', 'ink')) + turn(-8, 352, 130, rect(344, 88, 13, 104, 'teal', 6) + rect(342, 76, 17, 20, 'steel', 2) + shape('M342 78c-3-20 8-22 8-36 5 14 12 18 9 36z', 'red')) },
    business: { label: 'A rocket taking off above a growing chart', back: 4, draw: () => bars(54, 190, [32, 54, 80, 108], 34, 12) + move(296, 104, turn(24, 0, 0, shape('M-14 48q14 44 28 0z', 'gold') + shape('M-24 14l-20 34 24-6zM24 14l20 34-24-6z', 'red') + shape('M0-78c30 24 34 74 22 126h-44C-34-4-30-54 0-78z', 'paper') + shape('M0-78c13 10 21 24 25 40h-50c4-16 12-30 25-40z', 'red') + dot(0, -12, 13, 'ink') + dot(0, -12, 8.5, 'glass'))) + cloud(262, 186, 0.9, 'paper') + spark(230, 40, 1.2) + spark(356, 134, 1) }
  };

  TOPICS.forEach((t) => { t.find = new RegExp('(?:^|[^a-z])(?:' + t.words + ')(?![a-z])', 'g'); });
  const plain = (s) => String(s || '').toLowerCase().replace(/[-–_/]+/g, ' ');
  const hits = (t, words) => new Set(words.match(t.find) || []).size;

  /** The drawing that fits a project best. */
  function pick(p) {
    const title = plain(p.title), summary = plain(p.summary), skills = plain((p.requiredSkills || []).join(' , '));
    let best = null, top = 0;
    TOPICS.forEach((t) => {
      const score = hits(t, title) * 4 + hits(t, summary) * 2 + hits(t, skills) * 0.5;
      if (score > top) { top = score; best = t; }
    });
    return top >= 2 ? best : CATEGORIES[p.category] || CATEGORIES.web;
  }

  CC.ui.projectPicture = function (p) {
    const t = pick(p);
    // The drawing stays underneath, so it shows if the photo can't be loaded.
    const photo = p.picture ? '<img src="' + U.esc(p.picture) + '" alt="Picture of ' + U.esc(p.title || 'the project') + '" loading="lazy" onerror="this.remove()">' : '';
    return '<div class="pic pic--' + t.back + '"><svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + U.esc(t.label) + '" focusable="false">' +
      dot(200, 112, 104, 'halo') + rect(0, GROUND, 400, 35, 'ground') + t.draw() + '</svg>' + photo + '</div>';
  };
  CC.ui.projectPicture.all = TOPICS.concat(Object.values(CATEGORIES));
  CC.ui.projectPicture.pick = pick;
})(window.CC = window.CC || {});
