// Admin > Suivi des paniers : contenu complet, types, cadeaux, message et remise ciblés
(function () {
  "use strict";
  if (!window.YKA || !YKA.token()) return;
  var $ = function (i) { return document.getElementById(i); };
  function say(t) { $("state").textContent = t; }
  function fail(e) { say(e.message); }
  var carts = [], messages = [], descriptions = {}, rate = Number(window.YORKIDE_RATE) || 132;
  var REP = { Prefer: "return=representation" };
  function el(tag, cls, text) { return YKA.el(tag, cls, text); }
  function money(n) { return Math.round(n).toLocaleString("fr-FR") + " HTG"; }
  function unit(i) { return Number(i.priceHtg) || Math.round((Number(i.priceUsd) || 0) * rate); }
  function items(c) { return Array.isArray(c.items) ? c.items : []; }
  function total(c) { return items(c).reduce(function (s, i) { return s + unit(i) * (Number(i.qty) || 1); }, 0); }
  function isGift(i) { return !!i.gift || String(i.id).indexOf("-coffret-") >= 0 || String(i.title).indexOf("🎁") === 0; }
  function types(c) {
    var l = items(c), t = [];
    if (!l.length) return ["Vide"];
    if (l.some(isGift)) t.push("Cadeau");
    if (l.some(function (i) { return i.discount === "GROS"; })) t.push("Gros");
    if (!t.length) t.push("Détail");
    else if (l.some(function (i) { return !isGift(i) && i.discount !== "GROS"; })) t.push("Mixte");
    return t;
  }
  function age(iso) {
    var m = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60000));
    return m < 60 ? m + " min" : m < 1440 ? Math.floor(m / 60) + " h" : Math.floor(m / 1440) + " j";
  }

  function load() {
    return Promise.all([
      YKA.api("yk_carts?select=*&order=updated_at.desc&limit=300"),
      YKA.api("yk_cart_messages?select=*&order=id.desc&limit=600"),
      YKA.products().catch(function () { return []; })
    ]).then(function (r) {
      carts = r[0]; messages = r[1];
      r[2].forEach(function (p) { descriptions[String(p.sku || p.id)] = p.description || ""; });
      say(""); draw();
    }).catch(function (e) { $("summary").textContent = "Chargement impossible."; say(e.message + " — avez-vous lancé migration-studio-paniers.sql ?"); });
  }

  function typeFilter() {
    var s = $("fType"), keep = s.value, names = ["Cadeau", "Gros", "Détail", "Mixte"];
    carts.forEach(function (c) { if (c.admin_label && names.indexOf(c.admin_label) < 0) names.push(c.admin_label); });
    s.textContent = "";
    [""].concat(names).forEach(function (n) { var o = el("option", null, n || "Tous les types"); o.value = n; s.appendChild(o); });
    s.value = keep;
  }
  function visible() {
    var type = $("fType").value, who = $("fWho").value, hours = Number($("fAge").value), q = $("fText").value.trim().toLowerCase();
    return carts.filter(function (c) {
      if (!items(c).length && !$("fEmpty").checked) return false;
      if (type && types(c).indexOf(type) < 0 && c.admin_label !== type) return false;
      if (who && (who === "member") !== !!c.user_id) return false;
      if (hours && Date.now() - Date.parse(c.updated_at) < hours * 3600000) return false;
      return !q || [c.customer_name, c.customer_phone].concat(items(c).map(function (i) { return i.title; })).join(" ").toLowerCase().indexOf(q) >= 0;
    });
  }

  function itemRow(i) {
    var row = el("div", "yks-item"), img = el("img"), d = el("div");
    img.src = i.img || "icon-192.png"; img.alt = "";
    d.appendChild(el("strong", null, i.title || "Produit"));
    var opts = [["Taille", i.size], ["Couleur", i.color], ["Numéro", i.number], ["Catégorie", i.category], ["Tarif", i.discount]]
      .filter(function (x) { return x[1]; }).map(function (x) { return x[0] + " : " + x[1]; });
    if (opts.length) d.appendChild(el("small", null, opts.join(" · ")));
    d.appendChild(el("small", null, (Number(i.qty) || 1) + " × " + money(unit(i)) + " = " + money(unit(i) * (Number(i.qty) || 1)) + (i.selected === false ? " · non coché" : "")));
    var desc = descriptions[String(i.pid || i.id)];
    d.appendChild(el("small", null, desc || "Pas de description pour ce produit."));
    if (isGift(i)) d.appendChild(el("span", "yks-tag yks-gift", "🎁 Cadeau"));
    row.append(img, d);
    return row;
  }
  function giftBox(g) {
    var lines = [["Formule", g.mode === "personnalise" ? "Personnalisée" : "Simple"], ["Occasion", g.occasion], ["Pour", g.pour], ["De", g.de], ["Message", g.message]];
    return el("div", "yks-giftbox", "🎁 Détails du cadeau\n" + lines.filter(function (x) { return x[1]; }).map(function (x) { return x[0] + " : " + x[1]; }).join("\n"));
  }
  function field(card, label, tag, attrs) {
    var l = el("label", null, label), i = el(tag);
    Object.keys(attrs || {}).forEach(function (k) { i.setAttribute(k, attrs[k]); });
    l.appendChild(i); card.appendChild(l); return i;
  }
  function newCode() {
    var abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    return "PAN-" + Array.from(crypto.getRandomValues(new Uint8Array(8)), function (b) { return abc[b % 32]; }).join("");
  }
  function post(table, body) {
    return YKA.api(table, { method: "POST", headers: REP, body: JSON.stringify(body) }).then(function (r) {
      if (!r || !r.length) throw new Error("Refusé par le serveur : reconnectez-vous.");
      return r;
    });
  }
  // La règle « réservé à ce client » est créée AVANT le coupon
  function createOffer(c, type, value, days) {
    var code = newCode(), end = new Date(Date.now() + days * 86400000).toISOString();
    return post("yk_cart_offers", { code: code, cart_id: c.id, user_id: c.user_id, expires_at: end }).then(function () {
      return post("coupons", { code: code, discount_type: type, discount_value: value, max_uses: 1, is_active: true });
    }).then(function () { return code; });
  }

  function card(c) {
    var box = el("section", "yka-card");
    box.appendChild(el("h2", null, (c.customer_name || "Visiteur " + c.id.slice(0, 6)) + (c.customer_phone ? " · " + c.customer_phone : "")));
    types(c).forEach(function (t) { box.appendChild(el("span", "yks-tag" + (t === "Cadeau" ? " yks-gift" : ""), t)); });
    if (c.admin_label) box.appendChild(el("span", "yks-tag", c.admin_label));
    box.appendChild(el("small", null, "Créé il y a " + age(c.started_at) + " · dernier changement il y a " + age(c.updated_at)));
    items(c).forEach(function (i) { box.appendChild(itemRow(i)); });
    items(c).forEach(function (i) { if (i.gift) box.appendChild(giftBox(i.gift)); });
    box.appendChild(el("h2", null, "Total indicatif : " + money(total(c))));

    var label = field(box, "Type / étiquette", "input", { list: "labels", maxlength: "40" }); label.value = c.admin_label || "";
    var note = field(box, "Note privée", "textarea", { rows: "2", maxlength: "500" }); note.value = c.admin_note || "";
    var save = el("button", "yka-small", "Enregistrer le type et la note"); save.type = "button"; box.appendChild(save);
    save.onclick = function () {
      YKA.api("yk_carts?id=eq." + c.id, { method: "PATCH", headers: REP, body: JSON.stringify({ admin_label: label.value.trim() || null, admin_note: note.value.trim() || null }) })
        .then(function (r) { if (!r || !r.length) throw new Error("Refusé par le serveur."); say("Enregistré."); return load(); }).catch(fail);
    };

    var msg = field(box, "Message spécial pour ce client", "textarea", { rows: "3", maxlength: "500" });
    var grid = el("div", "yks-grid"), a = el("div"), b = el("div"), c2 = el("div"); grid.append(a, b, c2); box.appendChild(grid);
    var type = field(a, "Remise", "select");
    [["", "Aucune"], ["percent", "Pourcentage"], ["fixed_htg", "Montant en HTG"]].forEach(function (x) { var o = el("option", null, x[1]); o.value = x[0]; type.appendChild(o); });
    var value = field(b, "Valeur", "input", { type: "number", min: "1" });
    var days = field(c2, "Valable (jours)", "input", { type: "number", min: "1", max: "60" }); days.value = 3;
    var send = el("button", "yka-btn", "Envoyer à ce client"); send.type = "button"; box.appendChild(send);
    if (!c.user_id) box.appendChild(el("small", null, "Visiteur sans compte : il verra le message ; la remise ne sera utilisable qu'après connexion sur ce même téléphone."));
    send.onclick = function () {
      var text = msg.value.trim(), t = type.value, v = Number(value.value), n = Math.min(60, Math.max(1, Number(days.value) || 3));
      if (t && !(v > 0 && (t !== "percent" || (v >= 5 && v <= 15)))) return say("Valeur de remise invalide (pourcentage : 5 à 15).");
      if (!t && !text) return say("Écrivez un message ou choisissez une remise.");
      if (t && !confirm("Créer une remise de " + v + (t === "percent" ? " %" : " HTG") + " pour ce client ?")) return;
      send.disabled = true; say("Envoi…");
      (t ? createOffer(c, t, v, n) : Promise.resolve(null)).then(function (code) {
        var body = text || "Une remise de " + v + (t === "percent" ? " %" : " HTG") + " vous attend, valable " + n + " jour(s).";
        return post("yk_cart_messages", { cart_id: c.id, body: body, coupon_code: code });
      }).then(function () { msg.value = ""; type.value = ""; value.value = ""; return load(); })
        .then(function () { say("Envoyé."); }).catch(function (e) { send.disabled = false; fail(e); });
    };

    messages.filter(function (m) { return m.cart_id === c.id; }).forEach(function (m) {
      var row = el("div", "yka-row"), d = el("div", null, m.body);
      d.appendChild(el("small", null, (m.coupon_code ? m.coupon_code + " · " : "") + (m.seen_at ? "vu" : "pas encore vu") + " · il y a " + age(m.created_at)));
      row.appendChild(d); box.appendChild(row);
    });
    var del = el("button", "yka-small", "Supprimer ce panier du suivi"); del.type = "button"; box.appendChild(del);
    del.onclick = function () {
      if (!confirm("Supprimer ce suivi ? Le panier reste sur le téléphone du client.")) return;
      YKA.api("yk_carts?id=eq." + c.id, { method: "DELETE", headers: REP }).then(load).catch(fail);
    };
    return box;
  }

  function draw() {
    typeFilter();
    var list = visible(), filled = carts.filter(function (c) { return items(c).length; });
    $("summary").textContent = filled.length + " panier(s) non vide(s) · " + filled.filter(function (c) { return types(c).indexOf("Cadeau") >= 0; }).length +
      " cadeau(x) · " + money(filled.reduce(function (s, c) { return s + total(c); }, 0));
    $("carts").textContent = list.length ? "" : "Aucun panier pour ces filtres.";
    list.forEach(function (c) { $("carts").appendChild(card(c)); });
  }
  var dirty = false;
  $("carts").addEventListener("input", function () { dirty = true; });
  ["fType", "fWho", "fAge", "fEmpty"].forEach(function (i) { $(i).onchange = draw; });
  $("fText").oninput = draw;
  $("reload").onclick = function () { dirty = false; load(); };
  load();
  setInterval(function () { if (!dirty && document.visibilityState === "visible") load(); }, 60000);
})();
