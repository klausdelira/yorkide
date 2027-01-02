// YORKIDE — paj Retour : yon bouton "Retour" sou chak komand "Livré".
// Pa modifye okenn lot script : li itilize form retou returns-client.js la.
(function () {
  "use strict";
  var list = document.getElementById("returnOrders");
  if (!list) return;

  function el(tag, parent, text, cls) {
    var e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }

  async function loadOrders() {
    var A = window.YorkideAuth, sb = window.YORKIDE_SUPABASE;
    var t = A && A.enabled && sb ? await A.token() : null;
    if (!t) return el("p", list, "Connectez-vous à votre compte pour voir vos articles livrés.");
    var r = await fetch(sb.url + "/rest/v1/sales_orders?select=id,order_code,items&status=eq." + encodeURIComponent("Livré") + "&order=created_at.desc&limit=50", { headers: A.headers(t) });
    if (!r.ok) throw new Error("load");
    var orders = await r.json();
    if (!orders.length) el("p", list, "Aucune commande livrée pour le moment.");
    orders.forEach(function (o) {
      var card = el("article", list, "", "rt-card");
      el("strong", card, "Commande #" + String(o.order_code).replace(/^#/, ""));
      (o.items || []).forEach(function (i) { el("div", card, (i.title || "Produit") + " × " + (i.qty || 1)); });
      var b = el("button", card, "↩️ Retour", "ykr-btn rt-btn");
      b.type = "button";
      b.onclick = function () { policy([o.order_code, o.id]); };
    });
  }

  function dialog(title, tag) {
    var overlay = el("div", document.body, "", "ykr-overlay");
    var box = el(tag || "div", overlay, "", "ykr-modal");
    el("h2", box, title);
    var body = el("div", box);
    var close = el("button", box, "Fermer", "ykr-btn ykr-light");
    close.type = "button";
    close.onclick = function () { overlay.remove(); };
    return { overlay: overlay, box: box, body: body, close: close };
  }

  function policy(ids) {
    var d = dialog("Politique de retour");
    var ul = el("ul", d.body);
    [
      "Électronique et accessoires : 72 heures après la livraison.",
      "Mode et autres articles : 7 jours, avec étiquettes et emballage.",
      "Parfum, sous-vêtement, hygiène, beauté, cheveux, vente finale : pas de retour, sauf erreur de livraison (72 heures).",
      "Photos ou vidéos obligatoires. Yorkide analyse chaque dossier avant de décider.",
      "Transport à votre charge, sauf erreur ou défaut venant de Yorkide."
    ].forEach(function (t) { el("li", ul, t); });
    var a = el("a", d.body, "Lire la politique complète");
    a.href = "retours.html";
    var ok = el("button", d.body, "J'accepte, continuer", "ykr-btn");
    ok.type = "button";
    ok.onclick = function () { d.overlay.remove(); request(ids).catch(function () { alert("Chargement impossible. Réessayez."); }); };
  }

  var ERRORS = {
    payment_not_verified: "paiement pas encore vérifié",
    deadline_passed: "délai expiré",
    already_requested: "demande déjà envoyée",
    no_return_item: "seule l'erreur de livraison est acceptée",
    refund_not_allowed: "remboursement non autorisé",
    reason_required: "explication trop courte",
    evidence_required: "photos ou vidéos manquantes"
  };

  function blocked(r) {
    if (r.request && r.request.status !== "rejected") return "Demande déjà envoyée";
    if (!r.open || Date.now() > Date.parse(r.deadline_at)) return "Délai de retour expiré";
    if (!r.paid_ok) return "Paiement pas encore vérifié";
    return "";
  }

  function select(parent, label, options) {
    el("label", parent, label);
    var s = el("select", parent);
    options.forEach(function (o) { s.add(new Option(o[1], o[0])); });
    return s;
  }

  // Yon sèl fòm pou youn, plizyè atik oswa tout koli a
  async function request(ids) {
    var A = window.YorkideAuth, sb = window.YORKIDE_SUPABASE;
    var t = await A.token();
    function head(type) { var h = { apikey: sb.anonKey, Authorization: "Bearer " + t }; if (type) h["Content-Type"] = type; return h; }
    function rpc(name, body) {
      return fetch(sb.url + "/rest/v1/rpc/" + name, { method: "POST", headers: head("application/json"), body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) {
          if (!r.ok) throw new Error(ERRORS[d && d.message] || "demande impossible");
          return d;
        }); });
    }
    var code = String(ids[0]).replace(/^#/, "");
    var res = await Promise.all([window.ykOrder.load(code), rpc("return_overview", {})]);
    var rows = (res[1] || []).filter(function (r) {
      return ids.some(function (id) { return String(r.order_id).replace(/^#/, "") === String(id).replace(/^#/, ""); });
    });
    var d = dialog("Retour — commande #" + code, "form");
    window.ykOrder.show(d.body, res[0]);
    var f = d.body;
    el("h2", f, "Que voulez-vous retourner ?");
    var free = rows.filter(function (r) { return !blocked(r); });
    if (!free.length) el("p", f, "Aucun article de cette commande ne peut être retourné pour le moment.");
    var all = null;
    if (free.length > 1) { var al = el("label", f); all = el("input", al); all.type = "checkbox"; al.append(" Tout le colis"); }
    var picks = [];
    rows.forEach(function (r) {
      var wrap = el("div", f, "", "ykr-row");
      var lab = el("label", wrap);
      var box = el("input", lab); box.type = "checkbox";
      lab.append(" " + r.title + " × " + r.qty);
      if (blocked(r)) { box.disabled = true; el("small", wrap, blocked(r)); return; }
      var qty = el("input", wrap); qty.type = "number"; qty.min = 1; qty.max = r.qty; qty.value = r.qty; qty.style.width = "70px";
      if (r.category_group === "no_return") el("small", wrap, "Erreur de livraison uniquement");
      picks.push({ r: r, box: box, qty: qty });
    });
    if (all) all.onchange = function () { picks.forEach(function (p) { p.box.checked = all.checked; }); types(); };
    if (!free.length) return;

    var reasonCode = select(f, "Motif", [["defective", "Article défectueux"], ["delivery_error", "Erreur de livraison"], ["size_color", "Taille ou couleur"], ["changed_mind", "J'ai changé d'avis"]]);
    var type = select(f, "Solution souhaitée", []);
    function chosen() { return picks.filter(function (p) { return p.box.checked; }); }
    function types() {
      var keep = type.value, c = reasonCode.value, sel = chosen();
      var list = [["exchange", "Échange (recommandé)"], ["store_credit", "Crédit boutique"]];
      if (c === "defective" || c === "delivery_error" || (c === "size_color" && sel.length && sel.every(function (p) { return p.r.out_of_stock; }))) list.push(["refund", "Remboursement"]);
      type.textContent = "";
      list.forEach(function (o) { type.add(new Option(o[1], o[0])); });
      if (list.some(function (o) { return o[0] === keep; })) type.value = keep;
    }
    f.addEventListener("change", function (e) { if (e.target !== type) types(); });
    types();
    el("label", f, "Expliquez le problème");
    var reason = el("textarea", f); reason.rows = 3; reason.required = true; reason.minLength = 5; reason.maxLength = 600;
    el("label", f, "Photos ou vidéos (1 à 4, 50 Mo maximum chacune)");
    var files = el("input", f); files.type = "file"; files.multiple = true; files.required = true;
    files.accept = "image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime";
    var msg = el("div", f, "", "ykr-msg");
    var send = el("button", f, "Envoyer la demande", "ykr-btn"); send.type = "submit";

    d.box.onsubmit = async function (e) {
      e.preventDefault();
      var sel = chosen(), list = Array.from(files.files);
      if (!sel.length) { msg.textContent = "Choisissez au moins un article."; return; }
      if (reasonCode.value !== "delivery_error" && sel.some(function (p) { return p.r.category_group === "no_return"; })) { msg.textContent = "Un article choisi n'accepte que l'erreur de livraison."; return; }
      if (!list.length || list.length > 4 || list.some(function (x) { return x.size > 52428800; })) { msg.textContent = "Ajoutez 1 à 4 fichiers de 50 Mo maximum."; return; }
      send.disabled = true; msg.textContent = "Envoi en cours…";
      var done = [], failed = [];
      try {
        var uid = JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub;
        var paths = [];
        for (var i = 0; i < list.length; i++) {
          var path = uid + "/" + Date.now() + "-" + i + "." + (list[i].name.split(".").pop().replace(/[^a-z0-9]/gi, "").toLowerCase() || "jpg");
          var up = await fetch(sb.url + "/storage/v1/object/return-evidence/" + path, { method: "POST", headers: head(list[i].type), body: list[i] });
          if (!up.ok) throw new Error("upload");
          paths.push(path);
        }
        for (var p of sel) {
          try {
            await rpc("return_create", { p_order: p.r.order_id, p_product: p.r.product_id, p_type: type.value, p_reason_code: reasonCode.value, p_reason: reason.value, p_qty: Number(p.qty.value), p_evidence: paths });
            done.push(p.r.title); p.box.checked = false; p.box.disabled = true;
          } catch (err) { failed.push(p.r.title + " : " + err.message); }
        }
      } catch (err) { msg.textContent = "Envoi du fichier refusé. Réessayez."; send.disabled = false; return; }
      msg.textContent = (done.length ? "Demande envoyée pour : " + done.join(", ") + ". " : "") + (failed.length ? "Non envoyé — " + failed.join(" ; ") : "");
      send.disabled = !failed.length;
      if (done.length) d.close.onclick = function () { location.reload(); };
    };
  }

  // En cours / Accepté / Refusé : demann retou yo
  var tabs = document.querySelectorAll("#returnFilterBar .st-tab");
  var panel = el("section", null, "", "rt-demandes");
  list.parentNode.insertBefore(panel, list);
  var active = "";

  function showRequests() {
    list.style.display = active ? "none" : "";
    panel.textContent = "";
    tabs.forEach(function (t) { t.classList.toggle("active", t.dataset.demande === active); });
    if (!active) return;
    document.querySelectorAll(".suivi-main > .ykr .ykr-row").forEach(function (row) {
      if (row.textContent.indexOf("Demande " + active) === -1) return;
      var copy = panel.appendChild(row.cloneNode(true));
      var btn = copy.querySelector("button");
      if (btn) btn.onclick = function () { row.querySelector("button").click(); };
    });
    if (!panel.children.length) el("p", panel, "Aucune demande dans cette catégorie.");
  }
  tabs.forEach(function (t) {
    t.onclick = function () { active = active === t.dataset.demande ? "" : t.dataset.demande; showRequests(); };
  });
  // mete lis la ajou lè demann yo chaje oswa chanje
  new MutationObserver(function (changes) {
    if (changes.some(function (c) { return !panel.contains(c.target); })) showRequests();
  }).observe(list.parentNode, { childList: true });

  loadOrders().catch(function () { el("p", list, "Chargement impossible. Réessayez."); });
})();
