/* ============================================================
 * main.js —— 页面逻辑：POI 渲染 / 卡片 / 语言音色切换 / 导览模式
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
        '<span class="poi-dot"></span>' + p.name + '</button>';
    });
    layer.innerHTML = html;
  }

  /* ---------- 图片兜底：文件不存在时显示占位 ---------- */
  function imgFallback(imgEl, poi) {
    imgEl.onerror = null;
    var ph = document.createElement('div');
    ph.className = 'img-placeholder';
    ph.innerHTML = '<div class="ph-icon">🏛️</div><div class="ph-name">' + poi.name + '</div>' +
      '<div class="ph-tip">图片待补充：' + poi.img + '<br>（详见 docs/素材清单.md）</div>';
    imgEl.parentNode.replaceChild(ph, imgEl);
  }

  /* ---------- 打开景点卡片 ---------- */
  function openCard(poi) {
    currentPoi = poi;
    currentLang = 'zh';
    currentVoice = VOICES.zh[0].id;
    var imgWrap = document.getElementById('card-img-wrap');
    imgWrap.innerHTML = '<img id="card-img" alt="' + poi.name + '">';
    var img = document.getElementById('card-img');
    img.src = poi.img;
    img.onerror = function () { imgFallback(img, poi); };

    document.getElementById('card-title').textContent = poi.name;
    document.getElementById('card-sub').textContent = poi.sub;

    renderLangTabs();
    renderVoicePills();
    renderDesc();
    document.getElementById('card').classList.add('open');
  }

  function closeCard() {
    document.getElementById('card').classList.remove('open');
    AudioMgr.stop();
    currentPoi = null;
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
        currentVoice = vs && vs.length ? vs[0].id : null;
        AudioMgr.stop();
        renderLangTabs(); renderVoicePills(); renderDesc();
      });
    });
  }

  function renderVoicePills() {
    var wrap = document.getElementById('voice-pills');
    var vs = VOICES[currentLang] || [];
    wrap.innerHTML = vs.map(function (v) {
      return '<button class="voice-pill' + (v.id === currentVoice ? ' active' : '') +
        '" data-voice="' + v.id + '">🎙 ' + v.label + '</button>';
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
    setTimeout(playCurrent, 600);
  }
  function tourNext() {
    clearTimeout(tourTimer);
    tourTimer = setTimeout(function () {
      tourIndex++;
      if (currentPoi) closeCardOnly();
      tourStep();
    }, 1200);
  }
  function closeCardOnly() {
    document.getElementById('card').classList.remove('open');
    AudioMgr.stop();
    currentPoi = null;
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
  });
})();
