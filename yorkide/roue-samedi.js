// Samedi : la roue monte sur l'écran d'accueil (test un autre jour : index.html?roue=test)
(function () {
  var test = /[?&]roue=test/.test(location.search), d = new Date();
  if (d.getDay() !== 6 && !test) return;
  var day = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  if (!test && localStorage.getItem("ykRoueVue") === day) return;
  localStorage.setItem("yorkideTirageSeen", day); // évite une 2e alerte tirage
  var css = document.createElement("style");
  css.textContent = "#ykRoue{position:fixed;inset:0;z-index:10000;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.55);opacity:0;transition:opacity .4s}" +
    "#ykRoue .f{width:100%;max-width:440px;background:#09090b;color:#fff;border-radius:24px 24px 0 0;padding:20px 20px calc(24px + env(safe-area-inset-bottom,0px));text-align:center;font-family:system-ui,sans-serif;transform:translateY(100%);transition:transform .6s cubic-bezier(.22,.61,.36,1)}" +
    "#ykRoue.on{opacity:1}#ykRoue.on .f{transform:none}" +
    "#ykRoue .w{width:170px;height:170px;margin:8px auto 16px;border-radius:50%;border:7px solid #facc15;background:conic-gradient(#facc15 0 45deg,#1f2937 0 90deg,#facc15 0 135deg,#1f2937 0 180deg,#facc15 0 225deg,#1f2937 0 270deg,#facc15 0 315deg,#1f2937 0);animation:ykTour 6s linear infinite}" +
    "@keyframes ykTour{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){#ykRoue .w{animation:none}}" +
    "#ykRoue a{display:block;background:#facc15;color:#09090b;padding:15px;border-radius:30px;font-weight:800;text-decoration:none}" +
    "#ykRoue button{background:none;border:0;color:#d4d4d8;padding:14px;font-size:14px}";
  document.head.appendChild(css);
  var box = document.createElement("div");
  box.id = "ykRoue";
  box.innerHTML = '<div class="f" role="dialog" aria-label="Tirage du samedi"><h2>C’est samedi, la roue est ouverte !</h2><div class="w" aria-hidden="true"></div>' +
    '<p>Tournez-la et tentez de gagner un cadeau. Aujourd’hui seulement.</p><a href="tirage.html">Tourner la roue</a><button type="button">Plus tard</button></div>';
  function seen() { localStorage.setItem("ykRoueVue", day); }
  box.querySelector("a").onclick = seen;
  box.querySelector("button").onclick = function () { seen(); box.remove(); };
  setTimeout(function () {
    document.body.appendChild(box);
    void box.offsetWidth;
    box.className = "on";
  }, 1200);
})();
