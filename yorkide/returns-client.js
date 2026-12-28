// YORKIDE — returns-client.js : retours sur la page Suivi + résumé sur la page Produit.
(function () {
  "use strict";
  var sb = window.YORKIDE_SUPABASE || {};
  if (!sb.url) return;
  var RULES = {
    electronics: "Électronique / accessoires : demande sous 72 heures après la livraison.",
    fashion: "Mode et autres articles : demande sous 7 jours après la livraison (étiquettes et emballage conservés).",
    no_return: "Article non retournable (hygiène, parfum, sous-vêtement, cheveux ou vente finale), sauf erreur de livraison signalée sous 72 heures."
  };
  var ERRORS = {
    payment_not_verified: "Le paiement de cette commande n'est pas encore vérifié.",
    deadline_passed: "Délai de retour expiré.",
    already_requested: "Une demande existe déjà pour cet article.",
    no_return_item: "Cet article n'accepte que le motif « erreur de livraison ».",
    refund_not_allowed: "Remboursement possible seulement pour un défaut, une erreur de livraison ou un article indisponible.",
    reason_required: "Expliquez le problème (au moins 5 caractères).",
    evidence_required: "Ajoutez 1 à 4 photos ou vidéos."
  };
  function el(tag, parent, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function policyLink(parent) { var a = el("a", parent, "Voir la politique de retour"); a.href = "retours.html"; }
  function headers(t) { return { apikey: sb.anonKey, Authorization: "Bearer " + (t || sb.anonKey), "Content-Type": "application/json" }; }
  function rpc(name, body, t) {
    return fetch(sb.url + "/rest/v1/rpc/" + name, { method: "POST", headers: headers(t), body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) {
        if (!r.ok) throw new Error(ERRORS[d && d.message] || "Demande impossible. Réessayez.");
        return d;
      }); });
  }

  // ---------- Page produit ----------
  function productSummary() {
    var anchor = document.getElementById("sec-recommande");
    if (!anchor || typeof YORKIDE_PRODUCTS === "undefined") return;
    var id = new URLSearchParams(location.search).get("id");
    var p = YORKIDE_PRODUCTS.filter(function (x) { return String(x.id) === String(id); })[0] || YORKIDE_PRODUCTS[0];
    if (!p) return;
    var box = el("section", null, "", "ykr");
    anchor.parentNode.insertBefore(box, anchor);
    el("h2", box, "Retours et échanges");
    var text = el("p", box, "Les délais dépendent du type d'article.");
    policyLink(box);
    rpc("yk_return_group", { p_category: p.category || "", p_sub: p.subCategory || "", p_sku: String(p.id) })
      .then(function (g) { if (RULES[g]) text.textContent = RULES[g]; }).catch(function () {});
  }

  // ---------- Page suivi ----------
  var box;
  function token() { var A = window.YorkideAuth; return A && A.enabled ? A.token() : Promise.resolve(null); }
  function load() {
    var main = document.querySelector(".suivi-main");
    if (!main) return;
    token().then(function (t) {
      if (!t) return;
      return rpc("return_overview", {}, t).then(function (rows) { render(main, rows || []); });
    }).catch(function () {});
  }
  function render(main, rows) {
    if (box) box.remove();
    if (!rows.length) return;
    box = el("section", null, "", "ykr");
    var after = main.querySelector(".filter-card");
    main.insertBefore(box, after ? after.nextSibling : main.firstChild);
    el("h2", box, "Articles livrés : retours et échanges");
    policyLink(box);
    rows.forEach(function (r) {
      var row = el("div", box, "", "ykr-row");
      if (r.img) { var img = el("img", row); img.src = r.img; img.alt = ""; }
      var c = el("div", row);
      el("strong", c, r.title + " × " + r.qty);
      el("small", c, "Commande " + r.order_id + " · jusqu'au " + new Date(r.deadline_at).toLocaleString("fr-FR"));
      var q = r.request;
      if (q) {
        var label = { pending: "en cours d'examen", approved: "approuvée", rejected: "refusée" }[q.status];
        el("small", c, "Demande " + label + (q.amount != null ? " · " + Number(q.amount).toLocaleString("fr-FR") + " HTG" : "") + (q.note ? " · " + q.note : ""));
        if (q.status !== "rejected") return;
      }
      if (!r.open || Date.now() > Date.parse(r.deadline_at)) return el("div", c, "Délai de retour expiré", "ykr-expired");
      if (!r.paid_ok) return el("small", c, "Retour disponible après vérification du paiement.");
      var b = el("button", c, r.category_group === "no_return" ? "Signaler une erreur de livraison" : "Demander un retour / échange", "ykr-btn");
      b.type = "button";
      b.onclick = function () { modal(r); };
    });
  }

  function options(select, list) { list.forEach(function (o) { select.add(new Option(o[1], o[0])); }); }
  function modal(r) {
    var overlay = el("div", document.body, "", "ykr-overlay");
    var m = el("form", overlay, "", "ykr-modal");
    el("h2", m, r.title);
    el("label", m, "Motif");
    var code = el("select", m);
    options(code, r.category_group === "no_return" ? [["delivery_error", "Erreur de livraison (mauvais article ou abîmé)"]]
      : [["defective", "Article défectueux"], ["delivery_error", "Erreur de livraison"], ["size_color", "Taille ou couleur"], ["changed_mind", "J'ai changé d'avis"]]);
    el("label", m, "Solution souhaitée");
    var type = el("select", m);
    function types() {
      var keep = type.value;
      type.textContent = "";
      var list = [["exchange", "Échange (recommandé)"], ["store_credit", "Crédit boutique"]];
      if (code.value === "defective" || code.value === "delivery_error" || (code.value === "size_color" && r.out_of_stock)) list.push(["refund", "Remboursement"]);
      options(type, list);
      if (list.some(function (x) { return x[0] === keep; })) type.value = keep;
    }
    code.onchange = types; types();
    el("label", m, "Quantité");
    var qty = el("input", m); qty.type = "number"; qty.min = 1; qty.max = r.qty; qty.value = r.qty; qty.required = true;
    el("label", m, "Expliquez le problème");
    var reason = el("textarea", m); reason.rows = 3; reason.required = true; reason.minLength = 5; reason.maxLength = 600;
    el("label", m, "Photos ou vidéos (1 à 4, 50 Mo maximum chacune)");
    el("small", m, r.category_group === "electronics" ? "Montrez le déballage et un test de l'appareil." : "Montrez les étiquettes, l'emballage et l'état de l'article.");
    var files = el("input", m); files.type = "file"; files.multiple = true; files.required = true;
    files.accept = "image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime";
    var msg = el("div", m, "", "ykr-msg");
    var send = el("button", m, "Envoyer la demande", "ykr-btn"); send.type = "submit";
    var close = el("button", m, "Fermer", "ykr-btn ykr-light"); close.type = "button";
    close.onclick = function () { overlay.remove(); };

    m.onsubmit = function (e) {
      e.preventDefault();
      var list = Array.prototype.slice.call(files.files);
      if (!list.length || list.length > 4) { msg.textContent = ERRORS.evidence_required; return; }
      if (list.some(function (f) { return f.size > 52428800; })) { msg.textContent = "Fichier trop lourd (50 Mo maximum)."; return; }
      send.disabled = true; msg.textContent = "Envoi en cours…";
      token().then(function (t) {
        var uid = JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub;
        var paths = [];
        return list.reduce(function (chain, f, i) {
          return chain.then(function () {
            var path = uid + "/" + Date.now() + "-" + i + "." + ((f.name.split(".").pop() || "jpg").replace(/[^a-z0-9]/gi, "").toLowerCase() || "jpg");
            return fetch(sb.url + "/storage/v1/object/return-evidence/" + path, { method: "POST", headers: { apikey: sb.anonKey, Authorization: "Bearer " + t, "Content-Type": f.type }, body: f })
              .then(function (x) { if (!x.ok) throw new Error("Envoi du fichier refusé. Réessayez."); paths.push(path); });
          });
        }, Promise.resolve()).then(function () {
          return rpc("return_create", { p_order: r.order_id, p_product: r.product_id, p_type: type.value, p_reason_code: code.value, p_reason: reason.value, p_qty: Number(qty.value), p_evidence: paths }, t);
        });
      }).then(function () { overlay.remove(); load(); })
        .catch(function (err) { msg.textContent = err.message; send.disabled = false; });
    };
  }

  productSummary();
  load();
})();
