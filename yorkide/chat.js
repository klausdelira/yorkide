(function () {
  var b = document.body, admin = b.dataset.admin === "1", channel = b.dataset.channel, user = null;
  if (admin && !sessionStorage.getItem("yorkideAdminJwt")) return;
  var cfg = window.YORKIDE_SUPABASE, $ = function (i) { return document.getElementById(i); };
  function token() { return admin ? Promise.resolve(sessionStorage.getItem("yorkideAdminJwt")) : window.YorkideAuth.token(); }
  function api(path, body) {
    return token().then(function (t) {
      if (!t) throw new Error(admin ? "Connectez-vous sur la page Admin." : "Connectez-vous depuis la page « Vous ».");
      return fetch(cfg.url + "/rest/v1/" + path, {
        method: body ? "POST" : "GET",
        headers: { apikey: cfg.anonKey, Authorization: "Bearer " + t, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: body ? JSON.stringify(body) : undefined
      });
    }).then(function (r) {
      if (!r.ok) throw new Error("Erreur " + r.status + ". Réessayez.");
      return body ? null : r.json();
    });
  }
  var names = {};
  if (admin) token().then(function (t) {
    return t && fetch(cfg.url + "/rest/v1/rpc/yk_nego_list", { method: "POST", headers: { apikey: cfg.anonKey, Authorization: "Bearer " + t } });
  }).then(function (r) { return r && r.ok ? r.json() : []; }).then(function (l) {
    l.forEach(function (c) { names[c.uid] = c.name || c.phone; });
  }).catch(function () {});
  function add(box, cls, text) { var d = document.createElement("div"); d.className = cls; d.textContent = text; box.appendChild(d); return d; }
  function fail(e) { $("state").textContent = e.message; }
  function load() {
    api("yk_messages?select=*&order=created_at.desc&limit=300" + "&channel=eq." + channel).then(function (rows) {
      rows.reverse(); $("state").textContent = rows.length ? "" : "Aucun message pour le moment.";
      $("list").textContent = "";
      if (admin) {
        $("threads").textContent = ""; var seen = {};
        rows.slice().reverse().forEach(function (m) {
          var k = m.user_id + "|" + m.channel; if (seen[k]) return; seen[k] = 1;
          var btn = add($("threads"), m.user_id === user ? "thread on" : "thread",
            (names[m.user_id] || "Client " + m.user_id.slice(0, 6)) + (m.from_staff ? "" : " • à répondre"));
          btn.onclick = function () { user = m.user_id; channel = m.channel; load(); };
        });
        if (!rows.length) $("threads").textContent = "Aucune conversation.";
        else if (!user) $("state").textContent = "Touchez une conversation pour l'ouvrir.";
        rows = rows.filter(function (m) { return m.user_id === user && m.channel === channel; });
      }
      rows.forEach(function (m) { add($("list"), "msg " + (m.from_staff === admin ? "me" : "them"), m.body); });
    }).catch(fail);
    if (!admin) api("yk_notifications?select=body&order=created_at.desc&limit=3").then(function (n) {
      $("notifs").textContent = ""; n.forEach(function (x) { add($("notifs"), "notif", x.body); });
    }).catch(fail);
  }
  $("send").onclick = function () {
    var text = $("text").value.trim(); if (!text || (admin && !user)) return;
    var row = { channel: channel, body: text };
    if (admin) { row.user_id = user; row.from_staff = true; }
    $("send").disabled = true;
    api("yk_messages", row).then(function () { $("text").value = ""; load(); }).catch(fail)
      .then(function () { $("send").disabled = false; });
  };
  $("text").value = new URLSearchParams(location.search).get("m") || "";
  if (!admin && channel === "nego") token().then(function (t) {
    return t && fetch(cfg.url + "/rest/v1/rpc/yk_nego_open", { method: "POST", headers: { apikey: cfg.anonKey, Authorization: "Bearer " + t } }).then(function (r) { return r.json(); }).then(function (v) {
      if (v === false) { $("send").disabled = true; $("notifs").insertAdjacentHTML("beforebegin", '<p class="notif">🔒 Négociation verrouillée : il faut une commande en gros validée. <a href="index.html">Voir les produits</a></p>'); }
    });
  }).catch(function () {});
  load(); setInterval(load, 8000);
})();
