// YORKIDE — mesaj lè yon koupon pa aplike sou yon atik maj fèb (panier + checkout).
// Sèvè a (compute_quote) fè kalkil la ; fichye sa a sèlman montre mesaj la.
// Chaje l APRE yorkide-sync.js.
(function () {
  "use strict";
  var sync = window.YorkideSync;
  if (!sync || !sync.quote) return;
  var MESSAGE = "Koupon an pa aplike sou atik sa a (pri deja redui).";

  function verifyKoupon(order, result) {
    var d = result && result.ok && result.data;
    var blocked = (order && order.coupon && d && d.couponStatus !== "invalid" && d.couponBlocked) || [];
    var names = (order.items || []).filter(function (it) {
      return blocked.some(function (sku) {
        return it.pid === sku || it.id === sku || String(it.id || "").indexOf(sku + "-") === 0;
      });
    }).map(function (it) { return it.title || "Atik"; });
    show(blocked.length ? MESSAGE + (names.length ? " (" + names.join(", ") + ")" : "") : "");
  }

  function show(text) {
    var anchor = document.getElementById("couponFeedback") || document.getElementById("ycCouponDiscountRow");
    if (!anchor) return;
    var el = document.getElementById("ykNoCouponMsg");
    if (!el) {
      el = document.createElement("div");
      el.id = "ykNoCouponMsg";
      el.setAttribute("role", "status");
      el.style.cssText = "margin:6px 0;padding:8px 10px;border-radius:8px;background:#eff6ff;color:#1e3a8a;font-size:13px";
      anchor.parentNode.insertBefore(el, anchor.nextSibling);
    }
    el.textContent = text;
    el.style.display = text ? "" : "none";
  }

  var original = sync.quote;
  sync.quote = function (order) {
    return original.apply(this, arguments).then(function (result) {
      try { verifyKoupon(order, result); } catch (_) {}
      return result;
    });
  };
})();
