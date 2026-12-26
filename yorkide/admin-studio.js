// Admin > Studio : événements (site_events), thèmes et infos du site (yk_studio)
(function () {
  "use strict";
  if (!window.YKA || !YKA.token()) return;
  var $ = function (i) { return document.getElementById(i); }, L = window.localStorage;
  function say(t) { $("state").textContent = t; }
  function fail(e) { say(e.message); }
  function read(k) { try { return JSON.parse(L.getItem(k) || "null"); } catch (_) { return null; } }
  function btn(text, fn) { var b = YKA.el("button", "yka-small", text); b.type = "button"; b.onclick = fn; return b; }
  function option(sel, v, t) { var o = YKA.el("option", null, t); o.value = v; sel.appendChild(o); }

  // =============== ÉVÉNEMENTS ===============
  var events = [], products = [], editing = null, OFF = "2000-01-01T00:00:00.000Z";
  var H = { Prefer: "resolution=merge-duplicates,return=representation" };
  function loadEvents() {
    return YKA.api("site_events?select=data").then(function (rows) {
      events = rows.map(function (r) { return r.data; }).filter(Boolean);
      keepLocal(); drawEvents();
    }).catch(function (e) { $("evList").textContent = "Impossible de charger les événements."; fail(e); });
  }
  // L'ancien onglet « Événements » lit cette copie locale : on la garde à jour
  function keepLocal() { L.setItem("yorkideEvents", JSON.stringify(events)); }
  function saveEvent(ev) {
    return YKA.api("site_events?on_conflict=id", { method: "POST", headers: H, body: JSON.stringify({ id: ev.id, data: ev, updated_at: new Date().toISOString() }) })
      .then(function (r) { if (!r || !r.length) throw new Error("Refusé par le serveur : reconnectez-vous."); });
  }
  function realStart(e) { return e.enabled === false && e.savedStart ? e.savedStart : e.start; }
  function realEnd(e) { return e.enabled === false && e.savedEnd ? e.savedEnd : e.end; }
  // Désactiver : on met aussi des dates passées, pour que le serveur ne l'applique plus
  function setEnabled(ev, on) {
    var s = realStart(ev), e = realEnd(ev);
    ev.enabled = on;
    if (on) { ev.start = s; ev.end = e; delete ev.savedStart; delete ev.savedEnd; }
    else { ev.savedStart = s; ev.savedEnd = e; ev.start = OFF; ev.end = OFF; }
  }
  function when(iso) { return new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }); }
  function status(e) {
    if (e.enabled === false) return "⛔ Désactivé";
    var n = Date.now();
    return n < Date.parse(e.start) ? "🕒 À venir" : n >= Date.parse(e.end) ? "⚪ Terminé" : "🟢 En cours";
  }
  function drawEvents() {
    var box = $("evList"); box.textContent = events.length ? "" : "Aucun événement.";
    events.slice().sort(function (a, b) { return Date.parse(realStart(b)) - Date.parse(realStart(a)); }).forEach(function (ev) {
      var wrap = YKA.el("div", "yka-row"), d = YKA.el("div", null, ev.name);
      d.appendChild(YKA.el("small", null, status(ev) + " · " + when(realStart(ev)) + " → " + when(realEnd(ev))));
      var a = YKA.el("div", "yks-actions");
      a.appendChild(btn("Modifier", function () { openEvent(ev); }));
      a.appendChild(btn(ev.enabled === false ? "Activer" : "Désactiver", function () {
        var copy = JSON.parse(JSON.stringify(ev)); setEnabled(copy, ev.enabled === false);
        saveEvent(copy).then(function () { say("Événement mis à jour."); return loadEvents(); }).catch(fail);
      }));
      a.appendChild(btn("Supprimer", function () {
        if (!confirm("Supprimer « " + ev.name + " » ?")) return;
        YKA.api("site_events?id=eq." + encodeURIComponent(ev.id), { method: "DELETE", headers: { Prefer: "return=representation" } })
          .then(function (r) { if (!r || !r.length) throw new Error("Refusé par le serveur."); say("Événement supprimé."); return loadEvents(); }).catch(fail);
      }));
      d.appendChild(a); wrap.appendChild(d); box.appendChild(wrap);
    });
  }
  function toLocal(iso) { var d = new Date(iso); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
  function typeBoxes() { $("boxDiscount").hidden = $("evType").value !== "discount"; $("boxPoints").hidden = $("evType").value !== "points_buy"; }
  function drawProducts(ev) {
    var box = $("evProducts"); box.textContent = products.length ? "" : "Aucun produit en ligne.";
    var chosen = (ev.productIds || []).map(String), prices = ev.pointsPrices || {};
    var ids = products.map(function (p) { return String(p.sku || p.id); });
    var all = products.map(function (p) { return { id: String(p.sku || p.id), title: p.title }; });
    chosen.forEach(function (id) { if (ids.indexOf(id) < 0) all.push({ id: id, title: id + " (hors ligne)" }); });
    all.forEach(function (p) {
      var row = YKA.el("div", "yka-row"), c = YKA.el("input"), d = YKA.el("div", null, p.title), n = YKA.el("input");
      c.type = "checkbox"; c.value = p.id; c.checked = chosen.indexOf(p.id) >= 0; c.setAttribute("aria-label", p.title);
      n.type = "number"; n.min = "1"; n.placeholder = "auto"; n.value = prices[p.id] || ""; n.setAttribute("aria-label", "Prix en points de " + p.title);
      row.append(c, d, n); box.appendChild(row);
    });
  }
  function openEvent(ev) {
    editing = ev;
    var t = ev.theme || {}, fresh = !ev.id;
    $("evForm").hidden = false; $("evHead").textContent = fresh ? "Nouvel événement" : "Modifier : " + ev.name;
    $("evName").value = ev.name || ""; $("evType").value = ev.type || "discount";
    $("evStart").value = toLocal(fresh ? Date.now() : realStart(ev)); $("evEnd").value = toLocal(fresh ? Date.now() + 86400000 : realEnd(ev));
    $("evOn").checked = ev.enabled !== false; $("evPct").value = ev.discountPercent || 10;
    $("evNoEarn").checked = !!ev.blockPointsEarn; $("evNoUse").checked = !!ev.blockPointsUse;
    $("evMax").value = ev.maxPointsPerCustomer != null ? ev.maxPointsPerCustomer : 10000; $("evMsg").value = ev.message || "";
    $("evTheme").value = t.studio || ""; $("evAccent").value = t.accent || "#d4a017"; $("evEmoji").value = t.emoji || "🎉";
    drawProducts(ev); typeBoxes(); $("evForm").scrollIntoView({ behavior: "smooth" });
  }
  $("evNew").onclick = function () { openEvent({}); };
  $("evCancel").onclick = function () { $("evForm").hidden = true; };
  $("evType").onchange = typeBoxes;
  $("evForm").onsubmit = function (e) {
    e.preventDefault();
    var ev = JSON.parse(JSON.stringify(editing || {}));
    var s = new Date($("evStart").value), en = new Date($("evEnd").value);
    if (!(en > s)) return say("La fin doit être après le début.");
    ev.id = ev.id || "ev_" + Date.now(); ev.created_at = ev.created_at || new Date().toISOString();
    ev.name = $("evName").value.trim(); ev.type = $("evType").value; ev.message = $("evMsg").value.trim();
    delete ev.savedStart; delete ev.savedEnd; ev.enabled = true; ev.start = s.toISOString(); ev.end = en.toISOString();
    var preset = (ev.theme && ev.theme.preset) || "custom";
    ev.theme = { preset: preset, accent: $("evAccent").value, emoji: $("evEmoji").value.trim(), studio: $("evTheme").value || "" };
    if (ev.type === "discount") {
      var pct = Number($("evPct").value);
      if (!(pct > 0 && pct <= 90)) return say("Réduction : entre 1 et 90 %.");
      ev.discountPercent = pct; ev.blockPointsEarn = $("evNoEarn").checked; ev.blockPointsUse = $("evNoUse").checked;
    } else {
      ev.productIds = []; ev.pointsPrices = {}; ev.pointsOnly = true; ev.maxPointsPerCustomer = Math.max(0, Math.floor(Number($("evMax").value) || 0));
      $("evProducts").querySelectorAll(".yka-row").forEach(function (row) {
        var c = row.querySelector("input[type=checkbox]"), n = row.querySelector("input[type=number]");
        if (!c.checked) return;
        ev.productIds.push(c.value); if (n.value) ev.pointsPrices[c.value] = Number(n.value);
      });
      if (!ev.productIds.length) return say("Choisissez au moins un produit.");
    }
    if (!$("evOn").checked) setEnabled(ev, false);
    say("Enregistrement…");
    saveEvent(ev).then(function () { $("evForm").hidden = true; say("Événement enregistré et publié."); return loadEvents(); }).catch(fail);
  };
  YKA.watchProducts(function (l) { products = l; }, fail);

  // =============== THÈMES ET INFOS ===============
  function theme(id, name, accent, bg1, bg2, icons, anim, from, to) {
    return { id: id, name: name, accent: accent, bg1: bg1, bg2: bg2, bgImage: "", icons: icons, anim: anim, count: 10, auto: false, from: from, to: to };
  }
  var DEFAULTS = [
    theme("noel", "Noël", "#c0392b", "#fdf2f2", "#e8f5e9", "🎄 ❄️ 🎁", "fall", "12-01", "12-26"),
    theme("nouvel-an", "Nouvel An", "#d4a017", "#fff8e1", "#e8eaf6", "🎆 ✨ 🥂", "float", "12-27", "01-06"),
    theme("carnaval", "Carnaval", "#9333ea", "#f5e9ff", "#fff1e0", "🎭 🎊 🥁", "fall", "02-01", "02-28"),
    theme("meres", "Fête des mères", "#db2777", "#fdf0f6", "#fff7fb", "💐 🌸 💖", "float", "05-20", "05-31"),
    theme("drapeau", "Fête du drapeau", "#1d4ed8", "#e8efff", "#ffecec", "🇭🇹", "fixed", "05-15", "05-19"),
    theme("ete", "Été", "#f59e0b", "#fff7d6", "#dff6ff", "☀️ 🌴 🍹", "float", "06-21", "09-22")
  ];
  var FIELDS = [["brand", "Nom de la boutique"], ["slogan", "Slogan"], ["logo", "Logo (lien https)"], ["announce", "Bandeau d’annonce"], ["trust", "Phrase de confiance (accueil)"],
    ["search", "Texte de la barre de recherche"], ["whatsapp", "Numéro WhatsApp (ex : 50937000000)"], ["moncash", "Numéro MonCash"], ["natcash", "Numéro Natcash"],
    ["address", "Adresse"], ["hours", "Horaires"], ["email", "E-mail"], ["facebook", "Lien Facebook"], ["instagram", "Lien Instagram"], ["about", "À propos"]];
  FIELDS.forEach(function (f) {
    var l = YKA.el("label", null, f[1]), i = YKA.el("input"); l.htmlFor = i.id = "in_" + f[0]; i.maxLength = 300;
    $("infoFields").append(l, i); i.oninput = changed;
  });

  var draft = read("ykStudioDraft"), current = "";
  function normalize(d) {
    d = d || {};
    return { info: d.info || {}, themes: d.themes && d.themes.length ? d.themes : JSON.parse(JSON.stringify(DEFAULTS)), forced: d.forced || "", replace: d.replace || [], look: d.look || {} };
  }
  window.ykStudioApi = { get: function () { return draft; }, save: function () { persist(); } };
  function persist() { L.setItem("ykStudioDraft", JSON.stringify(draft)); }
  function themeById(id) { return draft.themes.filter(function (t) { return t.id === id; })[0]; }
  function fillThemeLists() {
    [["thSel", null], ["forced", "Automatique (selon les dates)"], ["evTheme", "Aucun"]].forEach(function (x) {
      var s = $(x[0]), keep = s.value; s.textContent = "";
      if (x[1]) option(s, "", x[1]);
      draft.themes.forEach(function (t) { option(s, t.id, t.name); });
      s.value = keep;
    });
    $("forced").value = draft.forced;
  }
  function showTheme(id) {
    var t = themeById(id) || draft.themes[0]; current = t.id; $("thSel").value = t.id;
    $("thName").value = t.name; $("thAccent").value = t.accent || "#1e3a8a"; $("thBg1").value = t.bg1 || "#ffffff"; $("thBg2").value = t.bg2 || "#ffffff";
    $("thNoBg").checked = !t.bg1; $("thImg").value = t.bgImage || ""; $("thFile").value = ""; $("thIcons").value = t.icons || "";
    $("thAnim").value = t.anim || "fall"; $("thCount").value = t.count || 10; $("thAuto").checked = t.auto !== false; $("thFrom").value = t.from || ""; $("thTo").value = t.to || "";
  }
  function changed(e) {
    var id = e && e.target && e.target.id;
    var t = themeById(current);
    if (t && /^th(?!Sel|File)/.test(id || "")) {
      if (/^thBg/.test(id)) $("thNoBg").checked = false;
      var bg = !$("thNoBg").checked;
      t.name = $("thName").value.trim() || "Thème"; t.accent = $("thAccent").value; t.bg1 = bg ? $("thBg1").value : ""; t.bg2 = bg ? $("thBg2").value : "";
      t.bgImage = $("thImg").value.trim(); t.icons = $("thIcons").value.trim(); t.anim = $("thAnim").value; t.count = Number($("thCount").value) || 10;
      t.auto = $("thAuto").checked;
      ["From", "To"].forEach(function (k) { var v = $("th" + k).value.trim(); t[k.toLowerCase()] = /^(0\d|1[0-2])-([0-2]\d|3[01])$/.test(v) ? v : ""; });
      if (id === "thName") fillThemeLists();
    }
    FIELDS.forEach(function (f) { draft.info[f[0]] = $("in_" + f[0]).value.trim(); });
    draft.forced = $("forced").value;
    draft.replace = $("repl").value.split("\n").map(function (line) {
      var i = line.indexOf("=>"); return i < 0 ? null : { from: line.slice(0, i).trim(), to: line.slice(i + 2).trim() };
    }).filter(function (r) { return r && r.from; });
    delete draft.previewTheme;
    persist();
  }
  function fill() {
    fillThemeLists(); showTheme(current);
    FIELDS.forEach(function (f) { $("in_" + f[0]).value = draft.info[f[0]] || ""; });
    $("repl").value = draft.replace.map(function (r) { return r.from + " => " + r.to; }).join("\n");
  }
  ["thName", "thAccent", "thBg1", "thBg2", "thNoBg", "thImg", "thIcons", "thAnim", "thCount", "thAuto", "thFrom", "thTo", "forced", "repl"].forEach(function (i) {
    $(i).addEventListener($(i).type === "checkbox" || $(i).tagName === "SELECT" ? "change" : "input", changed);
  });
  $("thSel").onchange = function () { showTheme($("thSel").value); };
  $("thFile").onchange = function () {
    var f = $("thFile").files[0]; if (!f) return;
    say("Envoi de l’image…");
    YKA.uploadImage(f).then(function (u) { $("thImg").value = u; changed({ target: $("thImg") }); say("Image ajoutée au brouillon."); }).catch(fail);
  };
  $("thNew").onclick = function () {
    var t = theme("th" + Date.now(), "Nouveau thème", "#1e3a8a", "#ffffff", "#eef0ff", "🎉", "fall", "", "");
    draft.themes.push(t); persist(); fillThemeLists(); showTheme(t.id);
  };
  $("thDel").onclick = function () {
    if (draft.themes.length < 2 || !confirm("Supprimer ce thème du brouillon ?")) return;
    draft.themes = draft.themes.filter(function (t) { return t.id !== current; });
    if (draft.forced === current) draft.forced = "";
    current = ""; persist(); fill();
  };
  function preview(themeId) {
    if (themeId) draft.previewTheme = themeId; else delete draft.previewTheme;
    persist();
    var f = $("frame"); f.hidden = false; f.src = "index.html?ykapercu=1&t=" + Date.now(); f.scrollIntoView({ behavior: "smooth" });
  }
  $("thTest").onclick = function () { preview(current); };
  $("prev").onclick = function () { preview(""); };
  $("publish").onclick = function () {
    if (!confirm("Publier ce brouillon pour tous les clients ?")) return;
    delete draft.previewTheme; persist(); say("Publication…");
    YKA.api("yk_studio?on_conflict=id", { method: "POST", headers: H, body: JSON.stringify({ id: "published", data: draft, updated_at: new Date().toISOString() }) })
      .then(function (r) {
        if (!r || !r.length) throw new Error("Refusé par le serveur : reconnectez-vous.");
        L.setItem("ykStudio", JSON.stringify(draft)); say("Publié. Les clients le verront à leur prochaine visite.");
      }).catch(fail);
  };
  function published() {
    return YKA.api("yk_studio?id=eq.published&select=data").then(function (rows) { return rows && rows[0] ? rows[0].data : null; });
  }
  $("reset").onclick = function () {
    if (!confirm("Abandonner le brouillon ?")) return;
    published().then(function (d) { draft = normalize(d); persist(); current = ""; fill(); say("Brouillon remis à la version publiée."); }).catch(fail);
  };
  (draft ? Promise.resolve(draft) : published().catch(function (e) { say(e.message + " — avez-vous lancé migration-studio-paniers.sql ?"); return null; }))
    .then(function (d) { draft = normalize(d); fill(); loadEvents(); });
})();
