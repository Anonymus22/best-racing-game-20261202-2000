// Coral Coast Grand Prix - audio.js
// All sound is synthesised live with WebAudio: an engine hum that rises
// with speed, a boost whoosh, a crash thud and a checkpoint chime.
// No audio files, no network. Everything is guarded so a missing or
// suspended AudioContext can never break the game.

var AudioSys = (function () {
  var ctx = null;
  var engineOsc = null;
  var engineGain = null;
  var muted = false;
  var started = false;

  function ensure() {
    if (started) return;
    started = true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 60;
      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
    } catch (err) {
      ctx = null;
    }
  }

  function resume() {
    ensure();
    if (ctx && ctx.state === 'suspended') {
      try { ctx.resume(); } catch (err) { /* audio stays off */ }
    }
  }

  function setEngine(speedRatio, boosting) {
    if (!ctx || muted || !engineOsc || !engineGain) return;
    try {
      var t = ctx.currentTime;
      engineOsc.frequency.setTargetAtTime(55 + speedRatio * 190 + (boosting ? 60 : 0), t, 0.08);
      engineGain.gain.setTargetAtTime(0.028 + speedRatio * 0.035, t, 0.1);
    } catch (err) { /* ignore */ }
  }

  function blip(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    try {
      var t = ctx.currentTime;
      var o = ctx.createOscillator();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      var g = ctx.createGain();
      g.gain.setValueAtTime(vol || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch (err) { /* ignore */ }
  }

  function noiseBurst(dur, vol, lowFreq) {
    if (!ctx || muted) return;
    try {
      var t = ctx.currentTime;
      var len = Math.floor(ctx.sampleRate * dur);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowFreq || 900;
      var g = ctx.createGain();
      g.gain.value = vol || 0.2;
      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(t);
    } catch (err) { /* ignore */ }
  }

  function playChime() { blip(660, 0.18, 'sine', 0.14, 990); }
  function playBoost() { noiseBurst(0.45, 0.22, 2400); blip(220, 0.4, 'sawtooth', 0.06, 660); }
  function playCrash() { noiseBurst(0.3, 0.3, 400); blip(90, 0.3, 'sine', 0.2, 45); }
  function playCount(final) {
    if (final) { blip(880, 0.35, 'square', 0.12, 1320); }
    else { blip(440, 0.16, 'square', 0.1); }
  }
  function playNearMiss() { blip(980, 0.12, 'triangle', 0.14, 1400); }

  function toggleMute() {
    muted = !muted;
    if (engineGain) {
      try { engineGain.gain.value = muted ? 0 : 0.03; } catch (err) { /* ignore */ }
    }
    return muted;
  }

  return {
    resume: resume,
    setEngine: setEngine,
    playChime: playChime,
    playBoost: playBoost,
    playCrash: playCrash,
    playCount: playCount,
    playNearMiss: playNearMiss,
    toggleMute: toggleMute,
    isMuted: function () { return muted; }
  };
})();
