// =========================================================
// YORKIDE — admin-coupon-panier.js
// Koupon sou PANYE jiska 40 %, ak yon panye minimòm pa koupon.
// Modil apa pou admin.html (li pa modifye admin.js).
// =========================================================
(function () {
  "use strict";
  var MIN_PCT = 5, MAX_PCT = 40, FREE_PCT = 15;   // anwo FREE_PCT, panye minimòm obligatwa
  var code = document.getElementById("cpCode");
  if (!code) return;
  var form = code.closest("form");
  var BASE_MIN = Number((window.YKRegles && window.YKRegles.config.couponPanierMinHtg) || 8000);

  var group = document.createElement("div");
  group.className = "f-group";
  group.innerHTML = '<label for="cpMinCart">Panier minimum (HTG) — obligatoire au-dessus de ' + FREE_PCT + ' %</label>' +
    '<input type="number" id="cpMinCart" min="' + BASE_MIN + '" step="1" placeholder="Ex : 50000">';
  form.insertBefore(group, form.querySelector('button[type="submit"]'));
  var note = form.querySelector("small");
  if (note) note.textContent = "Coupon de panier : " + MIN_PCT + " % à " + MAX_PCT + " %. Au-dessus de " + FREE_PCT + " %, un panier minimum est obligatoire.";

  function toast(msg) {
    var el = document.getElementById("adminToast");
    if (!el) return;
    el.textContent = msg; el.classList.add("show");
    setTimeout(function () { el.classList.remove("show"); }, 4000);
  }

  var sending = false;
  // Faz "capture" sou document : kouri ANVAN handleCreateCoupon
  document.addEventListener("submit", function (e) {
    if (e.target !== form) return;
    var type = document.getElementById("cpType").value;
    var value = Number(document.getElementById("cpValue").value) || 0;
    var minCart = Number(document.getElementById("cpMinCart").value) || 0;
    var name = (code.value || "").trim().toUpperCase();
    var percent = type === "percent";
    // Ka nòmal (5–15 %, san minimòm espesyal) : ansyen kòd la fè travay li
    if (!minCart && (!percent || (value >= MIN_PCT && value <= FREE_PCT))) return;

    e.preventDefault();
    e.stopImmediatePropagation();
    if (!name || value <= 0 || sending) return;
    if (percent && (value < MIN_PCT || value > MAX_PCT)) return toast("Coupon de panier : " + MIN_PCT + " % à " + MAX_PCT + " %");
    if (percent && value > FREE_PCT && !minCart) return toast("Au-dessus de " + FREE_PCT + " %, indiquez le panier minimum");
    if (minCart && minCart < BASE_MIN) return toast("Panier minimum : au moins " + BASE_MIN + " HTG");
    if (percent && value > FREE_PCT && !confirm(value + " % sur un panier de " + minCart.toLocaleString("fr-FR") + " HTG minimum = -" +
        Math.round(minCart * value / 100).toLocaleString("fr-FR") + " HTG ou plus. Vérifiez que vos produits supportent ce rabais. Activer ?")) return;

    var row = { code: name, discount_type: type, discount_value: value,
      max_uses: Math.max(1, Number(document.getElementById("cpMaxUses").value) || 50), is_active: true };
    if (minCart) row.min_subtotal_htg = minCart;
    sending = true;
    window.YKA.api("coupons", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(row) })
      .then(function () {
        toast("Coupon " + name + " activé");
        location.hash = "tab-coupons";
        setTimeout(function () { location.reload(); }, 900);
      })
      .catch(function (err) { sending = false; toast("Coupon refusé : " + err.message); });
  }, true);
})();
