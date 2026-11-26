/* ============================================================
 * main.js —— 页面逻辑：POI 渲染 / 多图画廊 / 语言音色切换 / 导览
 * ============================================================ */
(function () {
  var currentPoi = null, currentLang = 'zh', currentVoice = 'huihui';
  var touring = false, tourIndex = 0, tourTimer = null;

  /* ---------- 地图 POI 标签 ---------- */
  function renderChips() {
    var layer = document.getElementById('poi-layer');
    var html = '';
    POIS.forEach(function (p) {
      html += '<button class="poi-chip" data-id="' + p.id + '" style="left:' + p.x + '%;top:' + p.y + '%">' +
        '<span class="poi-dot"></span><span class="poi-label">' + p.name + '</span></button>';
    });
    layer.innerHTML = html;
  }

  /* ---------- 多图画廊 ---------- */
  function buildGallery(poi) {
    var track = document.getElementById('gallery-track');
    var dots = document.getElementById('g-dots');
    var imgs = (poi.images && poi.images.length) ? poi.images : [];
    if (!imgs.length) imgs = [''];

    var html = '';
    imgs.forEach(function (src) {
      if (src) {
        html += '<div class="g-slide"><img src="' + src + '" alt="' + poi.name + '" ' +
          'onerror="this.parentNode.classList.add(\'broken\'); this.remove();"></div>';
      } else {
        html += '<div class="g-slide broken"></div>';
      }
    });
    track.innerHTML = html;
    track.scrollLeft = 0;

    var dotsHtml = '';
    imgs.forEach(function (_, i) {
      dotsHtml += '<span class="g-dot' + (i === 0 ? ' active' : '') + '" data-i="' + i + '"></span>';
    });
    dots.innerHTML = dotsHtml;
    Array.prototype.forEach.call(dots.children, function (d) {
      d.addEventListener('click', function () {
        track.scrollTo({ left: parseInt(d.dataset.i, 10) * track.clientWidth, behavior: 'smooth' });
      });
    });
  }

  function syncDots() {
    var track = document.getElementById('gallery-track');
    var dots = document.getElementById('g-dots');
    if (!track.clientWidth) return;
    var idx = Math.max(0, Math.min(dots.children.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
    Array.prototype.forEach.call(dots.children, function (d, i) {
      d.classList.toggle('active', i === idx);
    });
  }

  function galleryNav(dir) {
    var track = document.getElementById('gallery-track');
    track.scrollBy({ left: dir * track.clientWidth, behavior: 'smooth' });
  }

  /* ---------- 打开景点卡片 ---------- */
  function openCard(poi) {
    currentPoi = poi;
    currentLang = 'zh';
    currentVoice = VOICES.zh[0].id;
    buildGallery(poi);
    document.getElementById('card-title').textContent = poi.name;
    document.getElementById('card-sub').textContent = poi.sub;
    renderLangTabs();
    renderVoicePills();
    renderDesc();
    document.getElementById('card').classList.add('open');
  }

  function closeCardOnly() {
    document.getElementById('card').classList.remove('open');
    AudioMgr.stop();
    currentPoi = null;
  }

  function closeCard() {
    closeCardOnly();
    if (touring) stopTour();
  }

  /* ---------- 语言 / 音色 ---------- */
  function renderLangTabs() {
    var wrap = document.getElementById('lang-tabs');
    var tabs = [['zh', '国语'], ['yue', '粤语'], ['en', '英语']];
    wrap.innerHTML = tabs.map(function (t) {
      return '<button class="lang-tab' + (t[0] === currentLang ? ' active' : '') + '" data-lang="' + t[0] + '">' + t[1] + '</button>';
    }).join('');
    Array.prototype.forEach.call(wrap.querySelectorAll('.lang-tab'), function (btn) {
      btn.addEventListener('click', function () {
        currentLang = btn.dataset.lang;
        var vs = VOICES[currentLang];
        currentVoice = (vs && vs.length) ? vs[0].id : 'auto';
        AudioMgr.stop();
        renderLangTabs(); renderVoicePills(); renderDesc();
      });
    });
  }

  function renderVoicePills() {
    var wrap = document.getElementById('voice-pills');
    var vs = (VOICES[currentLang] && VOICES[currentLang].length)
      ? VOICES[currentLang]
      : [{ id: 'auto', label: '跟随设备' }];
    wrap.innerHTML = vs.map(function (v) {
      var tag = v.offline ? '<i class="v-tag">离线可用</i>' : '';
      return '<button class="voice-pill' + (v.id === currentVoice ? ' active' : '') +
        '" data-voice="' + v.id + '">🎙 ' + v.label + tag + '</button>';
    }).join('');
    Array.prototype.forEach.call(wrap.querySelectorAll('.voice-pill'), function (btn) {
      btn.addEventListener('click', function () {
        currentVoice = btn.dataset.voice;
        AudioMgr.stop();
        renderVoicePills();
      });
    });
  }

  function renderDesc() {
    var el = document.getElementById('card-desc');
    if (!currentPoi) return;
    el.textContent = currentLang === 'en' ? currentPoi.descEn : currentPoi.descZh;
    el.classList.toggle('en', currentLang === 'en');
  }

  /* ---------- 播放 ---------- */
  function playCurrent() {
    if (!currentPoi || !currentVoice) return;
    AudioMgr.play(currentPoi, currentLang, currentVoice,
      function (state) {
        var btn = document.getElementById('play-btn');
        if (state === 'synthesizing') {
          btn.classList.add('synth');
          btn.querySelector('.play-label').textContent = 'AI 合成中…';
        }
      },
      function (endState) {
        var btn = document.getElementById('play-btn');
        btn.classList.remove('synth');
        btn.querySelector('.play-label').textContent = '播放讲解';
        if (touring && !endState) tourNext();
      });
  }

  /* ---------- 听见羊城：自动导览 ---------- */
  function startTour() {
    touring = true; tourIndex = 0;
    document.getElementById('tour-btn').classList.add('hidden');
    document.getElementById('stop-tour-btn').classList.remove('hidden');
    tourStep();
  }
  function tourStep() {
    if (!touring) return;
    if (tourIndex >= POIS.length) { stopTour(); return; }
    var poi = POIS[tourIndex];
    openCard(poi);
    currentLang = 'zh'; currentVoice = 'huihui';
    renderLangTabs(); renderVoicePills(); renderDesc();
    playCurrent();
  }
  function tourNext() {
    clearTimeout(tourTimer);
    tourTimer = setTimeout(function () {
      tourIndex++;
      if (currentPoi) closeCardOnly();
      tourStep();
    }, 1200);
  }
  function stopTour() {
    touring = false;
    clearTimeout(tourTimer);
    document.getElementById('tour-btn').classList.remove('hidden');
    document.getElementById('stop-tour-btn').classList.add('hidden');
    AudioMgr.stop();
  }

  /* ---------- 启动 ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    renderChips();
    MapGestures.init();
    window.addEventListener('poi-select', function (e) {
      if (touring) stopTour();
      Array.prototype.forEach.call(document.querySelectorAll('.poi-chip.chip-active'), function (c) {
        c.classList.remove('chip-active');
      });
      var chipEl = document.querySelector('.poi-chip[data-id="' + e.detail + '"]');
      if (chipEl) chipEl.classList.add('chip-active');
      var poi = POIS.filter(function (p) { return p.id === e.detail; })[0];
      if (poi) openCard(poi);
    });
    document.getElementById('card-close').addEventListener('click', closeCard);
    document.getElementById('play-btn').addEventListener('click', function () {
      if (AudioMgr.isPlaying()) { AudioMgr.stop(); this.classList.remove('playing'); this.querySelector('.play-label').textContent = '播放讲解'; }
      else playCurrent();
    });
    document.getElementById('reset-view').addEventListener('click', function () { MapGestures.reset(); });
    document.getElementById('tour-btn').addEventListener('click', startTour);
    document.getElementById('stop-tour-btn').addEventListener('click', stopTour);

    /* 画廊：滑动同步圆点 + 左右箭头 */
    var track = document.getElementById('gallery-track');
    var ticking = false;
    track.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; syncDots(); });
    });
    document.getElementById('g-prev').addEventListener('click', function () { galleryNav(-1); });
    document.getElementById('g-next').addEventListener('click', function () { galleryNav(1); });
  });
})();
