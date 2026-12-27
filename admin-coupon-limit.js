// =========================================================
// YORKIDE — admin-coupon-limit.js
// Koupon sou YON pwodwi : 15 % maksimòm.
// Modil apa pou admin-coupons-produit.html (li pa modifye kòd ki la deja).
// =========================================================
(function () {
  "use strict";
  var MAX = 15;
  var input = document.getElementById("pct");
  if (!input) return;
  input.max = MAX;
  input.placeholder = "1 à " + MAX;

  // Faz "capture" : kouri ANVAN bouton « Enregistrer le coupon » la
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest("#go")) return;
    if (Number(input.value) <= MAX) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var state = document.getElementById("state");
    if (state) state.textContent = "⛔ " + MAX + " % maximum pour un coupon sur un produit.";
  }, true);
})();
