// YORKIDE — yk-roue.js : la vraie roue au milieu de l'accueil le samedi,
// et le son de la roue sur la page tirage. Test : index.html?roue=test
(function () {
  "use strict";
  var L = window.localStorage, onDraw = /tirage(\.html)?$/.test(location.pathname);

  // ---------- Son (débloqué au premier toucher, bouton muet) ----------
  var ctx = null, lastStep = null, lastAt = 0;
  function muted() { return L.getItem("ykSon") === "off"; }
  function unlock() {
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); } catch (_) {}
  }
  function note(freq, delay, len, vol, type) {
    if (muted() || !ctx || ctx.state !== "running") return;
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay;
    o.type = type || "triangle"; o.frequency.value = freq; o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.start(t); o.stop(t + len);
  }
  document.addEventListener("pointerdown", unlock, true);
  window.ykRoueSon = {
    tick: function (rotation, arc) {
      var step = Math.floor(rotation / arc), now = performance.now();
      if (step === lastStep || now - lastAt < 40) return;
      lastStep = step; lastAt = now;
      note(1250, 0, 0.045, 0.22, "square");
    },
    fin: function () { [523, 659, 784, 1047].forEach(function (f, i) { note(f, i * 0.13, 0.3, 0.2); }); }
  };
  function muteButton() {
    var b = document.createElement("button");
    b.type = "button"; b.id = "ykRoueMute";
    b.style.cssText = "position:fixed;left:14px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:100002;width:48px;height:48px;border-radius:50%;border:2px solid #38bdf8;background:#061224;color:#fff;font-size:20px;cursor:pointer";
    function paint() { b.textContent = muted() ? "🔇" : "🔊"; b.setAttribute("aria-label", muted() ? "Activer le son" : "Couper le son"); }
    b.onclick = function () { L.setItem("ykSon", muted() ? "on" : "off"); unlock(); paint(); };
    paint(); document.body.appendChild(b);
  }

  // ---------- Page tirage : lancement demandé depuis l'accueil ----------
  function autoLaunch() {
    muteButton();
    if (!/[?&]lancer=1/.test(location.search)) return;
    history.replaceState(null, "", "tirage.html");
    var btn = document.getElementById("btnTourner"), tries = 0;
    var t = setInterval(function () {
      if (++tries > 40) return clearInterval(t);
      if (!btn || btn.disabled) return;
      clearInterval(t);
      unlock();
      setTimeout(function () {
        if (btn.disabled) return;
        if (muted() || (ctx && ctx.state === "running")) return btn.click();
        // Le téléphone exige un toucher avant d'autoriser le son
        var o = document.createElement("button");
        o.type = "button"; o.id = "ykRoueGo"; o.textContent = "▶ Touchez pour lancer la roue";
        o.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:100001;padding:18px 26px;border:3px solid #fff;border-radius:40px;background:#f5c542;color:#07172e;font:900 17px system-ui;box-shadow:0 0 0 100vmax rgba(0,0,0,.45);white-space:nowrap";
        o.onclick = function () { unlock(); o.remove(); setTimeout(function () { if (!btn.disabled) btn.click(); }, 60); };
        document.body.appendChild(o);
      }, 150);
    }, 250);
  }

  // ---------- Accueil : la roue apparaît quand le tirage est ouvert ----------
  var test = /[?&]roue=test/.test(location.search);
  function haitiDay() {
    var f = new Intl.DateTimeFormat("en-US", { timeZone: "America/Port-au-Prince", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit" });
    return f.format(new Date());
  }
  var demo = [["150 POINTS", "Bonus", "🪙", "#f8fafc", "#0f294a"], ["Bon -10%", "Réduction", "🏷️", "#134e4a", "#ffffff"], ["Parfum", "Cadeau", "🧴", "#fef3c7", "#78350f"], ["200 POINTS", "Super Bonus", "⭐", "#1e3a8a", "#fde047"],
    ["+1 Lancer", "Tour Gratuit", "🔄", "#ffffff", "#0f294a"], ["300 POINTS", "Grand Bonus", "🔥", "#065f46", "#a7f3d0"], ["JACKPOT", "Premium", "👑", "#e0f2fe", "#07172e"], ["Cadeau", "Surprise", "🎁", "#0f294a", "#38bdf8"]]
    .map(function (s) { return { label: s[0], sublabel: s[1], icon: s[2], bgColor: s[3], textColor: s[4] }; });

  // Même dessin que drawWheel() de tirage.js
  function draw(canvas, segments, angle) {
    var c = canvas.getContext("2d"), cx = canvas.width / 2, cy = canvas.height / 2, r = canvas.width / 2 - 4, arc = 2 * Math.PI / segments.length;
    c.clearRect(0, 0, canvas.width, canvas.height);
    segments.forEach(function (s, i) {
      var a = angle + i * arc;
      c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, a, a + arc); c.closePath();
      c.fillStyle = s.bgColor; c.fill(); c.lineWidth = 2; c.strokeStyle = "#38bdf8"; c.stroke();
      c.save(); c.translate(cx, cy); c.rotate(a + arc / 2); c.textAlign = "right";
      c.font = "20px Arial"; c.fillText(s.icon || "🎁", r - 14, 6);
      c.fillStyle = s.textColor; c.font = "bold 12px Segoe UI, sans-serif";
      var label = String(s.label || ""); c.fillText(label.length > 16 ? label.slice(0, 15) + "…" : label, r - 40, 1);
      c.font = "600 9px Segoe UI, sans-serif"; c.globalAlpha = .85; c.fillText(s.sublabel || "", r - 40, 13); c.globalAlpha = 1;
      c.restore();
    });
    for (var i = 0; i < segments.length; i++) {
      var d = angle + i * arc;
      c.beginPath(); c.arc(cx + (r - 7) * Math.cos(d), cy + (r - 7) * Math.sin(d), 4, 0, 2 * Math.PI);
      c.fillStyle = "#fde047"; c.fill(); c.lineWidth = 1.5; c.strokeStyle = "#07172e"; c.stroke();
    }
  }

  function show(segments) {
    var css = document.createElement("style");
    css.textContent = "#ykrBox{position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:rgba(4,11,24,.82);font-family:system-ui;color:#fff;text-align:center;padding:16px}" +
      "#ykrBox h2{margin:0;font-size:20px;color:#fff}" +
      "#ykrWheel{position:relative;display:block;width:min(332px,86vw,56vh);aspect-ratio:1;padding:10px;border:0;border-radius:50%;cursor:pointer;background:linear-gradient(145deg,#38bdf8,#0f294a,#10b981,#f5c542)!important;box-shadow:0 0 40px rgba(56,189,248,.6),inset 0 0 12px rgba(255,255,255,.55)}" +
      "#ykrWheel canvas{width:100%;height:100%;border-radius:50%;background:#071324;display:block}" +
      "#ykrWheel .pin{position:absolute;top:-12px;left:50%;width:34px;height:34px;margin-left:-17px;background:linear-gradient(135deg,#38bdf8,#1d4ed8);border:3px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);z-index:2}" +
      "#ykrWheel .hub{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:3px solid #fff;background:radial-gradient(circle at 30% 30%,#fff,#e0f2fe 65%,#38bdf8);display:flex;align-items:center;justify-content:center;font-size:28px;box-shadow:0 6px 18px rgba(0,0,0,.6)}" +
      "#ykrBox .go{background:#f5c542!important;color:#07172e!important;border:0!important;border-radius:30px;padding:15px 34px;font-weight:900;font-size:16px;cursor:pointer}" +
      "#ykrBox .later{background:none!important;border:0!important;color:#cbd5e1!important;padding:10px;font-size:14px;cursor:pointer}" +
      "#ykrMini{position:fixed;right:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:9998;width:64px;height:64px;padding:3px;border:0;border-radius:50%;background:#f5c542!important;box-shadow:0 6px 18px rgba(0,0,0,.4)}#ykrMini canvas{width:100%;height:100%;border-radius:50%}";
    document.head.appendChild(css);
    var box = document.createElement("div");
    box.id = "ykrBox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Tirage du samedi");
    box.innerHTML = '<h2>C’est samedi, la roue est ouverte !</h2><button type="button" id="ykrWheel" aria-label="Lancer la roue"><span class="pin"></span><canvas width="340" height="340"></canvas><span class="hub">🎁</span></button>' +
      '<button type="button" class="go">Lancer la roue</button><button type="button" class="later">Plus tard</button>';
    var mini = document.createElement("button");
    mini.type = "button"; mini.id = "ykrMini"; mini.setAttribute("aria-label", "Ouvrir la roue du samedi");
    mini.innerHTML = '<canvas width="340" height="340"></canvas>';
    var angle = 0, anim = 0, big = box.querySelector("canvas");
    var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function idle() { angle += 0.004; draw(big, segments, angle); anim = requestAnimationFrame(idle); }
    function open() { mini.remove(); document.body.appendChild(box); draw(big, segments, angle); if (!still) idle(); }
    function close() { cancelAnimationFrame(anim); box.remove(); L.setItem("ykRoueVue", haitiDay()); document.body.appendChild(mini); draw(mini.firstChild, segments, 0); }
    function launch() {
      var S = window.YorkideSync;
      if (!test && S && S.requireAccount && !S.requireAccount()) { close(); return; }
      location.href = "tirage.html?lancer=1";
    }
    box.querySelector("#ykrWheel").onclick = launch;
    box.querySelector(".go").onclick = launch;
    box.querySelector(".later").onclick = close;
    mini.onclick = open;
    L.setItem("yorkideTirageSeen", (function (d) { return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); })(new Date())); // évite une 2e alerte
    if (!test && L.getItem("ykRoueVue") === haitiDay()) { document.body.appendChild(mini); draw(mini.firstChild, segments, 0); }
    else open();
  }

  function home() {
    if (test) return show(demo);
    if (haitiDay().indexOf("Sat") !== 0) return;
    var A = window.YorkideAuth;
    if (!A || !A.enabled) return;
    A.rpc("wheel_status").then(function (r) {
      var d = r && r.ok && r.data;
      if (!d || !d.is_saturday || !Array.isArray(d.segments) || d.segments.length < 4) return;
      if (d.signed_in && !(Number(d.spins_left) > 0)) return; // déjà joué
      show(d.segments);
    });
  }

  function start() { if (onDraw) autoLaunch(); else setTimeout(home, 900); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
