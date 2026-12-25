// Portail d’entrée : son activé par défaut, l’utilisateur peut le couper
(function () {
  var portal = document.getElementById("portal"), page = document.querySelector("main");
  if (!portal) return;
  var A = window.AudioContext || window.webkitAudioContext, ctx = null, timer, started = false, played = false;
  var btn = document.getElementById("sound"), muted = false;
  try { muted = localStorage.getItem("ykSon") === "off"; } catch (e) {}
  function label() { btn.textContent = muted ? "🔇 Son coupé" : "🔊 Son activé"; }
  function close() { if (page) page.inert = false; portal.remove(); if (ctx) setTimeout(function () { ctx.close(); }, 1500); }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return close();
  if (page) page.inert = true;
  label();
  if (A) ctx = new A();

  function chime() {
    if (played || muted || !ctx || ctx.state !== "running") return;
    played = true;
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
      var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.18;
      o.frequency.value = f; g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 1.1);
    });
  }
  function open() {
    if (!started) { started = true; portal.classList.add("go"); timer = setTimeout(close, 4200); }
    if (ctx) ctx.resume().then(chime);
  }
  btn.onclick = function (e) {
    e.stopPropagation(); muted = !muted; label();
    try { localStorage.setItem("ykSon", muted ? "off" : "on"); } catch (x) {}
    if (ctx) (muted ? ctx.suspend() : ctx.resume().then(chime));
  };
  document.getElementById("skip").onclick = function (e) { e.stopPropagation(); clearTimeout(timer); close(); };
  portal.onclick = open;
  portal.querySelector(".knot").onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } };
  // Si le navigateur autorise déjà le son, tout démarre sans toucher ; sinon on attend le toucher
  if (ctx && ctx.state === "running") open();
})();
