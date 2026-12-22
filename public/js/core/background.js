/**
 * Animated page background: a drifting, twinkling starfield on a canvas,
 * two slowly rotating orbit rings and soft glows (CSS, see layout.css).
 * Sits fixed behind everything, never takes pointer events, re-tints when
 * the theme changes, pauses when the tab is hidden and draws one still
 * frame when the person prefers reduced motion.
 */
(function (CC) {
  'use strict';

  function mount() {
    if (document.querySelector('.bg-scene')) return;
    const scene = document.createElement('div');
    scene.className = 'bg-scene';
    scene.setAttribute('aria-hidden', 'true');
    scene.innerHTML = '<div class="bg-scene__glow bg-scene__glow--a"></div><div class="bg-scene__glow bg-scene__glow--b"></div>' +
      '<div class="bg-scene__orbit bg-scene__orbit--a"><span></span></div><div class="bg-scene__orbit bg-scene__orbit--b"><span></span></div>' +
      '<canvas class="bg-scene__stars"></canvas>';
    document.body.prepend(scene);

    const canvas = scene.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const still = CC.utils.reducedMotion();
    let stars = [], w = 0, h = 0, dpr = 1, rgb = '167,243,208', raf = 0, last = 0;

    function readColour() { rgb = getComputedStyle(document.documentElement).getPropertyValue('--star').trim() || rgb; }

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(160, (w * h) / 9000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: Math.random() * 1.3 + 0.3,
        a: Math.random() * 0.6 + 0.2,
        tw: Math.random() * Math.PI * 2, ts: 0.6 + Math.random() * 1.6,
        vx: (Math.random() - 0.5) * 0.06, vy: -(Math.random() * 0.12 + 0.02)
      }));
    }

    function draw(t) {
      const dt = last ? Math.min(t - last, 64) : 16; last = t;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        if (!still) {
          s.x += s.vx * dt * 0.06; s.y += s.vy * dt * 0.06;
          if (s.y < -4) { s.y = h + 4; s.x = Math.random() * w; }
          if (s.x < -4) s.x = w + 4; else if (s.x > w + 4) s.x = -4;
        }
        const tw = still ? 1 : 0.55 + 0.45 * Math.sin(s.tw + t / 1000 * s.ts);
        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + rgb + ',' + (s.a * tw).toFixed(3) + ')';
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!still) raf = requestAnimationFrame(draw);
    }

    function start() { cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(draw); }

    readColour(); size(); start();
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { size(); if (still) draw(0); }, 150); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else if (!still) start(); });
    document.addEventListener('cc:themechange', () => { readColour(); if (still) draw(0); });
  }

  CC.background = { mount };
})(window.CC = window.CC || {});
