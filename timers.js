'use strict';
const Timers = (() => {
  const Voice = (() => {
    function supported() {
      return typeof globalThis.speechSynthesis === 'object' &&
        globalThis.speechSynthesis !== null &&
        typeof globalThis.SpeechSynthesisUtterance === 'function';
    }

    function stop() {
      try {
        if (supported()) globalThis.speechSynthesis.cancel();
      } catch {}
    }

    function speak(text, enabled = true) {
      if (!enabled || !text || !supported()) return false;
      try {
        stop();
        const u = new globalThis.SpeechSynthesisUtterance(String(text));
        u.lang = 'zh-CN';
        u.rate = 0.88;
        u.pitch = 1.0;
        globalThis.speechSynthesis.speak(u);
        return true;
      } catch {
        return false;
      }
    }

    return { supported, speak, stop };
  })();

  function remaining(t, now = Date.now()) {
    if (!t) return 0;
    return Math.max(0, t.total - t.used - (t.started == null ? 0 : Math.max(0, now - t.started)));
  }

  function durationText(ms) {
    const seconds = Math.ceil(Math.max(0, ms) / 1000);
    return Math.floor(seconds / 60) + ' 分 ' + String(seconds % 60).padStart(2, '0') + ' 秒';
  }

  // 4 秒吸气 -> 2 秒停住 -> 6 秒吐气，12 秒为一轮
  function breathPhase(elapsedMs) {
    const sec = Math.floor(Math.max(0, elapsedMs) / 1000) % 12;
    if (sec < 4) return { cls: 'inhale', label: '慢慢吸气', hint: '鼻子轻轻吸气，肚子鼓起来（' + (4 - sec) + '）' };
    if (sec < 6) return { cls: 'hold', label: '轻轻停住', hint: '肩膀放平，心里默数两秒（' + (6 - sec) + '）' };
    return { cls: 'exhale', label: '缓缓吐气', hint: '像吹凉热茶一样慢慢吐干净（' + (12 - sec) + '）' };
  }

  return { Voice, remaining, durationText, breathPhase };
})();
