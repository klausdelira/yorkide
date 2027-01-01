// YORKIDE — Suivi : klike sou yon komand pou wè pwodui yo (lekti sèlman).
(function () {
  "use strict";
  var list = document.getElementById("allOrdersContainer");
  if (!list) return;

  function el(tag, parent, text, cls) {
    var e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    parent.appendChild(e);
    return e;
  }

  async function itemsOf(code) {
    var A = window.YorkideAuth, sb = window.YORKIDE_SUPABASE;
    var t = A && A.enabled && sb ? await A.token() : null;
    if (t) {
      var r = await fetch(sb.url + "/rest/v1/sales_orders?select=items&order_code=eq." + encodeURIComponent(code), { headers: A.headers(t) });
      var rows = r.ok ? await r.json() : [];
      if (rows[0] && rows[0].items && rows[0].items.length) return rows[0].items;
    }
    var local = (typeof cachedOrders !== "undefined" ? cachedOrders : []).find(function (o) {
      return String(o.code || o.id).replace(/^#/, "") === code;
    });
    return (local && local.items) || [];
  }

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

    var items = [];
    try { items = await itemsOf(code); } catch (e) { /* mesaj anba a */ }
    wait.remove();
    if (!items.length) el("p", body, "Le détail des produits n'est pas disponible.");
    items.forEach(function (i) {
      var row = el("div", body);
      row.style.cssText = "display:flex;gap:12px;align-items:center;margin:10px 0";
      var src = i.img || i.image;
      if (src) {
        var img = el("img", row);
        img.src = src;
        img.alt = "";
        img.style.cssText = "width:72px;height:72px;object-fit:cover;border-radius:12px";
      }
      el("div", row, (i.title || i.name || "Produit") + " × " + (i.qty || i.quantity || 1));
    });
  });
})();
