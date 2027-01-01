// YORKIDE — paj Retour : yon bouton "Retour" sou chak komand "Livré".
// Pa modifye okenn lot script : li itilize form retou returns-client.js la.
(function () {
  "use strict";
  var list = document.getElementById("allOrdersContainer");
  if (!list) return;

  function el(tag, parent, text, cls) {
    var e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }

  function addButtons() {
    list.querySelectorAll(".order-card").forEach(function (card) {
      var badge = card.querySelector(".order-card-top > span");
      if (!badge || badge.textContent.trim().toLowerCase() !== "livré" || card.querySelector(".rt-btn")) return;
      var code = card.querySelector(".order-code-wrap strong").textContent.replace(/^#/, "");
      var b = el("button", card, "↩️ Retour", "ykr-btn rt-btn");
      b.type = "button";
      b.onclick = function () { policy(code); };
    });
  }

  function dialog(title) {
    var overlay = el("div", document.body, "", "ykr-overlay");
    var box = el("div", overlay, "", "ykr-modal");
    el("h2", box, title);
    var body = el("div", box);
    var close = el("button", box, "Fermer", "ykr-btn ykr-light");
    close.type = "button";
    close.onclick = function () { overlay.remove(); };
    return { overlay: overlay, body: body };
  }

  function policy(code) {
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
    ok.onclick = function () { d.overlay.remove(); articles(code); };
  }

  function articles(code) {
    // Komand lan ka idantifye pa kod li oswa pa id li
    var ids = [code];
    (typeof cachedOrders !== "undefined" ? cachedOrders : []).forEach(function (o) {
      if (String(o.code || o.id).replace(/^#/, "") === code) ids.push(o.id, o.rawId);
    });
    var rows = Array.prototype.filter.call(document.querySelectorAll(".suivi-main .ykr-row"), function (row) {
      return ids.some(function (id) { return id && row.textContent.indexOf("Commande " + String(id).replace(/^#/, "") + " ·") > -1; });
    });
    var d = dialog("Choisissez l'article");
    if (!rows.length) el("p", d.body, "Aucun article disponible pour cette commande. Vérifiez que vous êtes connecté, ou contactez le support.");
    rows.forEach(function (row) {
      var copy = row.cloneNode(true);
      d.body.appendChild(copy);
      var btn = copy.querySelector("button");
      if (btn) btn.onclick = function () { d.overlay.remove(); row.querySelector("button").click(); };
    });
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

  // sèlman komand "Livré" yo parèt sou paj sa a
  if (typeof activeStatusFilter !== "undefined" && typeof renderOrdersList === "function") {
    activeStatusFilter = "Livré";
    renderOrdersList();
  }

  new MutationObserver(addButtons).observe(list, { childList: true });
  addButtons();
})();
