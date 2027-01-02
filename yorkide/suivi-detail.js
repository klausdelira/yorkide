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
      var r = await fetch(sb.url + "/rest/v1/sales_orders?select=id,order_code,status,payment_status,payment_refusal,payment_proof_path,address_request,items,total_amount,delivery_fee_htg,delivery_zone,customer_address,payment_method&order_code=eq." + encodeURIComponent(code), { headers: A.headers(t) });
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

  function needsPayment(o) {
    return (o.status === "En attente" || o.status === "En attente de validation") &&
      !!(o.payment_refusal || (o.payment_status === "pending_verification" && !o.payment_proof_path));
  }

  // Bouton yo selon sitiyasyon komand lan
  async function actions(parent, o) {
    var A = window.YorkideAuth, sb = window.YORKIDE_SUPABASE;
    var msg = document.createElement("p");
    function button(text, fn) {
      var b = el("button", parent, text, "ykr-btn");
      b.type = "button"; b.style.margin = "6px 6px 0 0"; b.onclick = fn;
      return b;
    }
    function field(tag) {
      var f = el(tag, parent);
      f.style.cssText = "display:block;width:100%;box-sizing:border-box;margin:6px 0;padding:9px";
      return f;
    }
    if (needsPayment(o)) {
      el("strong", parent, o.payment_refusal ? "Paiement refusé. Motif : " + o.payment_refusal : "Preuve de paiement manquante.");
      var method = field("select");
      ["MonCash", "Natcash", "WhatsApp"].forEach(function (m) { method.add(new Option(m, m)); });
      if (o.payment_method) method.value = o.payment_method;
      var file = field("input"); file.type = "file"; file.accept = "image/jpeg,image/png,image/webp";
      var send = button("Renvoyer le paiement", async function () {
        send.disabled = true;
        try { await A.sendProof(o.order_code, method.value, file.files[0]); msg.textContent = "Envoyé. En attente de vérification."; }
        catch (e) { msg.textContent = e.message; send.disabled = false; }
      });
    }
    if (o.status === "Rejetée") button("Commander à nouveau", function () {
      var cart = [];
      try { cart = JSON.parse(localStorage.getItem("yorkideCart")) || []; } catch (e) {}
      (o.items || []).forEach(function (i) { if (!cart.some(function (c) { return c.id === i.id; })) cart.push(i); });
      localStorage.setItem("yorkideCart", JSON.stringify(cart));
      localStorage.setItem("yorkide_cart", JSON.stringify(cart));
      location.href = "panier.html";
    });
    if (o.status === "Validée" || o.status === "En préparation") {
      var t = await A.token();
      var res = await fetch(sb.url + "/rest/v1/delivery_zones?select=zone,fee_htg&is_active=eq.true&order=zone", { headers: A.headers(t) });
      var zones = res.ok ? await res.json() : [];
      el("p", parent, o.address_request ? "Demande en attente : " + o.address_request.zone : "Changer l’adresse de livraison");
      var zone = field("select");
      zones.forEach(function (z) { zone.add(new Option(z.zone + " (" + z.fee_htg + " HTG)", z.zone)); });
      zone.value = o.delivery_zone;
      var street = field("input"); street.value = o.customer_address || "";
      button("Changer l’adresse", async function () {
        var r = await fetch(sb.url + "/rest/v1/rpc/change_delivery", { method: "POST", headers: A.headers(t), body: JSON.stringify({ p_code: o.order_code, p_zone: zone.value, p_street: street.value }) });
        msg.textContent = !r.ok ? "Modification impossible." : (await r.json()) === "applied" ? "Adresse modifiée." : "Frais différents : demande envoyée.";
      });
    }
    var help = el("a", parent, "Contacter le support");
    help.href = "support.html";
    help.style.cssText = "display:inline-block;margin:10px 0";
    parent.appendChild(msg);
  }

  // Mak wouj sou komand ki bezwen yon aksyon
  async function mark(list) {
    var A = window.YorkideAuth, sb = window.YORKIDE_SUPABASE;
    var t = A && A.enabled && sb ? await A.token() : null;
    if (!t) return;
    var r = await fetch(sb.url + "/rest/v1/sales_orders?select=order_code,status,payment_status,payment_refusal,payment_proof_path&order=created_at.desc&limit=50", { headers: A.headers(t) });
    var rows = r.ok ? await r.json() : [];
    var notes = {};
    rows.forEach(function (o) {
      var text = needsPayment(o) ? (o.payment_refusal ? "Paiement refusé" : "Paiement à envoyer") : o.status === "Rejetée" ? "Commande rejetée" : "";
      if (text) notes[String(o.order_code).replace(/^#/, "")] = text + " — cliquez";
    });
    function apply() {
      list.querySelectorAll(".order-card").forEach(function (card) {
        var code = card.querySelector(".order-code-wrap strong").textContent.replace(/^#/, "");
        if (!notes[code] || card.querySelector(".rt-alert")) return;
        el("div", card, notes[code], "rt-alert").style.cssText = "margin-top:10px;padding:9px;border-radius:10px;background:#DC2626;color:#fff;font-weight:700;text-align:center";
      });
    }
    new MutationObserver(apply).observe(list, { childList: true });
    apply();
  }

  window.ykOrder = { load: load, show: show };

  var list = document.getElementById("allOrdersContainer");
  if (!list) return;
  mark(list).catch(function () {});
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
    if (o && o.order_code) actions(body, o).catch(function () { el("p", body, "Actions indisponibles. Réessayez."); });
  });
})();
