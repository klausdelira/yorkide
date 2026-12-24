// Portail d’entrée : retiré du DOM après 4,2 s ; son uniquement après un clic
(function () {
  var portal = document.getElementById("portal"), page = document.querySelector("main"), ctx;
  if (!portal) return;
  function close() { if (page) page.inert = false; portal.remove(); if (ctx) setTimeout(function () { ctx.close(); }, 1500); }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return close();
  if (page) page.inert = true;
  var timer = setTimeout(close, 4200);
  document.getElementById("skip").onclick = function () { clearTimeout(timer); close(); };
  document.getElementById("sound").onclick = function () {
    var A = window.AudioContext || window.webkitAudioContext;
    if (ctx) { ctx.close(); ctx = null; this.textContent = "🔇 Son"; this.setAttribute("aria-pressed", "false"); return; }
    if (!A) return;
    ctx = new A(); this.textContent = "🔊 Son"; this.setAttribute("aria-pressed", "true");
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
      var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.18;
      o.frequency.value = f; g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 1.1);
    });
  };
})();
