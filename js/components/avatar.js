/**
 * Avatar + generated artwork.
 *
 * Students without a photo get a monogram on one of a fixed set of palette
 * pairs, chosen deterministically from their id. Portfolio items and banners
 * without an image get a generated composition drawn from the palette and
 * keyed to their category — so fallbacks look designed, not broken.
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

  const MOTIFS = {
    web(r) { let o = ''; for (let i = 0; i < 3; i++) { const x = 40 + i * 34 + r() * 10, y = 34 + i * 22; o += '<g transform="translate(' + x + ' ' + y + ')"><rect width="150" height="96" rx="4" fill="#122139" stroke="' + (i === 2 ? '#f5a524' : '#4a6590') + '"/><line x1="0" y1="16" x2="150" y2="16" stroke="#314c74"/><circle cx="9" cy="8" r="2.5" fill="#f5a524"/><rect x="12" y="30" width="' + (50 + r() * 60) + '" height="6" rx="3" fill="#314c74"/><rect x="12" y="44" width="' + (40 + r() * 50) + '" height="6" rx="3" fill="#233b5e"/></g>'; } return o; },
    ai(r) { const pts = []; for (let i = 0; i < 9; i++) pts.push([30 + r() * 260, 25 + r() * 150]); let o = ''; pts.forEach((p, i) => pts.slice(i + 1).forEach((q) => { if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 120) o += '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="#314c74"/>'; })); pts.forEach((p, i) => { o += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i % 3 === 0 ? 7 : 4) + '" fill="' + (i % 3 === 0 ? '#f5a524' : '#a9b6ca') + '"/>'; }); return o; },
    data(r) { let o = '<line x1="30" y1="170" x2="290" y2="170" stroke="#4a6590"/>'; for (let i = 0; i < 9; i++) { const h = 20 + r() * 120; o += '<rect x="' + (40 + i * 27) + '" y="' + (170 - h) + '" width="16" height="' + h + '" fill="' + (i === 6 ? '#f5a524' : '#233b5e') + '" stroke="#314c74"/>'; } return o; },
    app(r) { let o = ''; for (let i = 0; i < 3; i++) { const x = 70 + i * 62, y = 30 + (i % 2) * 18; o += '<rect x="' + x + '" y="' + y + '" width="56" height="112" rx="9" fill="#122139" stroke="' + (i === 1 ? '#f5a524' : '#4a6590') + '" stroke-width="1.5"/><rect x="' + (x + 8) + '" y="' + (y + 16) + '" width="40" height="24" rx="2" fill="#233b5e"/><rect x="' + (x + 8) + '" y="' + (y + 48) + '" width="' + (20 + r() * 20) + '" height="4" rx="2" fill="#4a6590"/>'; } return o; },
    uiux(r) { return '<rect x="60" y="40" width="130" height="90" fill="none" stroke="#4a6590" stroke-dasharray="4 4"/><rect x="110" y="70" width="140" height="90" fill="#172943" stroke="#a9b6ca"/><circle cx="' + (130 + r() * 30) + '" cy="100" r="14" fill="#f5a524"/><path d="M220 150 l18 8 -8 3 -3 8z" fill="#f7f2e8"/>'; },
    research(r) { let o = ''; const cx = 160, cy = 100; for (let i = 1; i <= 4; i++) o += '<circle cx="' + cx + '" cy="' + cy + '" r="' + i * 22 + '" fill="none" stroke="#314c74"/>'; for (let i = 0; i < 5; i++) { const a = r() * Math.PI * 2, rr = 22 * (1 + Math.floor(r() * 4)); o += '<circle cx="' + (cx + Math.cos(a) * rr) + '" cy="' + (cy + Math.sin(a) * rr) + '" r="' + (i === 0 ? 7 : 4) + '" fill="' + (i === 0 ? '#f5a524' : '#a9b6ca') + '"/>'; } return o + '<circle cx="160" cy="100" r="5" fill="#f7f2e8"/>'; },
    graphic(r) { return '<circle cx="' + (110 + r() * 30) + '" cy="95" r="58" fill="#f5a524"/><rect x="150" y="60" width="100" height="100" fill="#233b5e" style="mix-blend-mode:screen"/><path d="M60 170 Q160 ' + (60 + r() * 40) + ' 280 170" fill="none" stroke="#f7f2e8" stroke-width="3"/>'; },
    business(r) { let d = 'M30 160'; let y = 160; for (let i = 1; i <= 8; i++) { y -= 6 + r() * 16; d += ' L' + (30 + i * 32) + ' ' + y; } return '<path d="' + d + '" fill="none" stroke="#f5a524" stroke-width="3"/><path d="' + d + ' L286 175 L30 175 Z" fill="rgba(245,165,36,0.1)"/>'; }
  };

  /**
   * The motifs are written with fixed hex colours for readability. Before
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

  /** 16:10 thumbnail SVG markup for a portfolio item or project. */
  function thumb(seed, category, title) {
    const r = rng(seed);
    const motif = (MOTIFS[category] || MOTIFS.web)(r);
    return themeable('<svg class="art-svg" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + U.esc((title || 'Project') + ' illustration') + '">' +
      '<rect width="320" height="200" fill="#0e1a2e"/>' +
      '<g stroke="#172943">' + Array.from({ length: 9 }, (_, i) => '<line x1="' + i * 40 + '" y1="0" x2="' + i * 40 + '" y2="200"/>').join('') + Array.from({ length: 6 }, (_, i) => '<line x1="0" y1="' + i * 40 + '" x2="320" y2="' + i * 40 + '"/>').join('') + '</g>' +
      motif + '</svg>');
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
