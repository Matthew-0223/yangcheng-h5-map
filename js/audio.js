/* ============================================================
 * audio.js —— 配音管理
 * 1) 优先播放预生成的 mp3（assets/audio/...，由 tools/tts_gen.ps1 生成）
 * 2) 文件缺失时回退到浏览器语音合成 Web Speech API（跟随设备音色）
 * 3) 播放前显示“AI 合成中”加载态，还原原版体验
 * ============================================================ */
(function () {
  var currentAudio = null, currentVoice = null, synthesizing = false;

  function stop() {
    if (currentAudio) { currentAudio.pause(); currentAudio = null; }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    currentVoice = null; synthesizing = false;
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

  function speak(poi, lang, voiceId, text, onEnd) {
    var info = voiceInfo(poi, lang, voiceId);
    var v = pickSpeechVoice(info.speechLang || lang, info.speechVoice);
    if (!v) {
      onEnd && onEnd('missing-voice');
      return;
    }
    var u = new SpeechSynthesisUtterance(text);
    u.voice = v; u.lang = v.lang; u.rate = 0.95;
    u.onend = function () { setPlaying(false); onEnd && onEnd(); };
    u.onerror = function () { setPlaying(false); onEnd && onEnd('error'); };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  function play(poi, lang, voiceId, btnStateCb, onEnd) {
    stop();
    synthesizing = true;
    btnStateCb && btnStateCb('synthesizing');           // “AI 合成中 …”
    setTimeout(function () {                            // 轻微延迟还原原版体验
      synthesizing = false;
      var url = fileFor(poi, lang, voiceId);
      if (url) {
        var a = new Audio(url);
        currentAudio = a; currentVoice = voiceId;
        setPlaying(true);
        a.play().catch(function () {
          // mp3 缺失或解码失败 → Web Speech 兜底
          currentAudio = null;
          speak(poi, lang, voiceId, (lang === 'en' ? poi.descEn : poi.descZh), onEnd);
          toastIfNoVoice(lang);
        });
        a.onended = function () { setPlaying(false); onEnd && onEnd(); };
      } else {
        speak(poi, lang, voiceId, (lang === 'en' ? poi.descEn : poi.descZh), onEnd);
        toastIfNoVoice(lang);
      }
    }, 450);
  }

  function toastIfNoVoice(lang) {
    setTimeout(function () {
      if (isPlaying()) return;
      if (!window.speechSynthesis || !(window.speechSynthesis.getVoices() || []).length) return;
      var need = lang === 'en' ? 'en' : 'zh-HK';
      if (!pickSpeechVoice(need)) {
        showToast('本设备暂无' + (lang === 'en' ? '英语' : '粤语') +
          '语音包：可在电脑上补装语音包后运行 tools/tts_gen.ps1 重新生成配音（见 docs/素材清单.md）');
      }
    }, 1200);
  }

  function isPlaying() {
    return !!currentAudio && !currentAudio.paused;
  }

  function setPlaying(on) {
    var el = document.getElementById('play-btn');
    if (el) {
      el.classList.toggle('playing', on);
      el.querySelector('.play-label').textContent = on ? '暂停讲解' : '播放讲解';
    }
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
