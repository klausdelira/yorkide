// Petit son d'alerte. Le téléphone n'autorise le son qu'après un premier toucher sur la page.
(function () {
  var ctx = null;
  function unlock() {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
    } catch (_) {}
  }
  document.addEventListener("pointerdown", unlock, true);
  window.ykSon = function () {
    unlock();
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (_) {}
    if (!ctx) return;
    try {
      [0, 0.25].forEach(function (t) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.25, ctx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
        o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2);
      });
    } catch (_) {}
  };
})();
