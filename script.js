/* Tervona Design — Ornament & Bewegung */
(function () {
  'use strict';

  var doc = document.documentElement;
  doc.classList.add('js');

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CREAM = '#f3ecdc', GOLD = '#c9a24a', GOLD_L = '#e6cc85';
  var SVGNS = 'http://www.w3.org/2000/svg';

  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Header & Navigation ---------- */
  var head = document.querySelector('.site-head');
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('nav');

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('open', !open);
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('open');
      }
    });
  }

  /* ---------- Staggered reveals ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Scroll state ---------- */
  var scrollY = window.pageYOffset || 0;
  var dirty = true;

  function onScroll() {
    scrollY = window.pageYOffset || 0;
    if (head) head.classList.toggle('scrolled', scrollY > 30);
    dirty = true;
    kick();
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Hoffmann lattice (hero canvas) ---------- */
  var canvas = document.getElementById('lattice');
  var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  var hero = canvas ? canvas.parentElement : null;
  var cells = [], W = 0, H = 0, CELL = 28, cols = 0, rows = 0, dpr = 1, start = 0;
  var heroVisible = true;

  function build() {
    if (!ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    CELL = W < 600 ? 20 : (W < 1100 ? 24 : 28);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    cols = Math.ceil(W / CELL); rows = Math.ceil(H / CELL);
    var ox = (W - cols * CELL) / 2, oy = (H - rows * CELL) / 2;
    cells = [];
    var perim = 2 * (cols + rows);
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var d = Math.min(x, y, cols - 1 - x, rows - 1 - y);
        // position along the perimeter, for a clockwise assembling sweep
        var p;
        if (y === d) p = x;
        else if (x === cols - 1 - d) p = cols + y;
        else if (y === rows - 1 - d) p = cols + rows + (cols - x);
        else p = 2 * cols + rows + (rows - y);
        var lattice = (x % 8 === 0 || y % 8 === 0);
        cells.push({
          x: ox + x * CELL, y: oy + y * CELL, gx: x, gy: y, d: d,
          lat: lattice,
          delay: d * 140 + (p / perim) * 1300 + Math.random() * 120,
          v: 0
        });
      }
    }
    start = performance.now();
    if (reduced) start -= 100000;
    dirty = true;
  }

  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  function drawLattice(now) {
    var t = now - start;
    var heroH = H || 1;
    var prog = Math.max(0, Math.min(1, scrollY / heroH));
    var band = 3 + prog * 7;                       // band grows with scroll
    var phase = Math.floor(scrollY / 70);           // gold accents wander
    var busy = false;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // subtle drift of the whole ornament
    var drift = (reduced ? 0 : Math.sin(t / 5200) * 2) + prog * CELL * 0.5;
    ctx.translate(0, drift);

    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      var inBand = c.d < band;
      var target = 0;
      if (t >= c.delay) {
        if (inBand) target = 1;
        else if (c.lat) target = 0.35;
      }
      if (reduced) c.v = target;
      else {
        var dv = target - c.v;
        if (Math.abs(dv) > 0.002) { c.v += dv * 0.09; busy = true; } else c.v = target;
      }
      if (t < c.delay + 400) busy = true;
      if (c.v <= 0.01) continue;

      var k = easeOut(Math.min(1, c.v));
      var parity = (c.gx + c.gy) & 1;
      var cx = c.x + CELL / 2, cy = c.y + CELL / 2;

      if (inBand || c.v > 0.4) {
        var bandFade = c.d < band ? 1 : 0.6;
        if (parity === 0) {
          var s = CELL * 0.84 * k;
          ctx.globalAlpha = (0.55 + 0.45 * (1 - c.d / 12)) * bandFade;
          ctx.fillStyle = ((c.gx + c.gy + phase) % 7 === 0) ? GOLD_L : CREAM;
          ctx.fillRect(cx - s / 2, cy - s / 2, s, s);
        } else if ((c.gx * 3 + c.gy + phase) % 5 === 0) {
          var g = CELL * 0.38 * k;
          ctx.globalAlpha = 0.9 * bandFade;
          ctx.fillStyle = GOLD;
          ctx.fillRect(cx - g / 2, cy - g / 2, g, g);
        }
      } else if (c.lat) {
        var o = CELL * 0.62 * k;
        ctx.globalAlpha = 0.55 * k;
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 0.6;
        ctx.strokeRect(cx - o / 2 + 0.5, cy - o / 2 + 0.5, o - 1, o - 1);
        if (c.gx % 8 === 0 && c.gy % 8 === 0) {
          ctx.fillStyle = GOLD;
          ctx.globalAlpha = 0.8 * k;
          var m = CELL * 0.22;
          ctx.fillRect(cx - m / 2, cy - m / 2, m, m);
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return busy;
  }

  /* ---------- Side ribbon: grows with page scroll ---------- */
  var ribbon = document.getElementById('ribbon');
  var rctx = ribbon && ribbon.getContext ? ribbon.getContext('2d') : null;
  var RW = 20, RH = 0, RS = 10, rRows = 0, rFill = 0;

  function buildRibbon() {
    if (!rctx) return;
    RH = window.innerHeight;
    ribbon.width = RW * dpr; ribbon.height = RH * dpr;
    rRows = Math.floor(RH / RS);
  }

  function drawRibbon() {
    if (!rctx || !ribbon.offsetWidth) return false;
    var max = Math.max(1, doc.scrollHeight - window.innerHeight);
    var target = Math.min(1, scrollY / max);
    var busy = false;
    if (reduced) rFill = target;
    else {
      var dv = target - rFill;
      if (Math.abs(dv) > 0.0005) { rFill += dv * 0.12; busy = true; } else rFill = target;
    }
    rctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rctx.clearRect(0, 0, RW, RH);
    var total = rRows * 2;
    var n = rFill * total;
    for (var i = 0; i < total; i++) {
      var r = Math.floor(i / 2), col = i % 2;
      var x = col * RS, y = r * RS;
      var on = (r + col) % 2 === 0;
      // faint guide squares
      rctx.globalAlpha = 0.18;
      rctx.strokeStyle = GOLD; rctx.lineWidth = 0.5;
      rctx.strokeRect(x + 0.75, y + 0.75, RS - 1.5, RS - 1.5);
      var a = Math.max(0, Math.min(1, n - i));
      if (a > 0) {
        var s = (RS - 2) * a;
        rctx.globalAlpha = on ? 0.95 : 0.55;
        rctx.fillStyle = on ? GOLD : CREAM;
        rctx.fillRect(x + RS / 2 - s / 2, y + RS / 2 - s / 2, s, s);
      }
    }
    rctx.globalAlpha = 1;
    return busy;
  }

  /* ---------- Animation loop (runs only while needed) ---------- */
  var running = false;
  function frame(now) {
    var busy = false;
    if (ctx && heroVisible) busy = drawLattice(now) || busy;
    busy = drawRibbon() || busy;
    // gentle continuous breathing of the lattice while the hero is in view
    if (!reduced && heroVisible && ctx) busy = true;
    if (busy || dirty) { dirty = false; requestAnimationFrame(frame); }
    else running = false;
  }
  function kick() {
    if (!running) { running = true; requestAnimationFrame(frame); }
  }

  if (ctx && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      heroVisible = en[0].isIntersecting;
      if (heroVisible) kick();
    }).observe(hero);
  }

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      var keep = performance.now() - start;
      build(); buildRibbon();
      start = performance.now() - Math.max(keep, 4000);   // no re-assembly on resize
      kick();
    }, 150);
  });

  /* ---------- Secession ornament (rotating circles of squares) ---------- */
  function el(name, attrs, parent) {
    var n = document.createElementNS(SVGNS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  var sec = document.getElementById('secession');
  if (sec) {
    var defs = el('defs', {}, sec);
    var lg = el('linearGradient', { id: 'leafGold', x1: '0', y1: '0', x2: '1', y2: '1' }, defs);
    [['0', '#8f6f2b'], ['.3', '#e6cc85'], ['.5', '#c9a24a'], ['.72', '#f1dc9c'], ['1', '#8f6f2b']].forEach(function (s) {
      el('stop', { offset: s[0], 'stop-color': s[1] }, lg);
    });
    var rg = el('radialGradient', { id: 'coreGlow', cx: '0', cy: '0', r: '1' }, defs);
    rg.setAttribute('gradientUnits', 'userSpaceOnUse');
    rg.setAttribute('r', '120');
    el('stop', { offset: '0', 'stop-color': '#c9a24a', 'stop-opacity': '.35' }, rg);
    el('stop', { offset: '1', 'stop-color': '#c9a24a', 'stop-opacity': '0' }, rg);

    el('circle', { cx: 0, cy: 0, r: 120, fill: 'url(#coreGlow)' }, sec);

    var rings = [
      { r: 222, n: 60, s: 6, dur: 240, rev: false, style: 'fill', circle: 231 },
      { r: 196, n: 40, s: 11, dur: 200, rev: true, style: 'checker', circle: 208 },
      { r: 162, n: 32, s: 9, dur: 170, rev: false, style: 'outline', circle: 175 },
      { r: 128, n: 24, s: 12, dur: 140, rev: true, style: 'checker', circle: 143 },
      { r: 92, n: 16, s: 10, dur: 110, rev: false, style: 'fill', circle: 106 },
      { r: 60, n: 12, s: 8, dur: 90, rev: true, style: 'outline', circle: 74 }
    ];

    rings.forEach(function (R) {
      el('circle', { cx: 0, cy: 0, r: R.circle, fill: 'none', stroke: 'url(#leafGold)', 'stroke-width': 0.7, opacity: 0.7 }, sec);
      var g = el('g', { 'class': 'ring' + (R.rev ? ' rev' : '') }, sec);
      g.style.setProperty('--dur', R.dur + 's');
      for (var i = 0; i < R.n; i++) {
        var a = (360 / R.n) * i;
        var t = 'rotate(' + a + ') translate(' + R.r + ' 0)';
        var h = R.s / 2;
        if (R.style === 'fill') {
          el('rect', { x: -h, y: -h, width: R.s, height: R.s, fill: 'url(#leafGold)', transform: t }, g);
        } else if (R.style === 'outline') {
          el('rect', { x: -h, y: -h, width: R.s, height: R.s, fill: 'none', stroke: 'url(#leafGold)', 'stroke-width': 0.9, transform: t + ' rotate(45)' }, g);
        } else {
          var q = R.s / 2;
          var sg = el('g', { transform: t }, g);
          el('rect', { x: -h, y: -h, width: R.s, height: R.s, fill: 'none', stroke: 'url(#leafGold)', 'stroke-width': 0.6 }, sg);
          el('rect', { x: -h, y: -h, width: q, height: q, fill: i % 2 ? '#f3ecdc' : 'url(#leafGold)' }, sg);
          el('rect', { x: 0, y: 0, width: q, height: q, fill: i % 2 ? '#f3ecdc' : 'url(#leafGold)' }, sg);
        }
      }
    });

    // core: square within circle, checkered 4×4 heart
    var core = el('g', { 'class': 'core' }, sec);
    el('circle', { cx: 0, cy: 0, r: 46, fill: '#0e0d0b', stroke: 'url(#leafGold)', 'stroke-width': 1.2 }, core);
    el('rect', { x: -32, y: -32, width: 64, height: 64, fill: 'none', stroke: 'url(#leafGold)', 'stroke-width': 0.8, transform: 'rotate(45)' }, core);
    el('rect', { x: -24, y: -24, width: 48, height: 48, fill: '#0e0d0b', stroke: 'url(#leafGold)', 'stroke-width': 0.8 }, core);
    for (var yy = 0; yy < 4; yy++) {
      for (var xx = 0; xx < 4; xx++) {
        if ((xx + yy) % 2 === 0) el('rect', { x: -20 + xx * 10, y: -20 + yy * 10, width: 10, height: 10, fill: 'url(#leafGold)' }, core);
      }
    }
    // four cardinal jewels
    [0, 90, 180, 270].forEach(function (a) {
      el('rect', { x: -5, y: -5, width: 10, height: 10, fill: '#f3ecdc', transform: 'rotate(' + a + ') translate(0 -240) rotate(45)' }, sec);
    });
  }

  /* ---------- Atelier plate: square grid that settles into place ---------- */
  var plate = document.getElementById('plateGrid');
  if (plate) {
    var size = 22, offX = 40, offY = 40, cnt = 10, rowsP = 12;
    var rects = [];
    for (var py = 0; py < rowsP; py++) {
      for (var px = 0; px < cnt; px++) {
        var edge = px === 0 || py === 0 || px === cnt - 1 || py === rowsP - 1;
        var inner = px >= 3 && px <= 6 && py >= 3 && py <= 8;
        var fill;
        if (edge) fill = (px + py) % 2 ? 'none' : '#c9a24a';
        else if (inner) fill = (px + py) % 2 ? '#f3ecdc' : 'none';
        else fill = 'none';
        var r = el('rect', {
          x: offX + px * size + 2, y: offY + py * size + 2, width: size - 4, height: size - 4,
          fill: fill, stroke: fill === 'none' ? 'rgba(201,162,74,.35)' : 'none', 'stroke-width': 0.6
        }, plate);
        if (!reduced) {
          r.style.opacity = '0';
          r.style.transform = 'scale(.2) rotate(45deg)';
          r.style.transitionDelay = ((px + py) * 45) + 'ms';
        }
        rects.push(r);
      }
    }
    if (!reduced && 'IntersectionObserver' in window) {
      var pio = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) {
          rects.forEach(function (r) { r.style.opacity = '1'; r.style.transform = 'none'; });
          pio.disconnect();
        }
      }, { threshold: 0.3 });
      pio.observe(plate.ownerSVGElement);
    } else {
      rects.forEach(function (r) { r.style.opacity = '1'; r.style.transform = 'none'; });
    }
  }

  /* ---------- Go ---------- */
  build();
  buildRibbon();
  onScroll();
  kick();
})();
