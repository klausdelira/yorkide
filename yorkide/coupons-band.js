// Bannière coupons : affiche les codes actifs créés dans l'admin (fonction yk_public_coupons).
(function () {
  var track = document.getElementById("ykCouponTrack");
  if (!track) return;
  var band = track.closest(".yk-coupon-band");
  if (band) band.style.display = "none";
  var sb = window.YORKIDE_SUPABASE || {};
  if (!sb.url) return;

  function esc(v) {
    return String(v).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; });
  }
  function money(n) { return Math.round(Number(n) || 0).toLocaleString("fr-FR") + " HTG"; }
  function value(c) {
    if (c.discount_type === "percent") return "-" + Number(c.discount_value) + "%";
    var htg = c.discount_type === "fixed_usd" ? Number(c.discount_value) * (window.YORKIDE_RATE || 132) : c.discount_value;
    return "-" + money(htg);
  }
  function ticket(c, i) {
    var desc = Number(c.min_subtotal_htg) > 0 ? "Dès " + money(c.min_subtotal_htg) : "Sur votre commande";
    var body = '<div class="yk-vip-val">' + esc(value(c)) + '</div><div class="yk-vip-desc">' + esc(desc) + "</div>";
    if (document.getElementById("prodTitle")) body = '<div class="yk-vip-row">' + body.replace(/<div/g, "<span").replace(/<\/div>/g, "</span>") + "</div>";
    return '<button type="button" class="yk-vip-ticket yk-vip-ticket--' + (i % 2 ? "gold" : "dark") + '" data-code="' + esc(c.code) + '">' +
      '<div class="yk-vip-top"><span class="yk-vip-brand"><img src="og-image.jpg" alt="Yorkide" class="yk-vip-logo">VIP</span>' +
      '<span class="yk-vip-code">' + esc(c.code) + "</span></div>" + body +
      '<div class="yk-vip-barcode" aria-hidden="true"></div></button>';
  }

  fetch(sb.url + "/rest/v1/rpc/yk_public_coupons", {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: sb.anonKey, Authorization: "Bearer " + sb.anonKey },
    body: "{}"
  }).then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
    if (!Array.isArray(list) || !list.length) return;
    var items = list.slice();
    while (items.length < 4) items = items.concat(list);
    var html = items.map(ticket).join("");
    track.innerHTML = html + html; // doublé pour le défilement sans vide
    if (band) band.style.display = "";
    track.addEventListener("click", function (e) {
      var btn = e.target.closest(".yk-vip-ticket");
      if (!btn) return;
      var code = btn.dataset.code.trim().toUpperCase();
      sessionStorage.setItem("yorkide_pending_coupon", code);
      localStorage.setItem("yorkide_pending_coupon", code);
      // On enregistre seulement le code : aucun produit n'est ajouté, aucune page ne s'ouvre
      localStorage.setItem("yorkideAppliedCoupon", code);
      localStorage.setItem("yorkideDirectCoupon", code);
      var note = document.getElementById("ykCouponNote") || document.body.appendChild(document.createElement("div"));
      note.id = "ykCouponNote";
      note.setAttribute("role", "status");
      note.style.cssText = "position:fixed;left:16px;right:16px;bottom:90px;z-index:9999;background:#09090b;color:#fff;border:1px solid #facc15;border-radius:14px;padding:14px;text-align:center;font:600 14px system-ui";
      note.textContent = "Code " + code + " enregistré. Il sera appliqué à votre panier si les conditions sont remplies.";
      clearTimeout(note.t);
      note.t = setTimeout(function () { note.remove(); }, 3500);
    });
  }).catch(function () {});
})();
