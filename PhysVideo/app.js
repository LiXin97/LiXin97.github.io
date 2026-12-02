/* PhysVideo interactive engine — Pure-Black Cinema Theme.
   Handles original v5 Hero live reel videos, synced 6-law stage,
   compact 40-case explorer + synced modal, native table column spotlight,
   qualitative figure tabs, lightbox & BibTeX copy.
   Zero opacity:0 content hiding; zero headline number animation. */
(function () {
  var d = document;
  var cases = [];
  var byId = {};

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var fancy = !reduce && !saveData && window.matchMedia &&
    window.matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine)').matches;

  var CURTAIN_CASES = [
    {
      id: 'c20',
      tag: 'Collision → Projectile · Fig. 1',
      title: 'Table collision & off-edge fall',
      note: 'Slide across the table as the incoming basketball transfers momentum and knocks the resting ball off the edge—impact timing, table geometry, and trajectories stay pixel-locked to the Blender whitebox.',
      specs: [['Speed Ratio', '0.925', 'target'], ['Ours Measured', '0.919', 'verified'], ['Table Height', '0.94 m', 'rigid'], ['Incoming Speed', '0.831', 'm/s']],
      prompt: 'Table collision on an outdoor basketball court on a sunny day: table height 0.94 m, incoming bright orange basketball (0.40 m across) at 0.831 m/s, struck bright orange basketball (0.41 m across) at rest; struck ball’s speed divided by the incoming speed = 0.925; the struck ball then slides off the edge and falls.'
    },
    {
      id: 'c05',
      tag: 'Pendulum · Fig. 1',
      title: 'Workshop rigid-rod pendulum',
      note: 'Compare the Blender whitebox workbench and swinging beach ball against PhysVideo’s sunlit OSB workshop—rod angle, arc sweep, and 1.82 s period stay locked across every frame.',
      specs: [['Period', '1.82 s', 'target'], ['Release Angle', '24°', 'vertical'], ['Bob Diameter', '0.36 m', 'rigid rod'], ['Gravity', '9.81', 'm/s² Earth']],
      prompt: 'Make a pendulum in a woodworking workshop with the lights on on Earth: a blue-and-white beach ball with a diameter of 0.36 m on a rigid rod, released at 24° from vertical, period 1.82 s. Frame the shot so that the ball is large in the picture and the whole motion stays in view.'
    },
    {
      id: 'c13',
      tag: 'Collision · Two-Body Impact',
      title: 'Outdoor court elastic impact',
      note: 'Drag the curtain across both basketballs during impact on the sunlit court—post-collision velocity transfer and floor contact remain tightly locked to the whitebox trajectory.',
      specs: [['Speed Ratio', '0.801', 'post / pre'], ['Incoming Speed', '1.04', 'm/s'], ['Balls Ø', '0.45 / 0.47', 'meters'], ['Surface', 'Smooth', 'court floor']],
      prompt: 'Collision on a smooth floor on an outdoor basketball court on a sunny day: incoming bright orange basketball (0.45 m across) at 1.04 m/s, struck bright orange basketball (0.47 m across) at rest. Struck ball’s speed after impact divided by the incoming speed = 0.801.'
    },
    {
      id: 'c29',
      tag: 'Projectile · Custom Gravity',
      title: 'Parabolic arc in low gravity',
      note: 'Follow the white volleyball launching across the park under reduced gravity (4.96 m/s²)—apex height, horizontal range, and landing frame stay faithful to the Blender simulation.',
      specs: [['Flight Time', '1.92 s', 'sand land'], ['Height / Range', '0.593', 'parabola'], ['Gravity', '4.96', 'm/s²'], ['Ball Ø', '0.41 m', 'volleyball']],
      prompt: 'Show a white volleyball (0.41 m in diameter) flying in an arc on the stone paving of a sunny park where gravity is 4.96 m/s². It leaves the ground and comes down in sand after 1.92 s; the ratio of its maximum height to its range should be 0.593.'
    },
    {
      id: 'c33',
      tag: 'Free Fall · Custom Acceleration',
      title: 'Constant-acceleration drop',
      note: 'Inspect the red rubber ball falling 4.14 m at 6.29 m/s²—drag across the court horizon and hoop to compare the whitebox proxy and photoreal tennis court frame by frame.',
      specs: [['Acceleration', '6.29', 'm/s²'], ['Drop Height', '4.14 m', 'from rest'], ['Ball Ø', '0.48 m', 'rubber'], ['Alignment', '81 / 81', 'frames']],
      prompt: 'Drop a red rubber ball (0.48 m in diameter) from a height of 4.14 m on an outdoor tennis court in bright daylight; while falling it should accelerate at 6.29 m/s². Frame the shot so that the ball is large in the picture and the whole motion stays in view.'
    },
    {
      id: 'c35',
      tag: 'Bounce · Multi-Rebound',
      title: 'Damped basketball rebounds',
      note: 'Scrub to each peak and floor impact across three consecutive rebounds—every apex height ratio (0.543) and 1.07 s bounce interval tracks the Blender whitebox directly.',
      specs: [['Rebound Ratio', '0.543', 'per bounce'], ['Impact Δt', '1.07 s', '1st to 2nd'], ['Drop Height', '2.60 m', 'from rest'], ['Rebounds', '≥ 3', 'Earth g']],
      prompt: 'On an outdoor basketball court on a sunny day on Earth, release a bright orange basketball (0.48 m across) from rest 2.60 m above the court surface. The time from the first to the second impact should be 1.07 s, and every bounce should rise to 0.543 of the height of the one before. Show at least three rebounds.'
    }
  ];

  var HERO_CASES = [
    { id: 'c05', specs: [['Period', '1.82 s'], ['Angle', '24°'], ['Bob Ø', '0.36 m']] },
    { id: 'c20', specs: [['Speed Ratio', '0.925'], ['Ours Meas.', '0.919'], ['Table', '0.94 m']] },
    { id: 'c13', specs: [['Speed Ratio', '0.801'], ['Incoming', '1.04 m/s'], ['Balls Ø', '0.45 / 0.47 m']] },
    { id: 'c25', specs: [['Flight', '1.90 s'], ['Height / Range', '0.243'], ['Gravity', '6.06 m/s²']] },
    { id: 'c30', specs: [['Accel.', '12.0 m/s²'], ['Height', '6.53 m'], ['Ball Ø', '0.47 m']] },
    { id: 'c35', specs: [['Rebound', '0.543'], ['Bounce Δt', '1.07 s'], ['Drop', '2.60 m']] }
  ];

  /* Original v5 Hero Reel: stills show immediately; on desktop, live videos fade in smoothly */
  var reel = d.getElementById('reel');
  var reelVs = [];
  function startReel() {
    if (!fancy || !reel) return;
    [].slice.call(reel.querySelectorAll('.rtile[data-v]')).forEach(function (tile) {
      var v = d.createElement('video');
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.preload = 'auto';
      v.addEventListener('playing', function () { v.classList.add('on'); }, { once: true });
      v.src = 'static/videos/' + tile.getAttribute('data-v') + '.mp4';
      tile.appendChild(v);
      reelVs.push(v);
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          reelVs.forEach(function (v) {
            if (e.isIntersecting && !d.hidden) {
              var p = v.play();
              if (p && p.catch) p.catch(function () {});
            } else {
              v.pause();
            }
          });
        });
      }, { threshold: 0.02 }).observe(reel);
    }
  }
  if (d.readyState === 'complete') setTimeout(startReel, 350);
  else window.addEventListener('load', function () { setTimeout(startReel, 350); });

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

  /* Synced Dual Video Controller */
  function createSyncPair(vA, vB, playBtn, replayBtn, fillEl, timeEl) {
    var playing = false;
    var raf = 0;

    function fmt(sec) {
      if (!isFinite(sec) || sec < 0) return '0.0s';
      return sec.toFixed(1) + 's';
    }
    function updateUi() {
      if (playBtn) {
        playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
        var lbl = playBtn.querySelector('span');
        if (lbl) lbl.textContent = playing ? 'Pause Both' : 'Play Both';
      }
    }
    function step() {
      var dur = Math.max(vA.duration || 0, vB.duration || 0);
      var cur = Math.max(vA.currentTime || 0, vB.currentTime || 0);
      if (fillEl && dur > 0) fillEl.style.transform = 'scaleX(' + Math.min(1, cur / dur) + ')';
      if (timeEl) timeEl.textContent = fmt(cur) + ' / ' + (dur > 0 ? fmt(dur) : '—');
      if (playing) {
        if (Math.abs((vA.currentTime || 0) - (vB.currentTime || 0)) > 0.25 && !vA.ended && !vB.ended) {
          var t = Math.min(vA.currentTime, vB.currentTime);
          vA.currentTime = t;
          vB.currentTime = t;
        }
        raf = requestAnimationFrame(step);
      } else {
        raf = 0;
      }
    }
    function play() {
      playing = true;
      updateUi();
      if (vA.ended && vB.ended) { vA.currentTime = 0; vB.currentTime = 0; }
      [vA, vB].forEach(function (v) {
        v.muted = true;
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      });
      if (!raf) raf = requestAnimationFrame(step);
    }
    function pause() {
      playing = false;
      updateUi();
      vA.pause();
      vB.pause();
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    function replay() { vA.currentTime = 0; vB.currentTime = 0; play(); }
    function load(id, autoPlay) {
      pause();
      vA.poster = 'static/videos/' + id + '_t2v.jpg';
      vB.poster = 'static/videos/' + id + '_ours.jpg';
      vA.src = 'static/videos/' + id + '_t2v.mp4';
      vB.src = 'static/videos/' + id + '_ours.mp4';
      vA.load();
      vB.load();
      if (fillEl) fillEl.style.transform = 'scaleX(0)';
      if (timeEl) timeEl.textContent = '0.0s / —';
      if (autoPlay) play();
    }
    [vA, vB].forEach(function (v) {
      v.addEventListener('ended', function () {
        if (playing && vA.ended && vB.ended) setTimeout(function () { if (playing) replay(); }, 650);
      });
    });
    if (playBtn) playBtn.addEventListener('click', function () { if (playing) pause(); else play(); });
    if (replayBtn) replayBtn.addEventListener('click', replay);
    updateUi();
    return { play: play, pause: pause, replay: replay, load: load };
  }

  /* 01 Interactive Whitebox Simulation ↔ PhysVideo Split-Curtain Video Slider */
  var cStage = d.getElementById('curtain-stage');
  var cRange = d.getElementById('curtain-range');
  var cSim = d.getElementById('curtain-vid-sim');
  var cOurs = d.getElementById('curtain-vid-ours');
  var cPlay = d.getElementById('curtain-play');
  var cReplay = d.getElementById('curtain-replay');
  var cScrub = d.getElementById('curtain-scrub');
  var cTime = d.getElementById('curtain-time');
  var cCaseBtns = [].slice.call(d.querySelectorAll('[data-curtain-case]'));
  var cPresetBtns = [].slice.call(d.querySelectorAll('[data-split-preset]'));
  var cTag = d.getElementById('curtain-case-tag');
  var cTitle = d.getElementById('curtain-case-title');
  var cNote = d.getElementById('curtain-case-note');
  var cSpecs = d.getElementById('curtain-case-specs');
  var cPrompt = d.getElementById('curtain-case-prompt');

  var curtainCtrl = null;
  if (cStage && cSim && cOurs) {
    var cPlaying = false;
    var cRaf = 0;
    var cScrubbing = false;
    var cLastSync = 0;
    var cInView = false;
    var cUserPaused = false;

    cSim.loop = false;
    cOurs.loop = false;

    function cFmt(sec) {
      if (!isFinite(sec) || sec < 0) return '0.0s';
      return sec.toFixed(1) + 's';
    }

    function setCurtainSplit(pct) {
      var v = Math.max(4, Math.min(96, Math.round(Number(pct) || 50)));
      cStage.style.setProperty('--split', v + '%');
      if (cRange && Number(cRange.value) !== v) cRange.value = String(v);
      cPresetBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', Number(b.getAttribute('data-split-preset')) === v ? 'true' : 'false');
      });
    }

    if (cRange) {
      cRange.addEventListener('input', function () { setCurtainSplit(cRange.value); });
      cRange.addEventListener('pointerdown', function (e) {
        cStage.classList.add('is-dragging');
        var rect = cStage.getBoundingClientRect();
        if (rect.width > 0) setCurtainSplit(((e.clientX - rect.left) / rect.width) * 100);
      });
      window.addEventListener('pointerup', function () { cStage.classList.remove('is-dragging'); });
      setCurtainSplit(cRange.value);
    }
    cPresetBtns.forEach(function (b) {
      b.addEventListener('click', function () { setCurtainSplit(b.getAttribute('data-split-preset')); });
    });

    function cUpdatePlayBtn() {
      if (!cPlay) return;
      cPlay.setAttribute('aria-pressed', cPlaying ? 'true' : 'false');
      var lbl = cPlay.querySelector('span');
      if (lbl) lbl.textContent = cPlaying ? 'Pause' : 'Play';
    }

    function cUpdateTimeline() {
      var dur = (cOurs.duration && isFinite(cOurs.duration)) ? cOurs.duration
        : ((cSim.duration && isFinite(cSim.duration)) ? cSim.duration : 5.062);
      var cur = cOurs.currentTime || 0;
      var frac = dur > 0 ? Math.max(0, Math.min(1, cur / dur)) : 0;
      if (cScrub && !cScrubbing) {
        cScrub.value = String(Math.round(frac * 1000));
        cScrub.style.setProperty('--prog', (frac * 100).toFixed(2) + '%');
      }
      if (cTime) cTime.textContent = cFmt(cur) + ' / ' + cFmt(dur);
    }

    function cStep(now) {
      cUpdateTimeline();
      if (cPlaying) {
        if (!cScrubbing && now - cLastSync > 120 && cSim.readyState >= 2 && cOurs.readyState >= 2) {
          var diff = Math.abs((cSim.currentTime || 0) - (cOurs.currentTime || 0));
          if (diff > 0.05 && !cSim.ended && !cOurs.ended) {
            cSim.currentTime = cOurs.currentTime;
            cLastSync = now;
          }
        }
        cRaf = requestAnimationFrame(cStep);
      } else {
        cRaf = 0;
      }
    }

    function cStartPlay() {
      cPlaying = true;
      cUpdatePlayBtn();
      if (cOurs.ended || cSim.ended) { cSim.currentTime = 0; cOurs.currentTime = 0; }
      else if (Math.abs((cSim.currentTime || 0) - (cOurs.currentTime || 0)) > 0.05) {
        cSim.currentTime = cOurs.currentTime || 0;
      }
      [cSim, cOurs].forEach(function (v) {
        v.muted = true;
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      });
      if (!cRaf) cRaf = requestAnimationFrame(cStep);
    }

    function cStopPlay() {
      cPlaying = false;
      cUpdatePlayBtn();
      cSim.pause();
      cOurs.pause();
      if (cRaf) { cancelAnimationFrame(cRaf); cRaf = 0; }
      cUpdateTimeline();
    }

    function cReplayBoth() {
      cUserPaused = false;
      cSim.currentTime = 0;
      cOurs.currentTime = 0;
      cStartPlay();
    }

    function cOnEnded() {
      if (!cPlaying) return;
      if (cOurs.ended || cSim.ended) {
        cSim.pause();
        cOurs.pause();
        cSim.currentTime = 0;
        cOurs.currentTime = 0;
        cStartPlay();
      }
    }
    cSim.addEventListener('ended', cOnEnded);
    cOurs.addEventListener('ended', cOnEnded);
    cOurs.addEventListener('loadedmetadata', cUpdateTimeline);

    if (cPlay) {
      cPlay.addEventListener('click', function () {
        if (cPlaying) { cUserPaused = true; cStopPlay(); }
        else { cUserPaused = false; cStartPlay(); }
      });
    }
    if (cReplay) cReplay.addEventListener('click', cReplayBoth);

    if (cScrub) {
      var cWasPlaying = false;
      cScrub.addEventListener('pointerdown', function () {
        cScrubbing = true;
        cWasPlaying = cPlaying;
        if (cPlaying) cStopPlay();
      });
      cScrub.addEventListener('input', function () {
        var dur = (cOurs.duration && isFinite(cOurs.duration)) ? cOurs.duration : 5.062;
        var frac = Number(cScrub.value) / 1000;
        var t = Math.max(0, Math.min(dur - 0.01, frac * dur));
        cScrub.style.setProperty('--prog', (frac * 100).toFixed(2) + '%');
        cSim.currentTime = t;
        cOurs.currentTime = t;
        if (cTime) cTime.textContent = cFmt(t) + ' / ' + cFmt(dur);
      });
      cScrub.addEventListener('change', function () {
        cScrubbing = false;
        if (cWasPlaying) cStartPlay();
      });
      window.addEventListener('pointerup', function () {
        if (cScrubbing) {
          cScrubbing = false;
          if (cWasPlaying) cStartPlay();
        }
      });
    }

    function selectCurtainCase(idx, autoPlay) {
      var cfg = CURTAIN_CASES[idx] || CURTAIN_CASES[0];
      cCaseBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', i === idx ? 'true' : 'false'); });
      if (cTag) cTag.textContent = cfg.tag;
      if (cTitle) cTitle.textContent = cfg.title;
      if (cNote) cNote.textContent = cfg.note;
      if (cSpecs) {
        cSpecs.innerHTML = cfg.specs.map(function (kv) {
          return '<div class="curtain-fact"><div class="curtain-fact__k">' + escapeHtml(kv[0]) +
            '</div><div class="curtain-fact__v">' + escapeHtml(kv[1]) +
            ' <span>' + escapeHtml(kv[2]) + '</span></div></div>';
        }).join('');
      }
      if (cPrompt) cPrompt.innerHTML = '<strong>Prompt:</strong> ' + escapeHtml(cfg.prompt);
      cStopPlay();
      cSim.poster = 'static/videos/' + cfg.id + '_sim.jpg';
      cOurs.poster = 'static/videos/' + cfg.id + '_ours.jpg';
      cSim.src = 'static/videos/' + cfg.id + '_sim.mp4';
      cOurs.src = 'static/videos/' + cfg.id + '_ours.mp4';
      cSim.load();
      cOurs.load();
      if (cScrub) { cScrub.value = '0'; cScrub.style.setProperty('--prog', '0%'); }
      if (cTime) cTime.textContent = '0.0s / 5.1s';
      if (autoPlay) {
        cUserPaused = false;
        cStartPlay();
      }
    }

    cCaseBtns.forEach(function (btn, idx) {
      btn.addEventListener('click', function () { selectCurtainCase(idx, true); });
    });

    if ('IntersectionObserver' in window && !reduce && !saveData) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          cInView = e.isIntersecting;
          if (cInView && !d.hidden && !cUserPaused) cStartPlay();
          else if (!cInView && cPlaying) cStopPlay();
        });
      }, { threshold: 0.25 }).observe(cStage);
    }

    d.addEventListener('visibilitychange', function () {
      if (d.hidden && cPlaying) cStopPlay();
      else if (!d.hidden && cInView && !cUserPaused && !reduce && !saveData) cStartPlay();
    });

    cUpdatePlayBtn();
    cUpdateTimeline();
    curtainCtrl = { play: cStartPlay, pause: cStopPlay, setSplit: setCurtainSplit };
  }

  /* Synchronized Comparison Stage */
  var heroVA = d.getElementById('hero-vid-t2v');
  var heroVB = d.getElementById('hero-vid-ours');
  var heroPrompt = d.getElementById('hero-stage-prompt');
  var heroSpecs = d.getElementById('hero-stage-specs');
  var heroTabs = [].slice.call(d.querySelectorAll('[data-hero-case]'));
  var heroPair = (heroVA && heroVB) ? createSyncPair(
    heroVA, heroVB,
    d.getElementById('hero-play'),
    d.getElementById('hero-replay'),
    d.getElementById('hero-tl-fill'),
    d.getElementById('hero-tl-time')
  ) : null;

  function selectHeroCase(idx, autoPlay) {
    var cfg = HERO_CASES[idx] || HERO_CASES[0];
    var rec = byId[cfg.id];
    heroTabs.forEach(function (b, i) { b.setAttribute('aria-pressed', i === idx ? 'true' : 'false'); });
    if (heroPrompt && rec) heroPrompt.innerHTML = '<strong>Prompt (' + escapeHtml(rec.ev) + '):</strong> ' + escapeHtml(rec.prompt);
    if (heroSpecs) {
      heroSpecs.innerHTML = cfg.specs.map(function (kv) {
        return '<span class="spec-chip">' + escapeHtml(kv[0]) + ': <b>' + escapeHtml(kv[1]) + '</b></span>';
      }).join('');
    }
    if (heroPair) heroPair.load(cfg.id, autoPlay);
  }
  heroTabs.forEach(function (btn, idx) {
    btn.addEventListener('click', function () { selectHeroCase(idx, true); });
  });

  /* Compact 40-Case Dark Cinema Explorer */
  var wall = d.getElementById('case-wall');
  var filterBtns = [].slice.call(d.querySelectorAll('[data-ev-filter]'));
  var wallCount = d.getElementById('wall-count');
  var toggleAllBtn = d.getElementById('wall-toggle-all');
  var FEATURED_IDS = ['c05', 'c20', 'c13', 'c25', 'c30', 'c35', 'c02', 'c36'];
  var activeFilter = 'featured';
  var filteredList = [];

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function renderWall(filterKey) {
    if (!wall || !cases.length) return;
    activeFilter = filterKey;
    filterBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-ev-filter') === filterKey ? 'true' : 'false');
    });
    if (filterKey === 'featured') {
      filteredList = FEATURED_IDS.map(function (id) { return byId[id]; }).filter(Boolean);
    } else if (filterKey === 'all') {
      filteredList = cases.slice();
    } else {
      filteredList = cases.filter(function (c) { return c.slug === filterKey; });
    }
    wall.innerHTML = filteredList.map(function (c, pos) {
      return (
        '<article class="case-card" role="button" tabindex="0" data-case-pos="' + pos + '" aria-label="' + escapeHtml(c.ev) + ' comparison">' +
          '<div class="case-card__thumbs">' +
            '<div class="thumb"><img src="static/videos/' + c.id + '_t2v_s.jpg" loading="lazy" decoding="async" width="480" height="277" alt="T2V preview"><span class="t-lbl">T2V</span></div>' +
            '<div class="thumb thumb--ours"><img src="static/videos/' + c.id + '_ours_s.jpg" loading="lazy" decoding="async" width="480" height="277" alt="Ours preview"><span class="t-lbl">Ours</span></div>' +
          '</div>' +
          '<div class="case-card__body">' +
            '<div class="case-card__meta">' +
              '<span class="case-ev">' + escapeHtml(c.ev) + '</span>' +
              '<span class="case-open">Compare &rarr;</span>' +
            '</div>' +
            '<p class="case-prompt">' + escapeHtml(c.prompt) + '</p>' +
          '</div>' +
        '</article>'
      );
    }).join('');
    if (wallCount) {
      wallCount.textContent = 'Showing ' + filteredList.length + ' of ' + cases.length + ' display prompts · Click any card for synced side-by-side playback.';
    }
    if (toggleAllBtn) {
      toggleAllBtn.textContent = filterKey === 'all' ? 'Back to Featured 8' : 'Show All 40 Prompts';
    }
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () { renderWall(btn.getAttribute('data-ev-filter')); });
  });
  if (toggleAllBtn) {
    toggleAllBtn.addEventListener('click', function () { renderWall(activeFilter === 'all' ? 'featured' : 'all'); });
  }

  fetch('static/cases.json')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      cases = Array.isArray(data) ? data : [];
      cases.forEach(function (c) { byId[c.id] = c; });
      renderWall('featured');
    })
    .catch(function () {});

  /* Synced Case Modal Viewer */
  var cbox = d.getElementById('cbox');
  var cbEv = d.getElementById('cb-ev');
  var cbCnt = d.getElementById('cb-cnt');
  var cbPrompt = d.getElementById('cb-prompt');
  var cbVA = d.getElementById('cb-vid-t2v');
  var cbVB = d.getElementById('cb-vid-ours');
  var modalPos = 0;
  var modalPair = (cbox && cbVA && cbVB && typeof cbox.showModal === 'function')
    ? createSyncPair(cbVA, cbVB, d.getElementById('cb-play'), d.getElementById('cb-replay'), d.getElementById('cb-tl-fill'), d.getElementById('cb-tl-time'))
    : null;

  function openCaseAt(pos) {
    if (!modalPair || !filteredList.length) return;
    modalPos = (pos + filteredList.length) % filteredList.length;
    var c = filteredList[modalPos];
    if (cbEv) cbEv.textContent = c.ev;
    if (cbCnt) cbCnt.textContent = (modalPos + 1) + ' / ' + filteredList.length;
    if (cbPrompt) cbPrompt.textContent = c.prompt;
    if (heroPair) heroPair.pause();
    if (curtainCtrl) curtainCtrl.pause();
    if (!cbox.open) cbox.showModal();
    modalPair.load(c.id, true);
  }
  if (wall) {
    wall.addEventListener('click', function (e) {
      var card = e.target.closest('.case-card');
      if (card) openCaseAt(Number(card.getAttribute('data-case-pos')) || 0);
    });
    wall.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target.closest('.case-card');
      if (card) { e.preventDefault(); openCaseAt(Number(card.getAttribute('data-case-pos')) || 0); }
    });
  }
  var btnPrev = d.getElementById('cb-prev');
  var btnNext = d.getElementById('cb-next');
  var btnClose = d.getElementById('cb-close');
  if (btnPrev) btnPrev.addEventListener('click', function () { openCaseAt(modalPos - 1); });
  if (btnNext) btnNext.addEventListener('click', function () { openCaseAt(modalPos + 1); });
  if (btnClose) btnClose.addEventListener('click', function () { if (modalPair) modalPair.pause(); cbox.close(); });
  if (cbox) {
    cbox.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') openCaseAt(modalPos - 1);
      else if (e.key === 'ArrowRight') openCaseAt(modalPos + 1);
    });
    cbox.addEventListener('close', function () { if (modalPair) modalPair.pause(); });
    cbox.addEventListener('click', function (e) { if (e.target === cbox) { if (modalPair) modalPair.pause(); cbox.close(); } });
  }

  /* Native HTML Main Results Table Column Highlighter */
  var ptab = d.getElementById('pv-main-table');
  var hiBtns = [].slice.call(d.querySelectorAll('[data-hi-col]'));
  hiBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var col = btn.getAttribute('data-hi-col');
      hiBtns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      if (ptab) ptab.setAttribute('data-hi', col);
    });
  });

  /* Segmented Tabs (Qualitative Figures) */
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
        if (dir) {
          var next = tabs[(i + dir + tabs.length) % tabs.length];
          activate(next);
          next.focus();
        }
      });
    });
  });

  /* Lightbox for Figure Plates */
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

  /* BibTeX One-Click Copy */
  [].slice.call(d.querySelectorAll('[data-copy]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = d.getElementById(btn.getAttribute('data-copy'));
      if (!target) return;
      var text = target.textContent;
      function done() {
        btn.textContent = 'Copied ✓';
        btn.classList.add('copied');
        setTimeout(function () {
          btn.textContent = 'Copy BibTeX';
          btn.classList.remove('copied');
        }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {});
      } else {
        var ta = d.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        d.body.appendChild(ta);
        ta.select();
        try { d.execCommand('copy'); done(); } catch (_) {}
        d.body.removeChild(ta);
      }
    });
  });
})();
