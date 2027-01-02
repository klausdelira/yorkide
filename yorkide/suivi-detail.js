// YORKIDE — detay yon komand (lekti sèlman). Itilize sou paj Suivi ak paj Retour.
(function () {
  "use strict";
  function el(tag, parent, text, cls) {
    var e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    parent.appendChild(e);
    return e;
  }
  function htg(n) { return Number(n).toLocaleString("fr-FR") + " HTG"; }

  // Chèche komand lan nan Supabase, sinon nan kopi lokal la
  async function load(code) {
    var A = window.YorkideAuth, sb = window.YORKIDE_SUPABASE;
    var t = A && A.enabled && sb ? await A.token() : null;
    if (t) {
      var r = await fetch(sb.url + "/rest/v1/sales_orders?select=id,order_code,items,total_amount,delivery_fee_htg,delivery_zone,customer_address,payment_method&order_code=eq." + encodeURIComponent(code), { headers: A.headers(t) });
      var rows = r.ok ? await r.json() : [];
      if (rows[0]) return rows[0];
    }
    var o = (typeof cachedOrders !== "undefined" ? cachedOrders : []).find(function (x) {
      return String(x.code || x.id).replace(/^#/, "") === code;
    });
    return o ? { items: o.items, total_amount: o.total || o.totalHtg, delivery_fee_htg: o.deliveryFeeHtg, delivery_zone: o.deliveryZone || o.zone, customer_address: o.customerAddress || o.address, payment_method: o.payMethod || o.paymentMethod } : null;
  }

  function show(parent, o) {
    if (!o || !(o.items || []).length) return el("p", parent, "Le détail de cette commande n'est pas disponible.");
    o.items.forEach(function (i) {
      var row = el("div", parent);
      row.style.cssText = "display:flex;gap:12px;align-items:center;margin:10px 0";
      var src = i.img || i.image;
      if (src) {
        var img = el("img", row);
        img.src = src; img.alt = "";
        img.style.cssText = "width:64px;height:64px;object-fit:cover;border-radius:12px";
      }
      var c = el("div", row);
      var qty = Number(i.qty || i.quantity) || 1;
      el("strong", c, (i.title || i.name || "Produit") + " × " + qty);
      var v = [i.size && "Taille : " + i.size, i.color && "Couleur : " + i.color, i.number && "N° : " + i.number].filter(Boolean).join(" · ");
      if (v) el("div", c, v);
      var unit = Number(i.priceHtg), approx = "";
      if (!unit && i.priceUsd) { unit = Math.round(Number(i.priceUsd) * (window.YORKIDE_RATE || 132)); approx = "≈ "; }
      if (unit) el("div", c, approx + htg(unit * qty) + (qty > 1 ? " (" + htg(unit) + " / u)" : ""));
    });
    if (o.delivery_fee_htg != null) el("p", parent, "Livraison : " + htg(o.delivery_fee_htg));
    if (o.total_amount != null) el("strong", parent, "Total : " + htg(o.total_amount));
    el("p", parent, "Paiement : " + (o.payment_method || "non précisé"));
    el("p", parent, "Adresse : " + ([o.customer_address, o.delivery_zone].filter(Boolean).join(", ") || "non précisée"));
  }

  window.ykOrder = { load: load, show: show };

  var list = document.getElementById("allOrdersContainer");
  if (!list) return;
  list.addEventListener("click", async function (ev) {
    if (ev.target.closest("button, a, input")) return;
    var card = ev.target.closest(".order-card");
    if (!card) return;
    var code = card.querySelector(".order-code-wrap strong").textContent.replace(/^#/, "");
    var overlay = el("div", document.body, "", "ykr-overlay");
    var box = el("div", overlay, "", "ykr-modal");
    el("h2", box, "Commande #" + code);
    var body = el("div", box);
    var close = el("button", box, "Fermer", "ykr-btn ykr-light");
    close.type = "button";
    close.onclick = function () { overlay.remove(); };
    var wait = el("p", body, "Chargement…");
    var o = null;
    try { o = await load(code); } catch (e) { /* mesaj la parèt anba a */ }
    wait.remove();
    show(body, o);
  });
})();
