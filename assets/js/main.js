/* ==========================================================================
   VOLTAIX MEDIA — main.js
   1. Nav state + scroll progress      5. Reveal on scroll
   2. Mobile menu                      6. Count-up stats
   3. Hero word rotator                7. Scrollspy
   4. Wireframe globe (canvas)         8. Contact form
   ========================================================================== */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- 1. NAV STATE + SCROLL PROGRESS ---------- */
  var nav = $('#nav');
  var progress = $('#progress');

  function onScroll() {
    var y = window.pageYOffset;
    if (nav) nav.classList.toggle('is-stuck', y > 24);
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    }
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { onScroll(); ticking = false; });
  }, { passive: true });
  onScroll();

  /* ---------- 2. MOBILE MENU ---------- */
  var burger = $('#burger');
  var menu = $('#menu');

  function setMenu(open) {
    if (!burger || !menu) return;
    burger.classList.toggle('is-open', open);
    menu.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.classList.toggle('is-locked', open);
  }
  if (burger) {
    burger.addEventListener('click', function () {
      setMenu(!menu.classList.contains('is-open'));
    });
  }
  $$('#menu a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });

  /* ---------- 3. HERO WORD ROTATOR ---------- */
  var rotator = $('#rotator');
  if (rotator && !reduced) {
    // Keep these short — a longer token wraps the headline to a second row and
    // makes the whole block jump on every rotation.
    var words = ['software', 'commerce', 'games', 'design', 'apps'];
    var i = 0;
    setInterval(function () {
      var current = rotator.querySelector('.rotator__word');
      if (!current) return;
      current.classList.add('is-out');
      window.setTimeout(function () {
        i = (i + 1) % words.length;
        var next = document.createElement('span');
        next.className = 'rotator__word';
        next.textContent = words[i];
        rotator.replaceChildren(next);
      }, 340);
    }, 2900);
  }

  /* ---------- 4. WIREFRAME GLOBE ---------- */
  function createGlobe(canvas, opts) {
    if (!canvas || !canvas.getContext) return null;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;

    opts = opts || {};
    var showFrames = opts.frames !== false;
    var showNodes  = opts.nodes !== false;
    var baseAlpha  = opts.alpha || 1;
    var speed      = opts.speed || 0.0022;
    var fill       = opts.fill || 0.9;    // globe size relative to min(w,h)
    var offsetX    = opts.offsetX || 0;
    var offsetY    = opts.offsetY || 0;

    var W = 0, H = 0, R = 0, cx = 0, cy = 0, dpr = 1;
    var TILT = -0.34;            // fixed x-axis tilt
    var angle = 0;
    var raf = null, running = false;

    /* -- geometry helpers -- */
    function sph(lat, lon) {
      var la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
      return [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)];
    }
    function rotY(p, a) {
      var c = Math.cos(a), s = Math.sin(a);
      return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
    }
    function rotX(p, a) {
      var c = Math.cos(a), s = Math.sin(a);
      return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
    }
    function project(p) {
      var k = 1.9 / (1.9 - p[2] * 0.55);          // gentle perspective
      return [cx + p[0] * R * k, cy - p[1] * R * k, p[2], k];
    }
    function xform(p) { return rotX(rotY(p, angle), TILT); }

    /* -- build static geometry once (unit sphere) -- */
    var latRings = [], lonRings = [];
    var lat, lon, ring;

    for (lat = -60; lat <= 60; lat += 20) {
      ring = [];
      for (lon = 0; lon <= 360; lon += 6) ring.push(sph(lat, lon));
      latRings.push(ring);
    }
    for (lon = 0; lon < 180; lon += 22.5) {
      ring = [];
      for (lat = -90; lat <= 90; lat += 4) ring.push(sph(lat, lon));
      lonRings.push(ring);
    }

    // 8 markers — one per company in the group
    var NODES = [
      sph(48, 11), sph(25, -80), sph(35, 139), sph(-23, -46),
      sph(51, -0.1), sph(1, 103), sph(-33, 151), sph(37, -122)
    ];
    var LINKS = [[0, 1], [0, 4], [2, 5], [1, 3], [4, 5], [5, 6], [1, 7]];

    // volt frames — squares in 3D, echoing the reference bracket motif
    function frame(size, rx, ry, rz) {
      var pts = [[-size, -size, 0], [size, -size, 0], [size, size, 0], [-size, size, 0]];
      return pts.map(function (p) {
        var q = p.slice();
        var c, s, t;
        c = Math.cos(rz); s = Math.sin(rz);
        t = q[0] * c - q[1] * s; q[1] = q[0] * s + q[1] * c; q[0] = t;
        c = Math.cos(rx); s = Math.sin(rx);
        t = q[1] * c - q[2] * s; q[2] = q[1] * s + q[2] * c; q[1] = t;
        c = Math.cos(ry); s = Math.sin(ry);
        t = q[0] * c + q[2] * s; q[2] = -q[0] * s + q[2] * c; q[0] = t;
        return q;
      });
    }
    // Sized so the rotated corners (size * √2, plus perspective) stay inside the
    // canvas — larger squares read as random crossing lines rather than brackets.
    var FRAMES = [
      { pts: frame(0.78, 0.30, 0.0, 0.0), spin: 0.55 },
      { pts: frame(0.68, -0.18, 0.85, 0.28), spin: -0.35 }
    ];

    /* -- sizing -- */
    function resize() {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = rect.width; H = rect.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(W, H) * 0.5 * fill;
      cx = W * (0.5 + offsetX);
      cy = H * (0.5 + offsetY);
    }

    /* -- drawing -- */
    function strokeRing(pts, width, colorFn) {
      var prev = null;
      ctx.lineWidth = width;
      for (var n = 0; n < pts.length; n++) {
        var p = xform(pts[n]);
        var pr = project(p);
        if (prev) {
          var depth = (p[2] + prev.z) * 0.5;             // -1 (back) .. 1 (front)
          var a = colorFn(depth);
          if (a > 0.004) {
            ctx.strokeStyle = 'rgba(242,240,234,' + a.toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(pr[0], pr[1]);
            ctx.stroke();
          }
        }
        prev = { x: pr[0], y: pr[1], z: p[2] };
      }
    }

    function draw(t) {
      if (!W || !H) return;
      ctx.clearRect(0, 0, W, H);

      // atmospheric core
      var glow = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.35);
      glow.addColorStop(0, 'rgba(255,61,20,' + (0.13 * baseAlpha).toFixed(3) + ')');
      glow.addColorStop(0.55, 'rgba(255,61,20,' + (0.03 * baseAlpha).toFixed(3) + ')');
      glow.addColorStop(1, 'rgba(255,61,20,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // sphere body — subtle darkening so lines read as a solid volume
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.002, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(8,9,11,0.55)';
      ctx.fill();

      var depthAlpha = function (d) {
        return (d > 0 ? 0.09 + d * 0.30 : 0.055 + (1 + d) * 0.045) * baseAlpha;
      };

      latRings.forEach(function (r) { strokeRing(r, 1, depthAlpha); });
      lonRings.forEach(function (r) { strokeRing(r, 1, depthAlpha); });

      // equator, slightly brighter
      strokeRing(latRings[3] || latRings[0], 1, function (d) {
        return (d > 0 ? 0.16 + d * 0.34 : 0.07) * baseAlpha;
      });

      // rim
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(242,240,234,' + (0.16 * baseAlpha).toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.stroke();

      /* volt frames */
      if (showFrames) {
        FRAMES.forEach(function (f, fi) {
          var pts = f.pts.map(function (p) { return rotX(rotY(p, angle * f.spin), TILT); });
          var proj = pts.map(project);
          var avgZ = (pts[0][2] + pts[1][2] + pts[2][2] + pts[3][2]) / 4;
          var a = (0.30 + avgZ * 0.20) * baseAlpha;
          ctx.strokeStyle = 'rgba(255,61,20,' + Math.max(0.06, a).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(proj[0][0], proj[0][1]);
          for (var n = 1; n < 4; n++) ctx.lineTo(proj[n][0], proj[n][1]);
          ctx.closePath();
          ctx.stroke();

          // corner ticks — technical detail
          ctx.fillStyle = 'rgba(255,61,20,' + Math.max(0.1, a + 0.2).toFixed(3) + ')';
          proj.forEach(function (p, pi) {
            if ((pi + fi) % 2 === 0) ctx.fillRect(p[0] - 2, p[1] - 2, 4, 4);
          });
        });
      }

      /* node links + markers */
      if (showNodes) {
        LINKS.forEach(function (l) {
          var a3 = xform(NODES[l[0]]);
          var b3 = xform(NODES[l[1]]);
          if (a3[2] < -0.2 && b3[2] < -0.2) return;
          var steps = 16;
          ctx.beginPath();
          for (var s = 0; s <= steps; s++) {
            var u = s / steps;
            var m = [
              a3[0] + (b3[0] - a3[0]) * u,
              a3[1] + (b3[1] - a3[1]) * u,
              a3[2] + (b3[2] - a3[2]) * u
            ];
            var len = Math.sqrt(m[0] * m[0] + m[1] * m[1] + m[2] * m[2]) || 1;
            var lift = 1 + 0.13 * Math.sin(u * Math.PI);
            m = [m[0] / len * lift, m[1] / len * lift, m[2] / len * lift];
            var pr = project(m);
            if (s === 0) ctx.moveTo(pr[0], pr[1]); else ctx.lineTo(pr[0], pr[1]);
          }
          var za = Math.max(a3[2], b3[2]);
          ctx.strokeStyle = 'rgba(255,61,20,' + (Math.max(0.05, 0.16 + za * 0.22) * baseAlpha).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.stroke();
        });

        NODES.forEach(function (nd, ni) {
          var p = xform(nd);
          if (p[2] < -0.05) return;
          var pr = project(p);
          var a = (0.35 + p[2] * 0.6) * baseAlpha;
          ctx.beginPath();
          ctx.arc(pr[0], pr[1], 2.2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,61,20,' + a.toFixed(3) + ')';
          ctx.fill();

          // slow pulse ring
          var ph = ((t / 1000) * 0.5 + ni * 0.31) % 1;
          if (p[2] > 0.15) {
            ctx.beginPath();
            ctx.arc(pr[0], pr[1], 2.2 + ph * 16, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255,61,20,' + ((1 - ph) * 0.22 * baseAlpha).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        });
      }
    }

    var last = 0;
    function loop(t) {
      if (!running) return;
      var dt = last ? t - last : 16;
      last = t;
      angle += speed * (dt / 16);
      draw(t);
      raf = window.requestAnimationFrame(loop);
    }

    function start() {
      if (running || reduced) return;
      running = true;
      last = 0;
      raf = window.requestAnimationFrame(loop);
    }
    function stop() {
      running = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = null;
    }

    function remeasure() {
      var before = W + 'x' + H;
      resize();
      if (before !== W + 'x' + H || !running) draw(performance.now());
    }

    resize();
    draw(0);

    // The canvas is laid out by CSS (grid + aspect-ratio), so its box can settle
    // after this script runs. Watch the element itself rather than only the window.
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () { remeasure(); }).observe(canvas);
    } else {
      var rt;
      window.addEventListener('resize', function () {
        window.clearTimeout(rt);
        rt = window.setTimeout(remeasure, 150);
      });
    }
    window.addEventListener('load', remeasure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);

    // only animate while on screen
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { en.isIntersecting ? start() : stop(); });
      }, { threshold: 0.01 }).observe(canvas);
    } else {
      start();
    }
    document.addEventListener('visibilitychange', function () {
      document.hidden ? stop() : start();
    });

    return { start: start, stop: stop };
  }

  createGlobe($('#globe'), {});
  createGlobe($('#panel'), {
    frames: false,
    alpha: 0.75,
    speed: 0.0013,
    fill: 1.5,
    offsetX: -0.28,
    offsetY: 0.3
  });

  /* ---------- 5. REVEAL ON SCROLL ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduced) {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          revealObs.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { revealObs.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- 6. COUNT-UP STATS ---------- */
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    var dur = parseFloat(el.getAttribute('data-dur')) || 1500;
    var pad = parseInt(el.getAttribute('data-pad'), 10) || 0;
    var sep = el.getAttribute('data-sep');             // "1" -> 20303 renders "20,303"

    function render(v) {
      var s = String(Math.round(v));
      while (s.length < pad) s = '0' + s;              // 7 -> "07"
      if (sep) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      el.textContent = s;
    }
    if (reduced) { render(target); return; }

    var t0 = null;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 4);              // easeOutQuart
      render(target * eased);
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  var counters = $$('.count');
  if ('IntersectionObserver' in window) {
    var countObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          countUp(en.target);
          countObs.unobserve(en.target);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { countObs.observe(el); });
  } else {
    counters.forEach(countUp);
  }

  /* ---------- 7. SCROLLSPY ---------- */
  var spyLinks = $$('.nav__links a');
  var spyTargets = spyLinks
    .map(function (a) {
      var id = a.getAttribute('href');
      return id && id.charAt(0) === '#' ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  if ('IntersectionObserver' in window && spyTargets.length) {
    var spyObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        spyLinks.forEach(function (a) {
          a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    spyTargets.forEach(function (s) { spyObs.observe(s); });
  }

  /* ---------- 8. CONTACT FORM ---------- */
  var form = $('#contact-form');
  var status = $('#form-status');

  // textarea grows with content
  var ta = $('#message');
  if (ta) {
    ta.addEventListener('input', function () {
      ta.style.height = 'auto';
      ta.style.height = ta.scrollHeight + 'px';
    });
  }

  function setError(field, msg) {
    var wrap = field.closest('.field');
    if (!wrap) return;
    var slot = wrap.querySelector('.field__err');
    wrap.classList.toggle('has-error', !!msg);
    if (slot) slot.textContent = msg || '';
    if (msg) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  function validate() {
    var ok = true;
    var name = $('#name'), email = $('#email'), message = $('#message');
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    if (!name.value.trim()) { setError(name, 'Required'); ok = false; } else setError(name, '');
    if (!email.value.trim()) { setError(email, 'Required'); ok = false; }
    else if (!emailRe.test(email.value.trim())) { setError(email, 'Invalid email'); ok = false; }
    else setError(email, '');
    if (!message.value.trim()) { setError(message, 'Required'); ok = false; }
    else if (message.value.trim().length < 10) { setError(message, 'Too short'); ok = false; }
    else setError(message, '');

    return ok;
  }

  if (form) {
    // clear an error as soon as the user starts fixing it
    $$('#contact-form input, #contact-form textarea').forEach(function (el) {
      el.addEventListener('input', function () {
        var wrap = el.closest('.field');
        if (wrap && wrap.classList.contains('has-error')) setError(el, '');
      });
    });

    form.addEventListener('submit', function (e) {
      var valid = validate();

      if (!valid) {
        e.preventDefault();
        if (status) {
          status.textContent = 'Please check the highlighted fields.';
          status.classList.add('is-shown');
          status.classList.remove('is-ok');
        }
        var firstBad = form.querySelector('.has-error input, .has-error textarea');
        if (firstBad) firstBad.focus();
        return;
      }

      // If an action is set (Formspree, Netlify, your own endpoint), let it post normally.
      if (form.getAttribute('action')) return;

      // No backend wired yet — confirm locally.
      e.preventDefault();
      var btn = form.querySelector('.form__submit');
      var label = btn ? btn.querySelector('span') : null;
      if (label) label.textContent = 'Sending';
      if (btn) btn.disabled = true;

      window.setTimeout(function () {
        if (status) {
          status.textContent = 'Thank you — your message has been received.';
          status.classList.add('is-shown', 'is-ok');
        }
        form.reset();
        if (ta) ta.style.height = 'auto';
        if (label) label.textContent = 'Send message';
        if (btn) btn.disabled = false;
      }, 900);
    });
  }

  /* ---------- FOOTER YEAR ---------- */
  var year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
