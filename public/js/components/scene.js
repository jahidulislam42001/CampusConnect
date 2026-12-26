/**
 * Campus scenes: the drawn campus behind page headers, banners and the
 * sign-in pages. One set of parts (skyline, buildings, trees, people) is
 * arranged around a different focal point for each page.
 *
 *   CC.ui.scene('board')                      markup for a header with .has-scene
 *   CC.ui.scene('library', { seed: 5 })       same place, other neighbours
 *   CC.ui.sceneFor(id)                        a steady pick for a record
 *
 * The scene is alive: students walk past, windows brighten and dim, leaves sway,
 * and the clocks keep the visitor's own time (tick, below).
 * The other movement is CSS (css/scene.css); it stops off screen and for people who
 * ask their device for reduced motion.
 *
 * Every colour is a --sc-* variable (css/scene.css), so the same drawing is
 * a night campus on the dark theme and a daytime one on the light theme.
 */
(function (CC) {
  'use strict';
  CC.ui = CC.ui || {};

  const H = 420;
  const G = 372; // ground line
  let count = 0; // gradient ids must be unique on the page
  let life = Math.random; // timing of the movement; its own sequence, so it never changes what is drawn

  const v = (name) => 'fill="var(--sc-' + name + ')"';
  const n = (x) => Math.round(x * 10) / 10;
  const rect = (x, y, w, h, fill, extra) => '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" ' + v(fill) + (extra ? ' ' + extra : '') + '/>';
  const circle = (x, y, r, fill, extra) => '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" ' + v(fill) + (extra ? ' ' + extra : '') + '/>';
  const path = (d, fill, extra) => '<path d="' + d + '" ' + v(fill) + (extra ? ' ' + extra : '') + '/>';
  const line = (d, colour, width, extra) => '<path d="' + d + '" fill="none" stroke="var(--sc-' + colour + ')" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round"' + (extra ? ' ' + extra : '') + '/>';
  const at = (x, y, inner, scale) => '<g transform="translate(' + n(x) + ' ' + n(y) + ')' + (scale ? ' scale(' + n(scale * 100) / 100 + ')' : '') + '">' + inner + '</g>';

  function random(seed) {
    let s = (Math.abs(seed) % 2147483646) + 1;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }
  /** Class and timing for a moving part: between a and b seconds, starting part-way through. */
  function moves(name, a, b) {
    const t = a + life() * (b - a);
    return 'class="scene__' + name + '" style="--t:' + n(t) + 's;--d:-' + n(life() * t) + 's"';
  }
  function hash(text) {
    let h = 7;
    for (const ch of String(text)) h = (h * 31 + ch.charCodeAt(0)) % 1000003;
    return h;
  }

  /* ---- Parts. Drawn from the ground up: y is 0 at the feet, negative above. ---- */

  /** A grid of windows; `lit` is the share with the light on. */
  function windows(r, x, y, w, h, cw, ch, gx, gy, lit) {
    let out = '';
    for (let a = x; a + cw <= x + w + 0.1; a += cw + gx) {
      for (let b = y; b + ch <= y + h + 0.1; b += ch + gy) {
        const k = r();
        const on = k < lit + 0.12;
        out += rect(a, b, cw, ch, k < lit ? 'lit' : on ? 'mint' : 'pane', 'rx="1"' + (on ? ' opacity="' + n(0.7 + r() * 0.3) + '"' : '') + (on && life() < 0.5 ? ' ' + moves('window', 5, 12) : ''));
        if (!on && life() < 0.14) out += rect(a, b, cw, ch, 'lit', 'rx="1" ' + moves('switch', 16, 34)); // someone turns a light on, then off
      }
    }
    return out;
  }
  const block = (r, x, w, h, lit) => rect(x, -h, w, h, 'wall') + rect(x - 4, -h - 6, w + 8, 7, 'roof') + windows(r, x + 12, -h + 16, w - 24, h - 34, 13, 10, 9, 11, lit);

  /** One leaf that flutters on a crown. */
  const leaf = (x, y, turn) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + turn + ')">' + path('M-5 0q5-6 10 0q-5 6-10 0z', 'leaf-hi', moves('leaf', 1.6, 3.2)) + '</g>';
  const tree = (x, k, tone) => at(x, 4, rect(-3, -30, 6, 32, 'trunk') + '<g ' + moves('leaves', 4, 7) + '>' + circle(0, -54, 25, tone) + circle(-19, -40, 18, tone) + circle(19, -41, 19, tone) + circle(6, -62, 13, 'leaf-hi', 'opacity=".5"') +
    leaf(-24, -44, -30) + leaf(-10, -62, 20) + leaf(-5, -40, -15) + leaf(14, -46, 35) + leaf(27, -38, -20) + '</g>' + (life() < 0.4 ? '<g ' + moves('fall', 9, 16) + '>' + path('M-3 0q3-4 6 0q-3 4-6 0z', 'leaf-hi') + '</g>' : ''), k);
  const palm = (x, k) => at(x, 4, line('M0 0C3-30-3-60 3-92', 'trunk', 6) + '<g ' + moves('fronds', 4, 7) + '>' + line('M3-92C-14-112-34-108-44-90M3-92C18-114 38-108 48-90M3-92C-8-104-30-88-34-68M3-92C14-104 34-88 38-68M3-92C0-114-10-122-24-124M3-92C8-114 18-122 30-122', 'leaf-a', 6) + '</g>', k);
  const bush = (x, k) => at(x, 4, '<g ' + moves('bush', 4, 7) + '>' + circle(-12, -8, 12, 'leaf-b') + circle(4, -12, 15, 'leaf-a') + circle(19, -7, 11, 'leaf-b') + '</g>', k);
  const lamp = (x, glow) => at(x, 0, '<g ' + moves('lamp', 4, 8) + '><circle class="scene__glow" cx="0" cy="-50" r="34" fill="url(#' + glow + ')"/></g>' + rect(-1.5, -48, 3, 50, 'trunk') + circle(0, -50, 5, 'bulb'));

  const HAIR = ['cap', 'bun', 'scarf', 'long'];
  /** A student, 58 units tall. pose: stand, walk, wave, reach or sit. */
  function person(x, k, o) {
    const top = o.top || 'top-a';
    const hair = o.hair || 'cap';
    const pose = o.pose || 'stand';
    const lift = pose === 'sit' ? 17 : 0;
    let s = '';
    if (hair === 'long') s += path('M-7-51c0-10 14-10 14 0l1 15h-16z', 'hair');
    if (o.bag) s += rect(o.bag === 'left' ? -13 : 6, -41, 7, 16, 'bag', 'rx="3"');
    s += pose === 'sit'
      ? path('M-8-23h15c5 0 13 0 16 6l3 14c0 3-5 3-6 1l-3-11-11 1v3h-14z', 'legs')
      : pose === 'walk'
        ? path('M-3.5-23h7l-.5 22h5v3h-11z', 'legs', 'class="scene__limb"') + path('M-3.5-23h7l-.5 22h5v3h-11z', 'legs', 'class="scene__limb scene__limb--b"')
        : path('M-7-22h14l1 21h-6l-2-15-2 15h-6z', 'legs');
    s += path('M-9-37c0-5 4-7 9-7s9 2 9 7l1 17h-20z', top);
    const arm = { stand: 'M-8-37l-3 14M8-37l3 14', wave: 'M-8-37l-3 14', reach: 'M-8-37l-3 14M7-37l13-5', sit: 'M-7-36l3 12 10 1' }[pose];
    if (pose === 'walk') s += line('M-7-36l-2 14', top, 5, 'class="scene__arm"') + line('M7-36l2 14', top, 5, 'class="scene__arm scene__arm--b"');
    else s += line(arm, top, 5);
    if (pose === 'wave') s += line('M8-37l9-6 2-12', top, 5, 'class="scene__wave"');
    s += rect(-2.5, -47, 5, 5, o.skin || 'skin-a') + circle(0, -51, 6.6, o.skin || 'skin-a');
    if (hair === 'scarf') s += path('M-8-50c0-11 16-11 16 0 0 6-1 10-4 13h-8c-3-3-4-7-4-13zM-4-50c0 8 8 8 8 0 0-6-8-6-8 0z', o.scarf || 'top-b', 'fill-rule="evenodd"');
    else s += path('M-7-51c-1-10 15-10 14 0-2-4-5-5-8-4-3 1-5 1-6 4z', 'hair') + (hair === 'bun' ? circle(-5, -60, 4, 'hair') : '');
    return at(x, o.y == null ? 12 : o.y, '<g transform="translate(0 ' + lift + ')' + (o.flip ? ' scale(-1 1)' : '') + '">' + s + '</g>', k);
  }
  function crowd(r, spots, k) {
    const tops = ['top-a', 'top-b', 'top-c', 'top-d'];
    return spots.map((x, i) => person(x, k * (0.94 + r() * 0.1), { top: tops[(i + Math.floor(r() * 2)) % 4], hair: HAIR[Math.floor(r() * 4)], skin: r() < 0.5 ? 'skin-a' : 'skin-b', bag: r() < 0.7 ? (r() < 0.5 ? 'left' : 'right') : '', flip: r() < 0.5, scarf: tops[(i + 2) % 4] })).join('');
  }

  /** People crossing from x0 to the right edge at an easy pace, some with a friend. `size` as for person. */
  function walkers(r, x0, w, size, near) {
    const span = w - x0 + 120;
    const tops = ['top-a', 'top-b', 'top-c', 'top-d'];
    const groups = Math.max(3, Math.round(span / 280));
    const lane = [];
    for (let i = 0; i < groups; i++) {
      const y = near ? 20 + (i % 3) * 6 : 5 + (i % 2) * 2;
      const k = size * (near ? 1 + (y - 20) / 100 : 1);
      const left = i % 2 === 1;
      const speed = (19 + r() * 9) * k;
      const from = left ? w + 60 : x0 - 60, to = left ? x0 - 60 : w + 60;
      const t = span / speed;
      const place = (i + 0.2 + r() * 0.6) / groups; // spread out, so there is always someone in view
      const look = (j) => ({ y: 0, pose: 'walk', flip: left, top: tops[Math.floor(r() * 4)], hair: HAIR[(i + j) % 4], scarf: tops[(i + j + 1) % 4], skin: r() < 0.5 ? 'skin-a' : 'skin-b', bag: r() < 0.6 ? 'left' : '' });
      const who = person(0, k, look(0)) + (r() < 0.4 ? person(26 * k, k * 0.96, look(2)) : '');
      lane.push([y, '<g class="scene__walker" style="--from:' + from + 'px;--to:' + to + 'px;--rest:' + n(from + (to - from) * place) + 'px;--t:' + n(t) + 's;--d:-' + n(t * place) + 's;--step:' + n(17 * k / speed * 10) / 10 + 's"><g transform="translate(0 ' + y + ')">' + who + '</g></g>']);
    }
    return lane.sort((a, b) => a[0] - b[0]).map((p) => p[1]).join('');
  }

  const columns = (x, w, count_, top, height) => {
    let s = '';
    const step = (w - 15) / (count_ - 1);
    for (let i = 0; i < count_; i++) s += rect(x + i * step, top, 15, height, 'stone') + rect(x + i * step, top, 5, height, 'stone-hi');
    return s;
  };
  const steps = (x, w) => rect(x - 8, -10, w + 16, 6, 'stone') + rect(x - 18, -4, w + 36, 8, 'roof');
  /** How far each hand has turned, in degrees. `s` counts on from midnight, so the hand never spins back at 12. */
  function handAngles(now) {
    const seconds = (now.getHours() * 60 + now.getMinutes()) * 60 + now.getSeconds();
    return { h: n(seconds / 120), m: n(seconds / 10), s: seconds * 6 };
  }
  /** A clock that keeps the visitor's own time (see tick below). */
  function clock(y, r) {
    const turn = handAngles(new Date());
    const hand = (name, inner) => '<g class="scene__hand scene__hand--' + name + '" data-hand="' + name + '" style="transform:rotate(' + turn[name] + 'deg)">' + inner + '</g>';
    let marks = '';
    for (let i = 0; i < 12; i++) {
      const big = i % 3 === 0;
      marks += '<g transform="rotate(' + i * 30 + ')">' + line('M0 ' + n(-r * 0.86) + 'V' + n(-r * (big ? 0.66 : 0.78)), 'print', big ? 2 : 1, big ? '' : 'opacity=".6"') + '</g>';
    }
    return at(0, y, circle(0, 0, r + 3, 'line') + circle(0, 0, r, 'face') + marks +
      '<g class="scene__clock">' + hand('h', line('M0 ' + n(r * 0.1) + 'V' + n(-r * 0.46), 'print', 3.2)) + hand('m', line('M0 ' + n(r * 0.14) + 'V' + n(-r * 0.7), 'print', 2.2)) +
      hand('s', line('M0 ' + n(r * 0.24) + 'V' + n(-r * 0.78), 'pin', 1.1)) + circle(0, 0, 2.2, 'pin') + '</g>');
  }

  /* ---- Focal points, each centred on x = 0 ---- */
  const FOCUS = {
    library(r, g) {
      const tower = at(-157, 0, rect(-27, -250, 54, 250, 'side') + rect(-27, -250, 14, 250, 'gable') + path('M-35-250L0-306L35-250z', 'roof-hi') + rect(-1.5, -326, 3, 24, 'line') +
        '<circle class="scene__glow" cx="0" cy="-216" r="40" fill="url(#' + g.glow + ')"/>' + clock(-216, 24) + windows(r, -7, -178, 26, 150, 8, 12, 8, 14, 0.5));
      return tower + path('M-144-142L0-206L144-142z', 'gable') + path('M-110-148L0-194L110-148z', 'side') + circle(0, -164, 12, 'lit') + rect(-144, -142, 288, 14, 'stone') +
        rect(-130, -128, 260, 128, 'inside') + '<rect class="scene__hall" x="-122" y="-122" width="244" height="116" fill="url(#' + g.inside + ')"/>' + columns(-126, 252, 7, -128, 122) + steps(-130, 260) +
        crowd(r, [-108, -84, 176, 198], 1);
    },
    board(r) {
      const papers = [['paper', -122, -178, 62, 74], ['note-a', -50, -184, 78, 48], ['note-b', 38, -178, 66, 66], ['note-c', -50, -124, 50, 58], ['paper', 10, -100, 60, 42], ['note-a', -116, -94, 54, 34], ['paper', 80, -102, 42, 46]];
      return rect(-148, -200, 9, 204, 'wood-lo') + rect(139, -200, 9, 204, 'wood-lo') + rect(-140, -196, 280, 146, 'wood') + rect(-132, -188, 264, 130, 'cork') +
        path('M-168-196L-152-222H152L168-196z', 'gable') + rect(-168, -198, 336, 6, 'stone') +
        papers.map((p, i) => '<g transform="rotate(' + [-2, 1.5, 2, -1.5, 1, 2, -2][i] + ' ' + (p[1] + p[3] / 2) + ' ' + p[2] + ')">' + rect(p[1], p[2], p[3], p[4], p[0], 'rx="2"') + circle(p[1] + p[3] / 2, p[2] + 5, 3, 'pin') +
          rect(p[1] + 7, p[2] + 14, p[3] * 0.62, 4, 'print', 'rx="2"') + rect(p[1] + 7, p[2] + 22, p[3] * 0.44, 3, 'print', 'rx="1.5" opacity=".55"') + (p[4] > 44 ? rect(p[1] + 7, p[2] + 30, p[3] * 0.52, 3, 'print', 'rx="1.5" opacity=".55"') : '') + '</g>').join('') +
        person(-60, 1.75, { top: 'top-a', bag: 'left', pose: 'reach' }) + person(-168, 1.7, { top: 'top-b', hair: 'scarf', scarf: 'top-d', skin: 'skin-b' }) + person(112, 1.75, { top: 'top-c', hair: 'long', bag: 'right', flip: true });
    },
    lawn(r) {
      return tree(-6, 3.1, 'leaf-a') + tree(-150, 1.7, 'leaf-b') + tree(168, 2, 'leaf-b') +
        path('M-190 20L-150 2H150L190 20z', 'rug') +
        person(-118, 1.9, { top: 'top-a', pose: 'sit' }) + person(-46, 1.9, { top: 'top-c', hair: 'scarf', scarf: 'top-b', pose: 'sit', skin: 'skin-b', flip: true }) +
        person(48, 1.95, { top: 'top-b', hair: 'long', pose: 'sit' }) + person(122, 1.9, { top: 'top-d', pose: 'sit', skin: 'skin-b', flip: true }) +
        person(208, 1.9, { top: 'top-a', hair: 'bun', bag: 'right', pose: 'wave', flip: true }) + rect(-14, -2, 30, 12, 'note-a', 'rx="2"') + rect(4, 4, 24, 9, 'paper', 'rx="2"');
    },
    table(r, g) {
      const bulbs = [];
      for (let i = 0; i <= 14; i++) { const t = i / 14; bulbs.push([-200 + 400 * t, -214 + 190 * t * (1 - t) * 1.05]); }
      return rect(-204, -222, 6, 226, 'wood-lo') + rect(198, -222, 6, 226, 'wood-lo') + line('M-200-214Q0-114 200-214', 'line', 2) +
        bulbs.map((b, i) => (i % 3 === 0 ? '<circle class="scene__glow" cx="' + n(b[0]) + '" cy="' + n(b[1] + 7) + '" r="26" fill="url(#' + g.glow + ')"/>' : '') + circle(b[0], b[1] + 7, 5, i % 2 ? 'bulb' : 'mint')).join('') +
        person(-62, 2, { top: 'top-b', hair: 'scarf', scarf: 'top-d', skin: 'skin-b' }) + person(6, 2, { top: 'top-d', hair: 'long' }) + person(72, 2, { top: 'top-a', skin: 'skin-b' }) +
        rect(-128, -44, 256, 10, 'wood') + rect(-112, -34, 9, 40, 'wood-lo') + rect(103, -34, 9, 40, 'wood-lo') +
        path('M-84-44l6-24h44l-6 24z', 'screen') + path('M36-44l-6-24h44l6 24z', 'screen') + rect(-14, -50, 28, 6, 'paper') + rect(92, -56, 9, 12, 'note-a', 'rx="1"') +
        person(-154, 2, { top: 'top-c', pose: 'reach', bag: 'left' }) + person(156, 2, { top: 'top-b', hair: 'bun', pose: 'reach', flip: true });
    },
    crane(r) {
      const floors = [0, 1, 2, 3].map((i) => rect(-134, -52 - i * 52, 200, 8, 'stone') + [-134, -70, -6, 58].map((x) => rect(x, -52 - i * 52, 8, 52, 'stone')).join('') + (i < 2 ? windows(r, -122, -40 - i * 52, 176, 36, 22, 26, 10, 8, 0.6) : '')).join('');
      let mast = '', jib = '';
      for (let y = 0; y > -270; y -= 24) mast += 'M112 ' + y + 'l24-24M136 ' + y + 'l-24-24';
      for (let x = -170; x < 110; x += 22) jib += 'M' + x + '-278l11-14 11 14';
      return rect(-126, -152, 184, 152, 'wall') + floors + rect(110, -290, 4, 294, 'crane') + rect(134, -290, 4, 294, 'crane') + line(mast, 'crane', 2.5) +
        rect(-172, -280, 386, 4, 'crane') + rect(-160, -293, 272, 3, 'crane') + line(jib, 'crane', 2.5) + path('M112-292L124-322L136-292z', 'crane') + line('M124-320L-160-292M124-320L208-280', 'crane', 2) +
        rect(180, -276, 32, 24, 'stone') + rect(138, -276, 22, 26, 'lit', 'rx="2"') + '<g class="scene__sway">' + line('M-84-276v52', 'line', 2) + rect(-114, -224, 60, 9, 'note-a') + rect(-108, -233, 48, 9, 'note-b') + '</g>' +
        person(-176, 1.5, { top: 'top-a', pose: 'wave' }) + person(178, 1.5, { top: 'top-c', hair: 'long', flip: true });
    },
    post(r, g) {
      const letter = (x, y, a, k, tone) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + k + ')">' + rect(-26, -17, 52, 34, tone, 'rx="3"') + line('M-24-15L0 4L24-15', 'print', 2.5) + '</g>';
      return line('M30-120C90-150 60-216 128-232S196-296 168-318', 'line', 2, 'stroke-dasharray="2 9"') + line('M-26-126C-90-150-70-206-132-214', 'line', 2, 'stroke-dasharray="2 9"') +
        rect(-9, -60, 18, 64, 'wood-lo') + path('M-62-60v-52c0-44 60-44 60 0v52z', 'post-lo') + path('M-32-145h62c40 0 40 33 40 33v52H-2v-52c0-24-14-33-30-33z', 'post') + rect(-52, -112, 40, 7, 'print', 'rx="3"') +
        rect(24, -150, 5, 44, 'stone-hi') + rect(24, -150, 26, 15, 'note-a') + rect(-54, -92, 44, 24, 'paper', 'rx="2" opacity=".9"') +
        '<g class="scene__float">' + letter(128, -232, -12, 1, 'paper') + '</g><g class="scene__float scene__float--b">' + letter(-134, -214, 10, 0.86, 'note-b') + '</g>' + letter(172, -306, 14, 0.62, 'note-a') +
        person(-142, 1.95, { top: 'top-a', hair: 'long', bag: 'left', pose: 'reach' }) + person(138, 1.9, { top: 'top-c', skin: 'skin-b', bag: 'right', flip: true });
    },
    bell(r, g) {
      return rect(-58, -180, 116, 184, 'side') + rect(-58, -180, 26, 184, 'gable') + rect(-70, -192, 140, 14, 'stone') + rect(-62, -292, 16, 102, 'stone') + rect(46, -292, 16, 102, 'stone') + rect(-62, -292, 6, 102, 'stone-hi') + rect(46, -292, 6, 102, 'stone-hi') +
        '<circle class="scene__glow" cx="0" cy="-236" r="66" fill="url(#' + g.glow + ')"/>' + rect(-72, -304, 144, 14, 'stone') + path('M-78-304L0-352L78-304z', 'gable') +
        '<g class="scene__ring">' + rect(-3, -292, 6, 14, 'wood-lo') + path('M-30-212c8-8 8-22 10-38 2-16 10-28 20-28s18 12 20 28c2 16 2 30 10 38z', 'bell') + rect(-34, -214, 68, 7, 'bell-lo', 'rx="3"') + circle(0, -202, 7, 'bell-lo') + '</g>' +
        line('M96-272c12 20 12 48 0 68M118-286c20 30 20 66 0 96M-96-272c-12 20-12 48 0 68M-118-286c-20 30-20 66 0 96', 'bell', 4, 'opacity=".75"') +
        clock(-140, 28) + windows(r, -22, -96, 70, 40, 12, 16, 10, 8, 0.6) + path('M-16 4v-30c0-20 32-20 32 0v30z', 'lit') + crowd(r, [-120, -92, 104], 1.3);
    },
    billboard(r, g) {
      return rect(-110, -100, 10, 104, 'wood-lo') + rect(100, -100, 10, 104, 'wood-lo') + rect(-150, -250, 300, 154, 'stone') + rect(-142, -242, 284, 138, 'paper') + rect(-158, -98, 316, 6, 'wood') +
        rect(-122, -224, 96, 100, 'note-b', 'rx="4"') + circle(-74, -184, 24, 'note-a') + path('M-122-124l34-42 26 26 16-14 20 24v6z', 'post') +
        rect(-8, -220, 128, 14, 'print', 'rx="4"') + rect(-8, -196, 92, 10, 'print', 'rx="4" opacity=".5"') + rect(-8, -178, 108, 10, 'print', 'rx="4" opacity=".5"') + rect(-8, -146, 66, 22, 'note-a', 'rx="11"') +
        [-90, 0, 90].map((x) => line('M' + x + '-250v-16h12', 'wood-lo', 3) + '<circle class="scene__glow" cx="' + (x + 12) + '" cy="-256" r="30" fill="url(#' + g.glow + ')"/>' + circle(x + 12, -264, 5, 'bulb')).join('') +
        line('M92 4L112-128M126 4L128-128M96-20h30M100-46h27M104-72h24M108-98h20', 'wood', 4) + person(108, 1.6, { top: 'top-a', pose: 'reach', flip: true }).replace('translate(108 12)', 'translate(112 -50)') +
        person(-152, 1.8, { top: 'top-b', hair: 'scarf', scarf: 'top-c', skin: 'skin-b', pose: 'wave' }) + person(-40, 1.7, { top: 'top-d', bag: 'right', flip: true });
    },
    gate(r, g) {
      const pillar = (x) => rect(x - 24, -190, 48, 194, 'stone') + rect(x - 24, -190, 14, 194, 'stone-hi') + rect(x - 32, -202, 64, 14, 'gable') + rect(x - 30, -14, 60, 18, 'gable') + '<circle class="scene__glow" cx="' + x + '" cy="-218" r="40" fill="url(#' + g.glow + ')"/>' + circle(x, -216, 13, 'bulb');
      const leaf = (x, dir) => { let s = ''; for (let i = 0; i < 5; i++) s += rect(x + dir * (6 + i * 12) - 2, -132 + i * 3, 4, 136 - i * 3, 'line'); return s + line('M' + x + '-124l' + dir * 60 + ' 12M' + x + '-40h' + dir * 60, 'line', 4); };
      return path('M-70 4L-34-92H34L70 4z', 'path') + at(0, -52, rect(-64, -58, 128, 52, 'wall') + path('M-74-58L0-92L74-58z', 'roof') + windows(r, -54, -48, 110, 34, 12, 26, 10, 8, 0.8)) +
        leaf(-130, 1) + leaf(130, -1) + pillar(-154) + pillar(154) + path('M-154-232C-90-300 90-300 154-232V-206C90-268-90-268-154-206z', 'gable') + line('M-140-222C-84-276 84-276 140-222', 'lit', 3, 'stroke-dasharray="1 14"') +
        rect(-250, -72, 72, 76, 'side') + rect(178, -72, 72, 76, 'side') + rect(-254, -80, 80, 9, 'roof') + rect(174, -80, 80, 9, 'roof') +
        person(-58, 1.6, { top: 'top-a', bag: 'left' }) + person(-14, 1.55, { top: 'top-c', hair: 'scarf', scarf: 'top-b', skin: 'skin-b', bag: 'right', flip: true }) + person(64, 1.6, { top: 'top-d', hair: 'long', pose: 'wave', flip: true });
    },
    observatory(r) {
      return rect(-150, -96, 300, 100, 'wall') + rect(-158, -104, 316, 10, 'roof') + windows(r, -132, -78, 264, 60, 20, 22, 12, 12, 0.55) + rect(-84, -152, 168, 50, 'side') + rect(-92, -160, 184, 10, 'stone') +
        path('M-86-160C-86-272 86-272 86-160z', 'gable') + path('M-86-160C-86-256-22-250-8-244-50-232-56-196-56-160z', 'stone') + path('M10-160L30-240C46-234 58-222 66-208L52-160z', 'inside') +
        '<g transform="rotate(-58 44 -190)">' + rect(30, -202, 108, 24, 'stone-hi', 'rx="3"') + rect(132, -208, 14, 36, 'bell', 'rx="3"') + '</g>' + windows(r, -70, -142, 144, 28, 14, 26, 12, 8, 0.7) +
        person(-176, 1.5, { top: 'top-b', bag: 'left', pose: 'wave' }) + person(180, 1.5, { top: 'top-a', hair: 'long', flip: true });
    },
    hall(r, g) {
      return rect(-190, -122, 380, 126, 'wall') + rect(-198, -130, 396, 9, 'roof') + windows(r, -176, -106, 84, 90, 16, 26, 12, 14, 0.55) + windows(r, 96, -106, 84, 90, 16, 26, 12, 14, 0.55) +
        rect(-46, -218, 92, 60, 'side') + columns(-42, 84, 4, -214, 52) + rect(-54, -226, 108, 10, 'stone') + path('M-50-226C-50-290 50-290 50-226z', 'gable') + path('M-50-226C-50-280-14-276 0-274-26-262-28-240-28-226z', 'stone') + rect(-1.5, -326, 3, 54, 'line') + '<g class="scene__flag">' + path('M2-326c14-8 22 8 38 0v22c-16 8-24-8-38 0z', 'note-a') + '</g>' +
        path('M-96-128L0-168L96-128z', 'gable') + rect(-96, -130, 192, 10, 'stone') + '<rect class="scene__hall" x="-84" y="-120" width="168" height="114" fill="url(#' + g.inside + ')"/>' + columns(-88, 176, 5, -120, 114) + steps(-92, 184) + crowd(r, [-120, 116, 140], 1.15);
    },
    lab(r) {
      return rect(-150, -206, 190, 210, 'wall') + rect(-156, -214, 202, 9, 'roof') + windows(r, -138, -192, 168, 184, 24, 34, 8, 12, 0.6) + rect(40, -140, 130, 144, 'side') + rect(36, -148, 140, 9, 'stone') + windows(r, 52, -128, 110, 120, 48, 30, 10, 10, 0.75) +
        rect(-120, -240, 40, 28, 'side') + line('M-40-212v-44M-40-256m-20-14c4 22 36 22 40 0', 'stone-hi', 4) + rect(76, -176, 60, 28, 'glass') + line('M96-176v28M116-176v28', 'stone', 2) + crowd(r, [-176, -40, -14, 190], 1.35);
    }
  };

  /** How big the students walking past are, to match the people at each place. */
  const WALK_NEAR = { library: 1.05, hall: 1.15, bell: 1.3, lab: 1.35, crane: 1.5, observatory: 1.5, gate: 1.6 };
  const WALK_FAR = 1.2; // elsewhere people stand up close, so walkers pass behind them

  /* ---- Composition ---- */

  /**
   * o.w      drawing width in units; a smaller number makes everything bigger
   * o.c      centre of the focal point
   * o.clear  share of the width kept low on the left, where the text sits
   */
  function campus(kind, o) {
    const focus = FOCUS[kind] ? kind : 'library';
    const r = random((o.seed || 1) + hash(focus));
    life = random((o.seed || 1) * 31 + hash(focus) + 5);
    const w = o.w || 1500;
    const c = o.c || w - 330;
    const clear = (o.clear == null ? 0.42 : o.clear) * w;
    const rise = (x) => Math.max(0.16, Math.min(1, (x - clear) / 220 + 0.16)); // buildings grow to the right of the text
    const id = 'sc' + (++count);
    const g = { glow: id + 'g', inside: id + 'i' };
    let far = '', near = '', green = '';

    for (let x = -10; x < w;) {
      const bw = 34 + r() * 60, h = (60 + r() * 130) * rise(x);
      far += rect(x, -h, bw, h, 'far') + (r() < 0.3 && h > 80 ? rect(x + bw / 2 - 1, -h - 22, 2, 22, 'far') : '');
      if (h > 60) for (let i = 0; i < 4; i++) far += rect(x + 6 + r() * (bw - 12), -h + 8 + r() * (h - 20), 3, 3, 'far-lit', 'opacity=".5"');
      x += bw + r() * 8;
    }
    [[-640, 190, 104], [-460, 150, 132], [-318, 96, 172], [222, 116, 156], [352, 170, 118], [540, 150, 140], [-840, 150, 130]].forEach((b) => {
      const x = c + b[0];
      if (x + b[1] > 0 && x < w && rise(x) > 0.7) near += block(r, x, b[1], b[2], 0.4);
    });
    const gap = focus === 'gate' ? 260 : 210;
    for (let x = 20; x < w; x += 70 + r() * 110) {
      const kind_ = r(), k = r(), tone = r() < 0.5 ? 'leaf-a' : 'leaf-b';
      if (x > c - gap && x < c + gap) continue;
      green += rise(x) < 0.6 ? bush(x, 0.7 + k * 0.5) : kind_ < 0.28 ? palm(x, 0.9 + k * 0.35) : tree(x, 0.65 + k * 0.4, tone);
    }
    const lamps = [-540, -290, 262, 460].filter((d) => c + d > 40 && c + d < w - 20).map((d) => lamp(c + d, g.glow)).join('');

    const near_ = WALK_NEAR[focus];
    const passing = walkers(life, clear && Math.max(clear, w * 0.42), w, near_ || WALK_FAR, !!near_);

    return '<svg class="scene__art" viewBox="0 0 ' + w + ' ' + H + '" preserveAspectRatio="xMaxYMax slice" focusable="false"><defs>' +
      '<radialGradient id="' + g.glow + '"><stop stop-color="#ffc65c" stop-opacity=".55"/><stop offset="1" stop-color="#ffc65c" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + g.inside + '" x2="0" y2="1"><stop stop-color="var(--sc-in-a)"/><stop offset="1" stop-color="var(--sc-in-b)"/></linearGradient></defs>' +
      at(0, G, far + near + rect(0, 0, w, H - G, 'ground') + rect(0, 0, w, 2, 'edge') + path('M' + (c - 40) + ' 4h80l110 ' + (H - G) + 'h-300z', 'path') + green + lamps + (near_ ? '' : passing) + at(c, 0, FOCUS[focus](r, g)) + (near_ ? passing : '')) + '</svg>';
  }

  const BIRD = '<svg viewBox="0 0 24 12"><path d="M1 8Q7 1 12 7Q17 1 23 8" fill="none" stroke="var(--sc-print)" stroke-width="1.8" stroke-linecap="round"/></svg>';

  /** Move the hands of every clock in view, then again as the next second begins. Rests when none is in view or the tab is hidden. */
  let timer = 0, last = 0;
  function tick() {
    clearTimeout(timer);
    const clocks = document.hidden ? [] : document.querySelectorAll('.scene:not(.is-still) .scene__clock');
    if (!clocks.length) return;
    const now = new Date();
    const turn = handAngles(now);
    const steady = now - last > 0 && now - last < 1500; // after a rest the hands jump to the right time instead of spinning there
    last = +now;
    clocks.forEach((el) => {
      el.classList.toggle('is-ticking', steady);
      el.querySelectorAll('[data-hand]').forEach((hand) => { hand.style.transform = 'rotate(' + turn[hand.dataset.hand] + 'deg)'; });
    });
    timer = setTimeout(tick, 1005 - now.getMilliseconds());
  }
  document.addEventListener('visibilitychange', tick);

  /** Scenes scrolled out of view hold still, to save the device's battery. */
  const seen = 'IntersectionObserver' in window && new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('is-still', !e.isIntersecting));
    last = 0;
    tick();
  });
  function watch() {
    if (seen) document.querySelectorAll('.scene:not([data-watched])').forEach((el) => { el.dataset.watched = ''; seen.observe(el); });
    else tick();
  }

  /** The whole backdrop: sky, sun or moon, clouds or stars, then the drawing. */
  CC.ui.scene = function (kind, o) {
    o = o || {};
    const r = random((o.seed || 1) * 97 + hash(kind));
    requestAnimationFrame(watch);
    let stars = '';
    for (let i = 0; i < 26; i++) stars += '<i style="left:' + n(r() * 100) + '%;top:' + n(r() * 58) + '%;--d:' + n(r() * 5) + 's;--s:' + n(1 + r() * 1.6) + 'px"></i>';
    return '<div class="scene' + (o.className ? ' ' + o.className : '') + '" aria-hidden="true"><div class="scene__stars">' + stars + '</div><div class="scene__orb"></div>' +
      '<div class="scene__clouds"><i></i><i></i><i></i></div><div class="scene__birds">' + BIRD + BIRD + BIRD + '</div>' + campus(kind, o) + '</div>';
  };

  /** Shared with the project pictures (pictures.js), so both are drawn by the same hand. */
  CC.ui.sceneParts = { person: person };

  /** The same record always gets the same scene, on every page it appears. */
  const FOR_RECORDS = ['library', 'lab', 'lawn', 'observatory', 'bell', 'table'];
  CC.ui.sceneFor = function (id, o) {
    const h = hash(id);
    return CC.ui.scene(FOR_RECORDS[h % FOR_RECORDS.length], Object.assign({ seed: h % 997, clear: 0.5 }, o));
  };
})(window.CC = window.CC || {});
