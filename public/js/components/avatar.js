/**
 * Avatar + generated artwork.
 *
 * Students without a photo get a monogram on one of a fixed set of palette
 * pairs, chosen deterministically from their id. Projects and portfolio items
 * without an image get a cover illustration in their category's colour.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  CC.ui = CC.ui || {};

  const PAIRS = [
    ['var(--base-700)', 'var(--fg-50)'],
    ['var(--teal-400)', 'var(--teal-ink)'],
    ['var(--base-600)', 'var(--teal-200)'],
    ['var(--amber-500)', '#1f1400'],
    ['var(--fg-100)', 'var(--base-900)'],
    ['var(--color-accent-soft)', 'var(--color-accent-text)']
  ];

  function colours(seed) { return PAIRS[U.hash(seed) % PAIRS.length]; }
  function styleFor(seed) { const c = colours(seed); return '--avatar-bg:' + c[0] + ';--avatar-fg:' + c[1]; }

  /** <span class="avatar"> with photo or monogram. size: xs|sm|md|lg|xl */
  function avatar(person, size, opts) {
    const o = opts || {};
    if (!person) return '<span class="avatar avatar--' + (size || 'sm') + '" aria-hidden="true">?</span>';
    const inner = person.avatar
      ? '<img src="' + U.esc(person.avatar) + '" alt="" loading="lazy" onerror="this.remove()">'
      : U.esc(U.initials(person.name));
    const status = o.status ? '<span class="avatar__status" style="background:' + (person.availability === 'available' ? 'var(--color-success)' : person.availability === 'limited' ? 'var(--color-accent)' : 'var(--muted-400)') + '"></span>' : '';
    const label = o.decorative === false ? ' role="img" aria-label="' + U.esc(person.name) + '"' : ' aria-hidden="true"';
    return '<span class="avatar avatar--' + (size || 'sm') + (o.square ? ' avatar--square' : '') + '" style="' + styleFor(person.id) + '"' + label + '>' + inner + status + '</span>';
  }

  /* ---- Generated artwork ------------------------------------------------- */
  function rng(seed) { let s = U.hash(seed) || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  /* One bold illustration per category on a 320x200 canvas. Only the middle
     140px is safe: card covers crop the top and bottom. Classes: c-deep,
     c-tint and c-paper are filled by components.css from the category colour. */
  const MOTIFS = {
    web(r) {
      if (r() * 10 % 1 < 0.5) { // code editor
        let o = '<g transform="rotate(' + (-6 + r() * 4) + ' 160 100)"><rect class="c-tint" x="96" y="38" width="180" height="150" rx="12"/><rect class="c-deep" x="66" y="52" width="190" height="150" rx="12"/><circle class="c-tint" cx="82" cy="66" r="3.5"/><circle class="c-tint" cx="94" cy="66" r="3.5"/><circle class="c-tint" cx="106" cy="66" r="3.5"/>';
        [0, 14, 28, 28, 14].forEach((x, i) => { const a = 26 + r() * 40, b = 24 + r() * 40, y = 84 + i * 17; o += '<rect class="' + (i % 2 ? 'c-fill' : 'c-paper') + '" x="' + (84 + x) + '" y="' + y + '" width="' + a + '" height="8" rx="4"/><rect class="' + (i % 2 ? 'c-paper' : 'c-tint') + '" x="' + (92 + x + a) + '" y="' + y + '" width="' + b + '" height="8" rx="4"/>'; });
        return o + '</g>';
      }
      const w = 60 + r() * 50; return '<g transform="rotate(' + (-7 + r() * 5) + ' 160 100)"><rect class="c-deep" x="92" y="40" width="190" height="150" rx="12"/><rect class="c-paper" x="72" y="54" width="190" height="150" rx="12"/><path class="c-tint" d="M72 78V66a12 12 0 0 1 12-12h166a12 12 0 0 1 12 12v12z"/><circle class="c-deep" cx="87" cy="66" r="3.5"/><circle class="c-deep" cx="99" cy="66" r="3.5"/><circle class="c-deep" cx="111" cy="66" r="3.5"/><rect class="c-deep" x="88" y="92" width="' + w + '" height="11" rx="5.5"/><rect class="c-tint" x="88" y="111" width="' + (w - 18) + '" height="8" rx="4"/><rect class="c-fill" x="88" y="130" width="42" height="17" rx="8.5"/><rect class="c-fill" x="196" y="92" width="50" height="55" rx="8"/></g>';
    },
    ai(r) { const p = [[70, 62 + r() * 20], [74, 136 - r() * 16], [160, 48 + r() * 12], [160, 100], [160, 152 - r() * 12], [250, 76 + r() * 12], [250, 130 - r() * 8]]; let o = ''; [[0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 5], [2, 6], [3, 5], [3, 6], [4, 5], [4, 6]].forEach((l) => { o += '<path class="c-line" d="M' + p[l[0]] + 'L' + p[l[1]] + '"/>'; }); const hot = 2 + Math.floor(r() * 3); p.forEach((c, i) => { o += '<circle class="' + (i === hot ? 'c-paper' : i < 2 ? 'c-tint' : 'c-deep') + '" cx="' + c[0] + '" cy="' + c[1] + '" r="' + (i === hot ? 21 : 15) + '"/>'; }); return o + '<circle class="c-fill" cx="' + p[hot][0] + '" cy="' + p[hot][1] + '" r="9"/>'; },
    data(r) { let o = ''; const hot = 2 + Math.floor(r() * 4); let line = ''; for (let i = 0; i < 6; i++) { const h = 38 + i * 9 + r() * 34, x = 58 + i * 36; o += '<rect class="' + (i === hot ? 'c-paper' : i % 2 ? 'c-tint' : 'c-deep') + '" x="' + x + '" y="' + (176 - h) + '" width="26" height="60%" rx="7"/>'; line += (i ? 'L' : 'M') + (x + 13) + ' ' + (158 - h); } return o + '<path class="c-line c-line--paper" d="' + line + '"/>'; },
    app(r) { const t = 6 + r() * 8; const phone = (x, y, a, back) => '<g transform="rotate(' + a + ' ' + (x + 42) + ' ' + (y + 80) + ')"><rect class="' + (back ? 'c-deep' : 'c-paper') + '" x="' + x + '" y="' + y + '" width="84" height="164" rx="15"/>' + (back ? '<rect class="c-fill" x="' + (x + 8) + '" y="' + (y + 18) + '" width="68" height="146" rx="8"/>' : '<rect class="c-deep" x="' + (x + 31) + '" y="' + (y + 8) + '" width="22" height="5" rx="2.5"/><rect class="c-tint" x="' + (x + 10) + '" y="' + (y + 22) + '" width="64" height="44" rx="8"/><circle class="c-fill" cx="' + (x + 24) + '" cy="' + (y + 84) + '" r="8"/><rect class="c-deep" x="' + (x + 38) + '" y="' + (y + 80) + '" width="' + (22 + r() * 14) + '" height="8" rx="4"/><circle class="c-tint" cx="' + (x + 24) + '" cy="' + (y + 108) + '" r="8"/><rect class="c-tint" x="' + (x + 38) + '" y="' + (y + 104) + '" width="' + (18 + r() * 16) + '" height="8" rx="4"/>') + '</g>'; return phone(168, 46, t, true) + phone(94, 38, -t, false); },
    uiux(r) { const y = 60 + r() * 22; return '<rect class="c-deep" x="66" y="56" width="104" height="104" rx="12"/><circle class="c-tint" cx="206" cy="104" r="50"/><path class="c-line c-line--paper" d="M62 146C104 ' + y + ' 176 ' + (190 - y / 3) + ' 262 62"/><path class="c-line c-line--thin" d="M62 146L98 74M262 62L214 138"/><rect class="c-paper" x="54" y="138" width="16" height="16" rx="3"/><rect class="c-paper" x="254" y="54" width="16" height="16" rx="3"/><circle class="c-paper" cx="98" cy="74" r="6"/><circle class="c-paper" cx="214" cy="138" r="6"/>'; },
    research(r) { const l = 112 + r() * 18; return '<circle class="c-deep" cx="160" cy="112" r="72"/><path class="c-paper" d="M143 40h34v46l37 66a13 13 0 0 1-11 20h-86a13 13 0 0 1-11-20l37-66z"/><path class="c-fill" d="M' + (143 - (l - 86) * 0.56 + 6) + ' ' + l + 'h' + (34 + (l - 86) * 1.12 - 12) + 'L205 153a7 7 0 0 1-6 11h-78a7 7 0 0 1-6-11z"/><rect class="c-tint" x="135" y="34" width="50" height="12" rx="6"/><circle class="c-paper" cx="148" cy="' + (l + 20) + '" r="6"/><circle class="c-paper" cx="172" cy="' + (l + 30) + '" r="4"/><circle class="c-tint" cx="' + (212 + r() * 16) + '" cy="58" r="10"/><circle class="c-tint" cx="238" cy="84" r="5"/><circle class="c-tint" cx="' + (84 + r() * 14) + '" cy="70" r="7"/>'; },
    graphic(r) { const T = [(x, y) => '<circle class="c-paper" cx="' + (x + 35) + '" cy="' + (y + 35) + '" r="35"/>', (x, y) => '<path class="c-deep" d="M' + x + ' ' + y + 'h70v70a70 70 0 0 1-70-70z"/>', (x, y) => '<path class="c-tint" d="M' + x + ' ' + (y + 70) + 'L' + (x + 70) + ' ' + y + 'v70z"/>', (x, y) => '<rect class="c-deep" x="' + x + '" y="' + y + '" width="70" height="70"/><circle class="c-tint" cx="' + (x + 35) + '" cy="' + (y + 35) + '" r="18"/>', (x, y) => '<path class="c-paper" d="M' + x + ' ' + (y + 70) + 'a70 70 0 0 1 70-70v70z"/>']; const s = Math.floor(r() * 5); let o = ''; for (let i = 0; i < 8; i++) o += T[(s + i * 2 + (i > 3 ? 1 : 0)) % 5](20 + (i % 4) * 70, 30 + Math.floor(i / 4) * 70); return o; },
    business(r) { let o = ''; const h = [34, 58, 84, 112].map((v) => v + r() * 10); h.forEach((v, i) => { o += '<rect class="' + (i % 2 ? 'c-tint' : 'c-deep') + '" x="' + (56 + i * 50) + '" y="' + (182 - v) + '" width="50" height="' + (v + 30) + '"/>'; }); return o + '<path class="c-line c-line--paper" d="M62 118L128 88L166 98L240 46"/><path class="c-paper" d="M258 34l-7 30-22-24z"/>'; }
  };

  /**
   * The banner is written with fixed hex colours for readability. Before
   * output, each fill/stroke hex becomes a class (f-xxxxxx / s-xxxxxx) that
   * components.css maps to theme variables, so artwork follows light/dark.
   */
  function themeable(svg) {
    return svg.replace(/<(\w+)([^>]*?)(\/?)>/g, (m, tag, attrs, close) => {
      const cls = [];
      const rest = attrs.replace(/\s(fill|stroke)="#([0-9a-fA-F]{6})"/g, (x, k, h) => { cls.push(k[0] + '-' + h.toLowerCase()); return ''; });
      return cls.length ? '<' + tag + rest + ' class="' + cls.join(' ') + '"' + close + '>' : m;
    });
  }

  /** Cover illustration for a project or portfolio item, in its category's colour. */
  function thumb(seed, category, title) {
    const cat = Object.prototype.hasOwnProperty.call(MOTIFS, category) ? category : 'web';
    const r = rng(seed); for (let i = 0; i < 4; i++) r(); // ids that differ by one digit start out alike
    const flip = r() < 0.5 ? ' transform="matrix(-1 0 0 1 320 0)"' : '';
    return '<svg class="art-svg art-cover" data-cat="' + cat + '" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" ' + (title ? 'role="img" aria-label="' + U.esc(title + ' illustration') + '"' : 'aria-hidden="true"') + '>' +
      '<rect class="c-fill" width="320" height="200"/><g' + flip + '>' + MOTIFS[cat](r) + '</g></svg>';
  }

  /** Wide banner for profile headers: a contour field with the student's interests. */
  function banner(seed) {
    const r = rng(seed); let paths = '';
    for (let i = 0; i < 14; i++) {
      const y = 10 + i * 15; let d = 'M0 ' + y;
      for (let x = 0; x <= 1200; x += 100) d += ' Q' + (x + 50) + ' ' + (y + (r() - 0.5) * 40) + ' ' + (x + 100) + ' ' + y;
      paths += '<path d="' + d + '" fill="none" stroke="' + (i === 7 ? '#f5a524' : '#1c3150') + '" stroke-width="' + (i === 7 ? 1.5 : 1) + '"/>';
    }
    return themeable('<svg class="art-svg" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1200" height="200" fill="#0a1322"/>' + paths + '</svg>');
  }

  CC.ui.avatar = avatar;
  CC.ui.avatarStyle = styleFor;
  CC.ui.art = { thumb: thumb, banner: banner };
})(window.CC = window.CC || {});
