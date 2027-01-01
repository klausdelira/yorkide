// YORKIDE — paj Retour : onglè Retour / Suivi / Support
(function () {
  var main = document.querySelector(".suivi-main");
  var tabs = document.querySelectorAll(".rt-tabs button");
  function show(v) {
    if (!/^(retour|suivi|support)$/.test(v)) v = "retour";
    main.dataset.vue = v;
    tabs.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.vue === v)); });
    var f = main.querySelector("iframe");
    if (v === "support" && !f.src) f.src = f.dataset.src;
  }
  tabs.forEach(function (b) { b.onclick = function () { location.hash = b.dataset.vue; }; });
  window.addEventListener("hashchange", function () { show(location.hash.slice(1)); });
  show(location.hash.slice(1));
})();
