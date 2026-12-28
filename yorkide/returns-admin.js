// YORKIDE — returns-admin.js : vérification des retours, dans l'onglet Commandes de l'admin.
(function () {
  "use strict";
  var tab = document.getElementById("tab-orders");
  if (!tab || !window.YKA) return;
  var Y = window.YKA;
  var ERRORS = { verification_required: "Chwazi eta verifikasyon an anvan.", not_verified: "Pou apwouve, eta a dwe « Verifye ».",
    payment_ref_required: "Antre referans MonCash / NatCash ou verifye a.", amount_over_paid: "Montan an depase sa kliyan an te peye.",
    not_pending: "Demann sa a deja trete.", admin_only: "Kont sa a pa admin." };
  function el(tag, parent, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  var box = el("div", tab, "", "panel-box ykr");
  el("h2", box, "↩️ Demann retou");
  var filter = el("select", box);
  [["pending", "Ap tann"], ["approved", "Apwouve"], ["rejected", "Rejte"]].forEach(function (o) { filter.add(new Option(o[1], o[0])); });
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
      }).catch(function () { if (w) w.close(); alert("Fichye a pa ka louvri."); });
  }
  function button(parent, text, fn, light) { var b = el("button", parent, text, "ykr-btn" + (light ? " ykr-light" : "")); b.type = "button"; b.onclick = fn; return b; }
  function htg(n) { return Number(n || 0).toLocaleString("fr-FR") + " HTG"; }

  function load() {
    if (!Y.token()) return;
    Y.api("rpc/return_admin_list", { method: "POST", body: JSON.stringify({ p_status: filter.value }) })
      .then(render)
      .catch(function (e) { list.textContent = "Lis la pa chaje (" + e.message + "). Èske returns.sql kouri ?"; });
  }
  function render(rows) {
    list.textContent = "";
    if (!rows.length) { el("p", list, "Pa gen demann."); return; }
    rows.forEach(card);
  }
  function card(r) {
    var c = el("div", list, "", "ykr-row");
    var d = el("div", c);
    var TYPE = { exchange: "Echanj", store_credit: "Kredi boutik", refund: "Ranbousman" };
    el("strong", d, "#" + r.order_id + " · " + (r.title || r.product_id) + " × " + r.qty);
    el("small", d, TYPE[r.request_type] + " · " + r.category_group + " · " + r.reason_code + " · " + new Date(r.created_at).toLocaleString("fr-FR"));
    el("small", d, (r.customer_name || "") + " " + (r.customer_phone || ""));
    el("p", d, r.reason);
    el("small", d, "Peman : " + (r.payment_method || "?") + " · referans kliyan : " + (r.payment_tx_id || "—") + " · total " + htg(r.total_amount) + " (livrezon " + htg(r.delivery_fee_htg) + ")" +
      (r.coupon_code ? " · koupon " + r.coupon_code : "") + (r.points_used ? " · " + r.points_used + " pwen" : ""));
    (r.evidence_urls || []).forEach(function (p, i) { button(d, "Prèv " + (i + 1), function () { open("return-evidence", p); }, true); });
    if (r.payment_proof_path) button(d, "Kapti peman", function () { open("payment-proofs", r.payment_proof_path); }, true);
    if (r.status !== "pending") {
      el("small", d, "Verifikasyon : " + r.verification_status + (r.approved_amount_htg != null ? " · " + htg(r.approved_amount_htg) : "") +
        (r.payment_ref_check ? " · ref " + r.payment_ref_check : "") + (r.admin_note ? " · " + r.admin_note : ""));
      return;
    }
    var money = r.request_type !== "exchange";
    el("label", d, "Eta verifikasyon");
    var ver = el("select", d);
    [["", "— poko tcheke —"], ["verified", "Verifye"], ["disputed", "Diskite (pwoblèm ak prèv la)"]].forEach(function (o) { ver.add(new Option(o[1], o[0])); });
    var ref, amount, pts;
    if (money) {
      el("label", d, "Referans MonCash / NatCash ou verifye");
      ref = el("input", d);
      el("label", d, "Montan (maksimòm " + htg(r.max_refund_htg) + ")");
      amount = el("input", d); amount.type = "number"; amount.min = 0; amount.max = r.max_refund_htg; amount.value = r.max_refund_htg;
      pts = check(d, "Remèt pwen kliyan an te sèvi pou atik sa a");
    }
    var stock = check(d, r.stock_tracked ? "Remèt " + r.qty + " nan stock (atik la bon)" : "Stock pa swiv pou atik sa a");
    stock.disabled = !r.stock_tracked;
    el("label", d, "Nòt pou kliyan an");
    var note = el("input", d);
    function decide(decision) {
      if (!ver.value) return alert(ERRORS.verification_required);
      if (!confirm((decision === "approved" ? "APWOUVE" : "REJTE") + " demann " + r.order_id + " ?")) return;
      ok.disabled = no.disabled = true;
      Y.api("rpc/return_admin_decide", { method: "POST", body: JSON.stringify({ p_id: r.id, p_decision: decision, p_verification: ver.value,
        p_payment_ref: ref ? ref.value : null, p_amount: amount && amount.value !== "" ? Number(amount.value) : null,
        p_restock: stock.checked, p_restore_points: Boolean(pts && pts.checked), p_note: note.value || null }) })
        .then(function (res) {
          if (res && res.amount != null) alert("Anrejistre. Ou dwe voye / kredite " + htg(res.amount) + " alamen.");
          load();
        })
        .catch(function (e) {
          var k = Object.keys(ERRORS).filter(function (x) { return e.message.indexOf(x) >= 0; })[0];
          alert(k ? ERRORS[k] : e.message); ok.disabled = no.disabled = false;
        });
    }
    var ok = button(d, "Apwouve", function () { decide("approved"); });
    var no = button(d, "Rejte", function () { decide("rejected"); }, true);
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
