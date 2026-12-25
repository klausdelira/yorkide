// Lecture des commandes et des clients pour l'administration
(function () {
  "use strict";
  var SOLD = ["Validée", "En préparation", "En livraison", "Livré"];
  // Toutes les commandes, par paquets de 1000
  function orders(from, acc) {
    from = from || 0; acc = acc || [];
    return YKA.api("sales_orders?select=*&order=created_at.desc&limit=1000&offset=" + from).then(function (l) {
      acc = acc.concat(l);
      return l.length === 1000 ? orders(from + 1000, acc) : acc;
    });
  }
  window.YKD = {
    orders: orders,
    total: function (o) { return Number(o.expected_total_htg != null ? o.expected_total_htg : o.total_amount) || 0; },
    isSale: function (o) { return o.status !== "Rejetée" && o.status !== "Annulée" && (o.payment_status === "paid" || SOLD.indexOf(o.status) >= 0); },
    items: function (o) { return Array.isArray(o.items) ? o.items : []; },
    money: function (n) { return Math.round(n).toLocaleString("fr-FR") + " HTG"; },
    date: function (s) { return s ? new Date(s).toLocaleDateString("fr-FR") : ""; }
  };
})();
