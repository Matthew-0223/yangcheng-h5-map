/* ============================================================
 * audio.js —— 配音管理（移动端友好版）
 * 关键点：play() 必须在用户点击的同一个手势里同步调用，
 * 否则手机浏览器（iOS Safari / 微信内置等）会拦截播放。
 * 用 playToken 防止取消/切换时的回调串台。
 * ============================================================ */
(function () {
  var currentAudio = null, playToken = 0;

  function stop() {
    playToken++;
    if (currentAudio) { currentAudio.pause(); currentAudio = null; }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setPlaying(false);
  }

  function fileFor(poi, lang, voiceId) {
    var list = VOICES[lang] || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === voiceId) return list[i].file.replace('%id%', poi.id);
    }
    return null;
  }

  /* 读取音色配置（语言 + 可选的音色名提示） */
  function voiceInfo(poi, lang, voiceId) {
    var list = VOICES[lang] || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === voiceId) return list[i];
    }
    return { speechLang: lang };
  }

  /* Web Speech 兜底：优先按音色名匹配（支持 | 分隔多个候选），其次按语言匹配 */
  function pickSpeechVoice(langCode, nameHint) {
    if (!window.speechSynthesis) return null;
    var voices = window.speechSynthesis.getVoices() || [];
    if (nameHint) {
      var alts = String(nameHint).split('|');
      for (var a = 0; a < alts.length; a++) {
        for (var i = 0; i < voices.length; i++) {
          if (alts[a] && voices[i].name.indexOf(alts[a]) >= 0) return voices[i];
        }
      }
    }
    for (var j = 0; j < voices.length; j++) {
      if (voices[j].lang.toLowerCase().indexOf(langCode.toLowerCase()) === 0) return voices[j];
    }
    return null;
  }

  function setBtnSynth() {
    var btn = document.getElementById('play-btn');
    if (!btn) return;
    btn.classList.add('synth');
    btn.classList.remove('playing');
    btn.querySelector('.play-label').textContent = 'AI 合成中…';
  }

  function setPlaying(on) {
    var btn = document.getElementById('play-btn');
    if (!btn) return;
    btn.classList.remove('synth');
    btn.classList.toggle('playing', on);
    btn.querySelector('.play-label').textContent = on ? '暂停讲解' : '播放讲解';
  }

  function langName(lang) {
    return lang === 'en' ? '英语' : (lang === 'yue' ? '粤语' : '国语');
  }

  function play(poi, lang, voiceId, btnStateCb, onEnd) {
    stop();
    playToken++;
    var token = playToken;
    var finished = false;

    function finish(state) {
      if (token !== playToken || finished) return;
      finished = true;
      setPlaying(false);
      onEnd && onEnd(state);
    }

    function speakNow() {
      if (token !== playToken) return;
      var info = voiceInfo(poi, lang, voiceId);
      var v = pickSpeechVoice(info.speechLang || lang, info.speechVoice);
      if (!v) {
        AudioMgr.showToast('本设备暂无' + langName(lang) + '语音：可换其他音色/语言，或在电脑上补装语音包后重新生成（见 docs/素材清单.md）');
        finish('missing-voice');
        return;
      }
      var u = new SpeechSynthesisUtterance(lang === 'en' ? poi.descEn : poi.descZh);
      u.voice = v; u.lang = v.lang; u.rate = 0.95;
      u.onend = function () { finish(); };
      u.onerror = function () { finish('error'); };
      setPlaying(true);
      btnStateCb && btnStateCb('playing');
      try { window.speechSynthesis.speak(u); }
      catch (e) { finish('error'); }
    }

    btnStateCb && btnStateCb('synthesizing');
    setBtnSynth();

    var url = fileFor(poi, lang, voiceId);
    if (url) {
      var a = new Audio(url);
      a.preload = 'auto';
      currentAudio = a;
      /* 关键：在用户手势内立刻调用 play() */
      var p = a.play();
      if (p && p.then) {
        p.then(function () {
          if (token !== playToken) return;
          setPlaying(true);
          btnStateCb && btnStateCb('playing');
        }).catch(function () {
          if (token !== playToken) return;
          currentAudio = null;
          speakNow();
        });
      }
      a.onended = function () { finish(); };
      a.onerror = function () {
        if (token !== playToken) return;
        currentAudio = null;
        speakNow();
      };
    } else {
      speakNow();
    }
  }

  function isPlaying() {
    return !!currentAudio && !currentAudio.paused;
  }

  function showToast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('show'); }, 4200);
  }

  window.AudioMgr = {
    play: play, stop: stop, isPlaying: isPlaying,
    showToast: showToast
  };
})();
