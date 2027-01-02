// YORKIDE — returns-admin.js : vérification des retours, dans l'onglet Commandes de l'admin.
(function () {
  "use strict";
  var tab = document.getElementById("tab-orders");
  if (!tab || !window.YKA) return;
  var Y = window.YKA;
  var ERRORS = { verification_required: "Choisissez d’abord l’état de vérification.", not_verified: "Pour approuver, l’état doit être « Vérifié ».",
    payment_ref_required: "Saisissez la référence MonCash / NatCash vérifiée.", amount_over_paid: "Le montant dépasse ce que le client a payé.",
    not_pending: "Cette demande est déjà traitée.", admin_only: "Ce compte n’est pas administrateur." };
  function el(tag, parent, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  var box = el("div", tab, "", "panel-box ykr");
  el("h2", box, "↩️ Demandes de retour");
  var filter = el("select", box);
  [["pending", "En attente"], ["approved", "Approuvées"], ["rejected", "Rejetées"]].forEach(function (o) { filter.add(new Option(o[1], o[0])); });
  var list = el("div", box);
  filter.onchange = load;

  function open(bucket, path) {
    var w = window.open("", "_blank");
    Y.request("/storage/v1/object/sign/" + bucket + "/" + path, { method: "POST", body: JSON.stringify({ expiresIn: 300 }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.signedURL) throw new Error();
        var url = window.YORKIDE_SUPABASE.url + "/storage/v1" + d.signedURL;
        if (w) w.location = url; else location.href = url;
      }).catch(function () { if (w) w.close(); alert("Impossible d’ouvrir le fichier."); });
  }
  function button(parent, text, fn, light) { var b = el("button", parent, text, "ykr-btn" + (light ? " ykr-light" : "")); b.type = "button"; b.onclick = fn; return b; }
  function htg(n) { return Number(n || 0).toLocaleString("fr-FR") + " HTG"; }

  function load() {
    if (!Y.token()) return;
    Y.api("rpc/return_admin_list", { method: "POST", body: JSON.stringify({ p_status: filter.value }) })
      .then(render)
      .catch(function (e) { list.textContent = "Chargement de la liste impossible (" + e.message + "). returns.sql a-t-il été exécuté ?"; });
  }
  function render(rows) {
    list.textContent = "";
    if (!rows.length) { el("p", list, "Aucune demande."); return; }
    rows.forEach(card);
  }
  function card(r) {
    var c = el("div", list, "", "ykr-row");
    var d = el("div", c);
    var TYPE = { exchange: "Échange", store_credit: "Crédit boutique", refund: "Remboursement" };
    el("strong", d, "#" + r.order_id + " · " + (r.title || r.product_id) + " × " + r.qty);
    el("small", d, TYPE[r.request_type] + " · " + r.category_group + " · " + r.reason_code + " · " + new Date(r.created_at).toLocaleString("fr-FR"));
    el("small", d, (r.customer_name || "") + " " + (r.customer_phone || ""));
    el("p", d, r.reason);
    el("small", d, "Paiement : " + (r.payment_method || "?") + " · référence client : " + (r.payment_tx_id || "—") + " · total " + htg(r.total_amount) + " (livraison " + htg(r.delivery_fee_htg) + ")" +
      (r.coupon_code ? " · coupon " + r.coupon_code : "") + (r.points_used ? " · " + r.points_used + " points" : ""));
    (r.evidence_urls || []).forEach(function (p, i) { button(d, "Preuve " + (i + 1), function () { open("return-evidence", p); }, true); });
    if (r.payment_proof_path) button(d, "Capture du paiement", function () { open("payment-proofs", r.payment_proof_path); }, true);
    if (r.status !== "pending") {
      el("small", d, "Vérification : " + r.verification_status + (r.approved_amount_htg != null ? " · " + htg(r.approved_amount_htg) : "") +
        (r.payment_ref_check ? " · ref " + r.payment_ref_check : "") + (r.admin_note ? " · " + r.admin_note : ""));
      return;
    }
    var money = r.request_type !== "exchange";
    el("label", d, "État de vérification");
    var ver = el("select", d);
    [["", "— pas encore vérifié —"], ["verified", "Vérifié"], ["disputed", "Contesté (problème avec la preuve)"]].forEach(function (o) { ver.add(new Option(o[1], o[0])); });
    var ref, amount, pts;
    if (money) {
      el("label", d, "Référence MonCash / NatCash vérifiée");
      ref = el("input", d);
      el("label", d, "Montant (maximum " + htg(r.max_refund_htg) + ")");
      amount = el("input", d); amount.type = "number"; amount.min = 0; amount.max = r.max_refund_htg; amount.value = r.max_refund_htg;
      pts = check(d, "Rendre les points utilisés pour cet article");
    }
    var stock = check(d, r.stock_tracked ? "Remettre " + r.qty + " en stock (article en bon état)" : "Stock non suivi pour cet article");
    stock.disabled = !r.stock_tracked;
    el("label", d, "Note pour le client");
    var note = el("input", d);
    function decide(decision) {
      if (!ver.value) return alert(ERRORS.verification_required);
      if (!confirm((decision === "approved" ? "APPROUVER" : "REJETER") + " la demande " + r.order_id + " ?")) return;
      ok.disabled = no.disabled = true;
      Y.api("rpc/return_admin_decide", { method: "POST", body: JSON.stringify({ p_id: r.id, p_decision: decision, p_verification: ver.value,
        p_payment_ref: ref ? ref.value : null, p_amount: amount && amount.value !== "" ? Number(amount.value) : null,
        p_restock: stock.checked, p_restore_points: Boolean(pts && pts.checked), p_note: note.value || null }) })
        .then(function (res) {
          if (res && res.amount != null) alert("Enregistré. À envoyer / créditer à la main : " + htg(res.amount) + ".");
          load();
        })
        .catch(function (e) {
          var k = Object.keys(ERRORS).filter(function (x) { return e.message.indexOf(x) >= 0; })[0];
          alert(k ? ERRORS[k] : e.message); ok.disabled = no.disabled = false;
        });
    }
    var ok = button(d, "Approuver", function () { decide("approved"); });
    var no = button(d, "Rejeter", function () { decide("rejected"); }, true);
  }
  function check(parent, text) {
    var l = el("label", parent), i = el("input", l);
    i.type = "checkbox"; l.appendChild(document.createTextNode(" " + text));
    return i;
  }

  load();
  // apre koneksyon admin lan : rechaje lè yo louvri onglet Commandes la
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest('[data-tab="tab-orders"]')) load(); });
})();
