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
    setTimeout(function () { lock(); activation(); }, 500);
    api("yk_messages?select=*&order=created_at.desc&limit=300" + (admin ? "" : "&channel=eq." + channel)).then(function (rows) {
      rows.reverse(); $("state").textContent = rows.length ? "" : "Aucun message pour le moment.";
      $("list").textContent = "";
      if (admin) {
        if (!user && rows.length) { var latest = rows[rows.length - 1]; user = latest.user_id; channel = latest.channel; }
        $("threads").textContent = ""; var seen = {};
        rows.slice().reverse().forEach(function (m) {
          if (m.from_staff && m.body.indexOf("Yorkide : nous avons bien reçu") === 0) return;
          var k = m.user_id + "|" + m.channel; if (seen[k]) return; seen[k] = 1;
          var btn = add($("threads"), m.user_id === user ? "thread on" : "thread",
            (names[m.user_id] || "Client " + m.user_id.slice(0, 6)) + (m.from_staff ? "" : " • à répondre"));
          btn.onclick = function () { user = m.user_id; channel = m.channel; load(); };
        });
        if (!rows.length) $("threads").textContent = "Aucune conversation.";
        else if (!user) $("state").textContent = "Touchez une conversation pour l'ouvrir.";
        rows = rows.filter(function (m) { return m.user_id === user && m.channel === channel; });
      }
      rows.forEach(function (m) { if (!admin && Date.now() < holdUntil && m.from_staff && m.body.indexOf("Yorkide : nous avons bien reçu") === 0) return; var mine = m.from_staff === admin, b = add($("list"), "msg " + (mine ? "me" : "them"), m.body); add(b, "", (mine ? "✓ Envoyé · " : "") + new Date(m.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })).style.cssText = "font-size:11px;opacity:.65;text-align:right"; });
    }).catch(fail);
    if (!admin) api("yk_notifications?select=body&order=created_at.desc&limit=3").then(function (n) {
      $("notifs").textContent = ""; n.forEach(function (x) { add($("notifs"), "notif", x.body); });
    }).catch(fail);
  }
  var holdUntil = 0;
  if (!admin && channel === "nego") $("send").disabled = $("text").disabled = true;
  $("send").onclick = function () {
    var text = $("text").value.trim(); if (!text || (admin && !user)) return;
    var row = { channel: channel, body: text };
    if (admin) { row.user_id = user; row.from_staff = true; }
    $("send").disabled = true;
    api("yk_messages", row).then(function () {
      $("text").value = "";
      if (!admin && channel === "nego") { holdUntil = Date.now() + 1500; setTimeout(load, 1600); }
      load();
    }).catch(fail)
      .then(function () { $("send").disabled = !admin && channel === "nego"; lock(); });
  };
  $("text").value = new URLSearchParams(location.search).get("m") || "";
  function rpc(name, body) {
    return token().then(function (t) {
      return t && fetch(cfg.url + "/rest/v1/rpc/" + name, { method: "POST", headers: { apikey: cfg.anonKey, Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: JSON.stringify(body || {}) })
        .then(function (r) { if (!r.ok) throw new Error("Erreur " + r.status); return r.status === 204 ? null : r.json(); });
    });
  }
  // Client : une demande, puis attente de l'activation par l'admin
  function lock() {
    if (admin || channel !== "nego") return;
    rpc("yk_nego_can").then(function (ok) {
      var p = $("lockNote");
      if (!p) { p = document.createElement("p"); p.id = "lockNote"; p.className = "notif"; $("notifs").parentNode.insertBefore(p, $("notifs")); }
      p.textContent = "Votre demande est envoyée. Vous pourrez continuer après vérification et activation par Yorkide.";
      p.hidden = ok !== false; $("send").disabled = $("text").disabled = ok !== true;
      $("text").placeholder = ok === true ? "Votre message" : "En attente d’activation par Yorkide";
    }).catch(function () {});
  }
  // Admin : activer la conversation ouverte
  function activation() {
    var old = $("actBtn"); if (old) old.remove();
    if (!admin || !user || channel !== "nego") return;
    var uid = user;
    rpc("yk_nego_list").then(function (l) {
      var c = l.filter(function (x) { return x.uid === uid; })[0];
      if (!c || user !== uid || channel !== "nego" || $("actBtn")) return;
      var btn = document.createElement("button"); btn.id = "actBtn"; btn.type = "button"; btn.style.padding = "12px 18px";
      btn.textContent = c.open ? "Désactiver ce client" : "Activer ce client";
      btn.onclick = function () { rpc("yk_nego_set", { uid: uid, val: !c.open }).then(load).catch(fail); };
      $("list").parentNode.insertBefore(btn, $("list"));
    }).catch(fail);
  }
  // Demann ki soti sou paj pwodui a pati poukont li
  var pending = !admin && channel === "nego" && sessionStorage.getItem("ykNegoSend");
  if (pending) {
    $("text").value = pending;
    rpc("yk_nego_can").then(function (ok) {
      if (ok !== true) return;
      sessionStorage.removeItem("ykNegoSend"); $("send").disabled = false; $("send").click();
    }).catch(function () {});
  }
  load(); setInterval(load, 8000);
})();
