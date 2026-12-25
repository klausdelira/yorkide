// Zòn livrezon yo: yon sèl sous (tab delivery_zones nan Supabase)
(function () {
  var sb = window.YORKIDE_SUPABASE, old = localStorage.getItem("ykZones"), list = JSON.parse(old || "null") || [
    ["Pétion-Ville — Bois Moquette", 100], ["Pétion-Ville — Centre", 150], ["Delma (1 à 75)", 150],
    ["Tabarre / Croix-des-Bouquets", 250], ["Retrait sur place — Yorkide", 0]];
  var fees = window.YORKIDE_ZONES = {};
  list.forEach(function (z) { fees[z[0]] = z[1]; });
  var saved = localStorage.getItem("yorkideDeliveryZone");
  // Zòn admin an retire: pran premye zòn ki aktif la
  if (old && saved && !(saved in fees)) { saved = list[0][0]; localStorage.setItem("yorkideDeliveryZone", saved); localStorage.removeItem("yorkideFullAddress"); }
  if (saved in fees) localStorage.setItem("yorkideDeliveryFeeHtg", fees[saved]);
  function el(tag, text) { var e = document.createElement(tag); e.textContent = text; return e; }
  function fill(id, withPipe) {
    var s = document.getElementById(id); if (!s) return;
    var other = s.querySelector('option[value$="|TBD"]');
    s.textContent = "";
    list.forEach(function (z) {
      var o = el("option", z[0] + " (" + z[1] + " HTG)");
      o.value = withPipe ? z[0] + "|" + z[1] : z[0]; o.dataset.fee = z[1]; s.appendChild(o);
    });
    if (other) s.appendChild(other);
  }
  fill("ycEditZone"); fill("regZone", true);
  var box = document.getElementById("zoneOptionsList");
  if (box) {
    box.querySelectorAll(".zone-choice[data-addr]").forEach(function (b) { b.remove(); });
    list.forEach(function (z) {
      var b = el("button", ""); b.type = "button"; b.className = "zone-choice"; b.dataset.addr = z[0]; b.dataset.fee = z[1];
      b.append(el("span", z[0]), el("strong", z[1] + " HTG"));
      b.onclick = function () { window.pickAddressZone(b); };
      box.appendChild(b);
    });
  }
  var ul = document.getElementById("condZones");
  if (ul) { ul.textContent = ""; list.forEach(function (z) { ul.appendChild(el("li", z[0] + " : " + z[1] + " HTG")); }); }
  fetch(sb.url + "/rest/v1/delivery_zones?is_active=eq.true&select=zone,fee_htg&order=fee_htg,zone", { cache: "no-store", headers: { apikey: sb.anonKey } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || !d.length) return;
      var now = JSON.stringify(d.map(function (r) { return [r.zone, Number(r.fee_htg)]; }));
      if (now !== old) { localStorage.setItem("ykZones", now); location.reload(); }
    }).catch(function () {});
})();
