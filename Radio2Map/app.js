/* Radio2Map interactive layer (progressive enhancement only: all content visible without JS). */
(function () {
  var d = document;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Topbar scroll state, progress bar, active nav, back-to-top */
  var bar = d.getElementById('topbar');
  var prog = d.getElementById('progress');
  var totop = d.getElementById('totop');
  var navLinks = [].slice.call(d.querySelectorAll('.topnav a[href^="#"]'));
  var sections = navLinks.map(function (a) { return d.querySelector(a.getAttribute('href')); });
  var ticking = false;

  function onScroll() {
    var y = window.scrollY;
    var h = d.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.classList.toggle('scrolled', y > 8);
    if (prog) prog.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    if (totop) totop.classList.toggle('show', y > 800);
    var cur = -1;
    sections.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < 140) cur = i; });
    navLinks.forEach(function (a, i) { a.classList.toggle('active', i === cur); });
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* 2D Interactive Curtain Compare */
  var stage = d.getElementById('curtain-stage');
  var range = d.getElementById('curtain-range');
  var imgL = d.getElementById('curtain-img-left');
  var imgR = d.getElementById('curtain-img-right');
  var lblL = d.getElementById('curtain-lbl-left');
  var lblR = d.getElementById('curtain-lbl-right');
  var layerBtns = [].slice.call(d.querySelectorAll('[data-curtain-layer]'));

  var LAYERS = {
    height: {
      left: 'static/scene/compare_height_true.png',
      right: 'static/scene/compare_height_ours.png',
      lblL: 'True City (3D Heights)',
      lblR: 'Radio2Map Sample (k = 2)'
    },
    power: {
      left: 'static/scene/compare_power_true.png',
      right: 'static/scene/compare_power_ours.png',
      lblL: 'True City (Ray-Traced Power)',
      lblR: 'Radio2Map Re-Simulated Power'
    }
  };

  function setSplit(pct) {
    var v = Math.max(4, Math.min(96, Number(pct) || 50));
    if (stage) stage.style.setProperty('--split', v + '%');
    if (range) range.value = String(v);
  }
  if (range) {
    range.addEventListener('input', function () { setSplit(range.value); });
    setSplit(range.value);
  }
  layerBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var cfg = LAYERS[btn.getAttribute('data-curtain-layer')];
      if (!cfg) return;
      layerBtns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      if (imgL) imgL.src = cfg.left;
      if (imgR) imgR.src = cfg.right;
      if (lblL) lblL.textContent = cfg.lblL;
      if (lblR) lblR.textContent = cfg.lblR;
    });
  });

  /* Leaderboard column-group filter */
  var rtab = d.getElementById('main-leaderboard');
  var viewBtns = [].slice.call(d.querySelectorAll('[data-table-view]'));
  viewBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var view = btn.getAttribute('data-table-view');
      viewBtns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      if (rtab) rtab.setAttribute('data-view', view);
    });
  });

  /* Segmented Tabs (Tables & Gallery) */
  [].slice.call(d.querySelectorAll('[role="tablist"]')).forEach(function (list) {
    var tabs = [].slice.call(list.querySelectorAll('[role="tab"]'));
    function activate(tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        var panel = d.getElementById(t.getAttribute('aria-controls'));
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        if (panel) panel.hidden = !on;
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { activate(t); });
      t.addEventListener('keydown', function (e) {
        var dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (dir) { var next = tabs[(i + dir + tabs.length) % tabs.length]; activate(next); next.focus(); }
      });
    });
  });

  /* Lightbox */
  var lb = d.getElementById('lb');
  var lbImg = d.getElementById('lb-img');
  var lbCap = d.getElementById('lb-cap');
  if (lb && typeof lb.showModal === 'function') {
    var closeBtn = lb.querySelector('.lb-close');
    function openLb(img) {
      var fig = img.closest('figure');
      var cap = fig ? fig.querySelector('figcaption') : null;
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt || '';
      lbCap.textContent = cap ? cap.textContent : '';
      lb.showModal();
    }
    [].slice.call(d.querySelectorAll('figure.plate img')).forEach(function (img) {
      img.addEventListener('click', function () { openLb(img); });
    });
    [].slice.call(d.querySelectorAll('figure.plate .zoom-btn')).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var img = btn.closest('figure').querySelector('img');
        if (img) openLb(img);
      });
    });
    if (closeBtn) closeBtn.addEventListener('click', function () { lb.close(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
  }

  /* BibTeX Copy */
  [].slice.call(d.querySelectorAll('[data-copy]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = d.getElementById(btn.getAttribute('data-copy'));
      if (!target) return;
      var text = target.textContent;
      function done() {
        btn.textContent = 'Copied \u2713';
        btn.classList.add('copied');
        setTimeout(function () { btn.textContent = 'Copy BibTeX'; btn.classList.remove('copied'); }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {});
      } else {
        var ta = d.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        d.body.appendChild(ta); ta.select();
        try { d.execCommand('copy'); done(); } catch (_) {}
        d.body.removeChild(ta);
      }
    });
  });

  /* Hero 3D Paris Scene (Three.js, graceful fallback to poster.jpg) */
  var host = d.getElementById('scene');
  var modeBtns = [].slice.call(d.querySelectorAll('[data-scene-mode]'));
  var resetBtn = d.getElementById('scene-reset');
  var badge = d.getElementById('scene-badge');
  var wide = window.matchMedia && matchMedia('(min-width: 900px)').matches;
  function hasWebGL() {
    try { var c = d.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (_) { return false; }
  }
  if (host && wide && !reduce && hasWebGL()) {
    import('./static/scene.js')
      .then(function (mod) {
        return mod.mount(host, function (api) {
          modeBtns.forEach(function (btn) {
            btn.addEventListener('click', function () {
              var mode = btn.getAttribute('data-scene-mode');
              modeBtns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
              api.setMode(mode);
              if (badge) {
                badge.textContent = mode === 'ours' ? 'Radio2Map Sample (k = 2) \u00b7 Paris' : 'True 3D City \u00b7 Paris (Figure 1)';
                badge.classList.toggle('is-ours', mode === 'ours');
              }
            });
          });
          if (resetBtn) resetBtn.addEventListener('click', function () { api.resetCamera(); });
        });
      })
      .then(function () { host.classList.add('live'); })
      .catch(function () {});
  }
})();
